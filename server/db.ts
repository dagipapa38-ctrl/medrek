import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import path from 'node:path';
import { PLAN_CATALOG } from '../src/shared/plans';
import { LEGAL_DOCUMENT_SEEDS } from './legalSeeds';

const DB_PATH = path.resolve(process.cwd(), 'medrek.db');
export const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (derived.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derived, originalBuf);
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('creator', 'agency', 'brand', 'admin')),
      phone TEXT DEFAULT '',
      email_verified INTEGER NOT NULL DEFAULT 0,
      plan_id TEXT NOT NULL,
      subscription_active INTEGER NOT NULL DEFAULT 1,
      subscription_expires_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS creator_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      display_name_am TEXT NOT NULL DEFAULT '',
      headline TEXT NOT NULL DEFAULT '',
      headline_am TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      bio_am TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT 'Addis Ababa',
      languages_json TEXT NOT NULL DEFAULT '["Amharic","English"]',
      niches_json TEXT NOT NULL DEFAULT '[]',
      creator_type TEXT NOT NULL DEFAULT 'Micro',
      available INTEGER NOT NULL DEFAULT 1,
      featured INTEGER NOT NULL DEFAULT 0,
      identity_verified INTEGER NOT NULL DEFAULT 0,
      social_verified INTEGER NOT NULL DEFAULT 0,
      audience_verified INTEGER NOT NULL DEFAULT 0,
      agency_id TEXT,
      profile_views INTEGER NOT NULL DEFAULT 0,
      portfolio_views INTEGER NOT NULL DEFAULT 0,
      is_demo_showcase INTEGER NOT NULL DEFAULT 0,
      promo_rank INTEGER,
      total_likes_label TEXT NOT NULL DEFAULT '',
      total_likes_count INTEGER NOT NULL DEFAULT 0,
      like_ratio TEXT NOT NULL DEFAULT '',
      promo_badge TEXT NOT NULL DEFAULT '',
      why_ranked TEXT NOT NULL DEFAULT '',
      theme_style TEXT NOT NULL DEFAULT 'obsidian-minimal',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS social_accounts (
      id TEXT PRIMARY KEY,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      platform TEXT NOT NULL,
      handle TEXT NOT NULL,
      profile_url TEXT NOT NULL DEFAULT '',
      followers INTEGER NOT NULL DEFAULT 0,
      avg_views INTEGER NOT NULL DEFAULT 0,
      engagement_rate REAL NOT NULL DEFAULT 0,
      audience_location TEXT NOT NULL DEFAULT 'Addis Ababa',
      audience_age_range TEXT NOT NULL DEFAULT '18-34',
      trust_status TEXT NOT NULL DEFAULT 'self_reported' CHECK(trust_status IN ('self_reported', 'reviewed', 'verified'))
    );

    CREATE TABLE IF NOT EXISTS advertising_packages (
      id TEXT PRIMARY KEY,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      platform TEXT NOT NULL,
      deliverables TEXT NOT NULL,
      turnaround_days INTEGER NOT NULL DEFAULT 5,
      price_etb INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS portfolio_items (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      owner_type TEXT NOT NULL CHECK(owner_type IN ('creator', 'agency')),
      title TEXT NOT NULL,
      brand_name TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      media_url TEXT NOT NULL DEFAULT '',
      outcome_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agency_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      name_am TEXT NOT NULL DEFAULT '',
      tagline TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      logo_url TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT 'Addis Ababa',
      specialties_json TEXT NOT NULL DEFAULT '[]',
      years_experience INTEGER NOT NULL DEFAULT 1,
      verified INTEGER NOT NULL DEFAULT 0,
      theme_style TEXT NOT NULL DEFAULT 'obsidian-minimal',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agency_creator_authorizations (
      id TEXT PRIMARY KEY,
      agency_id TEXT NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK(status IN ('pending', 'authorized', 'revoked')),
      commission_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(agency_id, creator_id)
    );

    CREATE TABLE IF NOT EXISTS agency_team_members (
      id TEXT PRIMARY KEY,
      agency_id TEXT NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      role_title TEXT NOT NULL DEFAULT 'Talent Manager',
      permissions_json TEXT NOT NULL DEFAULT '["view","manage_campaigns"]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS brand_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      company_name TEXT NOT NULL,
      industry TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT 'Addis Ababa',
      website TEXT NOT NULL DEFAULT '',
      social_links TEXT NOT NULL DEFAULT '',
      marketing_goals TEXT NOT NULL DEFAULT '',
      verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_creators (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE(user_id, creator_id)
    );

    CREATE TABLE IF NOT EXISTS saved_searches (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      filters_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL REFERENCES brand_profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      objective TEXT NOT NULL,
      target_audience TEXT NOT NULL,
      location TEXT NOT NULL,
      platforms_json TEXT NOT NULL,
      niches_json TEXT NOT NULL,
      budget_min_etb INTEGER NOT NULL,
      budget_max_etb INTEGER NOT NULL,
      deliverables TEXT NOT NULL,
      timeline TEXT NOT NULL,
      deadline TEXT NOT NULL,
      requirements TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Paused', 'Closed', 'Completed')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS campaign_applications (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      proposed_price_etb INTEGER NOT NULL,
      pitch TEXT NOT NULL,
      portfolio_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Submitted' CHECK(status IN (
        'Submitted', 'Under Review', 'Shortlisted', 'Offer Sent', 'Accepted', 'Rejected', 'Withdrawn', 'Completed'
      )),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(campaign_id, creator_id)
    );

    CREATE TABLE IF NOT EXISTS campaign_invitations (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      brand_id TEXT NOT NULL REFERENCES brand_profiles(id) ON DELETE CASCADE,
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Sent' CHECK(status IN ('Sent', 'Accepted', 'Declined')),
      created_at TEXT NOT NULL,
      UNIQUE(campaign_id, creator_id)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      brand_id TEXT NOT NULL REFERENCES brand_profiles(id) ON DELETE CASCADE,
      creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      package_id TEXT,
      campaign_id TEXT,
      title TEXT NOT NULL,
      deliverables TEXT NOT NULL,
      agreed_price_etb INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Requested',
      brand_confirmed INTEGER NOT NULL DEFAULT 0,
      creator_confirmed INTEGER NOT NULL DEFAULT 0,
      submission_url TEXT,
      submission_notes TEXT,
      revision_notes TEXT,
      dispute_reason TEXT,
      payment_responsibility_note TEXT NOT NULL DEFAULT 'Direct brand-to-creator/agency settlement as agreed between contracting parties. Medrek does not hold escrow.',
      history_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscription_plans_config (
      plan_id TEXT PRIMARY KEY,
      price_etb INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscription_payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id TEXT NOT NULL,
      amount_etb INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      transaction_reference TEXT NOT NULL UNIQUE,
      evidence_note TEXT NOT NULL DEFAULT '',
      evidence_data_url TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      admin_notes TEXT,
      reviewed_by TEXT,
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS verification_requests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      verification_type TEXT NOT NULL CHECK(verification_type IN ('identity', 'social_account', 'audience_stats', 'agency', 'brand')),
      target_label TEXT NOT NULL,
      evidence_summary TEXT NOT NULL,
      evidence_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      review_notes TEXT,
      reviewed_by TEXT,
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
      reviewer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_creator_id TEXT NOT NULL REFERENCES creator_profiles(id) ON DELETE CASCADE,
      professionalism INTEGER NOT NULL,
      communication INTEGER NOT NULL,
      content_quality INTEGER NOT NULL,
      timeliness INTEGER NOT NULL,
      experience INTEGER NOT NULL,
      overall_rating REAL NOT NULL,
      comment TEXT NOT NULL,
      verified_collaboration INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'flagged', 'hidden')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      sender_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      read_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS legal_documents (
      slug TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_am TEXT NOT NULL,
      content_en TEXT NOT NULL,
      content_am TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      prompt_preview TEXT NOT NULL,
      model_name TEXT NOT NULL,
      status TEXT NOT NULL,
      latency_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      email_alerts INTEGER NOT NULL DEFAULT 1,
      campaign_alerts INTEGER NOT NULL DEFAULT 1,
      booking_alerts INTEGER NOT NULL DEFAULT 1,
      marketing_tips INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_creator_slug ON creator_profiles(slug);
    CREATE INDEX IF NOT EXISTS idx_social_creator ON social_accounts(creator_id);
    CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
    CREATE INDEX IF NOT EXISTS idx_payments_user ON subscription_payments(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
  `);

  // Safe additive column migrations for existing databases
  const creatorCols = (db.prepare(`PRAGMA table_info(creator_profiles)`).all() as Array<{ name: string }>).map((c) => c.name);
  const addCreatorCol = (name: string, def: string) => {
    if (!creatorCols.includes(name)) {
      db.exec(`ALTER TABLE creator_profiles ADD COLUMN ${name} ${def}`);
    }
  };
  addCreatorCol('promo_rank', 'INTEGER');
  addCreatorCol('total_likes_label', "TEXT NOT NULL DEFAULT ''");
  addCreatorCol('total_likes_count', 'INTEGER NOT NULL DEFAULT 0');
  addCreatorCol('like_ratio', "TEXT NOT NULL DEFAULT ''");
  addCreatorCol('promo_badge', "TEXT NOT NULL DEFAULT ''");
  addCreatorCol('why_ranked', "TEXT NOT NULL DEFAULT ''");

  const agencyCols = (db.prepare(`PRAGMA table_info(agency_profiles)`).all() as Array<{ name: string }>).map((c) => c.name);
  if (!agencyCols.includes('theme_style')) {
    db.exec(`ALTER TABLE agency_profiles ADD COLUMN theme_style TEXT NOT NULL DEFAULT 'obsidian-minimal'`);
  }

  const userCols = (db.prepare(`PRAGMA table_info(users)`).all() as Array<{ name: string }>).map((c) => c.name);
  if (!userCols.includes('is_suspended')) {
    db.exec(`ALTER TABLE users ADD COLUMN is_suspended INTEGER NOT NULL DEFAULT 0`);
  }

  const inquiryCols = (db.prepare(`PRAGMA table_info(contact_inquiries)`).all() as Array<{ name: string }>).map((c) => c.name);
  if (!inquiryCols.includes('status')) {
    db.exec(`ALTER TABLE contact_inquiries ADD COLUMN status TEXT NOT NULL DEFAULT 'open'`);
  }

  seedInitialData();
}

function seedInitialData(): void {
  const now = new Date().toISOString();

  // 1. Seed editable subscription plan prices
  const insertPlan = db.prepare(`
    INSERT OR IGNORE INTO subscription_plans_config (plan_id, price_etb, updated_at)
    VALUES (?, ?, ?)
  `);
  for (const plan of Object.values(PLAN_CATALOG)) {
    insertPlan.run(plan.id, plan.priceEtb, now);
  }

  // 2. Seed all 19 bilingual legal documents
  const insertLegal = db.prepare(`
    INSERT OR IGNORE INTO legal_documents (slug, title_en, title_am, content_en, content_am, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const doc of LEGAL_DOCUMENT_SEEDS) {
    insertLegal.run(doc.slug, doc.titleEn, doc.titleAm, doc.contentEn, doc.contentAm, now);
  }

  // 3. Seed site settings (payment instructions, niches, AI config)
  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO site_settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
  `);
  insertSetting.run(
    'payment_instructions',
    JSON.stringify({
      telebirrNumber: '+251 911 000 100 (Medrek Digital PLC)',
      cbeBirrAccount: '1000492018472 — Commercial Bank of Ethiopia (Medrek Digital PLC)',
      noteEn: 'After transferring your monthly subscription fee in ETB, submit the exact transaction reference below. Subscriptions activate only after administrator verification.',
      noteAm: 'ወርሃዊ የደንበኝነት ምዝገባ ክፍያዎን በኢትዮጵያ ብር ከፈጸሙ በኋላ ትክክለኛውን የግብይት ማጣቀሻ ቁጥር ያስገቡ። የደንበኝነት ምዝገባ የሚነቃው በአስተዳዳሪ ከተረጋገጠ በኋላ ነው።',
    }),
    now
  );
  insertSetting.run(
    'niches',
    JSON.stringify([
      'Fashion', 'Beauty', 'Lifestyle', 'Food', 'Travel', 'Technology',
      'Education', 'Entertainment', 'Comedy', 'Gaming', 'Sports',
      'Business', 'Entrepreneurship', 'Music', 'Automotive', 'Fitness',
      'Product Reviews', 'UGC',
    ]),
    now
  );
  insertSetting.run(
    'ai_config',
    JSON.stringify({
      enabled: true,
      maxRequestsPerHourPerUser: 20,
      prioritizeRelevanceOverPlan: true,
    }),
    now
  );

  // Always ensure showcase portfolio items exist idempotently (even on pre-seeded DBs)
  seedShowcasePortfolios(now);

  // 4. Seed initial showcase data ONLY if Promo Rank creators haven't been seeded yet
  const hasPromoSeed = db.prepare(`SELECT COUNT(*) as cnt FROM creator_profiles WHERE id = 'cr_adonay'`).get() as { cnt: number };
  if (hasPromoSeed.cnt > 0) return;

  // Clean out legacy showcase placeholders if migrating an older DB
  const existingCreators = db.prepare(`SELECT COUNT(*) as cnt FROM creator_profiles`).get() as { cnt: number };
  if (existingCreators.cnt > 0) {
    db.exec(`
      DELETE FROM agency_creator_authorizations WHERE agency_id = 'ag_addis';
      DELETE FROM social_accounts WHERE creator_id LIKE 'cr_%';
      DELETE FROM advertising_packages WHERE creator_id LIKE 'cr_%';
      DELETE FROM creator_profiles WHERE is_demo_showcase = 1;
      DELETE FROM users WHERE email LIKE '%.showcase@medrek.et' AND role = 'creator';
    `);
  }

  // Demo non-admin showcase accounts (never used with hardcoded login passwords; accessed via /api/auth/demo-session in preview or normal registration)
  const demoSecretSeed = crypto.randomBytes(32).toString('hex');
  const demoHash = hashPassword(demoSecretSeed);

  const showcaseCreators = [
    {
      userId: 'usr_creator_adonay',
      creatorId: 'cr_adonay',
      email: 'adonay.showcase@medrek.et',
      slug: 'adonay',
      displayName: 'Adonay (አዶናይ)',
      displayNameAm: 'አዶናይ (Adonay)',
      headline: '#1 Overall Reach & Volume · 3x TikTok Creative Award Winner',
      headlineAm: 'ቁጥር 1 አጠቃላይ ተደራሽነት እና ተወዳጅነት · 3x የTikTok ሽልማት አሸናፊ',
      bio: 'Ethiopia’s #1 creator for nationwide launch scale with 552.1M total likes (84.9x like-to-follower ratio) and triple TikTok Creative Awards.',
      bioAm: 'በኢትዮጵያ ከፍተኛ የTikTok ተደራሽነት እና 552.1M ጠቅላላ ላይክ ያለው የይዘት ፈጣሪ።',
      avatarUrl: '/assets/aistudio/image_d6ed8f9c.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Entertainment', 'Lifestyle', 'Comedy'],
      creatorType: 'Macro',
      planId: 'creator_elite',
      featured: 1,
      promoRank: 1,
      totalLikesLabel: '552.1M',
      totalLikesCount: 552100000,
      likeRatio: '84.9x ratio',
      promoBadge: '#1 Overall Reach & Volume',
      whyRanked: 'Highest total likes in Ethiopia (84.9x ratio); guarantees maximum nationwide eyeballs on your launch.',
      themeStyle: 'quantum-liquid',
      socials: [
        { platform: 'TikTok', handle: '@adonaymada', followers: 6500000, avgViews: 1850000, er: 11.4, loc: 'Ethiopia & Diaspora', age: '18-32', trust: 'verified' },
        { platform: 'Instagram', handle: '@adonaymada', followers: 480000, avgViews: 145000, er: 6.8, loc: 'Addis Ababa', age: '18-34', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Nationwide Hero Launch TikTok Integration', platform: 'TikTok', deliverables: '1x flagship 60s TikTok production + pinned launch comment + Story tag', days: 5, price: 48000 },
        { title: 'Multi-Platform Brand Ambassador Wave', platform: 'Instagram', deliverables: '1x TikTok launch reel + 1x Instagram Reel + 3 Stories', days: 7, price: 65000 },
      ],
    },
    {
      userId: 'usr_creator_yasino',
      creatorId: 'cr_yasino',
      email: 'yasino.showcase@medrek.et',
      slug: 'comedian-yasino',
      displayName: 'Comedian Yasino',
      displayNameAm: 'ኮሜዲያን ያሲኖ',
      headline: '#1 Hottest Commercial Converter · 2026 TikTok Creator of the Year',
      headlineAm: 'ቁጥር 1 የንግድ ማስታወቂያ ፈጣሪ · የ2026 የTikTok ምርጥ ፈጣሪ',
      bio: '2026 TikTok Creator of the Year known for high-converting commercial comedy skits routinely pulling 600K–16M views on paid business promos.',
      bioAm: 'ከ600ሺ እስከ 16 ሚሊዮን እይታዎችን የሚያመጡ የንግድ ኮሜዲ ማስታወቂያዎችን የሚሰራ።',
      avatarUrl: '/assets/aistudio/image_b1469b38.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Comedy', 'Entertainment', 'Product Reviews'],
      creatorType: 'Macro',
      planId: 'creator_elite',
      featured: 1,
      promoRank: 2,
      totalLikesLabel: '55.7M',
      totalLikesCount: 55700000,
      likeRatio: '18.0x ratio',
      promoBadge: '#1 Hottest Commercial Converter',
      whyRanked: '2026 TikTok Creator of the Year; routinely pulls 600K–16M views on paid business promos.',
      themeStyle: 'crimson-spotlight',
      socials: [
        { platform: 'TikTok', handle: '@comedianyasino', followers: 3100000, avgViews: 1200000, er: 9.2, loc: 'Addis Ababa & Regional Cities', age: '18-35', trust: 'verified' },
        { platform: 'Instagram', handle: '@comedianyasino', followers: 210000, avgViews: 78000, er: 5.9, loc: 'Addis Ababa', age: '18-35', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Viral Commercial Comedy Skit', platform: 'TikTok', deliverables: 'Custom scripted comedy promo video (600K–16M organic reach potential)', days: 5, price: 36000 },
        { title: 'Store Opening & Product Launch Sketch', platform: 'TikTok', deliverables: 'On-location Addis shoot + custom script + Story cross-post', days: 6, price: 45000 },
      ],
    },
    {
      userId: 'usr_creator_yuti',
      creatorId: 'cr_yuti',
      email: 'yuti.showcase@medrek.et',
      slug: 'yuti-nass',
      displayName: 'Yuti Nass',
      displayNameAm: 'ዩቲ ናስ',
      headline: '#1 Corporate Brand Magnet · Fashion, Lifestyle & Tier-1 Sponsors',
      headlineAm: 'ቁጥር 1 የታላላቅ ብራንዶች ምርጫ · ፋሽን እና አኗኗር ዘይቤ',
      bio: 'Trusted Ethiopian lifestyle & fashion creator with proven campaigns for Coca-Cola, Sprite, and TeleTV—bridging major enterprises and youth.',
      bioAm: 'ከኮካ-ኮላ፣ ስፕራይት እና ቴሌቲቪ ጋር በተሳካ ሁኔታ የሰራች ታዋቂ የፋሽን እና አኗኗር ፈጣሪ።',
      avatarUrl: '/assets/aistudio/image_fa2a8cf2.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Fashion', 'Beauty', 'Lifestyle'],
      creatorType: 'Macro',
      planId: 'creator_pro',
      featured: 1,
      promoRank: 3,
      totalLikesLabel: '65.5M',
      totalLikesCount: 65500000,
      likeRatio: '21.1x ratio',
      promoBadge: '#1 Corporate Brand Magnet',
      whyRanked: 'Proven track record with top-tier sponsors (Coca-Cola, Sprite, TeleTV); attracts both big brands and youth creators to Medrek.',
      themeStyle: 'abyssinia-gold',
      socials: [
        { platform: 'TikTok', handle: '@yuti_nass', followers: 3100000, avgViews: 520000, er: 8.6, loc: 'Addis Ababa & Diaspora', age: '18-32', trust: 'verified' },
        { platform: 'Instagram', handle: '@yuti_nass', followers: 340000, avgViews: 92000, er: 6.4, loc: 'Addis Ababa', age: '18-34', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Corporate Brand Ambassador Spotlight', platform: 'TikTok', deliverables: '1x polished lifestyle integration + 3 IG Stories + brand usage rights', days: 5, price: 32000 },
        { title: 'Fashion & FMCG Lookbook Reel', platform: 'Instagram', deliverables: '1x high-aesthetic Reel + carousel frames', days: 4, price: 24000 },
      ],
    },
    {
      userId: 'usr_creator_abinet',
      creatorId: 'cr_abinet',
      email: 'abinet.showcase@medrek.et',
      slug: 'master-abinet-kebede',
      displayName: 'Master Abinet Kebede',
      displayNameAm: 'ማስተር አቢነት ከበደ',
      headline: '#1 High-Production Skit Integrator · Native Brand Punchlines',
      headlineAm: 'ቁጥር 1 የጥራት ስኪት ፈጣሪ · ተፈጥሯዊ የብራንድ ውህደት',
      bio: '6.0M-follower master storyteller integrating brands naturally as the punchline of cinematic Ethiopian skits so viewers watch until the last second.',
      bioAm: 'ብራንዶችን በተፈጥሯዊ የኮሜዲ ታሪክ ውስጥ በማዋሃድ ከ6 ሚሊዮን በላይ ተከታዮችን የሚያዝናና።',
      avatarUrl: '/assets/aistudio/image_060d77e3.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Comedy', 'Entertainment', 'Food'],
      creatorType: 'Macro',
      planId: 'creator_elite',
      featured: 1,
      promoRank: 4,
      totalLikesLabel: '130M+',
      totalLikesCount: 130000000,
      likeRatio: '21.7x ratio',
      promoBadge: '#1 High-Production Skit Integrator',
      whyRanked: 'Masters native storytelling where the sponsored brand becomes the punchline, preventing viewers from skipping the ad.',
      themeStyle: 'crimson-spotlight',
      socials: [
        { platform: 'TikTok', handle: '@masterabinetkebede', followers: 6000000, avgViews: 980000, er: 8.9, loc: 'Ethiopia Nationwide', age: '18-38', trust: 'verified' },
        { platform: 'YouTube', handle: '@masterabinetkebede', followers: 390000, avgViews: 120000, er: 6.1, loc: 'Ethiopia & Diaspora', age: '20-40', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Native Punchline Brand Skit', platform: 'TikTok', deliverables: 'Full narrative production where your product drives the story climax', days: 7, price: 42000 },
      ],
    },
    {
      userId: 'usr_creator_kmoney',
      creatorId: 'cr_kmoney',
      email: 'kmoney.showcase@medrek.et',
      slug: 'k-money',
      displayName: 'K Money',
      displayNameAm: 'ኬ ማኒ',
      headline: '#1 Best ROI & Engagement Efficiency (97.2x Ratio) · Street Interviews',
      headlineAm: 'ቁጥር 1 ምርጥ ROI እና ተሳትፎ (97.2x ሬሾ) · የጎዳና ላይ ቃለ-መጠይቅ',
      bio: 'Addis Ababa street-interview & commercial partner (Ethio Telecom) delivering 500K–1.4M organic views with an unmatched 97.2x like-to-follower ratio.',
      bioAm: 'በአዲስ አበባ የጎዳና ላይ ቃለ-መጠይቆች ከ500ሺ እስከ 1.4 ሚሊዮን እይታዎችን የሚያመጣ የንግድ አጋር።',
      avatarUrl: '/assets/aistudio/image_27550dd4.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Entertainment', 'Business', 'Product Reviews'],
      creatorType: 'Mid-Tier',
      planId: 'creator_starter',
      featured: 1,
      promoRank: 5,
      totalLikesLabel: '44.0M',
      totalLikesCount: 44000000,
      likeRatio: '97.2x ratio',
      promoBadge: '#1 Best ROI & 97.2x Efficiency',
      whyRanked: 'Street interviews routinely hit 500K–1.4M views; experienced commercial partner (Ethio Telecom) at a fraction of mega-celebrity rates.',
      themeStyle: 'addis-aurora',
      socials: [
        { platform: 'TikTok', handle: '@kmoneyinethiopia', followers: 452500, avgViews: 680000, er: 12.8, loc: 'Addis Ababa', age: '18-30', trust: 'verified' },
        { platform: 'Instagram', handle: '@kmoneyinethiopia', followers: 98000, avgViews: 44000, er: 7.5, loc: 'Addis Ababa', age: '18-32', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Addis Street Challenge & Brand Integration', platform: 'TikTok', deliverables: 'On-street Bole/Piassa audience activation + 1x viral TikTok edit', days: 4, price: 14500 },
        { title: 'High-ROI Product Mention & Demo', platform: 'TikTok', deliverables: '1x fast-paced TikTok promo + pinned link + IG Story', days: 3, price: 9800 },
      ],
    },
    {
      userId: 'usr_creator_musse',
      creatorId: 'cr_musse',
      email: 'musse.showcase@medrek.et',
      slug: 'musse-solomon',
      displayName: 'Musse Solomon (ሙሴ ሰለሞን)',
      displayNameAm: 'ሙሴ ሰለሞን',
      headline: '#1 Trust & Platform Explainer · Award-Winning Storyteller (49x Ratio)',
      headlineAm: 'ቁጥር 1 ታማኝነት እና የብራንድ አብራሪ · ተሸላሚ ተራኪ',
      bio: 'Award-winning Ethiopian storyteller (102.9M total likes, 49x ratio) ideal for explaining digital platforms, fintech, and services to Ethiopian business owners.',
      bioAm: 'ተሸላሚ የታሪክ ተራኪ እና ለኢትዮጵያ ንግዶች መድረኮችንና አገልግሎቶችን በግልጽ የሚያብራራ።',
      avatarUrl: '/assets/aistudio/image_5e440a11.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Business', 'Education', 'Entrepreneurship'],
      creatorType: 'Macro',
      planId: 'creator_pro',
      featured: 1,
      promoRank: 6,
      totalLikesLabel: '102.9M',
      totalLikesCount: 102900000,
      likeRatio: '49x ratio',
      promoBadge: '#1 Trust & Platform Explainer',
      whyRanked: 'Award-winning storyteller (49x ratio); best choice to clearly demonstrate how Medrek works for Ethiopian business owners.',
      themeStyle: 'habesha-emerald',
      socials: [
        { platform: 'TikTok', handle: '@mussesolomonsisay', followers: 2100000, avgViews: 590000, er: 9.4, loc: 'Addis Ababa & Ethiopia', age: '22-42', trust: 'verified' },
        { platform: 'YouTube', handle: '@mussesolomonsisay', followers: 245000, avgViews: 85000, er: 6.2, loc: 'Addis Ababa & Diaspora', age: '24-45', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Executive Platform Explainer & Walkthrough', platform: 'TikTok', deliverables: '90s high-trust narrative explainer in Amharic + clear CTA', days: 5, price: 24000 },
      ],
    },
    {
      userId: 'usr_creator_jondaniel',
      creatorId: 'cr_jondaniel',
      email: 'jondaniel.showcase@medrek.et',
      slug: 'jon-daniel',
      displayName: 'Jon Daniel (ጆን ዳንኤል)',
      displayNameAm: 'ጆን ዳንኤል',
      headline: '#1 B2B & Corporate Credibility · Real Estate & Tech Ambassador',
      headlineAm: 'ቁጥር 1 B2B እና የኮርፖሬት ታማኝነት · የሪል እስቴት እና ቴክ አምባሳደር',
      bio: '4.3M-follower established corporate brand ambassador across Ethiopian real estate, automotive, and technology launches.',
      bioAm: '4.3 ሚሊዮን ተከታዮች ያሉት የሪል እስቴት እና የቴክኖሎጂ ኩባንያዎች ብራንድ አምባሳደር።',
      avatarUrl: '/assets/aistudio/image_d051ba74.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Business', 'Technology', 'Lifestyle'],
      creatorType: 'Macro',
      planId: 'creator_pro',
      featured: 1,
      promoRank: 7,
      totalLikesLabel: '88.7M',
      totalLikesCount: 88700000,
      likeRatio: '20.6x ratio',
      promoBadge: '#1 B2B & Corporate Credibility',
      whyRanked: 'Established brand ambassador for real estate and tech companies; appeals directly to high-budget advertisers.',
      themeStyle: 'habesha-emerald',
      socials: [
        { platform: 'TikTok', handle: '@jon_daniel', followers: 4300000, avgViews: 640000, er: 7.9, loc: 'Addis Ababa & Diaspora', age: '22-40', trust: 'verified' },
        { platform: 'Instagram', handle: '@jon_daniel', followers: 290000, avgViews: 84000, er: 5.5, loc: 'Addis Ababa', age: '22-40', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Real Estate / Tech Executive Showcase', platform: 'TikTok', deliverables: 'On-site corporate walkthrough + professional narration + IG cross-post', days: 6, price: 34000 },
      ],
    },
    {
      userId: 'usr_creator_lijdawud',
      creatorId: 'cr_lijdawud',
      email: 'lijdawud.showcase@medrek.et',
      slug: 'lij-dawud',
      displayName: 'Lij Dawud (ልጅ ዳውድ)',
      displayNameAm: 'ልጅ ዳውድ',
      headline: '#1 High-Energy Viral Catalyst · 116.3M Likes (61.2x Ratio)',
      headlineAm: 'ቁጥር 1 ፈጣን ቫይራል ዘመቻ መሪ · 116.3M ላይክ (61.2x ሬሾ)',
      bio: 'High-energy viral creator outperforming larger accounts with 116.3M total likes (61.2x ratio), built for hashtag launches and creator challenges.',
      bioAm: 'በ116.3 ሚሊዮን ላይክ እና ከፍተኛ ጉልበት የቫይራል ሃሽታግ ዘመቻዎችን የሚመራ።',
      avatarUrl: '/assets/aistudio/image_9b8a147a.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Music', 'Entertainment', 'Food'],
      creatorType: 'Macro',
      planId: 'creator_elite',
      featured: 1,
      promoRank: 8,
      totalLikesLabel: '116.3M',
      totalLikesCount: 116300000,
      likeRatio: '61.2x ratio',
      promoBadge: '#1 High-Energy Viral Catalyst',
      whyRanked: 'Outperforms much larger accounts in total likes (61.2x ratio); ideal for launching viral hashtags or creator signup challenges.',
      themeStyle: 'crimson-spotlight',
      socials: [
        { platform: 'TikTok', handle: '@lij.dawud', followers: 1900000, avgViews: 720000, er: 10.6, loc: 'Addis Ababa & Nationwide', age: '16-29', trust: 'verified' },
        { platform: 'Instagram', handle: '@lij.dawud', followers: 165000, avgViews: 58000, er: 6.7, loc: 'Addis Ababa', age: '18-30', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Viral Hashtag & Challenge Kickoff', platform: 'TikTok', deliverables: 'High-energy sound/challenge launch video + duet callout', days: 4, price: 22000 },
      ],
    },
    {
      userId: 'usr_creator_bertemios',
      creatorId: 'cr_bertemios',
      email: 'bertemios.showcase@medrek.et',
      slug: 'bertemios',
      displayName: 'Bertemios (በርጠሚዎስ)',
      displayNameAm: 'በርጠሚዎስ',
      headline: '#1 Broad Everyday Appeal · 3.7M Followers & 111.1M Likes',
      headlineAm: 'ቁጥር 1 የዕለት ተዕለት ኮሜዲ ተደራሽነት · 3.7M ተከታዮች',
      bio: 'Relatable Ethiopian comedy and everyday storytelling hitting consistent 2M+ view viral spikes across households and youth.',
      bioAm: 'በመላው ኢትዮጵያ ለዕለት ተዕለት ተመልካቾች የሚደርስ እና ከ2 ሚሊዮን በላይ እይታ የሚያመጣ።',
      avatarUrl: '/assets/aistudio/image_eb794e56.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Comedy', 'Lifestyle', 'UGC'],
      creatorType: 'Macro',
      planId: 'creator_pro',
      featured: 1,
      promoRank: 9,
      totalLikesLabel: '111.1M',
      totalLikesCount: 111100000,
      likeRatio: '30.0x ratio',
      promoBadge: '#1 Broad Everyday Appeal',
      whyRanked: 'Relatable comedy with massive viral spikes (2M+ views) that reaches everyday consumers across Ethiopia.',
      themeStyle: 'abyssinia-gold',
      socials: [
        { platform: 'TikTok', handle: '@bertemios', followers: 3700000, avgViews: 810000, er: 8.8, loc: 'Ethiopia Nationwide', age: '18-36', trust: 'verified' },
        { platform: 'Instagram', handle: '@bertemios', followers: 220000, avgViews: 65000, er: 5.4, loc: 'Addis Ababa', age: '18-34', trust: 'reviewed' },
      ],
      packages: [
        { title: 'Mass-Consumer Comedy Integration', platform: 'TikTok', deliverables: 'Relatable household/consumer skit with product placement', days: 5, price: 29000 },
      ],
    },
    {
      userId: 'usr_creator_abenisworld',
      creatorId: 'cr_abenisworld',
      email: 'abenisworld.showcase@medrek.et',
      slug: 'abenisworld',
      displayName: 'Abenisworld',
      displayNameAm: 'አበኒስዎርልድ',
      headline: '#1 Budget-Friendly Volume · 1.1M Reach & Fashion Reveal Viral Hits',
      headlineAm: 'ቁጥር 1 ተመጣጣኝ ዋጋ እና 1.1M ተደራሽነት · ፋሽን እና መዝናኛ',
      bio: 'Solid 1.1M+ TikTok reach and 37.4M total likes—ideal for secondary wave amplification, fashion lookbooks, and high-frequency brand pushes.',
      bioAm: '1.1 ሚሊዮን ተከታዮች እና 37.4 ሚሊዮን ላይክ ያለው፤ ለሁለተኛ ዙር የብራንድ ማስታወቂያ ተመራጭ።',
      avatarUrl: '/assets/aistudio/image_665d0e90.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Fashion', 'Entertainment', 'Lifestyle'],
      creatorType: 'Mid-Tier',
      planId: 'creator_starter',
      featured: 1,
      promoRank: 11,
      totalLikesLabel: '37.4M',
      totalLikesCount: 37400000,
      likeRatio: '34.0x ratio',
      promoBadge: '#1 Budget-Friendly Volume',
      whyRanked: 'Solid 1M+ reach for secondary wave promotions and supporting campaigns.',
      themeStyle: 'addis-aurora',
      socials: [
        { platform: 'TikTok', handle: '@abenisworld', followers: 1100000, avgViews: 320000, er: 8.1, loc: 'Addis Ababa', age: '18-30', trust: 'reviewed' },
        { platform: 'Instagram', handle: '@abenisworld', followers: 115000, avgViews: 36000, er: 5.2, loc: 'Addis Ababa', age: '18-30', trust: 'self_reported' },
      ],
      packages: [
        { title: 'Secondary Wave Amplifier Video', platform: 'TikTok', deliverables: '1x styled TikTok reveal/promo + 2 Story frames', days: 4, price: 8500 },
      ],
    },
    {
      userId: 'usr_creator_berekhet',
      creatorId: 'cr_berekhet',
      email: 'berekhet.showcase@medrek.et',
      slug: 'berekhet-alemu',
      displayName: 'Berekhet Alemu',
      displayNameAm: 'በረከት አለሙ',
      headline: 'Tech Reviews, Smartphones & Digital Apps in Amharic',
      headlineAm: 'የቴክኖሎጂ እና የሞባይል መተግበሪያ ገምጋሚ',
      bio: 'Honest hands-on technology reviews, app walkthroughs, and digital product demos tailored for Ethiopian consumers.',
      bioAm: 'የቴክኖሎጂ ምርቶችን እና መተግበሪያዎችን በአማርኛ የሚገመግም።',
      avatarUrl: '/assets/aistudio/image_f61bc5d9.png',
      location: 'Addis Ababa',
      languages: ['Amharic', 'English'],
      niches: ['Technology', 'Product Reviews', 'Gaming'],
      creatorType: 'Micro',
      planId: 'creator_free',
      featured: 0,
      promoRank: null,
      totalLikesLabel: '1.4M',
      totalLikesCount: 1400000,
      likeRatio: '17.9x ratio',
      promoBadge: 'Tech & App Demo Specialist',
      whyRanked: 'Hands-on Amharic software & smartphone reviewer for targeted tech conversions.',
      themeStyle: 'obsidian-minimal',
      socials: [
        { platform: 'TikTok', handle: '@berekhet.tech', followers: 78000, avgViews: 31000, er: 7.2, loc: 'Addis Ababa', age: '16-28', trust: 'reviewed' },
        { platform: 'YouTube', handle: '@berekhettech', followers: 64000, avgViews: 22000, er: 6.1, loc: 'Addis Ababa', age: '18-32', trust: 'self_reported' },
      ],
      packages: [
        { title: 'App Walkthrough & Honest Review', platform: 'TikTok', deliverables: '1x 45s TikTok demo + feature breakdown', days: 4, price: 6500 },
      ],
    },
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, email, password_hash, name, role, phone, email_verified, plan_id, subscription_active, subscription_expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCreator = db.prepare(`
    INSERT INTO creator_profiles (
      id, user_id, slug, display_name, display_name_am, headline, headline_am, bio, bio_am, avatar_url,
      location, languages_json, niches_json, creator_type, available, featured, identity_verified,
      social_verified, audience_verified, profile_views, portfolio_views, is_demo_showcase,
      promo_rank, total_likes_label, total_likes_count, like_ratio, promo_badge, why_ranked, theme_style, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 0, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSocial = db.prepare(`
    INSERT INTO social_accounts (id, creator_id, platform, handle, profile_url, followers, avg_views, engagement_rate, audience_location, audience_age_range, trust_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertPackage = db.prepare(`
    INSERT INTO advertising_packages (id, creator_id, title, platform, deliverables, turnaround_days, price_etb, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const expDate = new Date(Date.now() + 30 * 86400_000).toISOString();

  for (const c of showcaseCreators) {
    insertUser.run(c.userId, c.email, demoHash, c.displayName, 'creator', '+251911000000', 1, c.planId, 1, expDate, now);
    insertCreator.run(
      c.creatorId,
      c.userId,
      c.slug,
      c.displayName,
      c.displayNameAm,
      c.headline,
      c.headlineAm,
      c.bio,
      c.bioAm,
      c.avatarUrl,
      c.location,
      JSON.stringify(c.languages),
      JSON.stringify(c.niches),
      c.creatorType,
      c.featured,
      c.promoRank !== null && c.promoRank <= 7 ? 1 : 0,
      c.promoRank !== null ? 1 : 0,
      c.promoRank ? 420 - c.promoRank * 25 : 140,
      c.promoRank ? 160 - c.promoRank * 10 : 50,
      c.promoRank,
      c.totalLikesLabel,
      c.totalLikesCount,
      c.likeRatio,
      c.promoBadge,
      c.whyRanked,
      c.themeStyle,
      now
    );
    c.socials.forEach((s, idx) => {
      insertSocial.run(
        `sa_${c.creatorId}_${idx}`,
        c.creatorId,
        s.platform,
        s.handle,
        `https://${s.platform.toLowerCase()}.com/${s.handle.replace('@', '')}`,
        s.followers,
        s.avgViews,
        s.er,
        s.loc,
        s.age,
        s.trust
      );
    });
    c.packages.forEach((p, idx) => {
      insertPackage.run(`pkg_${c.creatorId}_${idx}`, c.creatorId, p.title, p.platform, p.deliverables, p.days, p.price);
    });
  }

  // Seed 1 showcase Agency (explicitly authorized creators only)
  insertUser.run('usr_agency_addis', 'agency.showcase@medrek.et', demoHash, 'Addis Talent Collective', 'agency', '+251911220011', 1, 'agency_pro', 1, expDate, now);
  db.prepare(`
    INSERT OR IGNORE INTO agency_profiles (id, user_id, slug, name, name_am, tagline, description, location, specialties_json, years_experience, verified, theme_style, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'habesha-emerald', ?)
  `).run(
    'ag_addis',
    'usr_agency_addis',
    'addis-talent-collective',
    'Addis Talent Collective',
    'አዲስ ታለንት ኮሌክቲቭ',
    'Boutique Ethiopian creator representation & campaign production.',
    'Representing authorized Ethiopian digital storytellers across entertainment, fashion, and brand launch campaigns in Addis Ababa.',
    'Bole, Addis Ababa',
    JSON.stringify(['Entertainment', 'Fashion', 'Business', 'UGC']),
    4,
    now
  );

  // Explicit authorization from Adonay & Yuti Nass
  db.prepare(`
    INSERT OR IGNORE INTO agency_creator_authorizations (id, agency_id, creator_id, status, commission_note, created_at, updated_at)
    VALUES (?, ?, ?, 'authorized', 'Non-exclusive Addis launch representation', ?, ?)
  `).run('auth_ag_1', 'ag_addis', 'cr_adonay', now, now);
  db.prepare(`UPDATE creator_profiles SET agency_id = 'ag_addis' WHERE id = 'cr_adonay'`).run();

  db.prepare(`
    INSERT OR IGNORE INTO agency_creator_authorizations (id, agency_id, creator_id, status, commission_note, created_at, updated_at)
    VALUES (?, ?, ?, 'authorized', 'Corporate brand ambassador bookings', ?, ?)
  `).run('auth_ag_2', 'ag_addis', 'cr_yuti', now, now);
  db.prepare(`UPDATE creator_profiles SET agency_id = 'ag_addis' WHERE id = 'cr_yuti'`).run();

  // Seed 1 showcase Brand & 2 open Campaigns
  insertUser.run('usr_brand_bole', 'brand.showcase@medrek.et', demoHash, 'Bole Roastery & Kitchen', 'brand', '+251911334455', 1, 'brand_pro', 1, expDate, now);
  db.prepare(`
    INSERT OR IGNORE INTO brand_profiles (id, user_id, company_name, industry, location, website, social_links, marketing_goals, verified, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    'br_bole',
    'usr_brand_bole',
    'Bole Roastery & Kitchen',
    'Hospitality & Restaurants',
    'Bole, Addis Ababa',
    'https://boleroastery.example.et',
    '@boleroastery.addis',
    'Promote our new weekend brunch and specialty coffee menu to young professionals and students in Addis Ababa.',
    now
  );

  const futureDeadline1 = new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10);
  const futureDeadline2 = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

  db.prepare(`
    INSERT INTO campaigns (id, brand_id, title, description, objective, target_audience, location, platforms_json, niches_json, budget_min_etb, budget_max_etb, deliverables, timeline, deadline, requirements, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)
  `).run(
    'camp_bole_menu',
    'br_bole',
    'Addis Weekend Brunch & New Menu TikTok Launch',
    'We are launching a new fusion brunch menu in Bole, Addis Ababa and want authentic food and lifestyle creators to visit and share honest tasting reels.',
    'Product launch',
    'Young adults 18-32 in Addis Ababa',
    'Addis Ababa',
    JSON.stringify(['TikTok', 'Instagram']),
    JSON.stringify(['Food', 'Lifestyle']),
    4000,
    10000,
    '1x 45-60s vertical tasting video + 2 Story tags',
    '2 weeks from approval',
    futureDeadline1,
    'Amharic narration preferred; must visit our Bole branch in person.',
    now
  );

  db.prepare(`
    INSERT INTO campaigns (id, brand_id, title, description, objective, target_audience, location, platforms_json, niches_json, budget_min_etb, budget_max_etb, deliverables, timeline, deadline, requirements, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)
  `).run(
    'camp_fintech_app',
    'br_bole',
    'Digital Wallet & QR Checkout Awareness Series',
    'Educate Ethiopian shoppers and merchants on fast contactless QR payments across Addis Ababa cafes.',
    'Brand awareness',
    'Urban shoppers & small business owners aged 20-38',
    'Addis Ababa',
    JSON.stringify(['TikTok', 'YouTube', 'Instagram']),
    JSON.stringify(['Technology', 'Business', 'UGC']),
    6000,
    15000,
    '1x demonstration video showing real checkout + clear Amharic explanation',
    '3 weeks',
    futureDeadline2,
    'Clear spoken Amharic or bilingual captions.',
    now
  );

  seedShowcasePortfolios(now);
}

function seedShowcasePortfolios(now: string): void {
  const existing = db.prepare(`SELECT COUNT(*) as cnt FROM portfolio_items`).get() as { cnt: number };
  if (existing.cnt > 0) return;

  const insert = db.prepare(`
    INSERT OR IGNORE INTO portfolio_items (id, owner_id, owner_type, title, brand_name, platform, summary, media_url, outcome_notes, created_at)
    VALUES (?, ?, 'creator', ?, ?, ?, ?, ?, ?, ?)
  `);

  const entries: Array<[string, string, string, string, string, string, string, string]> = [
    ['prt_adonay_1', 'cr_adonay', 'Nationwide Product Launch Teaser Series', 'Consumer FMCG Launch', 'TikTok', 'High-retention launch teaser built around Addis Ababa humor and viral sound remixing.', 'https://tiktok.com/@adonaymada', 'Flagship awareness format (#1 overall Ethiopian reach)'],
    ['prt_adonay_2', 'cr_adonay', 'Multi-Platform Holiday Campaign Reel', 'Telecom & Lifestyle', 'Instagram', 'Coordinated TikTok + Instagram Reel reveal tailored for youth and diaspora audiences.', 'https://instagram.com/adonaymada', 'Cross-platform storytelling showcase'],
    ['prt_yasino_1', 'cr_yasino', 'Commercial Skit Integration — Retail Promo', 'Ethiopian Retail Partner', 'TikTok', 'Narrative comedy skit integrating the sponsored offer cleanly inside the punchline to prevent ad skips.', 'https://tiktok.com/@comedianyasino', '2026 TikTok Creator of the Year conversion format'],
    ['prt_yuti_1', 'cr_yuti', 'Youth Beverage & Music Lifestyle Spot', 'Coca-Cola / Sprite Campaigns', 'TikTok', 'Vibrant lifestyle integration connecting product occasions with Addis Ababa youth culture.', 'https://tiktok.com/@yuti_nass', 'Tier-1 corporate sponsorship reference format'],
    ['prt_yuti_2', 'cr_yuti', 'TeleTV Branded Entertainment Integration', 'TeleTV Collaboration', 'Instagram', 'Polished visual lookbook and behind-the-scenes Stories aligned with broadcast launch windows.', 'https://instagram.com/yuti_nass', 'Broadcast + social synergy example'],
    ['prt_abinet_1', 'cr_abinet', 'Native Storytelling Brand Skit', 'National Brand Campaign', 'TikTok', 'High-production comedic drama where the sponsoring product drives the story resolution.', 'https://tiktok.com/@masterabinetkebede', 'High-production skit retention showcase'],
    ['prt_kmoney_1', 'cr_kmoney', 'Bole Street Interview Brand Challenge', 'Ethio Telecom Commercial Format', 'TikTok', 'Fast-paced Addis Ababa street interviews turning live crowd reactions into high-trust product mentions.', 'https://tiktok.com/@kmoneyinethiopia', '97.2x like-to-follower efficiency reference format'],
    ['prt_kmoney_2', 'cr_kmoney', 'Digital App Walkthrough on the Street', 'Fintech & Telecom Partner', 'Instagram', 'Side-by-side live demo explaining how young Ethiopians use the service in under 45 seconds.', 'https://instagram.com/kmoneyinethiopia', 'High-ROI conversion spotlight'],
    ['prt_musse_1', 'cr_musse', 'Amharic Platform Explainer & Trust Guide', 'Ethiopian SME Platform', 'TikTok', 'Award-winning narrative explainer translating technical features into everyday business benefits.', 'https://tiktok.com/@mussesolomonsisay', 'Best-in-class onboarding explainer style'],
    ['prt_jon_1', 'cr_jon', 'Real Estate & Tech Executive Spotlight', 'B2B Corporate Sponsors', 'TikTok', 'Credible founder-friendly presentation designed to attract enterprise and real estate inquiries.', 'https://tiktok.com/@jon_daniel', 'Corporate ambassador portfolio reference'],
    ['prt_dawud_1', 'cr_lij_dawud', 'High-Energy Hashtag Launch Challenge', 'Youth Culture Campaign', 'TikTok', 'Duet-ready viral sound challenge engineered to spark creator participation across Ethiopia.', 'https://tiktok.com/@lij.dawud', 'Viral catalyst momentum format'],
    ['prt_bertemios_1', 'cr_bertemios', 'Everyday Consumer Comedy Feature', 'Mass-Market Consumer Brand', 'TikTok', 'Relatable family and street humor connecting broad everyday Ethiopian buyers to the product.', 'https://tiktok.com/@bertemios', 'Broad nationwide recall format'],
    ['prt_abenis_1', 'cr_abenis', 'Secondary Wave Product Reveal', 'SME Launch Support', 'TikTok', 'Budget-friendly supporting campaign wave reinforcing core messaging across Addis Ababa.', 'https://tiktok.com/@abenisworld', '1M+ reach wave amplifier format'],
    ['prt_berekhet_1', 'cr_berekhet', 'Mobile App UX & Feature Review', 'Addis Tech Startup', 'TikTok', 'Structured honest app walkthrough covering signup, ETB checkout, and practical pros/cons.', 'https://tiktok.com/@berekhet.tech', 'High-intent tech reviewer showcase'],
  ];

  for (const [id, ownerId, title, brand, platform, summary, url, outcome] of entries) {
    // Only insert if creator profile exists in this DB
    const exists = db.prepare(`SELECT 1 FROM creator_profiles WHERE id = ?`).get(ownerId);
    if (exists) {
      insert.run(id, ownerId, title, brand, platform, summary, url, outcome, now);
    }
  }
}
