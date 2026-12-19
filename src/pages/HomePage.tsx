import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Flame,
  Palette,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AiAdvisorResult, CreatorProfile, ReviewItem, SocialPlatform, StorefrontThemeId } from '../shared/types';
import { filterAndSortCreators } from '../shared/matching';
import { STOREFRONT_THEMES, getStorefrontTheme } from '../shared/themes';
import { CreatorCard } from '../components/CreatorCard';
import { AnimatedThemeBackdrop } from '../components/AnimatedThemeBackdrop';

const HERO_CREATOR_SLOTS = [
  {
    slug: 'adonay',
    rank: '#1',
    name: 'Adonay (አዶናይ)',
    handle: '@adonaymada',
    stats: '6.5M · 552.1M Likes',
    img: '/assets/aistudio/image_d6ed8f9c.png',
    objectPos: 'object-[50%_20%]',
    posClass: 'top-8 left-4 xl:left-12 -rotate-3 liquid-float-slow',
  },
  {
    slug: 'comedian-yasino',
    rank: '#2',
    name: 'Comedian Yasino',
    handle: '@comedianyasino',
    stats: '3.1M · 55.7M Likes',
    img: '/assets/aistudio/image_b1469b38.png',
    objectPos: 'object-[50%_18%]',
    posClass: 'top-[276px] left-2 xl:left-4 rotate-2',
  },
  {
    slug: 'yuti-nass',
    rank: '#3',
    name: 'Yuti Nass',
    handle: '@yuti_nass',
    stats: '3.1M · 65.5M Likes',
    img: '/assets/aistudio/image_fa2a8cf2.png',
    objectPos: 'object-[50%_20%]',
    posClass: 'bottom-8 left-6 xl:left-16 -rotate-2 liquid-float-slow',
  },
  {
    slug: 'k-money',
    rank: '#5',
    name: 'K Money',
    handle: '@kmoneyinethiopia',
    stats: '452.5K · 97.2x Ratio',
    img: '/assets/aistudio/image_27550dd4.png',
    objectPos: 'object-[50%_20%]',
    posClass: 'top-8 right-4 xl:right-12 rotate-3',
  },
  {
    slug: 'musse-solomon',
    rank: '#6',
    name: 'Musse Solomon',
    handle: '@mussesolomonsisay',
    stats: '2.1M · 102.9M Likes',
    img: '/assets/aistudio/image_5e440a11.png',
    objectPos: 'object-[50%_20%]',
    posClass: 'top-[276px] right-2 xl:right-4 -rotate-2 liquid-float-slow',
  },
  {
    slug: 'jon-daniel',
    rank: '#7',
    name: 'Jon Daniel',
    handle: '@jon_daniel',
    stats: '4.3M · 88.7M Likes',
    img: '/assets/aistudio/image_d051ba74.png',
    objectPos: 'object-[50%_20%]',
    posClass: 'bottom-8 right-6 xl:right-16 rotate-2',
  },
];

const NICHES = [
  'Fashion', 'Beauty', 'Lifestyle', 'Food', 'Travel', 'Technology',
  'Education', 'Entertainment', 'Comedy', 'Gaming', 'Sports',
  'Business', 'Entrepreneurship', 'Music', 'Automotive', 'Fitness',
  'Product Reviews', 'UGC',
];

const PLATFORMS: Array<{ name: SocialPlatform; descEn: string; descAm: string }> = [
  { name: 'TikTok', descEn: 'Short-form discovery & viral storytelling across Addis Ababa.', descAm: 'አጭር ቪዲዮ እና ፈጣን ተደራሽነት በመላው ኢትዮጵያ።' },
  { name: 'Instagram', descEn: 'Visual lookbooks, Reels, and curated lifestyle partnerships.', descAm: 'የምስል፣ የReels እና የፋሽን ዘመቻዎች።' },
  { name: 'YouTube', descEn: 'In-depth product reviews, tech breakdowns, and podcasts.', descAm: 'ጥልቅ የምርት ግምገማዎች እና ዝርዝር ትንታኔዎች።' },
  { name: 'Facebook', descEn: 'Broad community reach across Ethiopian cities & diaspora.', descAm: 'ሰፊ የማህበረሰብ ተደራሽነት በኢትዮጵያ እና በዲያስፖራ።' },
  { name: 'Telegram', descEn: 'High-intent channel announcements & direct link traffic.', descAm: 'ቀጥተኛ የቻናል ማስታወቂያዎች እና ተሳትፎ።' },
];

