import { CurrencyCode, PlanDefinition, PlanTierId } from './types';

export const PLAN_CATALOG: Record<PlanTierId, PlanDefinition> = {
  creator_free: {
    id: 'creator_free',
    role: 'creator',
    name: 'Creator Free',
    nameAm: 'ፈጣሪ ነፃ',
    positioning: 'Build your creator presence.',
    positioningAm: 'የፈጣሪ መገለጫዎን ይገንቡ።',
    priceEtb: 0,
    limits: {
      maxSocialAccounts: 2,
      maxPackages: 1,
      canApplyVerification: false,
      hasAiRecommendations: false,
      hasAdvancedAnalytics: false,
      hasCustomTheme: false,
      hasMediaKitExport: false,
      hasFeaturedEligibility: false,
    },
    features: [
      'Public storefront & creator profile',
      'Up to 2 social accounts',
      '1 advertising package',
      'Basic portfolio showcase',
      'Apply to brand campaigns',
      'Receive booking requests',
      'Standard discovery visibility & basic analytics',
    ],
    featuresAm: [
      'ይፋዊ የፈጣሪ መገለጫ',
      'እስከ 2 ማህበራዊ ሚዲያ አካውንቶች',
      '1 የማስታወቂያ ፓኬጅ',
      'መሠረታዊ ፖርትፎሊዮ',
      'ለብራንድ ዘመቻዎች ማመልከት',
      'የስራ ትዕዛዞችን መቀበል',
      'መደበኛ ታይነት እና መሠረታዊ ትንታኔ',
    ],
  },
  creator_starter: {
    id: 'creator_starter',
    role: 'creator',
    name: 'Creator Starter',
    nameAm: 'ፈጣሪ ስታርተር',
    positioning: 'Build trust and credibility.',
    positioningAm: 'ታማኝነት እና ብቃትን ይገንቡ።',
    priceEtb: 149,
    limits: {
      maxSocialAccounts: 4,
      maxPackages: 5,
      canApplyVerification: true,
      hasAiRecommendations: false,
      hasAdvancedAnalytics: false,
      hasCustomTheme: false,
      hasMediaKitExport: true,
      hasFeaturedEligibility: false,
    },
    features: [
      'Everything in Creator Free',
      'Identity verification application & review',
      'Verification badge after successful approval',
      'Up to 4 social accounts',
      'Up to 5 advertising packages',
      'Professional downloadable media kit',
      'Enhanced storefront, credibility indicators & booking history',
    ],
    featuresAm: [
      'በነፃ እቅድ ውስጥ ያለው ሁሉ',
      'የማንነት ማረጋገጫ ማመልከቻ እና ግምገማ',
      'ከጸደቀ በኋላ የሚሰጥ የማረጋገጫ ባጅ',
      'እስከ 4 ማህበራዊ ሚዲያ አካውንቶች',
      'እስከ 5 የማስታወቂያ ፓኬጆች',
      'ፕሮፌሽናል ሚዲያ ኪት',
      'የተሻሻለ መገለጫ እና የትዕዛዝ ታሪክ',
    ],
  },
  creator_pro: {
    id: 'creator_pro',
    role: 'creator',
    name: 'Creator Pro',
    nameAm: 'ፈጣሪ ፕሮ',
    positioning: 'Grow your creator brand.',
    positioningAm: 'የፈጣሪ ብራንድዎን ያሳድጉ።',
    priceEtb: 349,
    limits: {
      maxSocialAccounts: 10,
      maxPackages: 50,
      canApplyVerification: true,
      hasAiRecommendations: true,
      hasAdvancedAnalytics: true,
      hasCustomTheme: true,
      hasMediaKitExport: true,
      hasFeaturedEligibility: true,
    },
    features: [
      'Everything in Creator Starter',
      'Unlimited advertising packages (fair use)',
      'Custom storefront themes & advanced customization',
      'Audience analytics & campaign performance reports',
      'AI brand recommendation eligibility',
      'Featured creator eligibility & priority support',
    ],
    featuresAm: [
      'በስታርተር እቅድ ውስጥ ያለው ሁሉ',
      'ያልተገደበ የማስታወቂያ ፓኬጆች',
      'ብጁ ገጽታ እና የላቀ ማስተካከያ',
      'የተመልካች ትንታኔ እና የዘመቻ ሪፖርቶች',
      'በAI ምክር ውስጥ የመታየት ብቁነት',
      'ተመራጭ ፈጣሪ የመሆን እድል እና ቅድሚያ ድጋፍ',
    ],
  },
  creator_elite: {
    id: 'creator_elite',
    role: 'creator',
    name: 'Creator Elite',
    nameAm: 'ፈጣሪ ኤሊት',
    positioning: 'Own a premium creator presence.',
    positioningAm: 'የላቀ የፈጣሪ መገለጫ ይያዙ።',
    priceEtb: 699,
    limits: {
      maxSocialAccounts: 20,
      maxPackages: 100,
      canApplyVerification: true,
      hasAiRecommendations: true,
      hasAdvancedAnalytics: true,
      hasCustomTheme: true,
      hasMediaKitExport: true,
      hasFeaturedEligibility: true,
    },
    features: [
      'Everything in Creator Pro',
      'Premium storefront themes & custom profile URL',
      'Premium portfolio & downloadable media kit',
      'Priority consideration for relevant brand recommendations',
      'Detailed collaboration history & advanced campaign insights',
      'Premium support',
    ],
    featuresAm: [
      'በፕሮ እቅድ ውስጥ ያለው ሁሉ',
      'ፕሪሚየም ገጽታ እና ብጁ ሊንክ',
      'ፕሪሚየም ፖርትፎሊዮ እና ሚዲያ ኪት',
      'ለተዛማጅ ብራንዶች ቅድሚያ መታየት',
      'ዝርዝር የትብብር ታሪክ እና የላቀ ትንታኔ',
      'ፕሪሚየም ድጋፍ',
    ],
  },
  agency_starter: {
    id: 'agency_starter',
    role: 'agency',
    name: 'Agency Starter',
    nameAm: 'ኤጀንሲ ስታርተር',
    positioning: 'For emerging Ethiopian talent agencies.',
    positioningAm: 'ለአዳዲስ የኢትዮጵያ የታለንት ኤጀንሲዎች።',
    priceEtb: 999,
    limits: {
      maxAuthorizedCreators: 5,
      maxTeamMembers: 2,
      canApplyVerification: true,
      hasAiRecommendations: false,
      hasAdvancedAnalytics: false,
      hasCustomTheme: true,
      hasMediaKitExport: true,
    },
    features: [
      'Professional agency storefront & media kit',
      'Up to 5 explicitly authorized creators',
      '2 agency team members',
      'Agency verification application & review',
      'Custom theme & creator portfolio showcase',
      'Brand inquiry & campaign tracking',
      'Booking and collaboration management',
    ],
    featuresAm: [
      'ፕሮፌሽናል የኤጀንሲ መገለጫ እና ሚዲያ ኪት',
      'እስከ 5 ፈቃድ የሰጡ ፈጣሪዎች',
      '2 የቡድን አባላት',
      'የኤጀንሲ ማረጋገጫ ማመልከቻ',
      'ብጁ ገጽታ እና የፈጣሪዎች ፖርትፎሊዮ',
      'የብራንድ ጥያቄዎች እና የዘመቻ ክትትል',
      'የትዕዛዝ እና የትብብር አስተዳደር',
    ],
  },
  agency_pro: {
    id: 'agency_pro',
    role: 'agency',
    name: 'Agency Pro',
    nameAm: 'ኤጀንሲ ፕሮ',
    positioning: 'For growing talent & influencer agencies.',
    positioningAm: 'ለማደግ ላይ ላሉ የኢንፍሉዌንሰር ኤጀንሲዎች።',
    priceEtb: 1999,
    limits: {
      maxAuthorizedCreators: 20,
      maxTeamMembers: 5,
      canApplyVerification: true,
      hasAiRecommendations: true,
      hasAdvancedAnalytics: true,
      hasCustomTheme: true,
      hasMediaKitExport: true,
    },
    features: [
      'Everything in Agency Starter',
      'Up to 20 explicitly authorized creators',
      '5 team members',
      'Advanced storefront & creator invitation tools',
      'AI brand recommendation eligibility',
      'Advanced campaign management & analytics reports',
      'Collaboration dashboard & priority support',
    ],
    featuresAm: [
      'በስታርተር እቅድ ውስጥ ያለው ሁሉ',
      'እስከ 20 ፈቃድ የሰጡ ፈጣሪዎች',
      '5 የቡድን አባላት',
      'የላቀ መገለጫ እና የፈጣሪ መጋበዣ መሳሪያዎች',
      'በAI ምክር ውስጥ የመካተት ብቁነት',
      'የላቀ የዘመቻ አስተዳደር እና ሪፖርቶች',
      'ቅድሚያ የሚሰጠው ድጋፍ',
    ],
  },
  agency_elite: {
    id: 'agency_elite',
    role: 'agency',
    name: 'Agency Elite',
    nameAm: 'ኤጀንሲ ኤሊት',
    positioning: 'Full-scale multi-manager talent operations.',
    positioningAm: 'ለትላልቅ የታለንት ማኔጅመንት ኤጀንሲዎች።',
    priceEtb: 3999,
    limits: {
      maxAuthorizedCreators: 50,
      maxTeamMembers: 10,
      canApplyVerification: true,
      hasAiRecommendations: true,
      hasAdvancedAnalytics: true,
      hasCustomTheme: true,
      hasMediaKitExport: true,
      hasFeaturedEligibility: true,
    },
    features: [
      'Everything in Agency Pro',
      'Up to 50 explicitly authorized creators',
      '10 team members with manager roles & permissions',
      'Premium storefront & custom media kit',
      'Advanced AI creator matching & detailed talent reports',
      'Priority agency discovery opportunities',
      'Dedicated premium support',
    ],
    featuresAm: [
      'በፕሮ እቅድ ውስጥ ያለው ሁሉ',
      'እስከ 50 ፈቃድ የሰጡ ፈጣሪዎች',
      '10 የቡድን አባላት ከተለያየ ፈቃድ ጋር',
      'ፕሪሚየም መገለጫ እና ብጁ ሚዲያ ኪት',
      'የላቀ AI ማዛመድ እና ዝርዝር የታለንት ሪፖርቶች',
      'ለኤጀንሲ ግኝት ቅድሚያ እድሎች',
      'ልዩ የፕሪሚየም ድጋፍ',
    ],
  },
  brand_free: {
    id: 'brand_free',
    role: 'brand',
    name: 'Brand Free',
    nameAm: 'ብራንድ ነፃ',
    positioning: 'Start discovering Ethiopian creators.',
    positioningAm: 'የኢትዮጵያ ፈጣሪዎችን መፈለግ ይጀምሩ።',
    priceEtb: 0,
    limits: {
      maxActiveCampaigns: 1,
      maxTeamMembers: 1,
      hasAiRecommendations: false,
      hasAdvancedAnalytics: false,
      hasCreatorComparison: false,
      canApplyVerification: false,
    },
    features: [
      'Browse public creator profiles',
      'Basic search & save favorites',
      '1 active campaign publishing limit',
      'Receive creator applications',
      'Basic booking management',
    ],
    featuresAm: [
      'ይፋዊ የፈጣሪ መገለጫዎችን ማየት',
      'መሠረታዊ ፍለጋ እና ተወዳጆችን ማስቀመጥ',
      '1 ንቁ ዘመቻ ማተም',
      'የፈጣሪ ማመልከቻዎችን መቀበል',
      'መሠረታዊ የትዕዛዝ አስተዳደር',
    ],
  },
  brand_pro: {
    id: 'brand_pro',
    role: 'brand',
    name: 'Brand Pro',
    nameAm: 'ብራንድ ፕሮ',
    positioning: 'Run intelligent creator campaigns.',
    positioningAm: 'ብልህ የፈጣሪ ዘመቻዎችን ያካሂዱ።',
    priceEtb: 699,
    limits: {
      maxActiveCampaigns: 5,
      maxTeamMembers: 3,
      hasAiRecommendations: true,
      hasAdvancedAnalytics: true,
      hasCreatorComparison: true,
      canApplyVerification: true,
    },
    features: [
      'Advanced creator discovery & verified filters',
      'AI Creator Advisor & personalized recommendations',
      'Side-by-side creator comparisons',
      'Up to 5 active campaigns',
      'Applicant management & shortlisting',
      'Campaign Intelligence analytics & history',
    ],
    featuresAm: [
      'የላቀ የፈጣሪ ፍለጋ እና የተረጋገጡ ማጣሪያዎች',
      'AI የፈጣሪ አማካሪ እና ግላዊ ምክሮች',
      'ፈጣሪዎችን ጎን ለጎን ማወዳደር',
      'እስከ 5 ንቁ ዘመቻዎች',
      'አመልካቾችን ማስተዳደር እና መምረጥ',
      'የዘመቻ ትንታኔ እና ታሪክ',
    ],
  },
  brand_business: {
    id: 'brand_business',
    role: 'brand',
    name: 'Brand Business',
    nameAm: 'ብራንድ ቢዝነስ',
    positioning: 'Scale multi-campaign marketing teams.',
    positioningAm: 'ለብዙ ዘመቻዎች እና ለትላልቅ የገበያ ቡድኖች።',
    priceEtb: 1999,
    limits: {
      maxActiveCampaigns: 20,
      maxTeamMembers: 10,
      hasAiRecommendations: true,
      hasAdvancedAnalytics: true,
      hasCreatorComparison: true,
      canApplyVerification: true,
    },
    features: [
      'Everything in Brand Pro',
      'Up to 20 active campaigns',
      'Advanced AI matching & custom preferences',
      'Multiple team accounts & brand profiles',
      'Advanced campaign reporting & performance tracking',
      'Priority support',
    ],
    featuresAm: [
      'በብራንድ ፕሮ ውስጥ ያለው ሁሉ',
      'እስከ 20 ንቁ ዘመቻዎች',
      'የላቀ AI ማዛመድ እና ብጁ ምርጫዎች',
      'ብዙ የቡድን መለያዎች እና የብራንድ መገለጫዎች',
      'የላቀ የዘመቻ ሪፖርት እና ክትትል',
      'ቅድሚያ የሚሰጠው ድጋፍ',
    ],
  },
};

