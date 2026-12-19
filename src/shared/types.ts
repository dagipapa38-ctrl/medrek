export type UserRole = 'creator' | 'agency' | 'brand' | 'admin';

export type LanguageCode = 'en' | 'am';

export type CurrencyCode = 'ETB' | 'KES' | 'USD';

export type DataTrustStatus = 'self_reported' | 'reviewed' | 'verified';

export type SocialPlatform = 'TikTok' | 'Instagram' | 'YouTube' | 'Facebook' | 'Telegram' | 'X';

export type VerificationType =
  | 'identity'
  | 'social_account'
  | 'audience_stats'
  | 'agency'
  | 'brand';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export type ApplicationStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Shortlisted'
  | 'Offer Sent'
  | 'Accepted'
  | 'Rejected'
  | 'Withdrawn'
  | 'Completed';

export type BookingStatus =
  | 'Requested'
  | 'Negotiating'
  | 'Offer Sent'
  | 'Agreed'
  | 'In Progress'
  | 'Content Submitted'
  | 'Revision Requested'
  | 'Approved'
  | 'Completed'
  | 'Cancelled'
  | 'Disputed';

export type CampaignObjective =
  | 'Brand awareness'
  | 'Product promotion'
  | 'Product launch'
  | 'Website traffic'
  | 'Social engagement'
  | 'Event promotion'
  | 'Sales promotion'
  | 'Product reviews'
  | 'UGC production';

export type PlanTierId =
  | 'creator_free'
  | 'creator_starter'
  | 'creator_pro'
  | 'creator_elite'
  | 'agency_starter'
  | 'agency_pro'
  | 'agency_elite'
  | 'brand_free'
  | 'brand_pro'
  | 'brand_business';

export interface PlanDefinition {
  id: PlanTierId;
  role: 'creator' | 'agency' | 'brand';
  name: string;
  nameAm: string;
  positioning: string;
  positioningAm: string;
  priceEtb: number;
  limits: {
    maxSocialAccounts?: number;
    maxPackages?: number;
    maxAuthorizedCreators?: number;
    maxTeamMembers?: number;
    maxActiveCampaigns?: number;
    canApplyVerification?: boolean;
    hasAiRecommendations?: boolean;
    hasAdvancedAnalytics?: boolean;
    hasCustomTheme?: boolean;
    hasCreatorComparison?: boolean;
    hasMediaKitExport?: boolean;
    hasFeaturedEligibility?: boolean;
  };
  features: string[];
  featuresAm: string[];
}

export interface SocialAccount {
  id: string;
  creatorId: string;
  platform: SocialPlatform;
  handle: string;
  profileUrl: string;
  followers: number;
  avgViews: number;
  engagementRate: number;
  audienceLocation: string;
  audienceAgeRange: string;
  trustStatus: DataTrustStatus;
}

export interface AdvertisingPackage {
  id: string;
  creatorId: string;
  title: string;
  platform: SocialPlatform;
  deliverables: string;
  turnaroundDays: number;
  priceEtb: number;
  active: boolean;
}

export interface PortfolioItem {
  id: string;
  ownerId: string;
  ownerType: 'creator' | 'agency';
  title: string;
  brandName: string;
  platform: SocialPlatform;
  summary: string;
  mediaUrl: string;
  outcomeNotes: string;
  createdAt: string;
}

export type StorefrontThemeId =
  | 'obsidian-minimal'
  | 'addis-aurora'
  | 'abyssinia-gold'
  | 'habesha-emerald'
  | 'crimson-spotlight'
  | 'quantum-liquid';

export interface CreatorProfile {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  displayNameAm: string;
  headline: string;
  headlineAm: string;
  bio: string;
  bioAm: string;
  avatarUrl: string;
  coverUrl: string;
  location: string;
  languages: string[];
  niches: string[];
  creatorType: 'Nano' | 'Micro' | 'Mid-Tier' | 'Macro' | 'UGC Specialist';
  available: boolean;
  featured: boolean;
  identityVerified: boolean;
  socialVerified: boolean;
  audienceVerified: boolean;
  agencyId: string | null;
  agencyName: string | null;
  profileViews: number;
  portfolioViews: number;
  savedCount: number;
  planId: PlanTierId;
  promoRank: number | null;
  totalLikesLabel: string;
  totalLikesCount: number;
  likeRatio: string;
  promoBadge: string;
  whyRanked: string;
  themeStyle: StorefrontThemeId;
  socialAccounts: SocialAccount[];
  packages: AdvertisingPackage[];
  portfolio: PortfolioItem[];
  reviewCount: number;
  avgRating: number | null;
  isDemoShowcase: boolean;
  createdAt: string;
}