export const HomePage: React.FC = () => {
  const { language, t, apiFetch } = useApp();
  const navigate = useNavigate();

  const [heroQuery, setHeroQuery] = useState('');
  const [heroTheme, setHeroTheme] = useState<StorefrontThemeId>('addis-aurora');
  const [creators, setCreators] = useState<CreatorProfile[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);

  // Live preview filter state
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewPlatform, setPreviewPlatform] = useState<SocialPlatform | 'All'>('All');
  const [previewNiche, setPreviewNiche] = useState('All');

  // Homepage AI Creator Advisor quick interactive widget
  const [advisorPrompt, setAdvisorPrompt] = useState(
    'I own a restaurant in Addis Ababa. I want to promote a new menu to young customers. My budget is 10,000 ETB.'
  );
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorError, setAdvisorError] = useState('');
  const [advisorResult, setAdvisorResult] = useState<AiAdvisorResult | null>(null);

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    Promise.all([
      apiFetch<{ creators: CreatorProfile[] }>('/api/creators').then((d) => setCreators(d.creators)),
      apiFetch<{ reviews: ReviewItem[] }>('/api/reviews').then((d) => setReviews(d.reviews)),
    ])
      .catch(() => {})
      .finally(() => setLoadingCreators(false));
  }, [apiFetch]);

  const previewCreators = filterAndSortCreators(creators, {
    q: previewSearch,
    platform: previewPlatform,
    niche: previewNiche,
    sortBy: 'promo_rank',
  }).slice(0, 6);

  const rankedCreators = creators
    .filter((c) => typeof c.promoRank === 'number' && c.promoRank !== null)
    .sort((a, b) => (a.promoRank ?? 999) - (b.promoRank ?? 999));

  const activeHeroTheme = getStorefrontTheme(heroTheme);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroQuery.trim()) params.set('q', heroQuery.trim());
    navigate(`/explore?${params.toString()}`);
  };

  const handleRunAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdvisorError('');
    setAdvisorLoading(true);
    try {
      const res = await apiFetch<AiAdvisorResult>('/api/ai/advisor', {
        method: 'POST',
        body: JSON.stringify({ prompt: advisorPrompt, language }),
      });
      setAdvisorResult(res);
    } catch (err: any) {
      setAdvisorError(err.message || 'AI Advisor unavailable.');
    } finally {
      setAdvisorLoading(false);
    }
  };

  const faqs = [
    {
      q: language === 'am' ? 'መድረክ ለማን ነው?' : 'Who is መድረክ (Medrek) built for?',
      a:
        language === 'am'
          ? 'መድረክ ለኢትዮጵያ የይዘት ፈጣሪዎች፣ ፈቃድ ላላቸው የታለንት ኤጀንሲዎች እና ብራንዶች የተገነባ የኢንፍሉዌንሰር ማርኬቲንግ መድረክ ነው።'
          : 'Medrek connects three groups in Ethiopia: influencers & content creators, authorized talent agencies, and brands/businesses launching paid creator-led campaigns.',
    },
    {
      q: language === 'am' ? 'የታነሙ የፈሳሽ ገጽ ገጽታዎች (Animated Themes) እንዴት ይከፈታሉ?' : 'How do package-based animated liquid themes work?',
      a:
        language === 'am'
          ? 'ማንኛውም ሰው በመድረኩ ላይ ያሉትን 6 የታነሙ የፈሳሽ ገጽ ገጽታዎች መሞከር ይችላል። ፈጣሪዎች እና ኤጀንሲዎች ግን በወርሃዊ የETB ፓኬጃቸው መሰረት የተከፈቱ ገጽታዎችን በይፋዊ ፕሮፋይላቸው ላይ ማስቀመጥ ይችላሉ።'
          : 'Visitors can preview all 6 animated liquid backdrop themes live. Creators and Agencies unlock and save themes permanently on their public storefront based on their active monthly ETB package (Free, Starter, Pro, or Elite).',
    },
    {
      q: language === 'am' ? 'ደንበኞች የሚከፈልባቸው ስራዎችን እንዴት ይለጥፋሉ? ፈጣሪዎችስ?' : 'How do clients post paid jobs and creators apply to earn ETB?',
      a:
        language === 'am'
          ? 'ደንበኞች በ/post-job ገጽ ላይ በETB በጀት ስራ መለጠፍ ይችላሉ፤ ፈጣሪዎች ደግሞ በዘመቻዎች ገጽ ላይ የETB ዋጋቸውን በማስገባት በቀጥታ ማመልከት ይችላሉ።'
          : 'Clients and businesses use Post a Job (/post-job) to publish campaigns with verified positive ETB budgets. Creators browse open briefs and submit proposals stating their exact ETB fee.',
    },
    {
      q: language === 'am' ? 'ክፍያዎች እና የደንበኝነት ምዝገባዎች እንዴት ይሰራሉ?' : 'How do ETB subscriptions and manual Telebirr/CBE Birr payments work?',
      a:
        language === 'am'
          ? 'ወርሃዊ ክፍያዎች በኢትዮጵያ ብር በቴሌብር ወይም በሲቢኢ ብር ይከፈላሉ። የግብይት ማጣቀሻው በአስተዳዳሪ ከተረጋገጠ በኋላ እቅድዎ ይነቃል።'
          : 'Monthly plans are priced in Ethiopian Birr (ETB). Select your plan, send payment via Telebirr or CBE Birr, and submit your unique transaction reference. Paid plans activate after administrator verification.',
    },
  ];

  return (
    <div className="overflow-x-hidden">
      {/* SECTION 2: LIQUID VIOLET LUXURY HERO WITH 3D FLOATING ETHIOPIAN CREATORS */}
      <section className="relative min-h-[680px] lg:min-h-[820px] flex items-center justify-center section-midnight border-b border-violet-500/20 overflow-hidden py-16 lg:py-24 text-white">
        <AnimatedThemeBackdrop themeStyle={heroTheme} />
        <div className="liquid-blob-a pointer-events-none absolute -top-32 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#7C3AED]/25 blur-[120px]" />
        <div className="liquid-blob-b pointer-events-none absolute -bottom-24 right-1/4 w-[26rem] h-[26rem] rounded-full bg-[#A855F7]/20 blur-[120px]" />

        {/* Floating real Ethiopian Promo Rank portraits framing the hero on desktop */}
        <div className="hidden lg:block absolute inset-0 max-w-[1400px] mx-auto pointer-events-none">
          {HERO_CREATOR_SLOTS.map((slot, idx) => (
            <motion.div
              key={slot.slug}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              className={`absolute ${slot.posClass} pointer-events-auto`}
            >
              <Link
                to={`/u/${slot.slug}`}
                aria-label={`View profile of ${slot.name} (${slot.handle})`}
                className="group card-float-3d block w-36 xl:w-44 aspect-[4/4.5] rounded-2xl overflow-hidden border border-violet-400/30 bg-[#0B0F24]/90 shadow-[0_24px_60px_rgba(124,58,237,0.28)] transition-all duration-300 hover:scale-[1.05] hover:border-violet-300/80"
              >
                <img
                  src={slot.img}
                  alt={slot.name}
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${slot.objectPos} transition-transform duration-500 group-hover:scale-105`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
                <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/70 border border-white/15 text-[10px] font-mono-tabular font-bold text-amber-300">
                  {slot.rank}
                </span>
                <div className="absolute bottom-2 left-2.5 right-2.5 text-white">
                  <div className="text-xs font-bold truncate">{slot.name}</div>
                  <div className="text-[11px] font-mono-tabular text-violet-300 truncate">{slot.handle}</div>
                  <div className="text-[10px] font-mono-tabular text-slate-300 truncate">{slot.stats}</div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Center Hero Core */}
        <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300 mb-3">
            Ethiopia’s Verified Creator Promo Rank & Paid Brand Marketplace
          </p>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-white text-balance"
          >
            {t('heroTitlePre')}{' '}
            <span className="text-gradient-violet">
              {t('heroTitleAccent')}
            </span>{' '}
            {t('heroTitlePost')}
          </motion.h1>

          <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-xl mx-auto leading-relaxed">
            {t('heroSubtitle')}
          </p>

          {/* Search bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-8 flex items-center gap-2 p-1.5 rounded-xl bg-white/95 dark:bg-white/[0.08] border border-white/25 shadow-xl max-w-xl mx-auto backdrop-blur-md"
          >
            <Search className="w-4 h-4 ml-3 text-slate-400 shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder={t('heroSearchPlaceholder')}
              aria-label="Search Ethiopian creators"
              className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none min-w-0"
            />
            <button
              type="submit"
              className="btn-liquid-violet px-5 py-2.5 rounded-xl text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              {t('searchBtn')}
            </button>
          </form>

          {/* Single Prominent Primary CTA + Subtle Secondary Link */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/explore"
              className="btn-liquid-violet inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold whitespace-nowrap"
            >
              <span>{t('ctaDiscover')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/campaigns?tab=post"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-200 hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
            >
              <Briefcase className="w-4 h-4 opacity-80" aria-hidden="true" />
              <span>{t('ctaPostJob')}</span>
            </Link>
          </div>

          {/* Interactive Live Animated Liquid Theme Switcher Strip */}
          <div className="mt-7 p-3 rounded-2xl border border-white/15 bg-black/45 backdrop-blur-md max-w-xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 px-1 mb-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Palette className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
                Live Storefront Motion Backdrop: {activeHeroTheme.name}
              </span>
              <Link to="/pricing" className="font-mono-tabular text-amber-300 hover:underline">
                Unlocked on {activeHeroTheme.tierLabel} →
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Preview animated liquid themes">
              {STOREFRONT_THEMES.map((theme) => {
                const active = heroTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setHeroTheme(theme.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                      active
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-tr ${theme.swatchGradient} shrink-0`} />
                    <span>{theme.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile & Tablet Grid of the 6 Top Ethiopian Creators */}
          <div className="mt-9 lg:hidden grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {HERO_CREATOR_SLOTS.map((slot) => (
              <Link
                key={slot.slug}
                to={`/u/${slot.slug}`}
                className="relative aspect-[3/4] rounded-lg overflow-hidden border border-white/20 bg-slate-950"
              >
                <img
                  src={slot.img}
                  alt={slot.name}
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${slot.objectPos}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-black/70 text-[9px] font-mono-tabular font-bold text-amber-300">
                  {slot.rank}
                </span>
                <div className="absolute bottom-1.5 left-1.5 right-1.5 text-left">
                  <div className="text-[10px] font-semibold text-white truncate">{slot.name.split(' ')[0]}</div>
                  <div className="text-[9px] font-mono-tabular text-violet-300 truncate">{slot.handle}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PROMO RANK TOP CREATORS LEADERBOARD — WARM IVORY EDITORIAL SECTION */}
      <section className="section-ivory py-20 border-b border-[#0E1124]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 mb-1.5">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>Ethiopia Promo Rank Leaderboard · 100% Matched Handles & Performance</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124]">
                Top Ranked Ethiopian Creators for Brand Launches
              </h2>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-900 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Explore Full Directory</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {rankedCreators.length > 0 && (
            <div className="glass-card-ivory overflow-x-auto rounded-2xl shadow-[0_18px_50px_rgba(14,17,36,0.08)]">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#0E1124]/10 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-4">Rank</th>
                    <th className="py-3.5 px-4">Creator & Handle</th>
                    <th className="py-3.5 px-4">Followers</th>
                    <th className="py-3.5 px-4">Total Likes & Ratio</th>
                    <th className="py-3.5 px-4">Why Ranked for Promotions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0E1124]/10 text-xs">
                  {rankedCreators.map((c) => {
                    const mainSocial = c.socialAccounts[0];
                    const followersDisplay = mainSocial
                      ? mainSocial.followers >= 1_000_000
                        ? `${(mainSocial.followers / 1_000_000).toFixed(1)}M`
                        : `${(mainSocial.followers / 1_000).toFixed(1)}K`
                      : '—';
                    const isAbenis = c.slug === 'abenisworld';
                    const isYasino = c.slug === 'comedian-yasino';
                    const focusClass = isAbenis
                      ? 'object-[50%_42%]'
                      : isYasino
                      ? 'object-[50%_18%]'
                      : 'object-[50%_20%]';

                    return (
                      <tr
                        key={c.id}
                        onClick={() => navigate(`/u/${c.slug}`)}
                        className="cursor-pointer hover:bg-violet-500/[0.06] transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono-tabular font-bold text-violet-700 whitespace-nowrap">
                          #{c.promoRank}
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/u/${c.slug}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-3 group"
                          >
                            <img
                              src={c.avatarUrl}
                              alt={c.displayName}
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className={`w-10 h-10 rounded-xl object-cover ${focusClass} border border-violet-500/20 shrink-0`}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[#0E1124] group-hover:text-violet-700 transition-colors truncate">
                                {c.displayName}
                              </div>
                              <div className="font-mono-tabular text-[11px] text-slate-600">
                                {mainSocial?.handle || c.slug}
                              </div>
                            </div>
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular font-semibold text-[#0E1124] whitespace-nowrap">
                          {followersDisplay}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular whitespace-nowrap">
                          <div className="font-semibold text-[#0E1124]">{c.totalLikesLabel || '—'}</div>
                          <div className="text-[11px] text-violet-700 font-semibold">{c.likeRatio || ''}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 max-w-md">
                          <span className="font-semibold text-[#0E1124]">{c.promoBadge}: </span>
                          {c.whyRanked}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3 & 6: LIVE CREATOR DISCOVERY PREVIEW — DEEP MIDNIGHT NAVY BAND */}
      <section className="section-midnight py-20 border-b border-violet-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-20">
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {t('livePreviewTitle')}
                </h2>
                <p className="mt-2 text-sm text-slate-300 max-w-2xl">
                  {t('livePreviewSubtitle')}
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-300 hover:text-white hover:underline whitespace-nowrap"
              >
                <span>Open Full Explore Hub</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Live Filter Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8 p-4 rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-xl">
              <input
                type="text"
                value={previewSearch}
                onChange={(e) => setPreviewSearch(e.target.value)}
                placeholder="Filter by city, name, or keyword..."
                aria-label="Filter creators preview"
                className="px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/[0.06] text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-violet-400"
              />
              <select
                value={previewPlatform}
                onChange={(e) => setPreviewPlatform(e.target.value as SocialPlatform | 'All')}
                aria-label="Filter by social platform"
                className="px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B0F24] text-sm text-white focus:outline-none focus:border-violet-400"
              >
                <option value="All">All Platforms</option>
                <option value="TikTok">TikTok</option>
                <option value="Instagram">Instagram</option>
                <option value="YouTube">YouTube</option>
                <option value="Facebook">Facebook</option>
              </select>
              <select
                value={previewNiche}
                onChange={(e) => setPreviewNiche(e.target.value)}
                aria-label="Filter by niche"
                className="px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B0F24] text-sm text-white focus:outline-none focus:border-violet-400"
              >
                <option value="All">All Creator Niches</option>
                {NICHES.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            {loadingCreators ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-80 rounded-2xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : previewCreators.length === 0 ? (
              <div className="p-10 text-center rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-xl">
                <p className="text-sm text-slate-300">
                  No creators matched those filters. Reset filters or explore the full directory.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSearch('');
                    setPreviewPlatform('All');
                    setPreviewNiche('All');
                  }}
                  className="btn-liquid-violet mt-4 px-4 py-2 text-xs font-semibold rounded-xl text-white"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {previewCreators.map((c) => (
                  <CreatorCard key={c.id} creator={c} />
                ))}
              </div>
            )}
          </div>

          {/* 3-WEEK BRAND BOOST SPRINT PLANNER */}
          <div className="p-8 sm:p-10 rounded-3xl border border-violet-400/25 bg-gradient-to-br from-[#0F1330]/90 via-[#1C1240]/85 to-[#0B0F24]/95 text-white space-y-8 relative overflow-hidden shadow-[0_30px_90px_rgba(124,58,237,0.25)]">
            <div className="liquid-blob-a pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-violet-600/35 blur-3xl" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-300">
                  <Rocket className="w-4 h-4" aria-hidden="true" />
                  <span>3-Week Brand Boost Sprint · Actionable Launch Playbook</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Boost Brand Awareness Across Ethiopia in 3 Structured Weeks
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Pair nationwide flagship voices with high-converting storytellers and budget-friendly secondary creators in one paid job brief.
                </p>
              </div>
              <div className="shrink-0">
                <Link
                  to="/campaigns?tab=post"
                  className="btn-liquid-violet inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold whitespace-nowrap"
                >
                  <span>Start a Paid Brief</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="card-float-3d p-5 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-violet-300">
                  <span className="inline-flex items-center gap-1.5"><Flame className="w-3.5 h-3.5" aria-hidden="true" /> Week 1 · Hero Reach & Trust</span>
                  <span className="font-mono-tabular text-slate-400">Days 1–7</span>
                </div>
                <h3 className="font-display text-base font-bold text-white">Flagship Hook + Platform Explainer</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Kick off nationwide eyes with <strong>#1 Adonay (@adonaymada)</strong> alongside clear Ethiopian business explainer storytelling by <strong>#6 Musse Solomon (@mussesolomonsisay)</strong> or <strong>#7 Jon Daniel (@jon_daniel)</strong>.
                </p>
              </div>

              <div className="card-float-3d p-5 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-fuchsia-300">
                  <span className="inline-flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> Week 2 · Commercial Conversion</span>
                  <span className="font-mono-tabular text-slate-400">Days 8–14</span>
                </div>
                <h3 className="font-display text-base font-bold text-white">High-Retention Skits & Street Proof</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Turn awareness into inquiries via <strong>#2 Comedian Yasino (@comedianyasino)</strong>, native punchlines from <strong>#4 Master Abinet Kebede (@masterabinetkebede)</strong>, and high-ROI street interviews by <strong>#5 K Money (@kmoneyinethiopia)</strong>.
                </p>
              </div>

              <div className="card-float-3d p-5 rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-md space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-300">
                  <span className="inline-flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Week 3 · Mass Wave & Retargeting</span>
                  <span className="font-mono-tabular text-slate-400">Days 15–21</span>
                </div>
                <h3 className="font-display text-base font-bold text-white">Hashtag Momentum & Volume Push</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Sustain everyday consumer recall with <strong>#8 Lij Dawud (@lij.dawud)</strong>, <strong>#9 Bertemios (@bertemios)</strong>, youth lifestyle partner <strong>#3 Yuti Nass (@yuti_nass)</strong>, and budget-friendly volume via <strong>#11 Abenisworld (@abenisworld)</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: INTERACTIVE AI CREATOR ADVISOR — WARM IVORY EDITORIAL SECTION */}
      <section className="section-ivory border-b border-[#0E1124]/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-700">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Bilingual English & አማርኛ Intelligence</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124] text-balance">
              {t('advisorTitle')}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {t('advisorSubtitle')}
            </p>
            <ul className="space-y-2 text-sm text-slate-800 pt-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-violet-500 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Recommends strictly from registered database creators</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-violet-500 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Prioritizes relevance & budget fit over subscription tier</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-violet-500 mt-0.5 shrink-0" aria-hidden="true" />
                <span>Clearly flags self-reported vs. verified audience data</span>
              </li>
            </ul>
            <div className="pt-2">
              <Link
                to="/ai-advisor"
                className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline"
              >
                <span>Open Full AI Campaign Planner</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 glass-card-ivory rounded-2xl p-6 shadow-[0_18px_50px_rgba(14,17,36,0.08)]">
            <form onSubmit={handleRunAdvisor} className="space-y-4">
              <label className="block text-xs font-semibold text-[#0E1124]">
                Describe your campaign brief, target city, and ETB budget
              </label>
              <textarea
                rows={3}
                value={advisorPrompt}
                onChange={(e) => setAdvisorPrompt(e.target.value)}
                className="w-full rounded-xl border border-[#0E1124]/15 bg-white/85 p-3.5 text-sm text-[#0E1124] focus:outline-none focus:border-violet-600"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  Grounded in live Ethiopian creator records · Currency: ETB
                </span>
                <button
                  type="submit"
                  disabled={advisorLoading}
                  className="btn-liquid-violet px-5 py-2.5 rounded-xl disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap"
                >
                  {advisorLoading ? 'Analyzing Database...' : t('advisorCta')}
                </button>
              </div>
            </form>

            {advisorError && (
              <div className="mt-4 p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
                {advisorError}
              </div>
            )}

            {advisorResult && (
              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-white/10 space-y-4">
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {advisorResult.summary}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {advisorResult.recommendations.map((rec) => (
                    <Link
                      key={rec.creatorId}
                      to={`/u/${rec.creatorSlug}`}
                      className="flex items-start gap-3 p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 hover:border-violet-500 bg-slate-50 dark:bg-white/[0.03]"
                    >
                      <img
                        src={rec.avatarUrl}
                        alt={rec.displayName}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {rec.displayName}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {rec.matchRationale}
                        </div>
                        {rec.estimatedPackageEtb !== null && (
                          <div className="text-xs font-mono-tabular text-violet-600 dark:text-violet-400 mt-1">
                            From {rec.estimatedPackageEtb.toLocaleString()} ETB
                          </div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {advisorResult.accuracyDisclaimer}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 4: WHY THE PLATFORM EXISTS — WARM IVORY */}
      <section className="section-ivory pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124]">
              {t('whyExistsTitle')}
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              Replacing scattered DMs and guesswork with structured discovery, transparent packages in ETB, and verified workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="glass-card-ivory p-7 rounded-2xl space-y-4">
              <h3 className="font-display text-lg font-bold text-[#0E1124]">
                {t('whyBrandsTitle')}
              </h3>
              <ul className="space-y-3 text-sm text-slate-700">
                <li>01. Search creators by platform, niche, Ethiopian city, language, and ETB budget.</li>
                <li>02. Compare separated per-platform audience metrics instead of misleading combined totals.</li>
                <li>03. Publish campaigns, shortlist applicants, and track deliverables in one workspace.</li>
                <li>04. Distinguish self-reported stats from admin-reviewed and verified accounts.</li>
              </ul>
            </div>

            <div className="glass-card-ivory p-7 rounded-2xl space-y-4">
              <h3 className="font-display text-lg font-bold text-[#0E1124]">
                {t('whyCreatorsTitle')}
              </h3>
              <ul className="space-y-3 text-sm text-slate-700">
                <li>01. Present a credible public profile, advertising packages in ETB, and downloadable media kit.</li>
                <li>02. Discover legitimate brand campaigns with explainable Growth & Opportunities match scores.</li>
                <li>03. Manage direct bookings, revisions, and agreements without sharing private contact details early.</li>
                <li>04. Control agency representation—only explicitly authorized agencies can represent your profile.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7 & 8: EXPLORE BY PLATFORM & 18 CREATOR NICHES — DEEP MIDNIGHT NAVY */}
      <section className="section-midnight border-y border-violet-500/20 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-6">
              {t('platformsTitle')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {PLATFORMS.map((p) => (
                <Link
                  key={p.name}
                  to={`/explore?platform=${encodeURIComponent(p.name)}`}
                  className="card-float-3d p-5 rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-md hover:border-violet-400/70 transition-all"
                >
                  <div className="font-display text-base font-bold text-white">
                    {p.name}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {language === 'am' ? p.descAm : p.descEn}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-6">
              {t('nichesTitle')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {NICHES.map((niche) => (
                <Link
                  key={niche}
                  to={`/explore?niche=${encodeURIComponent(niche)}`}
                  className="px-4 py-3 rounded-xl border border-white/15 bg-white/[0.05] backdrop-blur-sm text-xs font-semibold text-slate-100 hover:border-violet-400 hover:bg-violet-500/20 transition-all text-center"
                >
                  {niche}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9–16: HOW IT WORKS + TRUST + FAQ — WARM IVORY */}
      <section className="section-ivory py-20 space-y-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124] mb-8">
              {t('howItWorksTitle')}
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="glass-card-ivory p-7 rounded-2xl">
                <h3 className="font-display text-base font-bold text-[#0E1124] mb-4">For Brands (5 Steps)</h3>
                <ol className="space-y-3 text-sm text-slate-700">
                  <li>1. Describe your campaign brief or ask the AI Creator Advisor.</li>
                  <li>2. Discover suitable Ethiopian creators across TikTok, Instagram, and YouTube.</li>
                  <li>3. Compare audience fit and ETB package rates side by side.</li>
                  <li>4. Send direct booking requests or review campaign applications.</li>
                  <li>5. Confirm terms, review submitted content, and complete collaborations.</li>
                </ol>
              </div>
              <div className="glass-card-ivory p-7 rounded-2xl">
                <h3 className="font-display text-base font-bold text-[#0E1124] mb-4">For Creators (5 Steps)</h3>
                <ol className="space-y-3 text-sm text-slate-700">
                  <li>1. Build your creator profile, niches, and transparent ETB packages.</li>
                  <li>2. Showcase per-platform social stats and build your media kit.</li>
                  <li>3. Explore matched brand campaigns in Growth & Opportunities.</li>
                  <li>4. Submit tailored proposals and negotiate deliverables cleanly.</li>
                  <li>5. Deliver content, earn verified reviews, and optionally authorize an agency.</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Agencies spotlight */}
          <div className="p-8 sm:p-10 rounded-3xl border border-violet-500/30 bg-[#0B0F24] text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-[0_24px_70px_rgba(124,58,237,0.22)]">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-300">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Talent & Influencer Agencies</span>
              </div>
              <h3 className="font-display text-2xl font-bold">
                Manage authorized Ethiopian talent in one agency workspace.
              </h3>
              <p className="text-sm text-slate-300">
                Invite creators, coordinate multi-brand campaigns, and manage team permissions—while guaranteeing only explicitly authorized creators appear on your roster.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                to="/explore?tab=agencies"
                className="btn-liquid-violet inline-block px-5 py-2.5 rounded-xl text-white text-sm font-semibold whitespace-nowrap"
              >
                Explore Agencies
              </Link>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 mb-2">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Independent Admin Review · No Passwords Requested</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124] mb-6">
              {t('trustTitle')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                ['Identity Verified', 'Confirms the legal identity of the individual creator.'],
                ['Social Account Verified', 'Confirms genuine ownership of linked TikTok/IG/YouTube handles.'],
                ['Audience Stats Verified', 'Admin-reviewed audience insights distinct from self-reported metrics.'],
                ['Agency Verified', 'Confirms registered agency business identity and leadership.'],
                ['Brand Verified', 'Confirms legitimate Ethiopian or international business status.'],
              ].map(([title, desc]) => (
                <div key={title} className="glass-card-ivory p-5 rounded-2xl">
                  <h3 className="text-sm font-bold text-[#0E1124]">{title}</h3>
                  <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-4">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124]">
                {t('whyChooseTitle')}
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-700 pt-2">
                <li>· AI-powered creator discovery grounded in real database records</li>
                <li>· Built specifically for Ethiopia’s creator ecosystem (Addis Ababa first)</li>
                <li>· Transparent collaboration packages priced in Ethiopian Birr (ETB)</li>
                <li>· Bilingual English and Amharic (አማርኛ) experience across every page</li>
                <li>· Telebirr & CBE Birr manual verification with audit trails</li>
                <li>· Dedicated dashboards for Creators, Agencies, Brands, and Admins</li>
              </ul>
              {reviews.length > 0 && (
                <div className="pt-4 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#0E1124]">{t('testimonialsTitle')}</h3>
                  {reviews.slice(0, 2).map((r) => (
                    <div key={r.id} className="glass-card-ivory p-4 rounded-xl text-xs">
                      <div className="flex justify-between font-semibold text-[#0E1124]">
                        <span>{r.reviewerName}</span>
                        <span className="font-mono-tabular text-amber-600">{r.overallRating} / 5.0</span>
                      </div>
                      <p className="mt-1.5 text-slate-700">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124] mb-4">
                {t('faqTitle')}
              </h2>
              {faqs.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="glass-card-ivory rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#0E1124]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-violet-700 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-700 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 17: FINAL LIQUID VIOLET CTA BAND */}
      <section className="relative overflow-hidden section-midnight border-t border-violet-500/30 text-white py-24">
        <div className="liquid-blob-b pointer-events-none absolute -top-24 left-1/3 w-96 h-96 rounded-full bg-violet-600/30 blur-[120px]" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-balance">
            {t('finalCtaTitle')}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            {t('finalCtaSubtitle')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/explore"
              className="btn-liquid-violet inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-white text-sm font-semibold"
            >
              <span>{t('ctaDiscover')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/register"
              className="text-sm font-medium text-violet-200 hover:text-white underline-offset-4 hover:underline"
            >
              Create free account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
