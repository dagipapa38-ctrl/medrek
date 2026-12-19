import { db } from './db';
import {
  AdvertisingPackage,
  AgencyProfile,
  Booking,
  BrandProfile,
  Campaign,
  CampaignApplication,
  CreatorProfile,
  PlanTierId,
  PortfolioItem,
  ReviewItem,
  SocialAccount,
  SocialPlatform,
} from '../src/shared/types';
import { PLAN_CATALOG, resolveEffectivePlan } from '../src/shared/plans';
import { normalizeStorefrontThemeId } from '../src/shared/themes';

export function getEffectivePlanForUser(userId: string) {
  const user = db
    .prepare(
      `SELECT id, role, plan_id, subscription_active, subscription_expires_at FROM users WHERE id = ?`
    )
    .get(userId) as
    | {
        id: string;
        role: 'creator' | 'agency' | 'brand' | 'admin';
        plan_id: PlanTierId;
        subscription_active: number;
        subscription_expires_at: string | null;
      }
    | undefined;

  if (!user) return null;

  // Check real expiration timestamp
  let isActive = user.subscription_active === 1;
  if (isActive && user.subscription_expires_at) {
    const exp = new Date(user.subscription_expires_at).getTime();
    if (!Number.isNaN(exp) && exp < Date.now() && user.plan_id !== 'creator_free' && user.plan_id !== 'brand_free') {
      isActive = false;
      db.prepare(`UPDATE users SET subscription_active = 0 WHERE id = ?`).run(user.id);
    }
  }

  const roleForPlan = user.role === 'admin' ? 'brand' : user.role;
  const effectivePlan = resolveEffectivePlan(user.plan_id, isActive, roleForPlan);

  // Also apply any admin-updated price overrides from subscription_plans_config
  const priceRow = db
    .prepare(`SELECT price_etb FROM subscription_plans_config WHERE plan_id = ?`)
    .get(effectivePlan.id) as { price_etb: number } | undefined;

  return {
    ...effectivePlan,
    priceEtb: priceRow ? priceRow.price_etb : effectivePlan.priceEtb,
    subscriptionActive: isActive,
    expiresAt: user.subscription_expires_at,
  };
}

export function getPlanCatalogWithOverrides() {
  const rows = db
    .prepare(`SELECT plan_id, price_etb FROM subscription_plans_config`)
    .all() as Array<{ plan_id: string; price_etb: number }>;
  const priceMap = new Map(rows.map((r) => [r.plan_id, r.price_etb]));
  return Object.values(PLAN_CATALOG).map((plan) => ({
    ...plan,
    priceEtb: priceMap.get(plan.id) ?? plan.priceEtb,
  }));
}

