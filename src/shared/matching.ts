import { Campaign, CreatorProfile, MatchBreakdown, SocialPlatform } from './types';

export interface DiscoveryFilters {
  q?: string;
  platform?: SocialPlatform | 'All';
  niche?: string;
  location?: string;
  language?: string;
  minFollowers?: number;
  maxFollowers?: number;
  minAvgViews?: number;
  minEngagement?: number;
  audienceLocation?: string;
  maxBudgetEtb?: number;
  availableOnly?: boolean;
  verifiedOnly?: boolean;
  agencyOnly?: boolean;
  sortBy?:
    | 'relevant'
    | 'promo_rank'
    | 'most_likes'
    | 'followers'
    | 'views'
    | 'engagement'
    | 'price_low'
    | 'reviews'
    | 'recent';
}

export function getCreatorMinPackagePrice(creator: CreatorProfile): number | null {
  const activePrices = creator.packages.filter((p) => p.active).map((p) => p.priceEtb);
  if (activePrices.length === 0) return null;
  return Math.min(...activePrices);
}

export function getCreatorPrimaryFollowers(creator: CreatorProfile, platform?: SocialPlatform | 'All'): number {
  const accounts =
    platform && platform !== 'All'
      ? creator.socialAccounts.filter((a) => a.platform === platform)
      : creator.socialAccounts;
  if (accounts.length === 0) return 0;
  // Never merge separate platform totals into misleading combined numbers; evaluate highest matching platform reach
  return Math.max(...accounts.map((a) => a.followers));
}

export function getCreatorMaxAvgViews(creator: CreatorProfile, platform?: SocialPlatform | 'All'): number {
  const accounts =
    platform && platform !== 'All'
      ? creator.socialAccounts.filter((a) => a.platform === platform)
      : creator.socialAccounts;
  if (accounts.length === 0) return 0;
  return Math.max(...accounts.map((a) => a.avgViews));
}

export function getCreatorMaxEngagement(creator: CreatorProfile, platform?: SocialPlatform | 'All'): number {
  const accounts =
    platform && platform !== 'All'
      ? creator.socialAccounts.filter((a) => a.platform === platform)
      : creator.socialAccounts;
  if (accounts.length === 0) return 0;
  return Math.max(...accounts.map((a) => a.engagementRate));
}

export function filterAndSortCreators(
  creators: CreatorProfile[],
  filters: DiscoveryFilters
): CreatorProfile[] {
  const q = (filters.q ?? '').trim().toLowerCase();

  const filtered = creators.filter((c) => {
    if (q) {
      const haystack = [
        c.displayName,
        c.displayNameAm,
        c.headline,
        c.bio,
        c.promoBadge,
        c.whyRanked,
        c.location,
        ...c.niches,
        ...c.languages,
        ...c.socialAccounts.map((s) => `${s.platform} ${s.handle} ${s.audienceLocation}`),
      ]
        .join(' ')
        .toLowerCase();
      const tokens = q.split(/\s+/).filter(Boolean);
      const matchesAllOrMost = tokens.every((t) => haystack.includes(t));
      if (!matchesAllOrMost) return false;
    }

    if (filters.platform && filters.platform !== 'All') {
      if (!c.socialAccounts.some((a) => a.platform === filters.platform)) return false;
    }

    if (filters.niche && filters.niche !== 'All') {
      const target = filters.niche.toLowerCase();
      if (!c.niches.some((n) => n.toLowerCase() === target)) return false;
    }

    if (filters.location && filters.location !== 'All') {
      if (!c.location.toLowerCase().includes(filters.location.toLowerCase())) return false;
    }

    if (filters.language && filters.language !== 'All') {
      if (!c.languages.some((l) => l.toLowerCase() === filters.language!.toLowerCase())) return false;
    }

    const followers = getCreatorPrimaryFollowers(c, filters.platform);
    if (filters.minFollowers && followers < filters.minFollowers) return false;
    if (filters.maxFollowers && followers > filters.maxFollowers) return false;

    const avgViews = getCreatorMaxAvgViews(c, filters.platform);
    if (filters.minAvgViews && avgViews < filters.minAvgViews) return false;

    const engagement = getCreatorMaxEngagement(c, filters.platform);
    if (filters.minEngagement && engagement < filters.minEngagement) return false;

    if (filters.audienceLocation && filters.audienceLocation !== 'All') {
      const loc = filters.audienceLocation.toLowerCase();
      if (!c.socialAccounts.some((a) => a.audienceLocation.toLowerCase().includes(loc))) return false;
    }

    if (filters.maxBudgetEtb && filters.maxBudgetEtb > 0) {
      const minPrice = getCreatorMinPackagePrice(c);
      if (minPrice !== null && minPrice > filters.maxBudgetEtb) return false;
    }

    if (filters.availableOnly && !c.available) return false;
    if (filters.verifiedOnly && !(c.identityVerified || c.socialVerified || c.audienceVerified)) {
      return false;
    }
    if (filters.agencyOnly && !c.agencyId) return false;

    return true;
  });

  const sortBy = filters.sortBy ?? 'relevant';
  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'promo_rank': {
        const ra = a.promoRank ?? 9999;
        const rb = b.promoRank ?? 9999;
        return ra - rb || (b.totalLikesCount ?? 0) - (a.totalLikesCount ?? 0);
      }
      case 'most_likes':
        return (b.totalLikesCount ?? 0) - (a.totalLikesCount ?? 0) || getCreatorPrimaryFollowers(b, filters.platform) - getCreatorPrimaryFollowers(a, filters.platform);
      case 'followers':
        return getCreatorPrimaryFollowers(b, filters.platform) - getCreatorPrimaryFollowers(a, filters.platform);
      case 'views':
        return getCreatorMaxAvgViews(b, filters.platform) - getCreatorMaxAvgViews(a, filters.platform);
      case 'engagement':
        return getCreatorMaxEngagement(b, filters.platform) - getCreatorMaxEngagement(a, filters.platform);
      case 'price_low': {
        const pa = getCreatorMinPackagePrice(a) ?? Number.MAX_SAFE_INTEGER;
        const pb = getCreatorMinPackagePrice(b) ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      case 'reviews':
        return (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.reviewCount - a.reviewCount;
      case 'recent':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'relevant':
      default: {
        // Relevance strictly ignores subscription plan tier so unsuitable paid creators never outrank relevant ones
        const scoreA =
          (a.identityVerified ? 10 : 0) +
          (a.socialVerified ? 10 : 0) +
          (a.available ? 15 : 0) +
          (a.packages.length > 0 ? 5 : 0);
        const scoreB =
          (b.identityVerified ? 10 : 0) +
          (b.socialVerified ? 10 : 0) +
          (b.available ? 15 : 0) +
          (b.packages.length > 0 ? 5 : 0);
        const rankA = a.promoRank ?? 9999;
        const rankB = b.promoRank ?? 9999;
        return scoreB - scoreA || rankA - rankB || getCreatorPrimaryFollowers(b, filters.platform) - getCreatorPrimaryFollowers(a, filters.platform);
      }
    }
  });
}