export function getPlansByRole(role: 'creator' | 'agency' | 'brand'): PlanDefinition[] {
  return Object.values(PLAN_CATALOG).filter((p) => p.role === role);
}

export function getDefaultPlanForRole(role: 'creator' | 'agency' | 'brand'): PlanTierId {
  if (role === 'creator') return 'creator_free';
  if (role === 'brand') return 'brand_free';
  // Note: Agencies have no free plan in catalog; new agencies start in pending/unactivated or starter upon payment
  return 'agency_starter';
}

export function resolveEffectivePlan(
  planId: PlanTierId,
  subscriptionActive: boolean,
  role: 'creator' | 'agency' | 'brand'
): PlanDefinition {
  if (!subscriptionActive) {
    if (role === 'creator') return PLAN_CATALOG.creator_free;
    if (role === 'brand') return PLAN_CATALOG.brand_free;
    // Expired agency subscription falls back to lowest agency tier limits with restricted new additions
    return {
      ...PLAN_CATALOG.agency_starter,
      limits: {
        ...PLAN_CATALOG.agency_starter.limits,
        maxAuthorizedCreators: 2,
        maxTeamMembers: 1,
      },
    };
  }
  return PLAN_CATALOG[planId] ?? PLAN_CATALOG[getDefaultPlanForRole(role)];
}