export interface AgencyProfile {
  id: string;
  userId: string;
  slug: string;
  name: string;
  nameAm: string;
  tagline: string;
  description: string;
  logoUrl: string;
  location: string;
  specialties: string[];
  yearsExperience: number;
  verified: boolean;
  planId: PlanTierId;
  themeStyle: StorefrontThemeId;
  authorizedCreatorCount: number;
  teamMemberCount: number;
  createdAt: string;
}

export interface BrandProfile {
  id: string;
  userId: string;
  companyName: string;
  industry: string;
  location: string;
  website: string;
  socialLinks: string;
  marketingGoals: string;
  verified: boolean;
  planId: PlanTierId;
  createdAt: string;
}

export interface Campaign {
  id: string;
  brandId: string;
  brandName: string;
  brandVerified: boolean;
  title: string;
  description: string;
  objective: CampaignObjective;
  targetAudience: string;
  location: string;
  platforms: SocialPlatform[];
  niches: string[];
  budgetMinEtb: number;
  budgetMaxEtb: number;
  deliverables: string;
  timeline: string;
  deadline: string;
  requirements: string;
  status: 'Active' | 'Paused' | 'Closed' | 'Completed';
  applicationCount: number;
  createdAt: string;
}

export interface CampaignApplication {
  id: string;
  campaignId: string;
  campaignTitle?: string;
  creatorId: string;
  creatorName?: string;
  creatorSlug?: string;
  creatorAvatar?: string;
  proposedPriceEtb: number;
  pitch: string;
  portfolioUrl: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  brandId: string;
  brandName: string;
  creatorId: string;
  creatorName: string;
  packageId: string | null;
  campaignId: string | null;
  title: string;
  deliverables: string;
  agreedPriceEtb: number;
  status: BookingStatus;
  brandConfirmed: boolean;
  creatorConfirmed: boolean;
  submissionUrl: string | null;
  submissionNotes: string | null;
  revisionNotes: string | null;
  disputeReason: string | null;
  paymentResponsibilityNote: string;
  historyJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  reviewerUserId: string;
  reviewerName: string;
  reviewerRole: UserRole;
  targetCreatorId: string;
  targetCreatorName?: string;
  professionalism: number;
  communication: number;
  contentQuality: number;
  timeliness: number;
  experience: number;
  overallRating: number;
  comment: string;
  verifiedCollaboration: boolean;
  status: 'published' | 'flagged' | 'hidden';
  createdAt: string;
}

export interface SubscriptionPayment {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userRole?: UserRole;
  planId: PlanTierId;
  amountEtb: number;
  paymentMethod: 'Telebirr' | 'CBE Birr' | 'Bank Transfer' | 'Admin Approved';
  transactionReference: string;
  evidenceNote: string;
  evidenceDataUrl: string | null;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes: string | null;
  reviewedBy: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userName?: string;
  userRole?: UserRole;
  verificationType: VerificationType;
  targetLabel: string;
  evidenceSummary: string;
  evidenceUrl: string;
  status: VerificationStatus;
  reviewNotes: string | null;
  reviewedBy: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface MatchBreakdown {
  score: number;
  reasons: string[];
  missingInfo: string[];
}

export interface AiAdvisorRecommendation {
  creatorId: string;
  creatorSlug: string;
  displayName: string;
  avatarUrl: string;
  matchRationale: string;
  dataTrustNote: string;
  suggestedDeliverable: string;
  estimatedPackageEtb: number | null;
}

export interface AiAdvisorResult {
  summary: string;
  extractedBrief: {
    businessType: string;
    objective: string;
    targetAudience: string;
    budgetEtb: number | null;
    location: string;
    platforms: string[];
  };
  followUpQuestions: string[];
  campaignStructure: string[];
  budgetAllocation: string;
  recommendations: AiAdvisorRecommendation[];
  accuracyDisclaimer: string;
}
