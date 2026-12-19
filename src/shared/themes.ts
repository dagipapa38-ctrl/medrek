import { PlanTierId, StorefrontThemeId } from './types';

export interface StorefrontThemeDefinition {
  id: StorefrontThemeId;
  name: string;
  nameAm: string;
  tierLabel: string;
  tierLabelAm: string;
  requiredCreatorPlan: PlanTierId;
  requiredAgencyPlan: PlanTierId;
  allowedPlans: PlanTierId[];
  swatchGradient: string;
  accentTextClass: string;
  description: string;
}

export const STOREFRONT_THEMES: StorefrontThemeDefinition[] = [
  {
    id: 'obsidian-minimal',
    name: 'Obsidian Minimal',
    nameAm: 'ኦብሲዲያን ሚኒማል',
    tierLabel: 'Free Package',
    tierLabelAm: 'ነፃ ፓኬጅ',
    requiredCreatorPlan: 'creator_free',
    requiredAgencyPlan: 'agency_starter',
    allowedPlans: [
      'creator_free',
      'creator_starter',
      'creator_pro',
      'creator_elite',
      'agency_starter',
      'agency_pro',
      'agency_elite',
      'brand_free',
      'brand_pro',
      'brand_business',
    ],
    swatchGradient: 'from-slate-900 via-violet-950 to-slate-950',
    accentTextClass: 'text-violet-400',
    description: 'Deep studio charcoal with subtle radial violet motion halo.',
  },
  {
    id: 'addis-aurora',
    name: 'Addis Aurora',
    nameAm: 'አዲስ አውሮራ',
    tierLabel: 'Starter+ (149 ETB/mo)',
    tierLabelAm: 'ስታርተር+ (149 ብር/ወር)',
    requiredCreatorPlan: 'creator_starter',
    requiredAgencyPlan: 'agency_starter',
    allowedPlans: [
      'creator_starter',
      'creator_pro',
      'creator_elite',
      'agency_starter',
      'agency_pro',
      'agency_elite',
    ],
    swatchGradient: 'from-violet-600 via-fuchsia-500 to-indigo-700',
    accentTextClass: 'text-fuchsia-400',
    description: 'Flowing violet-magenta liquid auroras built for rising Ethiopian creators.',
  },
  {
    id: 'abyssinia-gold',
    name: 'Abyssinia Gold',
    nameAm: 'አቢሲኒያ ወርቅ',
    tierLabel: 'Pro+ (349 ETB/mo)',
    tierLabelAm: 'ፕሮ+ (349 ብር/ወር)',
    requiredCreatorPlan: 'creator_pro',
    requiredAgencyPlan: 'agency_starter',
    allowedPlans: [
      'creator_pro',
      'creator_elite',
      'agency_starter',
      'agency_pro',
      'agency_elite',
    ],
    swatchGradient: 'from-amber-500 via-orange-600 to-yellow-700',
    accentTextClass: 'text-amber-400',
    description: 'Warm liquid amber & gold kinetic ribbons engineered for luxury & FMCG launches.',
  },
  {
    id: 'habesha-emerald',
    name: 'Habesha Emerald',
    nameAm: 'ሐበሻ ኤመራልድ',
    tierLabel: 'Pro+ (349 ETB/mo)',
    tierLabelAm: 'ፕሮ+ (349 ብር/ወር)',
    requiredCreatorPlan: 'creator_pro',
    requiredAgencyPlan: 'agency_pro',
    allowedPlans: [
      'creator_pro',
      'creator_elite',
      'agency_pro',
      'agency_elite',
    ],
    swatchGradient: 'from-emerald-500 via-teal-600 to-cyan-700',
    accentTextClass: 'text-emerald-400',
    description: 'High-trust emerald & Addis highland cyan liquid waves for B2B & fintech sponsors.',
  },
  {
    id: 'crimson-spotlight',
    name: 'Crimson Spotlight',
    nameAm: 'ክሪምሰን ስፖትላይት',
    tierLabel: 'Elite (699 ETB/mo)',
    tierLabelAm: 'ኤሊት (699 ብር/ወር)',
    requiredCreatorPlan: 'creator_elite',
    requiredAgencyPlan: 'agency_pro',
    allowedPlans: [
      'creator_elite',
      'agency_pro',
      'agency_elite',
    ],
    swatchGradient: 'from-rose-600 via-red-600 to-amber-500',
    accentTextClass: 'text-rose-400',
    description: 'Stage-grade crimson spotlight motion built for top viral entertainers.',
  },
  {
    id: 'quantum-liquid',
    name: 'Quantum Liquid',
    nameAm: 'ኳንተም ሊኩዊድ',
    tierLabel: 'Elite (699 ETB/mo)',
    tierLabelAm: 'ኤሊት (699 ብር/ወር)',
    requiredCreatorPlan: 'creator_elite',
    requiredAgencyPlan: 'agency_elite',
    allowedPlans: [
      'creator_elite',
      'agency_elite',
    ],
    swatchGradient: 'from-sky-500 via-violet-600 to-emerald-400',
    accentTextClass: 'text-sky-400',
    description: 'Tri-chromatic flagship liquid morphing canvas reserved for Elite rosters.',
  },
];

export function normalizeStorefrontThemeId(raw?: string | null): StorefrontThemeId {
  if (!raw || raw === 'obsidian') return 'obsidian-minimal';
  const match = STOREFRONT_THEMES.find((t) => t.id === raw);
  return match ? match.id : 'obsidian-minimal';
}

export function getStorefrontTheme(id?: string | null): StorefrontThemeDefinition {
  const norm = normalizeStorefrontThemeId(id);
  return STOREFRONT_THEMES.find((t) => t.id === norm) ?? STOREFRONT_THEMES[0];
}

export function canUseStorefrontTheme(
  planId: PlanTierId,
  themeId: StorefrontThemeId,
  subscriptionActive = true
): boolean {
  const effectivePlanId: PlanTierId = !subscriptionActive
    ? planId.startsWith('agency_')
      ? 'agency_starter'
      : planId.startsWith('brand_')
      ? 'brand_free'
      : 'creator_free'
    : planId;

  const theme = getStorefrontTheme(themeId);
  return theme.allowedPlans.includes(effectivePlanId);
}
