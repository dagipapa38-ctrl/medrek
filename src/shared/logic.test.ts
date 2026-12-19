import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAN_CATALOG,
  getPlansByRole,
  resolveEffectivePlan,
  checkPlanAllowance,
  formatCurrency,
} from './plans';
import {
  filterAndSortCreators,
  computeOpportunityMatch,
  getCreatorPrimaryFollowers,
} from './matching';
import {
  isSafeHttpUrl,
  isValidEthiopianPhone,
  validateTransactionReference,
  validateCampaignWindow,
} from './validation';
import { canUseStorefrontTheme, normalizeStorefrontThemeId } from './themes';
import { Campaign, CreatorProfile } from './types';

test('agency plans have exactly 3 paid tiers and no free plan', () => {
  const agencyPlans = getPlansByRole('agency');
  assert.equal(agencyPlans.length, 3);
  assert.equal(agencyPlans.every((p) => p.priceEtb > 0), true);
  assert.deepEqual(
    agencyPlans.map((p) => p.priceEtb),
    [999, 1999, 3999]
  );
});

test('expired subscription downgrades effective limits without deleting records', () => {
  const effective = resolveEffectivePlan('creator_pro', false, 'creator');
  assert.equal(effective.id, 'creator_free');
  // User has 3 existing social accounts on Pro; after expiry to Free (limit 2), adding a 4th is blocked
  const check = checkPlanAllowance(effective, 'socialAccounts', 3);
  assert.equal(check.allowed, false);
  assert.equal(check.limit, 2);
});

test('currency formatting supports ETB and future African currencies', () => {
  assert.equal(formatCurrency(149, 'ETB'), '149 ETB');
  assert.equal(formatCurrency(1999, 'ETB'), '1,999 ETB');
});

