import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db, hashPassword, verifyPassword } from './db';
import {
  createNotification,
  getBrandByUserId,
  getEffectivePlanForUser,
  getPlanCatalogWithOverrides,
  hydrateAgencies,
  hydrateApplications,
  hydrateBookings,
  hydrateCampaigns,
  hydrateCreators,
  hydrateReviews,
  writeAuditLog,
} from './queries';
import { runAiCreatorAdvisor } from './aiAdvisor';
import { checkPlanAllowance, getDefaultPlanForRole, PLAN_CATALOG } from '../src/shared/plans';
import { canUseStorefrontTheme, getStorefrontTheme, normalizeStorefrontThemeId } from '../src/shared/themes';
import { computeOpportunityMatch, filterAndSortCreators } from '../src/shared/matching';
import {
  isSafeHttpUrl,
  isValidEmail,
  validateCampaignWindow,
  validateReviewRatings,
  validateTransactionReference,
} from '../src/shared/validation';
import { PlanTierId, SocialPlatform, UserRole, VerificationType } from '../src/shared/types';

interface AuthedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  planId: PlanTierId;
  subscriptionActive: boolean;
  subscriptionExpiresAt: string | null;
}

interface AuthedRequest extends Request {
  user?: AuthedUser;
  token?: string;
}

const SESSION_COOKIE_NAME = 'medrek_session';

function parseCookieHeader(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function getRequestToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const bearer = auth.slice(7).trim();
    if (bearer) return bearer;
  }
  return parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME);
}

function setSessionCookie(res: Response, token: string): void {
  const maxAgeSec = 60 * 60 * 24 * 14;
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSec * 1000,
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

function resolveSessionUser(token: string | null): AuthedUser | null {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.phone, u.plan_id, u.subscription_active, u.subscription_expires_at, COALESCE(u.is_suspended, 0) as is_suspended, s.expires_at as session_exp
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as Record<string, unknown> | undefined;

  if (!row) return null;
  if (Number(row.is_suspended) === 1) {
    db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
    return null;
  }
  if (new Date(String(row.session_exp)).getTime() < Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
    return null;
  }

  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: String(row.role) as UserRole,
    phone: String(row.phone || ''),
    planId: String(row.plan_id) as PlanTierId,
    subscriptionActive: Number(row.subscription_active) === 1,
    subscriptionExpiresAt: row.subscription_expires_at ? String(row.subscription_expires_at) : null,
  };
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = getRequestToken(req);
  if (token) {
    const user = resolveSessionUser(token);
    if (user) {
      req.user = user;
      req.token = token;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `Access restricted to ${roles.join(' or ')} accounts.` });
      return;
    }
    next();
  };
}

function issueSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 7 * 86400_000).toISOString();
  db.prepare(`INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`).run(
    token,
    userId,
    expiresAt,
    now
  );
  return token;
}

function buildUserSnapshot(userId: string) {
  const user = db.prepare(`SELECT id, email, name, role, phone, email_verified, plan_id, subscription_active, subscription_expires_at, created_at FROM users WHERE id = ?`).get(userId) as Record<string, unknown> | undefined;
  if (!user) return null;
  const effectivePlan = getEffectivePlanForUser(userId);
  const creator = user.role === 'creator' ? hydrateCreators('WHERE cp.user_id = ?', [userId])[0] ?? null : null;
  const agency = user.role === 'agency' ? hydrateAgencies().find((a) => a.userId === userId) ?? null : null;
  const brand = user.role === 'brand' ? getBrandByUserId(userId) : null;
  return {
    id: String(user.id),
    email: String(user.email),
    name: String(user.name),
    role: String(user.role) as UserRole,
    phone: String(user.phone || ''),
    emailVerified: Number(user.email_verified) === 1,
    planId: String(user.plan_id) as PlanTierId,
    subscriptionActive: effectivePlan?.subscriptionActive ?? Number(user.subscription_active) === 1,
    subscriptionExpiresAt: user.subscription_expires_at ? String(user.subscription_expires_at) : null,
    effectivePlan,
    creatorProfile: creator,
    agencyProfile: agency,
    brandProfile: brand,
  };
}