export function hydrateCreators(whereSql = '', params: unknown[] = []): CreatorProfile[] {
  const rows = db
    .prepare(
      `SELECT cp.*, u.plan_id, u.subscription_active, ag.name as agency_name
       FROM creator_profiles cp
       JOIN users u ON u.id = cp.user_id
       LEFT JOIN agency_profiles ag ON ag.id = cp.agency_id
       ${whereSql}
       ORDER BY CASE WHEN cp.promo_rank IS NOT NULL THEN 0 ELSE 1 END, cp.promo_rank ASC, cp.featured DESC, cp.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const socialStmt = db.prepare(`SELECT * FROM social_accounts WHERE creator_id = ?`);
  const pkgStmt = db.prepare(`SELECT * FROM advertising_packages WHERE creator_id = ?`);
  const portStmt = db.prepare(
    `SELECT * FROM portfolio_items WHERE owner_id = ? AND owner_type = 'creator' ORDER BY created_at DESC`
  );
  const saveCountStmt = db.prepare(
    `SELECT COUNT(*) as cnt FROM saved_creators WHERE creator_id = ?`
  );
  const reviewAggStmt = db.prepare(
    `SELECT COUNT(*) as cnt, AVG(overall_rating) as avg_rating FROM reviews WHERE target_creator_id = ? AND status = 'published'`
  );

  return rows.map((row) => {
    const id = String(row.id);
    const socials = socialStmt.all(id) as Array<Record<string, unknown>>;
    const pkgs = pkgStmt.all(id) as Array<Record<string, unknown>>;
    const portfolio = portStmt.all(id) as Array<Record<string, unknown>>;
    const saved = saveCountStmt.get(id) as { cnt: number };
    const rev = reviewAggStmt.get(id) as { cnt: number; avg_rating: number | null };

    return {
      id,
      userId: String(row.user_id),
      slug: String(row.slug),
      displayName: String(row.display_name),
      displayNameAm: String(row.display_name_am || row.display_name),
      headline: String(row.headline || ''),
      headlineAm: String(row.headline_am || row.headline || ''),
      bio: String(row.bio || ''),
      bioAm: String(row.bio_am || row.bio || ''),
      avatarUrl: String(row.avatar_url || ''),
      coverUrl: String(row.cover_url || ''),
      location: String(row.location || 'Addis Ababa'),
      languages: JSON.parse(String(row.languages_json || '["Amharic"]')),
      niches: JSON.parse(String(row.niches_json || '[]')),
      creatorType: (row.creator_type as CreatorProfile['creatorType']) || 'Micro',
      available: Number(row.available) === 1,
      featured: Number(row.featured) === 1,
      identityVerified: Number(row.identity_verified) === 1,
      socialVerified: Number(row.social_verified) === 1,
      audienceVerified: Number(row.audience_verified) === 1,
      agencyId: row.agency_id ? String(row.agency_id) : null,
      agencyName: row.agency_name ? String(row.agency_name) : null,
      profileViews: Number(row.profile_views || 0),
      portfolioViews: Number(row.portfolio_views || 0),
      savedCount: saved.cnt,
      planId: String(row.plan_id) as PlanTierId,
      promoRank: row.promo_rank !== null && row.promo_rank !== undefined ? Number(row.promo_rank) : null,
      totalLikesLabel: String(row.total_likes_label || ''),
      totalLikesCount: Number(row.total_likes_count || 0),
      likeRatio: String(row.like_ratio || ''),
      promoBadge: String(row.promo_badge || ''),
      whyRanked: String(row.why_ranked || ''),
      themeStyle: normalizeStorefrontThemeId(row.theme_style ? String(row.theme_style) : 'obsidian-minimal'),
      socialAccounts: socials.map(
        (s): SocialAccount => ({
          id: String(s.id),
          creatorId: String(s.creator_id),
          platform: String(s.platform) as SocialPlatform,
          handle: String(s.handle),
          profileUrl: String(s.profile_url || ''),
          followers: Number(s.followers || 0),
          avgViews: Number(s.avg_views || 0),
          engagementRate: Number(s.engagement_rate || 0),
          audienceLocation: String(s.audience_location || 'Addis Ababa'),
          audienceAgeRange: String(s.audience_age_range || '18-34'),
          trustStatus: String(s.trust_status || 'self_reported') as SocialAccount['trustStatus'],
        })
      ),
      packages: pkgs.map(
        (p): AdvertisingPackage => ({
          id: String(p.id),
          creatorId: String(p.creator_id),
          title: String(p.title),
          platform: String(p.platform) as SocialPlatform,
          deliverables: String(p.deliverables),
          turnaroundDays: Number(p.turnaround_days || 5),
          priceEtb: Number(p.price_etb || 0),
          active: Number(p.active) === 1,
        })
      ),
      portfolio: portfolio.map(
        (pt): PortfolioItem => ({
          id: String(pt.id),
          ownerId: String(pt.owner_id),
          ownerType: 'creator',
          title: String(pt.title),
          brandName: String(pt.brand_name || ''),
          platform: String(pt.platform) as SocialPlatform,
          summary: String(pt.summary || ''),
          mediaUrl: String(pt.media_url || ''),
          outcomeNotes: String(pt.outcome_notes || ''),
          createdAt: String(pt.created_at),
        })
      ),
      reviewCount: rev.cnt,
      avgRating: rev.avg_rating ? Number(rev.avg_rating.toFixed(1)) : null,
      isDemoShowcase: Number(row.is_demo_showcase) === 1,
      createdAt: String(row.created_at),
    };
  });
}

export function hydrateAgencies(): AgencyProfile[] {
  const rows = db
    .prepare(
      `SELECT ag.*, u.plan_id
       FROM agency_profiles ag
       JOIN users u ON u.id = ag.user_id
       ORDER BY ag.verified DESC, ag.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const authCountStmt = db.prepare(
    `SELECT COUNT(*) as cnt FROM agency_creator_authorizations WHERE agency_id = ? AND status = 'authorized'`
  );
  const teamCountStmt = db.prepare(
    `SELECT COUNT(*) as cnt FROM agency_team_members WHERE agency_id = ?`
  );

  return rows.map((r) => {
    const id = String(r.id);
    const authCount = (authCountStmt.get(id) as { cnt: number }).cnt;
    const teamCount = (teamCountStmt.get(id) as { cnt: number }).cnt;
    return {
      id,
      userId: String(r.user_id),
      slug: String(r.slug),
      name: String(r.name),
      nameAm: String(r.name_am || r.name),
      tagline: String(r.tagline || ''),
      description: String(r.description || ''),
      logoUrl: String(r.logo_url || ''),
      location: String(r.location || 'Addis Ababa'),
      specialties: JSON.parse(String(r.specialties_json || '[]')),
      yearsExperience: Number(r.years_experience || 1),
      verified: Number(r.verified) === 1,
      planId: String(r.plan_id) as PlanTierId,
      themeStyle: normalizeStorefrontThemeId(r.theme_style ? String(r.theme_style) : 'obsidian-minimal'),
      authorizedCreatorCount: authCount,
      teamMemberCount: teamCount + 1,
      createdAt: String(r.created_at),
    };
  });
}

export function hydrateCampaigns(whereSql = '', params: unknown[] = []): Campaign[] {
  const rows = db
    .prepare(
      `SELECT c.*, bp.company_name as brand_name, bp.verified as brand_verified,
              (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id) as app_count
       FROM campaigns c
       JOIN brand_profiles bp ON bp.id = c.brand_id
       ${whereSql}
       ORDER BY c.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    brandId: String(r.brand_id),
    brandName: String(r.brand_name),
    brandVerified: Number(r.brand_verified) === 1,
    title: String(r.title),
    description: String(r.description),
    objective: String(r.objective) as Campaign['objective'],
    targetAudience: String(r.target_audience),
    location: String(r.location),
    platforms: JSON.parse(String(r.platforms_json || '[]')),
    niches: JSON.parse(String(r.niches_json || '[]')),
    budgetMinEtb: Number(r.budget_min_etb || 0),
    budgetMaxEtb: Number(r.budget_max_etb || 0),
    deliverables: String(r.deliverables),
    timeline: String(r.timeline),
    deadline: String(r.deadline),
    requirements: String(r.requirements || ''),
    status: String(r.status) as Campaign['status'],
    applicationCount: Number(r.app_count || 0),
    createdAt: String(r.created_at),
  }));
}

export function hydrateApplications(whereSql = '', params: unknown[] = []): CampaignApplication[] {
  const rows = db
    .prepare(
      `SELECT ca.*, c.title as campaign_title, cp.display_name as creator_name, cp.slug as creator_slug, cp.avatar_url as creator_avatar
       FROM campaign_applications ca
       JOIN campaigns c ON c.id = ca.campaign_id
       JOIN creator_profiles cp ON cp.id = ca.creator_id
       ${whereSql}
       ORDER BY ca.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    campaignId: String(r.campaign_id),
    campaignTitle: String(r.campaign_title),
    creatorId: String(r.creator_id),
    creatorName: String(r.creator_name),
    creatorSlug: String(r.creator_slug),
    creatorAvatar: String(r.creator_avatar || ''),
    proposedPriceEtb: Number(r.proposed_price_etb || 0),
    pitch: String(r.pitch),
    portfolioUrl: String(r.portfolio_url || ''),
    status: String(r.status) as CampaignApplication['status'],
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function hydrateBookings(whereSql = '', params: unknown[] = []): Booking[] {
  const rows = db
    .prepare(
      `SELECT b.*, bp.company_name as brand_name, cp.display_name as creator_name
       FROM bookings b
       JOIN brand_profiles bp ON bp.id = b.brand_id
       JOIN creator_profiles cp ON cp.id = b.creator_id
       ${whereSql}
       ORDER BY b.updated_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    brandId: String(r.brand_id),
    brandName: String(r.brand_name),
    creatorId: String(r.creator_id),
    creatorName: String(r.creator_name),
    packageId: r.package_id ? String(r.package_id) : null,
    campaignId: r.campaign_id ? String(r.campaign_id) : null,
    title: String(r.title),
    deliverables: String(r.deliverables),
    agreedPriceEtb: Number(r.agreed_price_etb || 0),
    status: String(r.status) as Booking['status'],
    brandConfirmed: Number(r.brand_confirmed) === 1,
    creatorConfirmed: Number(r.creator_confirmed) === 1,
    submissionUrl: r.submission_url ? String(r.submission_url) : null,
    submissionNotes: r.submission_notes ? String(r.submission_notes) : null,
    revisionNotes: r.revision_notes ? String(r.revision_notes) : null,
    disputeReason: r.dispute_reason ? String(r.dispute_reason) : null,
    paymentResponsibilityNote: String(r.payment_responsibility_note || ''),
    historyJson: String(r.history_json || '[]'),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function hydrateReviews(whereSql = '', params: unknown[] = []): ReviewItem[] {
  const rows = db
    .prepare(
      `SELECT r.*, u.name as reviewer_name, u.role as reviewer_role, cp.display_name as creator_name
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_user_id
       JOIN creator_profiles cp ON cp.id = r.target_creator_id
       ${whereSql}
       ORDER BY r.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    bookingId: String(r.booking_id),
    reviewerUserId: String(r.reviewer_user_id),
    reviewerName: String(r.reviewer_name),
    reviewerRole: String(r.reviewer_role) as ReviewItem['reviewerRole'],
    targetCreatorId: String(r.target_creator_id),
    targetCreatorName: String(r.creator_name),
    professionalism: Number(r.professionalism),
    communication: Number(r.communication),
    contentQuality: Number(r.content_quality),
    timeliness: Number(r.timeliness),
    experience: Number(r.experience),
    overallRating: Number(r.overall_rating),
    comment: String(r.comment),
    verifiedCollaboration: Number(r.verified_collaboration) === 1,
    status: String(r.status) as ReviewItem['status'],
    createdAt: String(r.created_at),
  }));
}

export function createNotification(
  userId: string,
  category: string,
  title: string,
  body: string,
  link = ''
): void {
  db.prepare(
    `INSERT INTO notifications (id, user_id, category, title, body, link, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
  ).run(`ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, userId, category, title, body, link, new Date().toISOString());
}

export function writeAuditLog(
  actorUserId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {}
): void {
  db.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    actorUserId,
    action,
    entityType,
    entityId,
    JSON.stringify(details),
    new Date().toISOString()
  );
}

export function getBrandByUserId(userId: string): BrandProfile | null {
  const r = db
    .prepare(
      `SELECT bp.*, u.plan_id FROM brand_profiles bp JOIN users u ON u.id = bp.user_id WHERE bp.user_id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    userId: String(r.user_id),
    companyName: String(r.company_name),
    industry: String(r.industry || ''),
    location: String(r.location || 'Addis Ababa'),
    website: String(r.website || ''),
    socialLinks: String(r.social_links || ''),
    marketingGoals: String(r.marketing_goals || ''),
    verified: Number(r.verified) === 1,
    planId: String(r.plan_id) as PlanTierId,
    createdAt: String(r.created_at),
  };
}