export function computeOpportunityMatch(creator: CreatorProfile, campaign: Campaign): MatchBreakdown {
  let score = 0;
  const reasons: string[] = [];
  const missingInfo: string[] = [];

  // 1. Niche relevance (up to 35 points)
  const campaignNiches = campaign.niches.map((n) => n.toLowerCase());
  const overlappingNiches = creator.niches.filter((n) => campaignNiches.includes(n.toLowerCase()));
  if (overlappingNiches.length > 0) {
    const pts = Math.min(35, 20 + overlappingNiches.length * 8);
    score += pts;
    reasons.push(`Matches ${overlappingNiches.join(', ')} niche requirements`);
  }

  // 2. Platform suitability (up to 25 points)
  const creatorPlatforms = new Set(creator.socialAccounts.map((s) => s.platform));
  const matchingPlatforms = campaign.platforms.filter((p) => creatorPlatforms.has(p));
  if (matchingPlatforms.length > 0) {
    const pts = Math.min(25, 15 + matchingPlatforms.length * 5);
    score += pts;
    reasons.push(`Active on ${matchingPlatforms.join(', ')}`);
  } else {
    missingInfo.push(`No linked account on ${campaign.platforms.join(' / ')}`);
  }

  // 3. Location & audience fit (up to 20 points)
  const campLoc = campaign.location.toLowerCase();
  if (
    campLoc === 'ethiopia' ||
    campLoc === 'national' ||
    creator.location.toLowerCase().includes(campLoc) ||
    campLoc.includes(creator.location.toLowerCase())
  ) {
    score += 20;
    reasons.push(`Based in ${creator.location} matching campaign location`);
  } else if (creator.socialAccounts.some((s) => s.audienceLocation.toLowerCase().includes(campLoc))) {
    score += 14;
    reasons.push(`Audience located in ${campaign.location}`);
  }

  // 4. Budget compatibility (up to 15 points)
  const minPrice = getCreatorMinPackagePrice(creator);
  if (minPrice === null) {
    missingInfo.push('Creator has no published advertising package rate yet');
  } else if (minPrice <= campaign.budgetMaxEtb) {
    score += 15;
    reasons.push(`Starting package (${minPrice.toLocaleString()} ETB) fits campaign budget`);
  } else {
    missingInfo.push(`Lowest package (${minPrice.toLocaleString()} ETB) exceeds max budget (${campaign.budgetMaxEtb.toLocaleString()} ETB)`);
  }

  // 5. Availability (5 points)
  if (creator.available) {
    score += 5;
  } else {
    missingInfo.push('Creator currently marked unavailable');
  }

  if (creator.socialAccounts.every((s) => s.trustStatus === 'self_reported')) {
    missingInfo.push('Social metrics are self-reported and pending platform verification');
  }

  return {
    score: Math.min(100, score),
    reasons,
    missingInfo,
  };
}