export function createApiRouter(): express.Router {
  const router = express.Router();
  router.use(attachUser);

  // Health & Public Bootstrap
  router.get('/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  router.get('/plans', (_req, res) => {
    res.json({ plans: getPlanCatalogWithOverrides() });
  });

  router.get('/settings/public', (_req, res) => {
    const rows = db.prepare(`SELECT key, value_json FROM site_settings`).all() as Array<{ key: string; value_json: string }>;
    const map: Record<string, unknown> = {};
    for (const r of rows) {
      map[r.key] = JSON.parse(r.value_json);
    }
    res.json(map);
  });

  // ==========================================
  // AUTHENTICATION & ADMIN CLAIM BOOTSTRAP
  // ==========================================
  router.get('/auth/admin-status', (_req, res) => {
    const adminExists = (db.prepare(`SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'`).get() as { cnt: number }).cnt > 0;
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({ adminConfigured: adminExists || hasEnvPasscode, adminExists, hasEnvPasscode });
  });

  router.post('/auth/admin-claim', (req, res) => {
    const { email, password, name } = req.body ?? {};
    const adminExists = (db.prepare(`SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'`).get() as { cnt: number }).cnt > 0;
    if (adminExists) {
      res.status(409).json({ error: 'Administrator account has already been claimed. Please sign in.' });
      return;
    }
    if (!email || !isValidEmail(String(email)) || !password || String(password).length < 8) {
      res.status(400).json({ error: 'Valid email and password (minimum 8 characters) are required.' });
      return;
    }
    const existingEmail = db.prepare(`SELECT id FROM users WHERE email = ?`).get(String(email).trim().toLowerCase());
    if (existingEmail) {
      res.status(409).json({ error: 'Email already registered.' });
      return;
    }
    const id = `usr_admin_${Date.now()}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, name, role, phone, email_verified, plan_id, subscription_active, created_at)
       VALUES (?, ?, ?, ?, 'admin', '', 1, 'brand_business', 1, ?)`
    ).run(id, String(email).trim().toLowerCase(), hashPassword(String(password)), String(name || 'Medrek Administrator').trim(), now);

    writeAuditLog(id, 'admin_claimed', 'user', id, {});
    const token = issueSession(id);
    setSessionCookie(res, token);
    res.status(201).json({ token, user: buildUserSnapshot(id) });
  });

  router.post('/auth/register', (req, res) => {
    const body = req.body ?? {};
    const role = String(body.role || '') as UserRole;
    if (!['creator', 'agency', 'brand'].includes(role)) {
      res.status(400).json({ error: 'Role must be creator, agency, or brand.' });
      return;
    }
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (!name) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    if (!body.acceptedTerms) {
      res.status(400).json({ error: 'You must accept the Terms of Service and Privacy Policy.' });
      return;
    }

    const exists = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
    if (exists) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    // Agencies have no free plan; they start inactive until subscription payment is verified, or can choose Starter/Pro/Elite checkout
    const defaultPlan = getDefaultPlanForRole(role as 'creator' | 'agency' | 'brand');
    const subActive = role === 'agency' ? 0 : 1;

    db.prepare(
      `INSERT INTO users (id, email, password_hash, name, role, phone, email_verified, plan_id, subscription_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
    ).run(userId, email, hashPassword(password), name, role, phone, defaultPlan, subActive, now);

    if (role === 'creator') {
      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'creator';
      const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
      const creatorId = `cr_${Date.now()}`;
      db.prepare(
        `INSERT INTO creator_profiles (id, user_id, slug, display_name, headline, bio, location, languages_json, niches_json, creator_type, available, is_demo_showcase, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)`
      ).run(
        creatorId,
        userId,
        slug,
        String(body.displayName || name),
        String(body.headline || 'Ethiopian Content Creator'),
        String(body.bio || ''),
        String(body.location || 'Addis Ababa'),
        JSON.stringify(Array.isArray(body.languages) && body.languages.length ? body.languages : ['Amharic', 'English']),
        JSON.stringify(Array.isArray(body.niches) && body.niches.length ? body.niches : ['Lifestyle']),
        String(body.creatorType || 'Micro'),
        now
      );

      if (body.primaryPlatform && body.primaryHandle) {
        const profileUrl = isSafeHttpUrl(String(body.primaryUrl || '')) ? String(body.primaryUrl || '') : '';
        db.prepare(
          `INSERT INTO social_accounts (id, creator_id, platform, handle, profile_url, followers, avg_views, engagement_rate, audience_location, trust_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'self_reported')`
        ).run(
          `sa_${Date.now()}`,
          creatorId,
          String(body.primaryPlatform),
          String(body.primaryHandle),
          profileUrl,
          Math.max(0, Number(body.followers || 0)),
          Math.max(0, Number(body.avgViews || 0)),
          Math.max(0, Number(body.engagementRate || 0)),
          String(body.location || 'Addis Ababa')
        );
      }

      if (body.packageTitle && Number(body.packagePriceEtb) > 0) {
        db.prepare(
          `INSERT INTO advertising_packages (id, creator_id, title, platform, deliverables, turnaround_days, price_etb, active)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
        ).run(
          `pkg_${Date.now()}`,
          creatorId,
          String(body.packageTitle),
          String(body.primaryPlatform || 'TikTok'),
          String(body.packageDeliverables || '1x Sponsored Video'),
          5,
          Math.round(Number(body.packagePriceEtb))
        );
      }
    } else if (role === 'agency') {
      const agencyName = String(body.agencyName || name);
      const slugBase = agencyName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'agency';
      const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
      db.prepare(
        `INSERT INTO agency_profiles (id, user_id, slug, name, tagline, description, location, specialties_json, years_experience, verified, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      ).run(
        `ag_${Date.now()}`,
        userId,
        slug,
        agencyName,
        String(body.tagline || 'Ethiopian Talent & Creator Agency'),
        String(body.description || ''),
        String(body.location || 'Addis Ababa'),
        JSON.stringify(Array.isArray(body.specialties) ? body.specialties : ['Entertainment', 'Lifestyle']),
        Math.max(1, Number(body.yearsExperience || 1)),
        now
      );
    } else if (role === 'brand') {
      const website = isSafeHttpUrl(String(body.website || '')) ? String(body.website || '') : '';
      db.prepare(
        `INSERT INTO brand_profiles (id, user_id, company_name, industry, location, website, social_links, marketing_goals, verified, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
      ).run(
        `br_${Date.now()}`,
        userId,
        String(body.companyName || name),
        String(body.industry || 'Consumer Retail'),
        String(body.location || 'Addis Ababa'),
        website,
        String(body.socialLinks || ''),
        String(body.marketingGoals || ''),
        now
      );
    }

    createNotification(
      userId,
      'welcome',
      'Welcome to መድረክ (Medrek)',
      role === 'agency'
        ? 'Complete an Agency subscription checkout to activate creator management tools.'
        : 'Your account is active. Complete your profile to get started.',
      role === 'creator' ? '/dashboard/creator' : role === 'agency' ? '/subscriptions' : '/dashboard/brand'
    );

    const token = issueSession(userId);
    setSessionCookie(res, token);
    res.status(201).json({ token, user: buildUserSnapshot(userId) });
  });

  router.post('/auth/login', (req, res) => {
    const { email, password, adminPasscode } = req.body ?? {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    // Support environment-configured admin passcode login if provided
    const envPasscode = process.env.ADMIN_PASSCODE;
    if (adminPasscode && envPasscode && String(adminPasscode) === envPasscode) {
      let adminUser = db.prepare(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`).get() as { id: string } | undefined;
      if (!adminUser) {
        const id = `usr_admin_env`;
        db.prepare(
          `INSERT INTO users (id, email, password_hash, name, role, email_verified, plan_id, subscription_active, created_at)
           VALUES (?, ?, ?, 'Medrek Admin', 'admin', 1, 'brand_business', 1, ?)`
        ).run(id, cleanEmail || 'admin@medrek.et', hashPassword(crypto.randomBytes(16).toString('hex')), new Date().toISOString());
        adminUser = { id };
      }
      const token = issueSession(adminUser.id);
      setSessionCookie(res, token);
      res.json({ token, user: buildUserSnapshot(adminUser.id) });
      return;
    }

    if (!cleanEmail || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = db.prepare(`SELECT id, password_hash, COALESCE(is_suspended, 0) as is_suspended FROM users WHERE email = ?`).get(cleanEmail) as
      | { id: string; password_hash: string; is_suspended: number }
      | undefined;

    if (!user || !verifyPassword(String(password), user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (Number(user.is_suspended) === 1) {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }

    const token = issueSession(user.id);
    setSessionCookie(res, token);
    res.json({ token, user: buildUserSnapshot(user.id) });
  });

  // Preview-friendly demo role switcher ONLY for non-admin showcase accounts (cannot elevate to admin)
  router.post('/auth/demo-session', (req, res) => {
    const role = String(req.body?.role || '');
    const map: Record<string, string> = {
      creator: 'usr_creator_kmoney',
      agency: 'usr_agency_addis',
      brand: 'usr_brand_bole',
    };
    const targetId = map[role];
    if (!targetId) {
      res.status(400).json({ error: 'Invalid demo role. Only creator, agency, or brand demo sessions exist.' });
      return;
    }
    const exists = db.prepare(`SELECT id FROM users WHERE id = ?`).get(targetId);
    if (!exists) {
      res.status(404).json({ error: 'Demo showcase user not found.' });
      return;
    }
    const token = issueSession(targetId);
    setSessionCookie(res, token);
    res.json({ token, user: buildUserSnapshot(targetId) });
  });

  router.post('/auth/logout', (req: AuthedRequest, res) => {
    const token = req.token || getRequestToken(req);
    if (token) {
      db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.get('/auth/session', (req: AuthedRequest, res) => {
    if (!req.user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user: buildUserSnapshot(req.user.id) });
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.patch('/account/settings', requireAuth, (req: AuthedRequest, res) => {
    const { name, phone, currentPassword, newPassword } = req.body ?? {};
    if (name && String(name).trim()) {
      db.prepare(`UPDATE users SET name = ?, phone = ? WHERE id = ?`).run(
        String(name).trim(),
        String(phone || '').trim(),
        req.user!.id
      );
    }
    if (newPassword) {
      if (String(newPassword).length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }
      const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(req.user!.id) as { password_hash: string };
      if (!currentPassword || !verifyPassword(String(currentPassword), row.password_hash)) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(
        hashPassword(String(newPassword)),
        req.user!.id
      );
    }
    res.json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.get('/account/preferences', requireAuth, (req: AuthedRequest, res) => {
    const row = db
      .prepare(`SELECT email_alerts, campaign_alerts, booking_alerts, marketing_tips, updated_at FROM user_preferences WHERE user_id = ?`)
      .get(req.user!.id) as { email_alerts: number; campaign_alerts: number; booking_alerts: number; marketing_tips: number; updated_at: string } | undefined;
    res.json({
      preferences: row
        ? {
            emailAlerts: Boolean(row.email_alerts),
            campaignAlerts: Boolean(row.campaign_alerts),
            bookingAlerts: Boolean(row.booking_alerts),
            marketingTips: Boolean(row.marketing_tips),
            updatedAt: row.updated_at,
          }
        : {
            emailAlerts: true,
            campaignAlerts: true,
            bookingAlerts: true,
            marketingTips: false,
            updatedAt: null,
          },
    });
  });

  router.patch('/account/preferences', requireAuth, (req: AuthedRequest, res) => {
    const b = req.body ?? {};
    const now = new Date().toISOString();
    const emailAlerts = b.emailAlerts === false ? 0 : 1;
    const campaignAlerts = b.campaignAlerts === false ? 0 : 1;
    const bookingAlerts = b.bookingAlerts === false ? 0 : 1;
    const marketingTips = b.marketingTips === true ? 1 : 0;
    db.prepare(`
      INSERT INTO user_preferences (user_id, email_alerts, campaign_alerts, booking_alerts, marketing_tips, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        email_alerts = excluded.email_alerts,
        campaign_alerts = excluded.campaign_alerts,
        booking_alerts = excluded.booking_alerts,
        marketing_tips = excluded.marketing_tips,
        updated_at = excluded.updated_at
    `).run(req.user!.id, emailAlerts, campaignAlerts, bookingAlerts, marketingTips, now);
    res.json({
      preferences: {
        emailAlerts: Boolean(emailAlerts),
        campaignAlerts: Boolean(campaignAlerts),
        bookingAlerts: Boolean(bookingAlerts),
        marketingTips: Boolean(marketingTips),
        updatedAt: now,
      },
    });
  });

  router.get('/account/export', requireAuth, (req: AuthedRequest, res) => {
    const snapshot = buildUserSnapshot(req.user!.id);
    const messages = db.prepare(
      `SELECT id, sender_user_id, recipient_user_id, subject, body, created_at FROM messages WHERE sender_user_id = ? OR recipient_user_id = ? ORDER BY created_at DESC LIMIT 200`
    ).all(req.user!.id, req.user!.id);
    const notifications = db.prepare(
      `SELECT id, category, title, body, link, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`
    ).all(req.user!.id);
    res.json({
      exportedAt: new Date().toISOString(),
      platform: 'Medrek (መድረክ)',
      account: snapshot,
      messages,
      notifications,
    });
  });

  router.get('/workspace/badges', requireAuth, (req: AuthedRequest, res) => {
    const unreadNotifications = (
      db.prepare(`SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0`).get(req.user!.id) as { cnt: number }
    ).cnt;
    const messageCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM messages WHERE recipient_user_id = ?`).get(req.user!.id) as { cnt: number }
    ).cnt;
    res.json({ unreadNotifications, messageCount });
  });

  router.delete('/account/me', requireAuth, (req: AuthedRequest, res) => {
    if (req.user!.role === 'admin') {
      res.status(403).json({ error: 'Administrator accounts cannot be self-deleted.' });
      return;
    }
    const demoIds = ['usr_creator_kmoney', 'usr_agency_addis', 'usr_brand_bole'];
    if (demoIds.includes(req.user!.id)) {
      res.status(400).json({ error: 'Demo showcase accounts cannot be deleted. Register a personal account to test deletion.' });
      return;
    }
    const uid = req.user!.id;
    db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(uid);
    db.prepare(`DELETE FROM users WHERE id = ?`).run(uid);
    clearSessionCookie(res);
    writeAuditLog(uid, 'account_deleted', 'user', uid, {});
    res.json({ ok: true });
  });

  // ==========================================
  // CREATOR DISCOVERY & PROFILES
  // ==========================================
  router.get('/creators', (req, res) => {
    const creators = hydrateCreators();
    const filtered = filterAndSortCreators(creators, {
      q: req.query.q ? String(req.query.q) : undefined,
      platform: req.query.platform ? (String(req.query.platform) as SocialPlatform) : undefined,
      niche: req.query.niche ? String(req.query.niche) : undefined,
      location: req.query.location ? String(req.query.location) : undefined,
      language: req.query.language ? String(req.query.language) : undefined,
      minFollowers: req.query.minFollowers ? Number(req.query.minFollowers) : undefined,
      minAvgViews: req.query.minAvgViews ? Number(req.query.minAvgViews) : undefined,
      minEngagement: req.query.minEngagement ? Number(req.query.minEngagement) : undefined,
      maxBudgetEtb: req.query.maxBudgetEtb ? Number(req.query.maxBudgetEtb) : undefined,
      availableOnly: req.query.availableOnly === 'true',
      verifiedOnly: req.query.verifiedOnly === 'true',
      agencyOnly: req.query.agencyOnly === 'true',
      sortBy: (req.query.sortBy ? String(req.query.sortBy) : 'relevant') as 'relevant',
    });
    res.json({ creators: filtered });
  });

  router.get('/creators/:slug', (req, res) => {
    const raw = decodeURIComponent(String(req.params.slug || '')).trim();
    const lower = raw.toLowerCase();
    const stripped = lower.replace(/^@+/, '');
    const normalized = stripped.replace(/[_\s]+/g, '-');
    const compact = stripped.replace(/[-_\s]+/g, '');

    let creator = hydrateCreators(
      'WHERE LOWER(cp.slug) = ? OR LOWER(cp.slug) = ? OR LOWER(cp.id) = ? OR REPLACE(LOWER(cp.slug), \'-\', \'\') = ?',
      [lower, normalized, lower, compact]
    )[0];

    if (!creator) {
      const saMatch = db
        .prepare(`SELECT creator_id FROM social_accounts WHERE LOWER(REPLACE(handle, '@', '')) = ? LIMIT 1`)
        .get(stripped) as { creator_id: string } | undefined;
      if (saMatch) {
        creator = hydrateCreators('WHERE cp.id = ?', [saMatch.creator_id])[0];
      }
    }

    if (!creator) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    db.prepare(`UPDATE creator_profiles SET profile_views = profile_views + 1 WHERE id = ?`).run(creator.id);
    const reviews = hydrateReviews(`WHERE r.target_creator_id = ? AND r.status = 'published'`, [creator.id]);
    res.json({ creator: { ...creator, profileViews: creator.profileViews + 1 }, reviews });
  });

  router.patch('/creator/profile', requireRole('creator'), (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    db.prepare(
      `UPDATE creator_profiles
       SET display_name = COALESCE(?, display_name),
           display_name_am = COALESCE(?, display_name_am),
           headline = COALESCE(?, headline),
           headline_am = COALESCE(?, headline_am),
           bio = COALESCE(?, bio),
           bio_am = COALESCE(?, bio_am),
           location = COALESCE(?, location),
           languages_json = COALESCE(?, languages_json),
           niches_json = COALESCE(?, niches_json),
           creator_type = COALESCE(?, creator_type),
           available = COALESCE(?, available),
           is_demo_showcase = 0
       WHERE id = ?`
    ).run(
      body.displayName ?? null,
      body.displayNameAm ?? null,
      body.headline ?? null,
      body.headlineAm ?? null,
      body.bio ?? null,
      body.bioAm ?? null,
      body.location ?? null,
      Array.isArray(body.languages) ? JSON.stringify(body.languages) : null,
      Array.isArray(body.niches) ? JSON.stringify(body.niches) : null,
      body.creatorType ?? null,
      typeof body.available === 'boolean' ? (body.available ? 1 : 0) : null,
      cp.id
    );
    res.json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.patch('/creator/theme', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    const themeId = normalizeStorefrontThemeId(String(req.body?.themeStyle || 'obsidian-minimal'));
    const themeDef = getStorefrontTheme(themeId);
    const plan = getEffectivePlanForUser(req.user!.id)!;
    if (!canUseStorefrontTheme(plan.id, themeId, plan.subscriptionActive)) {
      res.status(403).json({
        error: `${themeDef.name} requires ${themeDef.tierLabel}. Your active plan is ${plan.name}.`,
      });
      return;
    }
    db.prepare(`UPDATE creator_profiles SET theme_style = ? WHERE id = ?`).run(themeId, cp.id);
    res.json({ user: buildUserSnapshot(req.user!.id), themeStyle: themeId });
  });

  router.post('/creator/social-accounts', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    const plan = getEffectivePlanForUser(req.user!.id)!;
    const currentCount = (db.prepare(`SELECT COUNT(*) as cnt FROM social_accounts WHERE creator_id = ?`).get(cp.id) as { cnt: number }).cnt;
    const allowance = checkPlanAllowance(plan, 'socialAccounts', currentCount);
    if (!allowance.allowed) {
      res.status(403).json({
        error: `Your current plan (${plan.name}) allows up to ${allowance.limit} social accounts. Upgrade your plan to add more.`,
      });
      return;
    }
    const { platform, handle, profileUrl, followers, avgViews, engagementRate, audienceLocation, audienceAgeRange } = req.body ?? {};
    if (!platform || !handle) {
      res.status(400).json({ error: 'Platform and handle are required.' });
      return;
    }
    if (profileUrl && !isSafeHttpUrl(String(profileUrl))) {
      res.status(400).json({ error: 'Profile URL must be a valid http or https link.' });
      return;
    }
    const id = `sa_${Date.now()}`;
    db.prepare(
      `INSERT INTO social_accounts (id, creator_id, platform, handle, profile_url, followers, avg_views, engagement_rate, audience_location, audience_age_range, trust_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'self_reported')`
    ).run(
      id,
      cp.id,
      String(platform),
      String(handle).trim(),
      String(profileUrl || '').trim(),
      Math.max(0, Number(followers || 0)),
      Math.max(0, Number(avgViews || 0)),
      Math.max(0, Number(engagementRate || 0)),
      String(audienceLocation || 'Addis Ababa'),
      String(audienceAgeRange || '18-34')
    );
    res.status(201).json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.delete('/creator/social-accounts/:id', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    db.prepare(`DELETE FROM social_accounts WHERE id = ? AND creator_id = ?`).run(req.params.id, cp.id);
    res.json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.post('/creator/packages', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    const plan = getEffectivePlanForUser(req.user!.id)!;
    const currentCount = (db.prepare(`SELECT COUNT(*) as cnt FROM advertising_packages WHERE creator_id = ?`).get(cp.id) as { cnt: number }).cnt;
    const allowance = checkPlanAllowance(plan, 'packages', currentCount);
    if (!allowance.allowed) {
      res.status(403).json({
        error: `Your current plan (${plan.name}) allows up to ${allowance.limit} advertising package(s). Upgrade to publish more.`,
      });
      return;
    }
    const { title, platform, deliverables, turnaroundDays, priceEtb } = req.body ?? {};
    if (!title || !platform || !deliverables || Number(priceEtb) <= 0) {
      res.status(400).json({ error: 'Title, platform, deliverables, and a valid ETB price are required.' });
      return;
    }
    db.prepare(
      `INSERT INTO advertising_packages (id, creator_id, title, platform, deliverables, turnaround_days, price_etb, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(
      `pkg_${Date.now()}`,
      cp.id,
      String(title).trim(),
      String(platform),
      String(deliverables).trim(),
      Math.max(1, Number(turnaroundDays || 5)),
      Math.round(Number(priceEtb))
    );
    res.status(201).json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.delete('/creator/packages/:id', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    db.prepare(`DELETE FROM advertising_packages WHERE id = ? AND creator_id = ?`).run(req.params.id, cp.id);
    res.json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.post('/creator/portfolio', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    const { title, brandName, platform, summary, mediaUrl, outcomeNotes } = req.body ?? {};
    if (!title || !platform) {
      res.status(400).json({ error: 'Portfolio title and platform are required.' });
      return;
    }
    if (mediaUrl && !isSafeHttpUrl(String(mediaUrl))) {
      res.status(400).json({ error: 'Media link must be a valid http or https URL.' });
      return;
    }
    db.prepare(
      `INSERT INTO portfolio_items (id, owner_id, owner_type, title, brand_name, platform, summary, media_url, outcome_notes, created_at)
       VALUES (?, ?, 'creator', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `prt_${Date.now()}`,
      cp.id,
      String(title).trim(),
      String(brandName || '').trim(),
      String(platform),
      String(summary || '').trim(),
      String(mediaUrl || '').trim(),
      String(outcomeNotes || '').trim(),
      new Date().toISOString()
    );
    res.status(201).json({ user: buildUserSnapshot(req.user!.id) });
  });

  router.delete('/creator/portfolio/:id', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    db.prepare(`DELETE FROM portfolio_items WHERE id = ? AND owner_id = ? AND owner_type = 'creator'`).run(req.params.id, cp.id);
    res.json({ user: buildUserSnapshot(req.user!.id) });
  });

  // ==========================================
  // AGENCIES & EXPLICIT CREATOR AUTHORIZATION
  // ==========================================
  router.get('/agencies', (_req, res) => {
    res.json({ agencies: hydrateAgencies() });
  });

  router.get('/agencies/:slug', (req, res) => {
    const rawSlug = decodeURIComponent(String(req.params.slug || '')).trim().toLowerCase();
    const compactSlug = rawSlug.replace(/[-_\s]/g, '');
    const agency = hydrateAgencies().find((a) => {
      const s = a.slug.toLowerCase();
      const id = a.id.toLowerCase();
      return s === rawSlug || id === rawSlug || s.replace(/[-_\s]/g, '') === compactSlug;
    });
    if (!agency) {
      res.status(404).json({ error: 'Agency profile not found.' });
      return;
    }
    // Only creators who explicitly authorized this agency are shown as represented talent
    const authorizedCreators = hydrateCreators(
      `WHERE cp.id IN (SELECT creator_id FROM agency_creator_authorizations WHERE agency_id = ? AND status = 'authorized')`,
      [agency.id]
    );
    res.json({ agency, authorizedCreators });
  });

  router.get('/agency/workspace', requireRole('agency'), (req: AuthedRequest, res) => {
    const agency = hydrateAgencies().find((a) => a.userId === req.user!.id);
    if (!agency) {
      res.status(404).json({ error: 'Agency profile not found.' });
      return;
    }
    const authorizations = db
      .prepare(
        `SELECT aca.*, cp.display_name, cp.slug, cp.avatar_url, cp.location
         FROM agency_creator_authorizations aca
         JOIN creator_profiles cp ON cp.id = aca.creator_id
         WHERE aca.agency_id = ?
         ORDER BY aca.created_at DESC`
      )
      .all(agency.id);
    const teamMembers = db.prepare(`SELECT * FROM agency_team_members WHERE agency_id = ?`).all(agency.id);
    const authorizedCreatorIds = authorizations
      .filter((a: any) => a.status === 'authorized')
      .map((a: any) => String(a.creator_id));

    const bookings =
      authorizedCreatorIds.length > 0
        ? hydrateBookings(
            `WHERE b.creator_id IN (${authorizedCreatorIds.map(() => '?').join(',')})`,
            authorizedCreatorIds
          )
        : [];
    const applications =
      authorizedCreatorIds.length > 0
        ? hydrateApplications(
            `WHERE ca.creator_id IN (${authorizedCreatorIds.map(() => '?').join(',')})`,
            authorizedCreatorIds
          )
        : [];

    res.json({ agency, authorizations, teamMembers, bookings, applications });
  });

  // Agency invites a creator -> status starts as 'pending'; creator must explicitly accept
  router.post('/agency/invite-creator', requireRole('agency'), (req: AuthedRequest, res) => {
    const agency = hydrateAgencies().find((a) => a.userId === req.user!.id);
    if (!agency) {
      res.status(404).json({ error: 'Agency profile not found.' });
      return;
    }
    const plan = getEffectivePlanForUser(req.user!.id)!;
    if (!plan.subscriptionActive) {
      res.status(403).json({ error: 'An active Agency subscription is required to invite and manage creators.' });
      return;
    }
    const allowance = checkPlanAllowance(plan, 'authorizedCreators', agency.authorizedCreatorCount);
    if (!allowance.allowed) {
      res.status(403).json({
        error: `Your ${plan.name} plan allows up to ${allowance.limit} authorized creators.`,
      });
      return;
    }
    const { creatorId, commissionNote } = req.body ?? {};
    const creator = db.prepare(`SELECT id, user_id, display_name FROM creator_profiles WHERE id = ?`).get(String(creatorId)) as
      | { id: string; user_id: string; display_name: string }
      | undefined;
    if (!creator) {
      res.status(404).json({ error: 'Creator not found.' });
      return;
    }

    const now = new Date().toISOString();
    const id = `auth_${Date.now()}`;
    db.prepare(
      `INSERT INTO agency_creator_authorizations (id, agency_id, creator_id, status, commission_note, created_at, updated_at)
       VALUES (?, ?, ?, 'pending', ?, ?, ?)
       ON CONFLICT(agency_id, creator_id) DO UPDATE SET status = 'pending', commission_note = excluded.commission_note, updated_at = excluded.updated_at`
    ).run(id, agency.id, creator.id, String(commissionNote || 'Standard agency representation'), now, now);

    createNotification(
      creator.user_id,
      'agency_invitation',
      `Representation invitation from ${agency.name}`,
      `${agency.name} requested your explicit authorization to represent you. Review and accept or decline in your Creator Dashboard.`,
      '/dashboard/creator'
    );
    res.status(201).json({ ok: true });
  });

  router.post('/agency/team-members', requireRole('agency'), (req: AuthedRequest, res) => {
    const agency = hydrateAgencies().find((a) => a.userId === req.user!.id);
    if (!agency) {
      res.status(404).json({ error: 'Agency profile not found.' });
      return;
    }
    const plan = getEffectivePlanForUser(req.user!.id)!;
    if (!plan.subscriptionActive) {
      res.status(403).json({ error: 'An active Agency subscription is required to add team members.' });
      return;
    }
    const allowance = checkPlanAllowance(plan, 'teamMembers', agency.teamMemberCount);
    if (!allowance.allowed) {
      res.status(403).json({ error: `Your ${plan.name} plan allows up to ${allowance.limit} team members.` });
      return;
    }
    const { name, email, roleTitle } = req.body ?? {};
    if (!name || !isValidEmail(String(email || ''))) {
      res.status(400).json({ error: 'Valid team member name and email are required.' });
      return;
    }
    db.prepare(
      `INSERT INTO agency_team_members (id, agency_id, name, email, role_title, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(`tm_${Date.now()}`, agency.id, String(name).trim(), String(email).trim(), String(roleTitle || 'Talent Manager'), new Date().toISOString());
    res.status(201).json({ ok: true });
  });

  router.patch('/agency/theme', requireRole('agency'), (req: AuthedRequest, res) => {
    const agency = hydrateAgencies().find((a) => a.userId === req.user!.id);
    if (!agency) {
      res.status(404).json({ error: 'Agency profile not found.' });
      return;
    }
    const themeId = normalizeStorefrontThemeId(String(req.body?.themeStyle || 'obsidian-minimal'));
    const themeDef = getStorefrontTheme(themeId);
    const plan = getEffectivePlanForUser(req.user!.id)!;
    if (!canUseStorefrontTheme(plan.id, themeId, plan.subscriptionActive)) {
      res.status(403).json({
        error: `${themeDef.name} requires an active ${themeDef.tierLabel} package. Your current plan is ${plan.name}.`,
      });
      return;
    }
    db.prepare(`UPDATE agency_profiles SET theme_style = ? WHERE id = ?`).run(themeId, agency.id);
    res.json({ user: buildUserSnapshot(req.user!.id), themeStyle: themeId });
  });

  // Creator lists & responds to agency representation requests (explicit consent required)
  router.get('/creator/agency-authorizations', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.json({ requests: [] });
      return;
    }
    const rows = db
      .prepare(
        `SELECT aca.*, ag.name as agency_name, ag.slug as agency_slug, ag.verified as agency_verified
         FROM agency_creator_authorizations aca
         JOIN agency_profiles ag ON ag.id = aca.agency_id
         WHERE aca.creator_id = ?
         ORDER BY aca.updated_at DESC`
      )
      .all(cp.id);
    res.json({ requests: rows });
  });

  router.post('/creator/agency-authorizations/:id/respond', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    const decision = String(req.body?.decision || '');
    if (!['authorized', 'revoked'].includes(decision)) {
      res.status(400).json({ error: 'Decision must be authorized or revoked.' });
      return;
    }
    const authRow = db
      .prepare(`SELECT * FROM agency_creator_authorizations WHERE id = ? AND creator_id = ?`)
      .get(req.params.id, cp.id) as { id: string; agency_id: string } | undefined;
    if (!authRow) {
      res.status(404).json({ error: 'Authorization request not found.' });
      return;
    }
    db.prepare(`UPDATE agency_creator_authorizations SET status = ?, updated_at = ? WHERE id = ?`).run(
      decision,
      new Date().toISOString(),
      authRow.id
    );
    db.prepare(`UPDATE creator_profiles SET agency_id = ? WHERE id = ?`).run(
      decision === 'authorized' ? authRow.agency_id : null,
      cp.id
    );
    res.json({ ok: true });
  });

  // ==========================================
  // SAVED CREATORS & SAVED SEARCHES
  // ==========================================
  router.get('/saved-creators', requireAuth, (req: AuthedRequest, res) => {
    const rows = db.prepare(`SELECT creator_id FROM saved_creators WHERE user_id = ?`).all(req.user!.id) as Array<{ creator_id: string }>;
    res.json({ creatorIds: rows.map((r) => r.creator_id) });
  });

  router.post('/saved-creators/:creatorId', requireAuth, (req: AuthedRequest, res) => {
    const existing = db
      .prepare(`SELECT id FROM saved_creators WHERE user_id = ? AND creator_id = ?`)
      .get(req.user!.id, req.params.creatorId);
    if (existing) {
      db.prepare(`DELETE FROM saved_creators WHERE user_id = ? AND creator_id = ?`).run(req.user!.id, req.params.creatorId);
      res.json({ saved: false });
    } else {
      db.prepare(`INSERT INTO saved_creators (id, user_id, creator_id, created_at) VALUES (?, ?, ?, ?)`).run(
        `sav_${Date.now()}`,
        req.user!.id,
        req.params.creatorId,
        new Date().toISOString()
      );
      res.json({ saved: true });
    }
  });

  router.get('/saved-searches', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT * FROM saved_searches WHERE user_id = ? ORDER BY created_at DESC`)
      .all(req.user!.id);
    res.json({ searches: rows });
  });

  router.post('/saved-searches', requireAuth, (req: AuthedRequest, res) => {
    const { label, filters } = req.body ?? {};
    if (!label) {
      res.status(400).json({ error: 'Search label is required.' });
      return;
    }
    const id = `ss_${Date.now()}`;
    db.prepare(`INSERT INTO saved_searches (id, user_id, label, filters_json, created_at) VALUES (?, ?, ?, ?, ?)`).run(
      id,
      req.user!.id,
      String(label).trim(),
      JSON.stringify(filters ?? {}),
      new Date().toISOString()
    );
    res.status(201).json({ id });
  });

  // ==========================================
  // CAMPAIGN MARKETPLACE & APPLICATIONS
  // ==========================================
  router.get('/campaigns', (req, res) => {
    const statusFilter = req.query.status ? String(req.query.status) : '';
    const campaigns = statusFilter
      ? hydrateCampaigns(`WHERE c.status = ?`, [statusFilter])
      : hydrateCampaigns();
    res.json({ campaigns });
  });

  router.get('/campaigns/:id', (req: AuthedRequest, res) => {
    const campaign = hydrateCampaigns(`WHERE c.id = ?`, [req.params.id])[0];
    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    let applications: any[] = [];
    if (req.user?.role === 'brand') {
      const brand = getBrandByUserId(req.user.id);
      if (brand && brand.id === campaign.brandId) {
        applications = hydrateApplications(`WHERE ca.campaign_id = ?`, [campaign.id]);
      }
    } else if (req.user?.role === 'admin') {
      applications = hydrateApplications(`WHERE ca.campaign_id = ?`, [campaign.id]);
    } else if (req.user?.role === 'creator') {
      const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user.id) as { id: string } | undefined;
      if (cp) {
        applications = hydrateApplications(`WHERE ca.campaign_id = ? AND ca.creator_id = ?`, [campaign.id, cp.id]);
      }
    }
    res.json({ campaign, applications });
  });

  router.post('/campaigns', requireRole('brand'), (req: AuthedRequest, res) => {
    const brand = getBrandByUserId(req.user!.id);
    if (!brand) {
      res.status(404).json({ error: 'Brand profile not found.' });
      return;
    }
    const plan = getEffectivePlanForUser(req.user!.id)!;
    const activeCount = (
      db.prepare(`SELECT COUNT(*) as cnt FROM campaigns WHERE brand_id = ? AND status = 'Active'`).get(brand.id) as { cnt: number }
    ).cnt;
    const allowance = checkPlanAllowance(plan, 'activeCampaigns', activeCount);
    if (!allowance.allowed) {
      res.status(403).json({
        error: `Your ${plan.name} plan allows up to ${allowance.limit} active campaign(s). Upgrade or pause an active campaign to publish another.`,
      });
      return;
    }

    const body = req.body ?? {};
    const deadlineCheck = validateCampaignWindow(String(body.deadline || ''));
    if (!deadlineCheck.valid) {
      res.status(400).json({ error: deadlineCheck.error });
      return;
    }
    const minEtb = Math.round(Number(body.budgetMinEtb || 0));
    const maxEtb = Math.round(Number(body.budgetMaxEtb || 0));
    if (!body.title || !body.description || !body.deliverables || minEtb <= 0 || maxEtb < minEtb) {
      res.status(400).json({
        error: 'Title, description, deliverables, and a valid paid ETB budget range (Min > 0 and Max >= Min) are required.',
      });
      return;
    }

    const id = `camp_${Date.now()}`;
    db.prepare(
      `INSERT INTO campaigns (id, brand_id, title, description, objective, target_audience, location, platforms_json, niches_json, budget_min_etb, budget_max_etb, deliverables, timeline, deadline, requirements, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)`
    ).run(
      id,
      brand.id,
      String(body.title).trim(),
      String(body.description).trim(),
      String(body.objective || 'Brand awareness'),
      String(body.targetAudience || 'Ethiopian consumers'),
      String(body.location || 'Addis Ababa'),
      JSON.stringify(Array.isArray(body.platforms) && body.platforms.length ? body.platforms : ['TikTok']),
      JSON.stringify(Array.isArray(body.niches) && body.niches.length ? body.niches : ['Lifestyle']),
      Math.max(0, Math.round(Number(body.budgetMinEtb || 0))),
      Math.round(Number(body.budgetMaxEtb)),
      String(body.deliverables).trim(),
      String(body.timeline || '2 weeks'),
      String(body.deadline),
      String(body.requirements || ''),
      new Date().toISOString()
    );

    res.status(201).json({ campaign: hydrateCampaigns(`WHERE c.id = ?`, [id])[0] });
  });

  router.patch('/campaigns/:id', requireRole('brand', 'admin'), (req: AuthedRequest, res) => {
    const campaign = hydrateCampaigns(`WHERE c.id = ?`, [req.params.id])[0];
    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    if (req.user!.role === 'brand') {
      const brand = getBrandByUserId(req.user!.id);
      if (!brand || brand.id !== campaign.brandId) {
        res.status(403).json({ error: 'You can only modify your own brand campaigns.' });
        return;
      }
    }
    const { status, title, description, deliverables } = req.body ?? {};
    db.prepare(
      `UPDATE campaigns
       SET status = COALESCE(?, status),
           title = COALESCE(?, title),
           description = COALESCE(?, description),
           deliverables = COALESCE(?, deliverables)
       WHERE id = ?`
    ).run(status ?? null, title ?? null, description ?? null, deliverables ?? null, campaign.id);
    res.json({ campaign: hydrateCampaigns(`WHERE c.id = ?`, [campaign.id])[0] });
  });

  // Creator applies to campaign (enforces Active status + unpassed deadline)
  router.post('/campaigns/:id/apply', requireRole('creator'), (req: AuthedRequest, res) => {
    const campaign = hydrateCampaigns(`WHERE c.id = ?`, [req.params.id])[0];
    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    if (campaign.status !== 'Active') {
      res.status(400).json({ error: `This campaign is currently ${campaign.status} and is not accepting applications.` });
      return;
    }
    const deadlineCheck = validateCampaignWindow(campaign.deadline);
    if (!deadlineCheck.valid) {
      res.status(400).json({ error: 'This campaign application deadline has passed.' });
      return;
    }
    const cp = db.prepare(`SELECT id, user_id, display_name FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as
      | { id: string; user_id: string; display_name: string }
      | undefined;
    if (!cp) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }

    const { proposedPriceEtb, pitch, portfolioUrl } = req.body ?? {};
    if (!pitch || Number(proposedPriceEtb) <= 0) {
      res.status(400).json({ error: 'Proposal pitch and valid ETB price are required.' });
      return;
    }
    if (portfolioUrl && !isSafeHttpUrl(String(portfolioUrl))) {
      res.status(400).json({ error: 'Portfolio URL must be a valid http or https link.' });
      return;
    }

    const now = new Date().toISOString();
    const id = `app_${Date.now()}`;
    try {
      db.prepare(
        `INSERT INTO campaign_applications (id, campaign_id, creator_id, proposed_price_etb, pitch, portfolio_url, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Submitted', ?, ?)`
      ).run(id, campaign.id, cp.id, Math.round(Number(proposedPriceEtb)), String(pitch).trim(), String(portfolioUrl || '').trim(), now, now);
    } catch {
      res.status(409).json({ error: 'You have already applied to this campaign.' });
      return;
    }

    const brandUser = db.prepare(`SELECT user_id FROM brand_profiles WHERE id = ?`).get(campaign.brandId) as { user_id: string } | undefined;
    if (brandUser) {
      createNotification(
        brandUser.user_id,
        'campaign_application',
        `New application for ${campaign.title}`,
        `${cp.display_name} submitted a proposal for ${Math.round(Number(proposedPriceEtb)).toLocaleString()} ETB.`,
        `/campaigns/${campaign.id}`
      );
    }
    res.status(201).json({ application: hydrateApplications(`WHERE ca.id = ?`, [id])[0] });
  });

  // Creator lists their own submitted campaign applications
  router.get('/applications/me', requireRole('creator'), (req: AuthedRequest, res) => {
    const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
    if (!cp) {
      res.json({ applications: [] });
      return;
    }
    const applications = hydrateApplications(`WHERE ca.creator_id = ? ORDER BY ca.created_at DESC`, [cp.id]);
    res.json({ applications });
  });

  // Brand updates application status (Shortlisted, Under Review, Offer Sent, Accepted, Rejected)
  router.patch('/applications/:id/status', requireRole('brand', 'creator'), (req: AuthedRequest, res) => {
    const app = hydrateApplications(`WHERE ca.id = ?`, [req.params.id])[0];
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const newStatus = String(req.body?.status || '');
    const campaign = hydrateCampaigns(`WHERE c.id = ?`, [app.campaignId])[0];
    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }

    if (req.user!.role === 'creator') {
      const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
      if (!cp || cp.id !== app.creatorId || newStatus !== 'Withdrawn') {
        res.status(403).json({ error: 'Creators can only withdraw their own applications.' });
        return;
      }
    } else {
      const brand = getBrandByUserId(req.user!.id);
      if (!brand || brand.id !== campaign.brandId) {
        res.status(403).json({ error: 'Only the campaign owner can review applications.' });
        return;
      }
    }

    const now = new Date().toISOString();
    db.prepare(`UPDATE campaign_applications SET status = ?, updated_at = ? WHERE id = ?`).run(newStatus, now, app.id);

    // If Accepted, automatically create a structured Collaboration Booking awaiting mutual confirmation
    if (newStatus === 'Accepted') {
      const bookingId = `bk_${Date.now()}`;
      const history = [{ at: now, actor: req.user!.name, event: `Application accepted & collaboration created (${app.proposedPriceEtb} ETB)` }];
      db.prepare(
        `INSERT INTO bookings (id, brand_id, creator_id, campaign_id, title, deliverables, agreed_price_etb, status, brand_confirmed, creator_confirmed, history_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Agreed', 1, 0, ?, ?, ?)`
      ).run(
        bookingId,
        campaign.brandId,
        app.creatorId,
        campaign.id,
        campaign.title,
        campaign.deliverables,
        app.proposedPriceEtb,
        JSON.stringify(history),
        now,
        now
      );
    }

    const creatorUser = db.prepare(`SELECT user_id FROM creator_profiles WHERE id = ?`).get(app.creatorId) as { user_id: string } | undefined;
    if (creatorUser && req.user!.role === 'brand') {
      createNotification(
        creatorUser.user_id,
        'application_update',
        `Application update: ${campaign.title}`,
        `Your application status is now: ${newStatus}.`,
        '/dashboard/creator'
      );
    }

    res.json({ application: hydrateApplications(`WHERE ca.id = ?`, [app.id])[0] });
  });

  // ==========================================
  // BOOKINGS & COLLABORATION WORKFLOWS
  // ==========================================
  router.get('/bookings', requireAuth, (req: AuthedRequest, res) => {
    if (req.user!.role === 'admin') {
      res.json({ bookings: hydrateBookings() });
      return;
    }
    if (req.user!.role === 'brand') {
      const brand = getBrandByUserId(req.user!.id);
      res.json({ bookings: brand ? hydrateBookings(`WHERE b.brand_id = ?`, [brand.id]) : [] });
      return;
    }
    if (req.user!.role === 'creator') {
      const cp = db.prepare(`SELECT id FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string } | undefined;
      res.json({ bookings: cp ? hydrateBookings(`WHERE b.creator_id = ?`, [cp.id]) : [] });
      return;
    }
    res.json({ bookings: [] });
  });

  router.post('/bookings', requireRole('brand'), (req: AuthedRequest, res) => {
    const brand = getBrandByUserId(req.user!.id);
    if (!brand) {
      res.status(404).json({ error: 'Brand profile not found.' });
      return;
    }
    const { creatorId, packageId, title, deliverables, agreedPriceEtb } = req.body ?? {};
    const creator = hydrateCreators('WHERE cp.id = ?', [String(creatorId)])[0];
    if (!creator) {
      res.status(404).json({ error: 'Creator not found.' });
      return;
    }
    if (!creator.available) {
      res.status(400).json({ error: 'This creator is currently marked unavailable for new bookings.' });
      return;
    }
    if (!title || !deliverables || Number(agreedPriceEtb) <= 0) {
      res.status(400).json({ error: 'Title, deliverables, and proposed ETB price are required.' });
      return;
    }

    const now = new Date().toISOString();
    const id = `bk_${Date.now()}`;
    const history = [{ at: now, actor: brand.companyName, event: `Booking request sent (${Math.round(Number(agreedPriceEtb))} ETB)` }];
    db.prepare(
      `INSERT INTO bookings (id, brand_id, creator_id, package_id, title, deliverables, agreed_price_etb, status, brand_confirmed, creator_confirmed, history_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Requested', 1, 0, ?, ?, ?)`
    ).run(
      id,
      brand.id,
      creator.id,
      packageId ? String(packageId) : null,
      String(title).trim(),
      String(deliverables).trim(),
      Math.round(Number(agreedPriceEtb)),
      JSON.stringify(history),
      now,
      now
    );

    createNotification(
      creator.userId,
      'booking_request',
      `New booking request from ${brand.companyName}`,
      `${title} — ${Math.round(Number(agreedPriceEtb)).toLocaleString()} ETB`,
      '/dashboard/creator'
    );

    res.status(201).json({ booking: hydrateBookings(`WHERE b.id = ?`, [id])[0] });
  });

  router.patch('/bookings/:id/action', requireAuth, (req: AuthedRequest, res) => {
    const booking = hydrateBookings(`WHERE b.id = ?`, [req.params.id])[0];
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }

    const brand = req.user!.role === 'brand' ? getBrandByUserId(req.user!.id) : null;
    const creator =
      req.user!.role === 'creator'
        ? (db.prepare(`SELECT id, display_name FROM creator_profiles WHERE user_id = ?`).get(req.user!.id) as { id: string; display_name: string } | undefined)
        : null;

    const isBrandOwner = Boolean(brand && brand.id === booking.brandId);
    const isCreatorOwner = Boolean(creator && creator.id === booking.creatorId);
    const isAdmin = req.user!.role === 'admin';

    if (!isBrandOwner && !isCreatorOwner && !isAdmin) {
      res.status(403).json({ error: 'You are not a party to this collaboration.' });
      return;
    }

    const { action, priceEtb, deliverables, submissionUrl, submissionNotes, revisionNotes, disputeReason } = req.body ?? {};
    const now = new Date().toISOString();
    const history: Array<{ at: string; actor: string; event: string }> = JSON.parse(booking.historyJson || '[]');

    let nextStatus = booking.status;
    let nextBrandConf = booking.brandConfirmed;
    let nextCreatorConf = booking.creatorConfirmed;
    let nextPrice = booking.agreedPriceEtb;
    let nextDeliv = booking.deliverables;
    let nextSubUrl = booking.submissionUrl;
    let nextSubNotes = booking.submissionNotes;
    let nextRevNotes = booking.revisionNotes;
    let nextDispute = booking.disputeReason;

    switch (action) {
      case 'counter_offer': {
        if (!priceEtb || Number(priceEtb) <= 0) {
          res.status(400).json({ error: 'Valid counter-offer price in ETB is required.' });
          return;
        }
        nextPrice = Math.round(Number(priceEtb));
        if (deliverables) nextDeliv = String(deliverables);
        nextStatus = 'Negotiating';
        nextBrandConf = isBrandOwner;
        nextCreatorConf = isCreatorOwner;
        history.push({ at: now, actor: req.user!.name, event: `Counter-offer: ${nextPrice} ETB` });
        break;
      }
      case 'confirm_agreement': {
        if (isBrandOwner) nextBrandConf = true;
        if (isCreatorOwner) nextCreatorConf = true;
        nextStatus = nextBrandConf && nextCreatorConf ? 'In Progress' : 'Agreed';
        history.push({ at: now, actor: req.user!.name, event: 'Confirmed agreement terms' });
        break;
      }
      case 'submit_content': {
        if (!isCreatorOwner) {
          res.status(403).json({ error: 'Only the creator can submit deliverables.' });
          return;
        }
        if (submissionUrl && !isSafeHttpUrl(String(submissionUrl))) {
          res.status(400).json({ error: 'Submission URL must be a valid http or https link.' });
          return;
        }
        nextSubUrl = String(submissionUrl || '');
        nextSubNotes = String(submissionNotes || '');
        nextStatus = 'Content Submitted';
        history.push({ at: now, actor: req.user!.name, event: 'Submitted deliverables for review' });
        break;
      }
      case 'request_revision': {
        if (!isBrandOwner) {
          res.status(403).json({ error: 'Only the brand can request revisions.' });
          return;
        }
        nextRevNotes = String(revisionNotes || 'Please adjust per campaign brief.');
        nextStatus = 'Revision Requested';
        history.push({ at: now, actor: req.user!.name, event: `Requested revision: ${nextRevNotes}` });
        break;
      }
      case 'approve_complete': {
        if (!isBrandOwner && !isAdmin) {
          res.status(403).json({ error: 'Only the brand or an administrator can approve completion.' });
          return;
        }
        nextStatus = 'Completed';
        history.push({ at: now, actor: req.user!.name, event: 'Approved deliverables and completed collaboration' });
        break;
      }
      case 'cancel': {
        nextStatus = 'Cancelled';
        history.push({ at: now, actor: req.user!.name, event: 'Cancelled booking' });
        break;
      }
      case 'dispute': {
        nextDispute = String(disputeReason || 'Dispute opened for admin review.');
        nextStatus = 'Disputed';
        history.push({ at: now, actor: req.user!.name, event: `Dispute reported: ${nextDispute}` });
        break;
      }
      default:
        res.status(400).json({ error: 'Unsupported booking action.' });
        return;
    }

    db.prepare(
      `UPDATE bookings
       SET status = ?, brand_confirmed = ?, creator_confirmed = ?, agreed_price_etb = ?, deliverables = ?,
           submission_url = ?, submission_notes = ?, revision_notes = ?, dispute_reason = ?, history_json = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      nextStatus,
      nextBrandConf ? 1 : 0,
      nextCreatorConf ? 1 : 0,
      nextPrice,
      nextDeliv,
      nextSubUrl,
      nextSubNotes,
      nextRevNotes,
      nextDispute,
      JSON.stringify(history),
      now,
      booking.id
    );

    res.json({ booking: hydrateBookings(`WHERE b.id = ?`, [booking.id])[0] });
  });

  // ==========================================
  // REVIEWS (ONLY VERIFIED COMPLETED COLLABORATIONS)
  // ==========================================
  router.get('/reviews', (_req, res) => {
    res.json({ reviews: hydrateReviews(`WHERE r.status = 'published'`) });
  });

  router.post('/reviews', requireRole('brand'), (req: AuthedRequest, res) => {
    const { bookingId, professionalism, communication, contentQuality, timeliness, experience, comment } = req.body ?? {};
    const booking = hydrateBookings(`WHERE b.id = ?`, [String(bookingId)])[0];
    const brand = getBrandByUserId(req.user!.id);

    if (!booking || !brand || booking.brandId !== brand.id) {
      res.status(403).json({ error: 'Only the participating brand may review this booking.' });
      return;
    }
    if (booking.status !== 'Completed') {
      res.status(400).json({ error: 'Reviews can only be submitted after the collaboration is Completed.' });
      return;
    }
    const scores = [
      Number(professionalism),
      Number(communication),
      Number(contentQuality),
      Number(timeliness),
      Number(experience),
    ];
    if (!validateReviewRatings(scores) || !comment || String(comment).trim().length < 8) {
      res.status(400).json({ error: 'All five 1-5 ratings and a written review (min 8 chars) are required.' });
      return;
    }

    const overall = Number((scores.reduce((a, b) => a + b, 0) / 5).toFixed(2));
    const id = `rev_${Date.now()}`;
    try {
      db.prepare(
        `INSERT INTO reviews (id, booking_id, reviewer_user_id, target_creator_id, professionalism, communication, content_quality, timeliness, experience, overall_rating, comment, verified_collaboration, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'published', ?)`
      ).run(
        id,
        booking.id,
        req.user!.id,
        booking.creatorId,
        scores[0],
        scores[1],
        scores[2],
        scores[3],
        scores[4],
        overall,
        String(comment).trim(),
        new Date().toISOString()
      );
    } catch {
      res.status(409).json({ error: 'A review has already been submitted for this collaboration.' });
      return;
    }

    res.status(201).json({ review: hydrateReviews(`WHERE r.id = ?`, [id])[0] });
  });

  // ==========================================
  // SUBSCRIPTIONS & MANUAL PAYMENT VERIFICATION
  // ==========================================
  router.get('/subscriptions/me', requireAuth, (req: AuthedRequest, res) => {
    const plan = getEffectivePlanForUser(req.user!.id);
    const payments = db
      .prepare(`SELECT * FROM subscription_payments WHERE user_id = ? ORDER BY created_at DESC`)
      .all(req.user!.id);
    res.json({ effectivePlan: plan, payments });
  });

  router.post('/subscriptions/pay', requireAuth, (req: AuthedRequest, res) => {
    const { planId, paymentMethod, transactionReference, evidenceNote, evidenceDataUrl } = req.body ?? {};
    const planDef = getPlanCatalogWithOverrides().find((p) => p.id === planId);
    if (!planDef) {
      res.status(400).json({ error: 'Invalid subscription plan selected.' });
      return;
    }
    if (planDef.role !== req.user!.role) {
      res.status(403).json({ error: `This plan is for ${planDef.role} accounts only.` });
      return;
    }

    if (planDef.priceEtb === 0) {
      db.prepare(`UPDATE users SET plan_id = ?, subscription_active = 1, subscription_expires_at = NULL WHERE id = ?`).run(
        planDef.id,
        req.user!.id
      );
      res.json({ activated: true, user: buildUserSnapshot(req.user!.id) });
      return;
    }

    const refCheck = validateTransactionReference(String(transactionReference || ''));
    if (!refCheck.valid) {
      res.status(400).json({ error: refCheck.error });
      return;
    }
    if (!['Telebirr', 'CBE Birr', 'Bank Transfer', 'Admin Approved'].includes(String(paymentMethod))) {
      res.status(400).json({ error: 'Unsupported payment method.' });
      return;
    }

    const cleanRef = String(transactionReference).trim().toUpperCase();
    const dup = db.prepare(`SELECT id FROM subscription_payments WHERE transaction_reference = ?`).get(cleanRef);
    if (dup) {
      res.status(409).json({ error: 'This transaction reference has already been submitted. Duplicate references are not allowed.' });
      return;
    }

    const id = `pay_${Date.now()}`;
    const now = new Date().toISOString();
    // Screenshots/evidence NEVER auto-approve payments; status is always 'pending' until Admin checks & approves
    db.prepare(
      `INSERT INTO subscription_payments (id, user_id, plan_id, amount_etb, payment_method, transaction_reference, evidence_note, evidence_data_url, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(
      id,
      req.user!.id,
      planDef.id,
      planDef.priceEtb,
      String(paymentMethod),
      cleanRef,
      String(evidenceNote || '').trim(),
      evidenceDataUrl ? String(evidenceDataUrl).slice(0, 200000) : null,
      now
    );

    createNotification(
      req.user!.id,
      'payment_pending',
      'Payment submitted for verification',
      `Your ${paymentMethod} reference ${cleanRef} (${planDef.priceEtb} ETB) is awaiting administrator approval.`,
      '/subscriptions'
    );

    res.status(201).json({
      activated: false,
      message: 'Payment submitted. Your subscription will activate once verified by an administrator.',
    });
  });

  // ==========================================
  // VERIFICATION REQUESTS (5 DISTINCT TYPES)
  // ==========================================
  router.get('/verifications/me', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT * FROM verification_requests WHERE user_id = ? ORDER BY created_at DESC`)
      .all(req.user!.id);
    res.json({ requests: rows });
  });

  router.post('/verifications', requireAuth, (req: AuthedRequest, res) => {
    const { verificationType, targetLabel, evidenceSummary, evidenceUrl } = req.body ?? {};
    const allowed: VerificationType[] = ['identity', 'social_account', 'audience_stats', 'agency', 'brand'];
    if (!allowed.includes(verificationType)) {
      res.status(400).json({ error: 'Invalid verification type.' });
      return;
    }
    if (!targetLabel || !evidenceSummary) {
      res.status(400).json({ error: 'Target label and supporting evidence summary are required (never submit social passwords).' });
      return;
    }
    if (evidenceUrl && !isSafeHttpUrl(String(evidenceUrl))) {
      res.status(400).json({ error: 'Evidence URL must be a valid http or https link.' });
      return;
    }

    const id = `ver_${Date.now()}`;
    db.prepare(
      `INSERT INTO verification_requests (id, user_id, verification_type, target_label, evidence_summary, evidence_url, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).run(id, req.user!.id, verificationType, String(targetLabel).trim(), String(evidenceSummary).trim(), String(evidenceUrl || '').trim(), new Date().toISOString());

    res.status(201).json({ id, status: 'pending' });
  });

  // ==========================================
  // AI CREATOR ADVISOR (SERVER-SIDE GEMINI)
  // ==========================================
  router.post('/ai/advisor', async (req: AuthedRequest, res) => {
    const prompt = String(req.body?.prompt || '').trim();
    const language = req.body?.language === 'am' ? 'am' : 'en';
    if (prompt.length < 10) {
      res.status(400).json({ error: 'Please describe your campaign, audience, or budget in at least 10 characters.' });
      return;
    }
    try {
      const result = await runAiCreatorAdvisor({
        prompt,
        language,
        userId: req.user?.id ?? null,
      });
      res.json(result);
    } catch (err: any) {
      res.status(503).json({ error: err?.message || 'AI Creator Advisor is temporarily unavailable.' });
    }
  });

  // ==========================================
  // ANALYTICS & INTELLIGENCE CENTERS
  // ==========================================
  router.get('/analytics/creator', requireRole('creator'), (req: AuthedRequest, res) => {
    const creator = hydrateCreators('WHERE cp.user_id = ?', [req.user!.id])[0];
    if (!creator) {
      res.status(404).json({ error: 'Creator profile not found.' });
      return;
    }
    const applications = hydrateApplications(`WHERE ca.creator_id = ?`, [creator.id]);
    const bookings = hydrateBookings(`WHERE b.creator_id = ?`, [creator.id]);
    const completed = bookings.filter((b) => b.status === 'Completed');
    const acceptedApps = applications.filter((a) => ['Accepted', 'Completed'].includes(a.status));
    const acceptanceRate = applications.length > 0 ? Math.round((acceptedApps.length / applications.length) * 100) : 0;
    const avgCollabValue =
      completed.length > 0
        ? Math.round(completed.reduce((s, b) => s + b.agreedPriceEtb, 0) / completed.length)
        : 0;

    // Explainable opportunity match scores against ONLY active, non-expired campaigns
    const activeCampaigns = hydrateCampaigns(`WHERE c.status = 'Active'`).filter(
      (c) => validateCampaignWindow(c.deadline).valid
    );
    const opportunities = activeCampaigns
      .map((campaign) => ({
        campaign,
        match: computeOpportunityMatch(creator, campaign),
      }))
      .sort((a, b) => b.match.score - a.match.score);

    // Practical growth recommendations grounded in actual DB record
    const growthSuggestions: Array<{ title: string; action: string; link: string }> = [];
    if (creator.socialAccounts.length === 0) {
      growthSuggestions.push({ title: 'Add your social media accounts', action: 'Link at least one TikTok, Instagram, or YouTube account so brands can discover you.', link: '#social' });
    }
    if (creator.packages.length === 0) {
      growthSuggestions.push({ title: 'Publish an advertising package', action: 'Add clear ETB rates and deliverables to receive direct bookings.', link: '#packages' });
    }
    if (creator.portfolio.length === 0) {
      growthSuggestions.push({ title: 'Complete your portfolio', action: 'Add past brand work or sample videos to strengthen campaign applications.', link: '#portfolio' });
    }
    if (!creator.identityVerified) {
      growthSuggestions.push({ title: 'Apply for Identity Verification', action: 'Submit verification details (available on Starter+ plans) to build brand trust.', link: '#verification' });
    }
    if (opportunities.length > 0 && applications.length === 0) {
      growthSuggestions.push({ title: 'Apply to matching campaigns', action: `${opportunities.length} active Ethiopian campaigns match your profile.`, link: '#opportunities' });
    }

    res.json({
      metrics: {
        profileViews: creator.profileViews,
        portfolioViews: creator.portfolioViews,
        savedCount: creator.savedCount,
        applicationCount: applications.length,
        acceptanceRate,
        activeCollaborations: bookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status)).length,
        completedCollaborations: completed.length,
        avgCollabValueEtb: avgCollabValue,
        totalEarningsEtb: completed.reduce((s, b) => s + b.agreedPriceEtb, 0),
      },
      opportunities,
      growthSuggestions,
    });
  });

  router.get('/analytics/brand', requireRole('brand'), (req: AuthedRequest, res) => {
    const brand = getBrandByUserId(req.user!.id);
    if (!brand) {
      res.status(404).json({ error: 'Brand profile not found.' });
      return;
    }
    const campaigns = hydrateCampaigns(`WHERE c.brand_id = ?`, [brand.id]);
    const bookings = hydrateBookings(`WHERE b.brand_id = ?`, [brand.id]);
    const campIds = campaigns.map((c) => c.id);
    const applications =
      campIds.length > 0
        ? hydrateApplications(`WHERE ca.campaign_id IN (${campIds.map(() => '?').join(',')})`, campIds)
        : [];

    const avgProposalEtb =
      applications.length > 0
        ? Math.round(applications.reduce((s, a) => s + a.proposedPriceEtb, 0) / applications.length)
        : 0;

    const insights: string[] = [];
    const awaitingReview = applications.filter((a) => a.status === 'Submitted').length;
    if (awaitingReview > 0) {
      insights.push(`${awaitingReview} creator application(s) are awaiting your review.`);
    }
    const lowAppCampaigns = campaigns.filter((c) => c.status === 'Active' && c.applicationCount === 0);
    if (lowAppCampaigns.length > 0) {
      insights.push(`${lowAppCampaigns.length} active campaign(s) have no applicants yet—consider broadening deliverables or ETB budget range.`);
    }
    const awaitingContent = bookings.filter((b) => b.status === 'Content Submitted').length;
    if (awaitingContent > 0) {
      insights.push(`${awaitingContent} collaboration deliverable(s) are submitted and awaiting your approval.`);
    }

    res.json({
      metrics: {
        totalCampaigns: campaigns.length,
        activeCampaigns: campaigns.filter((c) => c.status === 'Active').length,
        completedCampaigns: campaigns.filter((c) => c.status === 'Completed').length,
        applicationsReceived: applications.length,
        shortlistedCreators: applications.filter((a) => a.status === 'Shortlisted').length,
        acceptedCollaborations: bookings.length,
        completedCollaborations: bookings.filter((b) => b.status === 'Completed').length,
        totalCommittedBudgetEtb: bookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.agreedPriceEtb, 0),
        avgProposalEtb,
      },
      campaigns,
      applications,
      bookings,
      insights,
    });
  });

  // ==========================================
  // MESSAGING, NOTIFICATIONS & CONTACT
  // ==========================================
  router.get('/messages', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT m.*, su.name as sender_name, su.role as sender_role, ru.name as recipient_name, ru.role as recipient_role
         FROM messages m
         JOIN users su ON su.id = m.sender_user_id
         JOIN users ru ON ru.id = m.recipient_user_id
         WHERE m.sender_user_id = ? OR m.recipient_user_id = ?
         ORDER BY m.created_at DESC`
      )
      .all(req.user!.id, req.user!.id);

    // Also provide directory of safe contacts (user id, name, role — never exposing raw email/phone!)
    const directory = db
      .prepare(`SELECT id, name, role FROM users WHERE id != ? ORDER BY name ASC LIMIT 50`)
      .all(req.user!.id);

    res.json({ messages: rows, directory });
  });

  router.post('/messages', requireAuth, (req: AuthedRequest, res) => {
    const { recipientUserId, subject, body } = req.body ?? {};
    if (!recipientUserId || !body || !String(body).trim()) {
      res.status(400).json({ error: 'Recipient and message body are required.' });
      return;
    }
    const recipient = db.prepare(`SELECT id, name FROM users WHERE id = ?`).get(String(recipientUserId)) as { id: string; name: string } | undefined;
    if (!recipient) {
      res.status(404).json({ error: 'Recipient not found.' });
      return;
    }
    const id = `msg_${Date.now()}`;
    db.prepare(
      `INSERT INTO messages (id, sender_user_id, recipient_user_id, subject, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, req.user!.id, recipient.id, String(subject || 'Direct Message').trim(), String(body).trim(), new Date().toISOString());

    createNotification(
      recipient.id,
      'message',
      `New message from ${req.user!.name}`,
      String(body).trim().slice(0, 100),
      '/messages'
    );
    res.status(201).json({ id });
  });

  router.get('/notifications', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60`)
      .all(req.user!.id);
    res.json({ notifications: rows });
  });

  router.post('/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(req.params.id, req.user!.id);
    res.json({ ok: true });
  });

  router.post('/contact', (req, res) => {
    const { name, email, topic, message } = req.body ?? {};
    if (!name || !isValidEmail(String(email || '')) || !message) {
      res.status(400).json({ error: 'Name, valid email, and message are required.' });
      return;
    }
    db.prepare(
      `INSERT INTO contact_inquiries (id, name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(`inq_${Date.now()}`, String(name).trim(), String(email).trim(), String(topic || 'General'), String(message).trim(), new Date().toISOString());
    res.status(201).json({ ok: true });
  });

  // ==========================================
  // LEGAL DOCUMENTS
  // ==========================================
  router.get('/legal', (_req, res) => {
    const docs = db.prepare(`SELECT * FROM legal_documents ORDER BY title_en ASC`).all();
    res.json({ documents: docs });
  });

  router.get('/legal/:slug', (req, res) => {
    const doc = db.prepare(`SELECT * FROM legal_documents WHERE slug = ?`).get(req.params.slug);
    if (!doc) {
      res.status(404).json({ error: 'Legal document not found.' });
      return;
    }
    res.json({ document: doc });
  });

  // ==========================================
  // ADMIN DASHBOARD ROUTES (SERVER-ENFORCED)
  // ==========================================
  router.get('/admin/overview', requireRole('admin'), (_req, res) => {
    const users = db.prepare(`SELECT id, email, name, role, plan_id, subscription_active, subscription_expires_at, COALESCE(is_suspended, 0) as is_suspended, created_at FROM users ORDER BY created_at DESC`).all();
    const payments = db
      .prepare(
        `SELECT sp.*, u.name as user_name, u.email as user_email, u.role as user_role
         FROM subscription_payments sp
         JOIN users u ON u.id = sp.user_id
         ORDER BY sp.created_at DESC`
      )
      .all();
    const verifications = db
      .prepare(
        `SELECT vr.*, u.name as user_name, u.role as user_role
         FROM verification_requests vr
         JOIN users u ON u.id = vr.user_id
         ORDER BY vr.created_at DESC`
      )
      .all();
    const creators = hydrateCreators();
    const agencies = hydrateAgencies();
    const campaigns = hydrateCampaigns();
    const bookings = hydrateBookings();
    const reviews = hydrateReviews();
    const inquiries = db.prepare(`SELECT id, name, email, topic, message, COALESCE(status, 'open') as status, created_at FROM contact_inquiries ORDER BY created_at DESC LIMIT 100`).all();
    const auditLogs = db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 80`).all();
    const aiLogs = db.prepare(`SELECT * FROM ai_usage_logs ORDER BY created_at DESC LIMIT 40`).all();

    const approvedRevenueEtb = (
      db.prepare(`SELECT COALESCE(SUM(amount_etb), 0) as total FROM subscription_payments WHERE status = 'approved'`).get() as { total: number }
    ).total;

    res.json({
      stats: {
        totalUsers: users.length,
        activeCreators: creators.length,
        activeAgencies: agencies.length,
        activeBrands: users.filter((u: any) => u.role === 'brand').length,
        totalCampaigns: campaigns.length,
        totalBookings: bookings.length,
        completedBookings: bookings.filter((b) => b.status === 'Completed').length,
        pendingPayments: payments.filter((p: any) => p.status === 'pending').length,
        pendingVerifications: verifications.filter((v: any) => v.status === 'pending').length,
        openInquiries: inquiries.filter((inq: any) => inq.status !== 'resolved').length,
        approvedRevenueEtb,
        aiCallsCount: aiLogs.length,
      },
      users,
      creators,
      agencies,
      campaigns,
      bookings,
      payments,
      verifications,
      inquiries,
      reviews,
      plans: getPlanCatalogWithOverrides(),
      auditLogs,
      aiLogs,
    });
  });

  router.patch('/admin/users/:id/suspend', requireRole('admin'), (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
      return;
    }
    const suspended = Boolean(req.body?.suspended) ? 1 : 0;
    db.prepare(`UPDATE users SET is_suspended = ? WHERE id = ?`).run(suspended, targetId);
    if (suspended === 1) {
      db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(targetId);
    }
    writeAuditLog(req.user!.id, suspended ? 'user_suspended' : 'user_restored', 'user', targetId, { suspended });
    res.json({ ok: true });
  });

  router.patch('/admin/inquiries/:id/status', requireRole('admin'), (req: AuthedRequest, res) => {
    const status = String(req.body?.status || '');
    if (!['open', 'resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }
    db.prepare(`UPDATE contact_inquiries SET status = ? WHERE id = ?`).run(status, req.params.id);
    writeAuditLog(req.user!.id, 'update_inquiry_status', 'contact_inquiry', req.params.id, { status });
    res.json({ ok: true });
  });

  router.post('/admin/payments/:id/decision', requireRole('admin'), (req: AuthedRequest, res) => {
    const { decision, adminNotes } = req.body ?? {};
    if (!['approved', 'rejected'].includes(String(decision))) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }
    const payment = db.prepare(`SELECT * FROM subscription_payments WHERE id = ?`).get(req.params.id) as Record<string, unknown> | undefined;
    if (!payment) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    if (payment.status !== 'pending') {
      res.status(400).json({ error: `Payment already ${payment.status}.` });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE subscription_payments SET status = ?, admin_notes = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?`
    ).run(decision, String(adminNotes || ''), req.user!.id, now, payment.id);

    if (decision === 'approved') {
      const expiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();
      db.prepare(`UPDATE users SET plan_id = ?, subscription_active = 1, subscription_expires_at = ? WHERE id = ?`).run(
        String(payment.plan_id),
        expiresAt,
        String(payment.user_id)
      );
      createNotification(
        String(payment.user_id),
        'payment_approved',
        'Subscription payment approved',
        `Your ${payment.payment_method} payment (${payment.transaction_reference}) was approved. Your plan is now active for 30 days.`,
        '/subscriptions'
      );
    } else {
      createNotification(
        String(payment.user_id),
        'payment_rejected',
        'Subscription payment rejected',
        `Your payment reference ${payment.transaction_reference} was rejected: ${adminNotes || 'Transaction could not be verified.'}`,
        '/subscriptions'
      );
    }

    writeAuditLog(req.user!.id, `payment_${decision}`, 'subscription_payment', String(payment.id), {
      planId: payment.plan_id,
      ref: payment.transaction_reference,
    });
    res.json({ ok: true });
  });

  router.post('/admin/verifications/:id/decision', requireRole('admin'), (req: AuthedRequest, res) => {
    const { decision, reviewNotes } = req.body ?? {};
    if (!['approved', 'rejected'].includes(String(decision))) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }
    const vr = db.prepare(`SELECT * FROM verification_requests WHERE id = ?`).get(req.params.id) as Record<string, unknown> | undefined;
    if (!vr) {
      res.status(404).json({ error: 'Verification request not found.' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE verification_requests SET status = ?, review_notes = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?`
    ).run(decision, String(reviewNotes || ''), req.user!.id, now, vr.id);

    if (decision === 'approved') {
      const vType = String(vr.verification_type) as VerificationType;
      const targetUserId = String(vr.user_id);
      if (vType === 'identity') {
        db.prepare(`UPDATE creator_profiles SET identity_verified = 1 WHERE user_id = ?`).run(targetUserId);
      } else if (vType === 'social_account') {
        db.prepare(`UPDATE creator_profiles SET social_verified = 1 WHERE user_id = ?`).run(targetUserId);
        db.prepare(
          `UPDATE social_accounts SET trust_status = 'verified' WHERE creator_id IN (SELECT id FROM creator_profiles WHERE user_id = ?)`
        ).run(targetUserId);
      } else if (vType === 'audience_stats') {
        db.prepare(`UPDATE creator_profiles SET audience_verified = 1 WHERE user_id = ?`).run(targetUserId);
      } else if (vType === 'agency') {
        db.prepare(`UPDATE agency_profiles SET verified = 1 WHERE user_id = ?`).run(targetUserId);
      } else if (vType === 'brand') {
        db.prepare(`UPDATE brand_profiles SET verified = 1 WHERE user_id = ?`).run(targetUserId);
      }
    }

    createNotification(
      String(vr.user_id),
      'verification',
      `Verification ${decision}: ${vr.verification_type}`,
      reviewNotes ? String(reviewNotes) : `Your ${vr.verification_type} verification request has been ${decision}.`,
      '/settings'
    );
    writeAuditLog(req.user!.id, `verification_${decision}`, 'verification_request', String(vr.id), {
      type: vr.verification_type,
    });
    res.json({ ok: true });
  });

  router.patch('/admin/plans/:planId', requireRole('admin'), (req: AuthedRequest, res) => {
    const planId = req.params.planId as PlanTierId;
    if (!PLAN_CATALOG[planId]) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    const priceEtb = Math.max(0, Math.round(Number(req.body?.priceEtb)));
    db.prepare(`UPDATE subscription_plans_config SET price_etb = ?, updated_at = ? WHERE plan_id = ?`).run(
      priceEtb,
      new Date().toISOString(),
      planId
    );
    writeAuditLog(req.user!.id, 'update_plan_price', 'subscription_plan', planId, { priceEtb });
    res.json({ plans: getPlanCatalogWithOverrides() });
  });

  router.patch('/admin/creators/:id/featured', requireRole('admin'), (req: AuthedRequest, res) => {
    const featured = Boolean(req.body?.featured) ? 1 : 0;
    db.prepare(`UPDATE creator_profiles SET featured = ? WHERE id = ?`).run(featured, req.params.id);
    writeAuditLog(req.user!.id, 'toggle_featured_creator', 'creator_profile', req.params.id, { featured });
    res.json({ ok: true });
  });

  router.patch('/admin/legal/:slug', requireRole('admin'), (req: AuthedRequest, res) => {
    const { titleEn, titleAm, contentEn, contentAm } = req.body ?? {};
    db.prepare(
      `UPDATE legal_documents SET title_en = COALESCE(?, title_en), title_am = COALESCE(?, title_am), content_en = COALESCE(?, content_en), content_am = COALESCE(?, content_am), updated_at = ? WHERE slug = ?`
    ).run(titleEn ?? null, titleAm ?? null, contentEn ?? null, contentAm ?? null, new Date().toISOString(), req.params.slug);
    writeAuditLog(req.user!.id, 'update_legal_doc', 'legal_document', req.params.slug, {});
    res.json({ ok: true });
  });

  router.patch('/admin/reviews/:id/status', requireRole('admin'), (req: AuthedRequest, res) => {
    const status = String(req.body?.status || '');
    if (!['published', 'flagged', 'hidden'].includes(status)) {
      res.status(400).json({ error: 'Invalid review moderation status.' });
      return;
    }
    db.prepare(`UPDATE reviews SET status = ? WHERE id = ?`).run(status, req.params.id);
    writeAuditLog(req.user!.id, 'moderate_review', 'review', req.params.id, { status });
    res.json({ ok: true });
  });

  router.patch('/admin/settings', requireRole('admin'), (req: AuthedRequest, res) => {
    const { key, value } = req.body ?? {};
    if (!key) {
      res.status(400).json({ error: 'Setting key is required.' });
      return;
    }
    db.prepare(
      `INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(String(key), JSON.stringify(value ?? {}), new Date().toISOString());
    writeAuditLog(req.user!.id, 'update_site_setting', 'site_setting', String(key), {});
    res.json({ ok: true });
  });

  return router;
}
