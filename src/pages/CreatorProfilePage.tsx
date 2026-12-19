import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FileDown, Palette, Share2, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CreatorProfile, ReviewItem, StorefrontThemeId } from '../shared/types';
import { formatCurrency } from '../shared/plans';
import { getStorefrontTheme, STOREFRONT_THEMES } from '../shared/themes';
import { AnimatedThemeBackdrop } from '../components/AnimatedThemeBackdrop';
import { Breadcrumbs } from '../components/Breadcrumbs';

export const CreatorProfilePage: React.FC = () => {
  const params = useParams<{ slug?: string; username?: string }>();
  const slug = params.username || params.slug;
  const { apiFetch, user, refreshUser, currency, language } = useApp();
  const navigate = useNavigate();

  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bookingPkgId, setBookingPkgId] = useState<string | null>(null);
  const [bookingTitle, setBookingTitle] = useState('');
  const [bookingDeliverables, setBookingDeliverables] = useState('');
  const [bookingPrice, setBookingPrice] = useState(5000);
  const [bookingMsg, setBookingMsg] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [switchingBrand, setSwitchingBrand] = useState(false);

  const [mediaKitOpen, setMediaKitOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<StorefrontThemeId | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setCreator(null);
    setReviews([]);
    setPreviewTheme(null);
    setBookingPkgId(null);
    const safeSlug = encodeURIComponent((slug || '').trim());
    apiFetch<{ creator: CreatorProfile; reviews: ReviewItem[] }>(`/api/creators/${safeSlug}`)
      .then((d) => {
        if (!active) return;
        setCreator(d.creator);
        setReviews(d.reviews);
      })
      .catch((e) => {
        if (!active) return;
        setError(e.message || 'Creator not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, apiFetch]);

  const handleOpenBooking = (pkgId: string | null, title: string, deliverables: string, priceEtb: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingPkgId(pkgId);
    setBookingTitle(title);
    setBookingDeliverables(deliverables);
    setBookingPrice(priceEtb);
    setBookingError('');
    setBookingMsg('');
  };

  const handleSwitchDemoBrand = async () => {
    setSwitchingBrand(true);
    setBookingError('');
    try {
      await apiFetch('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ role: 'brand' }),
      });
      await refreshUser();
    } catch (err: any) {
      setBookingError(err.message || 'Unable to switch to Brand demo account.');
    } finally {
      setSwitchingBrand(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creator) return;
    setBookingError('');
    try {
      await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          creatorId: creator.id,
          packageId: bookingPkgId,
          title: bookingTitle,
          deliverables: bookingDeliverables,
          agreedPriceEtb: bookingPrice,
        }),
      });
      setBookingMsg('Booking request sent! Track negotiations and confirmations in your Brand Dashboard.');
      setTimeout(() => setBookingPkgId(null), 1500);
    } catch (err: any) {
      setBookingError(err.message);
    }
  };

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-slate-500">Loading creator profile...</div>;
  }

  if (error || !creator) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Creator not found</h1>
        <Link to="/explore" className="btn-liquid-violet inline-block px-5 py-2.5 rounded-xl text-white text-sm font-semibold">
          Explore Creators
        </Link>
      </div>
    );
  }

  const displayName = language === 'am' && creator.displayNameAm ? creator.displayNameAm : creator.displayName;
  const bio = language === 'am' && creator.bioAm ? creator.bioAm : creator.bio;
  const activeThemeId = previewTheme ?? creator.themeStyle;
  const activeThemeDef = getStorefrontTheme(activeThemeId);
  const primaryHandle = creator.socialAccounts[0]?.handle;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Explore', to: '/explore' },
          { label: 'Creators', to: '/explore?tab=creators' },
          { label: displayName },
        ]}
      />
      {/* Header Banner with Package-Selected Animated Liquid Background */}
      <div className="glass-card rounded-2xl overflow-hidden shadow-2xl">
        <div className="relative min-h-[13rem] sm:min-h-[14.5rem] overflow-hidden">
          <AnimatedThemeBackdrop themeStyle={activeThemeId} />
          <div className="relative z-20 px-6 pt-5 pb-16 flex flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
              <div className="flex flex-wrap items-center gap-2">
                {creator.promoRank !== null && (
                  <span className="font-mono-tabular font-bold text-amber-300">
                    Promo Rank #{creator.promoRank}
                  </span>
                )}
                {primaryHandle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-white">{primaryHandle}</span>
                  </>
                )}
                {creator.totalLikesLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-emerald-300 font-semibold">
                      {creator.totalLikesLabel} Total Likes ({creator.likeRatio})
                    </span>
                  </>
                )}
              </div>
              <span className="text-[11px] text-white/80">
                Active Theme: <strong>{activeThemeDef.name}</strong> ({activeThemeDef.tierLabel})
              </span>
            </div>

            {/* Interactive Live Theme Switcher so anyone can test liquid photo backdrops */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/85 mr-1">
                <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Preview Backdrop:</span>
              </span>
              {STOREFRONT_THEMES.map((th) => {
                const isActive = activeThemeId === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setPreviewTheme(th.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap ${
                      isActive
                        ? 'bg-white text-slate-950 shadow'
                        : 'bg-black/35 text-white/90 hover:bg-black/55 border border-white/15'
                    }`}
                  >
                    {th.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 pb-6 -mt-12 relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            <img
              src={creator.avatarUrl}
              alt={displayName}
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-2xl object-cover border-4 border-white dark:border-[#0B0F24] bg-slate-900 shadow-2xl ${
                creator.avatarUrl.includes('image_665d0e90') ? 'object-[50%_42%]' : 'object-top'
              }`}
            />
            <div className="space-y-1 pt-2 sm:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {displayName}
                </h1>
                {creator.identityVerified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-500">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    Identity Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {language === 'am' && creator.headlineAm ? creator.headlineAm : creator.headline}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{creator.location}</span>
                <span aria-hidden="true">·</span>
                <span>{creator.creatorType}</span>
                <span aria-hidden="true">·</span>
                <span>{creator.languages.join(', ')}</span>
                <span aria-hidden="true">·</span>
                <span>{creator.available ? 'Available for collaborations' : 'Currently unavailable'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMediaKitOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Media Kit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                setShareCopied(true);
                setTimeout(() => setShareCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{shareCopied ? 'Link Copied' : 'Share'}</span>
            </button>
            {user?.role === 'brand' && (
              <button
                type="button"
                onClick={() => handleOpenBooking('custom', `Custom Collaboration with ${creator.displayName}`, 'Custom campaign deliverables', 5000)}
                className="btn-liquid-violet px-4 py-2 rounded-xl text-white text-xs font-semibold"
              >
                Request Custom Booking
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          {/* Biography, Promo Advantage & Niches */}
          <section className="glass-card p-6 rounded-2xl space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">About & Promotional Edge</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{bio}</p>
            {creator.whyRanked && (
              <div className="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/5 text-xs text-slate-700 dark:text-slate-200">
                <strong className="text-amber-600 dark:text-amber-400">{creator.promoBadge || 'Promotional Positioning'}:</strong>{' '}
                {creator.whyRanked}
              </div>
            )}
            <div className="pt-2 text-xs text-slate-500 dark:text-slate-400">
              Niches: <span className="text-slate-800 dark:text-slate-200 font-medium">{creator.niches.join(' · ')}</span>
            </div>
            {creator.agencyName && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Authorized Agency Representation:{' '}
                <span className="text-violet-600 dark:text-violet-300 font-semibold">{creator.agencyName}</span>
              </div>
            )}
          </section>

          {/* Separated Per-Platform Social Accounts */}
          <section className="glass-card p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Social Platforms & Audience Insights
              </h2>
              <span className="text-xs text-slate-500">Separated per platform</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                    <th className="py-2 pr-4">Platform</th>
                    <th className="py-2 px-3">Handle</th>
                    <th className="py-2 px-3">Followers</th>
                    <th className="py-2 px-3">Avg. Views</th>
                    <th className="py-2 px-3">Engagement</th>
                    <th className="py-2 px-3">Audience</th>
                    <th className="py-2 pl-3">Data Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  {creator.socialAccounts.map((sa) => (
                    <tr key={sa.id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">{sa.platform}</td>
                      <td className="py-3 px-3">{sa.handle}</td>
                      <td className="py-3 px-3 font-mono-tabular">{sa.followers.toLocaleString()}</td>
                      <td className="py-3 px-3 font-mono-tabular">{sa.avgViews.toLocaleString()}</td>
                      <td className="py-3 px-3 font-mono-tabular">{sa.engagementRate}%</td>
                      <td className="py-3 px-3">{sa.audienceLocation} ({sa.audienceAgeRange})</td>
                      <td className="py-3 pl-3 capitalize">
                        {sa.trustStatus === 'verified' ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Verified</span>
                        ) : sa.trustStatus === 'reviewed' ? (
                          <span className="text-sky-600 dark:text-sky-400 font-medium">Admin Reviewed</span>
                        ) : (
                          <span className="text-slate-500">Self-reported</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Portfolio */}
          <section className="glass-card p-6 rounded-2xl space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">Portfolio</h2>
            {creator.portfolio.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No portfolio case studies added yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {creator.portfolio.map((item) => (
                  <div key={item.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/40 dark:bg-white/[0.03] space-y-1.5">
                    <div className="text-xs text-slate-500">{item.platform} · {item.brandName || 'Brand Project'}</div>
                    <h3 className="text-sm font-semibold text-[#0E1124] dark:text-white">{item.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{item.summary}</p>
                    {item.mediaUrl && (
                      <a href={item.mediaUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-600 dark:text-violet-300 hover:underline inline-block pt-1 font-medium">
                        View Sample
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Verified Reviews */}
          <section className="glass-card p-6 rounded-2xl space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Collaboration Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No verified collaboration reviews yet. Reviews are published strictly after completed bookings.
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r.id} className="p-4 rounded-lg border border-slate-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">{r.reviewerName}</span>
                      <span className="font-mono-tabular text-amber-500 font-semibold">{r.overallRating} / 5.0</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Advertising Packages Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="glass-card p-6 rounded-2xl space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">
              Advertising Packages
            </h2>
            {creator.packages.length === 0 ? (
              <p className="text-sm text-slate-500">No fixed packages published yet.</p>
            ) : (
              <div className="space-y-4">
                {creator.packages.map((pkg) => (
                  <div key={pkg.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/40 dark:bg-white/[0.03] space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-violet-600 dark:text-violet-300 font-semibold">{pkg.platform}</div>
                        <h3 className="text-sm font-bold text-[#0E1124] dark:text-white">{pkg.title}</h3>
                      </div>
                      <div className="font-mono-tabular text-sm font-bold text-[#0E1124] dark:text-white whitespace-nowrap">
                        {formatCurrency(pkg.priceEtb, currency)}
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{pkg.deliverables}</p>
                    <div className="text-xs text-slate-500">Turnaround: {pkg.turnaroundDays} days</div>
                    <button
                      type="button"
                      onClick={() => handleOpenBooking(pkg.id, pkg.title, pkg.deliverables, pkg.priceEtb)}
                      className="btn-liquid-violet w-full py-2.5 rounded-xl text-white text-xs font-semibold transition-all"
                    >
                      Book Package
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-5 rounded-2xl space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <h3 className="font-semibold text-slate-900 dark:text-white">Verification Summary</h3>
            <div className="flex items-center justify-between">
              <span>Identity Verified</span>
              <span>{creator.identityVerified ? 'Approved' : 'Not verified'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Social Account Verified</span>
              <span>{creator.socialVerified ? 'Approved' : 'Not verified'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Audience Stats Verified</span>
              <span>{creator.audienceVerified ? 'Approved' : 'Not verified'}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Booking Modal */}
      {bookingPkgId !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#12121A] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Send Booking Request
              </h2>
              <button type="button" onClick={() => setBookingPkgId(null)} aria-label="Close booking modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            {user && user.role !== 'brand' ? (
              <div className="space-y-4">
                <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                  You are signed in as a <strong className="capitalize">{user.role}</strong>. Bookings must be submitted from a <strong>Brand / Business</strong> account.
                </div>
                {bookingError && <p className="text-xs text-rose-500">{bookingError}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setBookingPkgId(null)} className="px-4 py-2 text-xs font-medium">
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={switchingBrand}
                    onClick={handleSwitchDemoBrand}
                    className="btn-liquid-violet px-5 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {switchingBrand ? 'Switching...' : 'Switch to Demo Brand Account'}
                  </button>
                </div>
              </div>
            ) : (
            <form onSubmit={handleSubmitBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Campaign / Booking Title</label>
                <input
                  type="text"
                  required
                  value={bookingTitle}
                  onChange={(e) => setBookingTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Agreed Deliverables</label>
                <textarea
                  rows={3}
                  required
                  value={bookingDeliverables}
                  onChange={(e) => setBookingDeliverables(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Proposed Price (ETB)</label>
                <input
                  type="number"
                  min={100}
                  required
                  value={bookingPrice}
                  onChange={(e) => setBookingPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                />
              </div>
              <p className="text-xs text-slate-500">
                Payment responsibility: Direct brand-to-creator/agency settlement as agreed upon both parties confirming terms. Medrek does not hold escrow.
              </p>
              {bookingError && <p className="text-xs text-rose-500">{bookingError}</p>}
              {bookingMsg && <p className="text-xs text-emerald-500">{bookingMsg}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBookingPkgId(null)} className="px-4 py-2 text-xs font-medium">
                  Cancel
                </button>
                <button type="submit" className="btn-liquid-violet px-5 py-2 rounded-xl text-white text-xs font-semibold">
                  Send Booking Request
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* Downloadable / Printable Media Kit Modal */}
      {mediaKitOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#12121A] p-6 space-y-5 max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Official Creator Media Kit — {creator.displayName}
              </h2>
              <button type="button" onClick={() => setMediaKitOpen(false)} aria-label="Close media kit">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <img src={creator.avatarUrl} alt={creator.displayName} className="w-16 h-16 rounded-lg object-cover" />
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{creator.displayName}</div>
                <div className="text-xs text-slate-500">{creator.location} · {creator.niches.join(', ')}</div>
                <div className="text-xs text-slate-500">Languages: {creator.languages.join(', ')}</div>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{creator.bio}</p>
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Platform Breakdown</h3>
              {creator.socialAccounts.map((sa) => (
                <div key={sa.id} className="flex justify-between text-xs py-1.5 border-b border-slate-100 dark:border-white/5">
                  <span>{sa.platform} ({sa.handle}) — {sa.trustStatus}</span>
                  <span className="font-mono-tabular">{sa.followers.toLocaleString()} followers · {sa.avgViews.toLocaleString()} avg views</span>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Rate Card (ETB)</h3>
              {creator.packages.map((p) => (
                <div key={p.id} className="flex justify-between text-xs py-1.5 border-b border-slate-100 dark:border-white/5">
                  <span>{p.title} ({p.platform})</span>
                  <span className="font-mono-tabular font-semibold">{p.priceEtb.toLocaleString()} ETB</span>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-liquid-violet px-4 py-2 rounded-xl text-white text-xs font-semibold"
              >
                Print / Save PDF Media Kit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