test('discovery filtering never merges platform counts and prioritizes relevance over subscription plan', () => {
  const baseCreator = (overrides: Partial<CreatorProfile>): CreatorProfile => ({
    id: 'c1',
    userId: 'u1',
    slug: 'c1',
    displayName: 'Creator One',
    displayNameAm: 'ፈጣሪ አንድ',
    headline: 'Food reviewer in Addis Ababa',
    headlineAm: 'የምግብ ገምጋሚ',
    bio: 'Addis Ababa food & hospitality creator',
    bioAm: 'አዲስ አበባ',
    avatarUrl: '/assets/aistudio/image_d6ed8f9c.png',
    coverUrl: '',
    location: 'Addis Ababa',
    languages: ['Amharic', 'English'],
    niches: ['Food', 'Lifestyle'],
    creatorType: 'Micro',
    available: true,
    featured: false,
    identityVerified: false,
    socialVerified: false,
    audienceVerified: false,
    agencyId: null,
    agencyName: null,
    profileViews: 100,
    portfolioViews: 20,
    savedCount: 5,
    planId: 'creator_free',
    promoRank: null,
    totalLikesLabel: '1.2M',
    totalLikesCount: 1200000,
    likeRatio: '26.6x',
    promoBadge: 'Food Storyteller',
    whyRanked: 'Consistent local retention',
    themeStyle: 'obsidian-minimal',
    socialAccounts: [
      {
        id: 'sa1',
        creatorId: 'c1',
        platform: 'TikTok',
        handle: '@c1food',
        profileUrl: 'https://tiktok.com/@c1food',
        followers: 45000,
        avgViews: 18000,
        engagementRate: 6.2,
        audienceLocation: 'Addis Ababa',
        audienceAgeRange: '18-28',
        trustStatus: 'verified',
      },
      {
        id: 'sa2',
        creatorId: 'c1',
        platform: 'Instagram',
        handle: '@c1food',
        profileUrl: 'https://instagram.com/c1food',
        followers: 15000,
        avgViews: 4000,
        engagementRate: 4.1,
        audienceLocation: 'Addis Ababa',
        audienceAgeRange: '18-30',
        trustStatus: 'self_reported',
      },
    ],
    packages: [
      {
        id: 'pkg1',
        creatorId: 'c1',
        title: 'TikTok Menu Spotlight',
        platform: 'TikTok',
        deliverables: '1x 60s TikTok video',
        turnaroundDays: 5,
        priceEtb: 4500,
        active: true,
      },
    ],
    portfolio: [],
    reviewCount: 2,
    avgRating: 4.9,
    isDemoShowcase: false,
    createdAt: '2026-11-01T00:00:00Z',
    ...overrides,
  });

  const relevantFreeCreator = baseCreator({
    id: 'c_free',
    planId: 'creator_free',
    identityVerified: true,
    socialVerified: true,
  });
  const unverifiedEliteCreator = baseCreator({
    id: 'c_elite',
    planId: 'creator_elite',
    niches: ['Automotive'],
    identityVerified: false,
    socialVerified: false,
    socialAccounts: [
      {
        id: 'sa3',
        creatorId: 'c_elite',
        platform: 'YouTube',
        handle: '@auto',
        profileUrl: 'https://youtube.com/@auto',
        followers: 20000,
        avgViews: 5000,
        engagementRate: 3.0,
        audienceLocation: 'Hawassa',
        audienceAgeRange: '25-40',
        trustStatus: 'self_reported',
      },
    ],
  });

  // Never merges 45,000 + 15,000 into 60,000
  assert.equal(getCreatorPrimaryFollowers(relevantFreeCreator, 'All'), 45000);
  assert.equal(getCreatorPrimaryFollowers(relevantFreeCreator, 'Instagram'), 15000);

  const results = filterAndSortCreators([unverifiedEliteCreator, relevantFreeCreator], {
    platform: 'TikTok',
    niche: 'Food',
    maxBudgetEtb: 10000,
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 'c_free');

  const campaign: Campaign = {
    id: 'camp1',
    brandId: 'b1',
    brandName: 'Bole Bistro',
    brandVerified: true,
    title: 'New Menu Launch',
    description: 'Promote our Bole menu',
    objective: 'Product launch',
    targetAudience: '18-30 in Addis Ababa',
    location: 'Addis Ababa',
    platforms: ['TikTok'],
    niches: ['Food'],
    budgetMinEtb: 3000,
    budgetMaxEtb: 10000,
    deliverables: '1 TikTok reel',
    timeline: '2 weeks',
    deadline: '2026-12-30T00:00:00Z',
    requirements: 'Amharic speaking',
    status: 'Active',
    applicationCount: 0,
    createdAt: '2026-11-15T00:00:00Z',
  };

  const matchGood = computeOpportunityMatch(relevantFreeCreator, campaign);
  const matchMismatch = computeOpportunityMatch(unverifiedEliteCreator, campaign);
  assert.equal(matchGood.score > matchMismatch.score, true);
  assert.equal(matchMismatch.missingInfo.length > 0, true);
});

test('validation rejects unsafe URLs, invalid Telebirr refs, and past deadlines', () => {
  assert.equal(isSafeHttpUrl('https://medrek.et'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);

  assert.equal(isValidEthiopianPhone('+251911223344'), true);
  assert.equal(isValidEthiopianPhone('0911223344'), true);
  assert.equal(isValidEthiopianPhone('12345'), false);

  assert.equal(validateTransactionReference('TB99482104A').valid, true);
  assert.equal(validateTransactionReference('123').valid, false);

  assert.equal(validateCampaignWindow('2025-01-01T00:00:00Z', new Date('2026-11-30T00:00:00Z')).valid, false);
  assert.equal(validateCampaignWindow('2026-12-20T00:00:00Z', new Date('2026-11-30T00:00:00Z')).valid, true);
});

test('storefront animated themes enforce package-tier gating and expired subscriptions fall back', () => {
  assert.equal(canUseStorefrontTheme('creator_free', 'obsidian-minimal', true), true);
  assert.equal(canUseStorefrontTheme('creator_free', 'addis-aurora', true), false);
  assert.equal(canUseStorefrontTheme('creator_starter', 'addis-aurora', true), true);
  assert.equal(canUseStorefrontTheme('creator_starter', 'abyssinia-gold', true), false);
  assert.equal(canUseStorefrontTheme('creator_pro', 'abyssinia-gold', true), true);
  assert.equal(canUseStorefrontTheme('creator_pro', 'quantum-liquid', true), false);
  assert.equal(canUseStorefrontTheme('creator_elite', 'quantum-liquid', true), true);
  // Expired Pro subscription falls back to Free theme permissions
  assert.equal(canUseStorefrontTheme('creator_pro', 'abyssinia-gold', false), false);
  assert.equal(normalizeStorefrontThemeId('obsidian'), 'obsidian-minimal');
});

test('promo_rank and most_likes sorting order creators accurately', () => {
  const mk = (id: string, rank: number | null, likes: number): CreatorProfile => ({
    id,
    userId: `u_${id}`,
    slug: id,
    displayName: id,
    displayNameAm: id,
    headline: '',
    headlineAm: '',
    bio: '',
    bioAm: '',
    avatarUrl: '',
    coverUrl: '',
    location: 'Addis Ababa',
    languages: ['Amharic'],
    niches: ['Entertainment'],
    creatorType: 'Macro',
    available: true,
    featured: true,
    identityVerified: false,
    socialVerified: false,
    audienceVerified: false,
    agencyId: null,
    agencyName: null,
    profileViews: 0,
    portfolioViews: 0,
    savedCount: 0,
    planId: 'creator_pro',
    promoRank: rank,
    totalLikesLabel: `${Math.round(likes / 1_000_000)}M`,
    totalLikesCount: likes,
    likeRatio: '50x',
    promoBadge: '',
    whyRanked: '',
    themeStyle: 'addis-aurora',
    socialAccounts: [],
    packages: [],
    portfolio: [],
    reviewCount: 0,
    avgRating: null,
    isDemoShowcase: true,
    createdAt: '2026-11-01T00:00:00Z',
  });

  const c1 = mk('adonay', 1, 552_100_000);
  const c2 = mk('yasino', 2, 55_700_000);
  const c8 = mk('lijdawud', 8, 116_300_000);

  assert.deepEqual(
    filterAndSortCreators([c8, c2, c1], { sortBy: 'promo_rank' }).map((c) => c.id),
    ['adonay', 'yasino', 'lijdawud']
  );
  assert.deepEqual(
    filterAndSortCreators([c2, c8, c1], { sortBy: 'most_likes' }).map((c) => c.id),
    ['adonay', 'lijdawud', 'yasino']
  );
});