export function checkPlanAllowance(
  plan: PlanDefinition,
  metric: 'socialAccounts' | 'packages' | 'authorizedCreators' | 'teamMembers' | 'activeCampaigns',
  currentCount: number
): { allowed: boolean; limit: number } {
  const limitMap: Record<typeof metric, number> = {
    socialAccounts: plan.limits.maxSocialAccounts ?? 2,
    packages: plan.limits.maxPackages ?? 1,
    authorizedCreators: plan.limits.maxAuthorizedCreators ?? 0,
    teamMembers: plan.limits.maxTeamMembers ?? 1,
    activeCampaigns: plan.limits.maxActiveCampaigns ?? 1,
  };
  const limit = limitMap[metric];
  return {
    allowed: currentCount < limit,
    limit,
  };
}

export function formatCurrency(amountEtb: number, currency: CurrencyCode = 'ETB'): string {
  const rates: Record<CurrencyCode, { factor: number; symbol: string }> = {
    ETB: { factor: 1, symbol: 'ETB' },
    KES: { factor: 1.05, symbol: 'KES' },
    USD: { factor: 0.008, symbol: 'USD' },
  };
  const { factor, symbol } = rates[currency];
  const converted = Math.round(amountEtb * factor);
  return `${converted.toLocaleString('en-US')} ${symbol}`;
}
