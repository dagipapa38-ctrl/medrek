import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Booking, Campaign, MatchBreakdown, SocialPlatform, StorefrontThemeId, VerificationType } from '../shared/types';
import { formatCurrency } from '../shared/plans';
import { normalizeStorefrontThemeId } from '../shared/themes';
import { StorefrontThemeSelector } from '../components/StorefrontThemeSelector';
import { WorkspaceBar } from '../components/WorkspaceBar';

interface CreatorAnalytics {
  metrics: {
    profileViews: number;
    portfolioViews: number;
    savedCount: number;
    applicationCount: number;
    acceptanceRate: number;
    activeCollaborations: number;
    completedCollaborations: number;
    avgCollabValueEtb: number;
    totalEarningsEtb: number;
  };
  opportunities: Array<{ campaign: Campaign; match: MatchBreakdown }>;
  growthSuggestions: Array<{ title: string; action: string; link: string }>;
}

export const CreatorDashboard: React.FC = () => {
  const { user, apiFetch, refreshUser, currency } = useApp();
  const [tab, setTab] = useState<'growth' | 'portfolio' | 'theme' | 'profile' | 'packages' | 'bookings' | 'agencies' | 'verification'>('growth');
  const [analytics, setAnalytics] = useState<CreatorAnalytics | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [agencyRequests, setAgencyRequests] = useState<any[]>([]);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [savingTheme, setSavingTheme] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  // Form states
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgPlatform, setPkgPlatform] = useState<SocialPlatform>('TikTok');
  const [pkgDeliverables, setPkgDeliverables] = useState('');
  const [pkgPrice, setPkgPrice] = useState(4000);

  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>('TikTok');
  const [socialHandle, setSocialHandle] = useState('');
  const [socialFollowers, setSocialFollowers] = useState(15000);
  const [socialViews, setSocialViews] = useState(6000);
  const [socialEr, setSocialEr] = useState(5.2);

  const [verType, setVerType] = useState<VerificationType>('identity');
  const [verLabel, setVerLabel] = useState('');
  const [verSummary, setVerSummary] = useState('');

  const [subUrls, setSubUrls] = useState<Record<string, string>>({});

  // Profile Editor states
  const [profName, setProfName] = useState('');
  const [profHeadline, setProfHeadline] = useState('');
  const [profBio, setProfBio] = useState('');
  const [profLocation, setProfLocation] = useState('');
  const [profAvailable, setProfAvailable] = useState(true);

  // Portfolio item states
  const [portTitle, setPortTitle] = useState('');
  const [portBrand, setPortBrand] = useState('');
  const [portPlatform, setPortPlatform] = useState<SocialPlatform>('TikTok');
  const [portSummary, setPortSummary] = useState('');
  const [portMediaUrl, setPortMediaUrl] = useState('');

  const loadAll = () => {
    if (!user || user.role !== 'creator') return;
    apiFetch<CreatorAnalytics>('/api/analytics/creator').then(setAnalytics).catch(() => {});
    apiFetch<{ bookings: Booking[] }>('/api/bookings').then((d) => setBookings(d.bookings)).catch(() => {});
    apiFetch<{ requests: any[] }>('/api/creator/agency-authorizations').then((d) => setAgencyRequests(d.requests)).catch(() => {});
    apiFetch<{ requests: any[] }>('/api/verifications/me').then((d) => setVerifications(d.requests)).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  useEffect(() => {
    const cp = user?.creatorProfile;
    if (!cp) return;
    setProfName(cp.displayName || '');
    setProfHeadline(cp.headline || '');
    setProfBio(cp.bio || '');
    setProfLocation(cp.location || '');
    setProfAvailable(Boolean(cp.available));
  }, [user?.creatorProfile?.id, user?.creatorProfile?.displayName, user?.creatorProfile?.headline, user?.creatorProfile?.bio, user?.creatorProfile?.location, user?.creatorProfile?.available]);

  if (!user || user.role !== 'creator') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Creator Dashboard</h1>
        <p className="text-sm text-slate-500">Sign in with a Creator account to access Growth & Opportunities.</p>
        <Link to="/login" className="btn-liquid-violet inline-block px-5 py-2.5 rounded-xl text-white text-xs font-semibold">
          Go to Login
        </Link>
      </div>
    );
  }

  const creator = user.creatorProfile;

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/creator/packages', {
        method: 'POST',
        body: JSON.stringify({
          title: pkgTitle,
          platform: pkgPlatform,
          deliverables: pkgDeliverables,
          priceEtb: pkgPrice,
        }),
      });
      setPkgTitle(''); setPkgDeliverables('');
      setMsg('Advertising package published.');
      await refreshUser();
      loadAll();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleAddSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/creator/social-accounts', {
        method: 'POST',
        body: JSON.stringify({
          platform: socialPlatform,
          handle: socialHandle,
          followers: socialFollowers,
          avgViews: socialViews,
          engagementRate: socialEr,
        }),
      });
      setSocialHandle('');
      setMsg('Social account linked (marked Self-reported until verified).');
      await refreshUser();
      loadAll();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleBookingAction = async (bookingId: string, action: string) => {
    setErr(''); setMsg('');
    try {
      await apiFetch(`/api/bookings/${bookingId}/action`, {
        method: 'PATCH',
        body: JSON.stringify({
          action,
          submissionUrl: subUrls[bookingId] || '',
          submissionNotes: 'Submitted via Creator Dashboard',
        }),
      });
      setMsg(`Collaboration updated (${action}).`);
      loadAll();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleAgencyDecision = async (reqId: string, decision: 'authorized' | 'revoked') => {
    await apiFetch(`/api/creator/agency-authorizations/${reqId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    await refreshUser();
    loadAll();
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/verifications', {
        method: 'POST',
        body: JSON.stringify({
          verificationType: verType,
          targetLabel: verLabel,
          evidenceSummary: verSummary,
        }),
      });
      setVerLabel(''); setVerSummary('');
      setMsg('Verification request submitted for independent admin review.');
      loadAll();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleSaveTheme = async (themeStyle: StorefrontThemeId) => {
    setErr(''); setMsg('');
    setSavingTheme(true);
    try {
      await apiFetch('/api/creator/theme', {
        method: 'PATCH',
        body: JSON.stringify({ themeStyle }),
      });
      await refreshUser();
      setMsg(`Animated storefront backdrop updated to ${themeStyle}.`);
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setSavingTheme(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/creator/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: profName,
          headline: profHeadline,
          bio: profBio,
          location: profLocation,
          available: profAvailable,
        }),
      });
      await refreshUser();
      setMsg('Public creator profile updated.');
    } catch (error: any) {
      setErr(error.message || 'Unable to update profile.');
    }
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/creator/portfolio', {
        method: 'POST',
        body: JSON.stringify({
          title: portTitle,
          brandName: portBrand,
          platform: portPlatform,
          summary: portSummary,
          mediaUrl: portMediaUrl,
        }),
      });
      setPortTitle(''); setPortBrand(''); setPortSummary(''); setPortMediaUrl('');
      await refreshUser();
      setMsg('Portfolio item added to your public storefront.');
    } catch (error: any) {
      setErr(error.message || 'Unable to add portfolio item.');
    }
  };

  const handleDeletePortfolio = async (id: string) => {
    setErr(''); setMsg('');
    try {
      await apiFetch(`/api/creator/portfolio/${id}`, { method: 'DELETE' });
      await refreshUser();
      setMsg('Portfolio item removed.');
    } catch (error: any) {
      setErr(error.message || 'Unable to remove portfolio item.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <WorkspaceBar />
      <div className="glass-card rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124] dark:text-white">
            Creator Dashboard — <span className="text-gradient-violet">{creator?.displayName || user.name}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Plan: <strong>{user.effectivePlan.name}</strong> ({user.subscriptionActive ? 'Active' : 'Expired'}) ·{' '}
            {creator && <Link to={`/u/${creator.slug}`} className="text-violet-600 dark:text-violet-300 font-semibold hover:underline">View Public Profile</Link>}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['growth', 'Growth & Opportunities'],
            ['portfolio', 'Profile & Portfolio'],
            ['theme', 'Storefront Theme'],
            ['profile', 'Social Accounts'],
            ['packages', 'Packages'],
            ['bookings', `Bookings (${bookings.length})`],
            ['agencies', 'Agencies'],
            ['verification', 'Verification'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                tab === key
                  ? 'btn-liquid-violet text-white'
                  : 'border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-violet-500/10 hover:border-violet-400/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {err && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">{err}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500">{msg}</div>}

      {/* TAB 1: GROWTH & OPPORTUNITIES */}
      {tab === 'growth' && analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ['Profile Views (Platform)', analytics.metrics.profileViews.toLocaleString()],
              ['Saved By Brands', analytics.metrics.savedCount.toLocaleString()],
              ['Applications / Accept Rate', `${analytics.metrics.applicationCount} (${analytics.metrics.acceptanceRate}%)`],
              ['Completed Earnings', formatCurrency(analytics.metrics.totalEarningsEtb, currency)],
            ].map(([label, val]) => (
              <div key={label} className="glass-card card-float-3d p-5 rounded-2xl">
                <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                <div className="font-mono-tabular text-xl font-bold text-[#0E1124] dark:text-white mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Matched Campaign Opportunities ({analytics.opportunities.length})
              </h2>
              {analytics.opportunities.length === 0 ? (
                <p className="text-sm text-slate-500">No open campaigns at this moment.</p>
              ) : (
                <div className="space-y-3">
                  {analytics.opportunities.map(({ campaign, match }) => (
                    <div key={campaign.id} className="glass-card p-5 rounded-2xl space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs text-slate-500">{campaign.brandName} · {campaign.location}</div>
                          <Link to={`/campaigns/${campaign.id}`} className="font-display text-base font-bold text-[#0E1124] dark:text-white hover:text-violet-500 dark:hover:text-violet-300">
                            {campaign.title}
                          </Link>
                        </div>
                        <span className="font-mono-tabular text-xs font-bold text-violet-600 dark:text-violet-300 whitespace-nowrap">
                          {match.score}% Match
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        {match.reasons.length > 0 ? match.reasons.join(' · ') : 'Open to Ethiopian creators'}
                      </div>
                      {match.missingInfo.length > 0 && (
                        <div className="text-[11px] text-amber-500">Note: {match.missingInfo.join(' · ')}</div>
                      )}
                      <div className="pt-2 flex items-center justify-between text-xs">
                        <span className="font-mono-tabular">{campaign.budgetMinEtb.toLocaleString()} – {campaign.budgetMaxEtb.toLocaleString()} ETB</span>
                        <Link to={`/campaigns/${campaign.id}`} className="btn-liquid-violet px-3.5 py-1.5 rounded-lg text-white font-semibold">
                          Apply Now
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Growth Recommendations</h2>
              {analytics.growthSuggestions.length === 0 ? (
                <div className="p-5 glass-card rounded-2xl text-xs text-slate-500">
                  Your creator profile essentials are complete. Keep responding promptly to brand bookings.
                </div>
              ) : (
                <div className="space-y-3">
                  {analytics.growthSuggestions.map((g, i) => (
                    <div key={i} className="p-4 glass-card rounded-2xl space-y-1">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{g.title}</div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{g.action}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROFILE & PORTFOLIO MANAGER */}
      {tab === 'portfolio' && creator && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleSaveProfile} className="lg:col-span-5 p-6 glass-card rounded-2xl space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Edit Public Profile</h2>
            <div>
              <label className="block text-xs font-semibold mb-1">Display Name</label>
              <input type="text" required value={profName} onChange={(e) => setProfName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Headline</label>
              <input type="text" value={profHeadline} onChange={(e) => setProfHeadline(e.target.value)} placeholder="e.g. Ethiopian Comedy & Commercial Skit Creator" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input type="text" value={profLocation} onChange={(e) => setProfLocation(e.target.value)} placeholder="Addis Ababa" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bio</label>
              <textarea rows={4} value={profBio} onChange={(e) => setProfBio(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={profAvailable} onChange={(e) => setProfAvailable(e.target.checked)} className="accent-[#7C3AED]" />
              <span>Available for new brand collaborations</span>
            </label>
            <button type="submit" className="w-full py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
              Save Public Profile
            </button>
          </form>

          <div className="lg:col-span-7 space-y-6">
            <form onSubmit={handleAddPortfolio} className="p-6 glass-card rounded-2xl space-y-3">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Add Portfolio Case Study</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" required value={portTitle} onChange={(e) => setPortTitle(e.target.value)} placeholder="Case study title" className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
                <input type="text" value={portBrand} onChange={(e) => setPortBrand(e.target.value)} placeholder="Brand or campaign format" className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select value={portPlatform} onChange={(e) => setPortPlatform(e.target.value as SocialPlatform)} className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm">
                  <option value="TikTok">TikTok</option>
                  <option value="Instagram">Instagram</option>
                  <option value="YouTube">YouTube</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Telegram">Telegram</option>
                </select>
                <input type="url" value={portMediaUrl} onChange={(e) => setPortMediaUrl(e.target.value)} placeholder="https:// sample video link (optional)" className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
              </div>
              <textarea rows={2} value={portSummary} onChange={(e) => setPortSummary(e.target.value)} placeholder="Short summary of creative format & deliverables" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
              <button type="submit" className="px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
                Add Portfolio Item
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Published Portfolio ({creator.portfolio.length})
              </h3>
              {creator.portfolio.length === 0 ? (
                <p className="text-sm text-slate-500">No portfolio case studies yet. Add your first work above.</p>
              ) : (
                creator.portfolio.map((item) => (
                  <div key={item.id} className="p-4 glass-card rounded-2xl flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-violet-600 dark:text-violet-300 font-semibold">{item.platform} · {item.brandName || 'Showcase Format'}</div>
                      <div className="text-sm font-bold text-[#0F172A] dark:text-white">{item.title}</div>
                      {item.summary && <p className="text-xs text-slate-500 dark:text-slate-400">{item.summary}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePortfolio(item.id)}
                      className="text-xs text-rose-500 hover:underline shrink-0 font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: STOREFRONT LIQUID MOTION THEME */}
      {tab === 'theme' && creator && (
        <section className="p-6 glass-card rounded-2xl">
          <StorefrontThemeSelector
            currentTheme={normalizeStorefrontThemeId(creator.themeStyle)}
            planId={user.effectivePlan.id}
            subscriptionActive={user.subscriptionActive}
            role="creator"
            saving={savingTheme}
            onSelect={handleSaveTheme}
          />
        </section>
      )}

      {/* TAB 2: SOCIAL ACCOUNTS */}
      {tab === 'profile' && creator && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Linked Social Accounts ({creator.socialAccounts.length} / {user.effectivePlan.limits.maxSocialAccounts})
            </h2>
            {creator.socialAccounts.map((sa) => (
              <div key={sa.id} className="p-4 glass-card rounded-2xl flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{sa.platform} · {sa.handle}</div>
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    {sa.followers.toLocaleString()} followers · {sa.avgViews.toLocaleString()} avg views · {sa.trustStatus}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/creator/social-accounts/${sa.id}`, { method: 'DELETE' });
                    await refreshUser();
                  }}
                  className="text-xs text-rose-500 hover:underline"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddSocial} className="lg:col-span-5 p-6 glass-card rounded-2xl space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Add Social Account (No passwords asked)</h3>
            <select
              value={socialPlatform}
              onChange={(e) => setSocialPlatform(e.target.value as SocialPlatform)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
            >
              <option value="TikTok">TikTok</option>
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
              <option value="Facebook">Facebook</option>
              <option value="Telegram">Telegram</option>
            </select>
            <input
              type="text"
              required
              value={socialHandle}
              onChange={(e) => setSocialHandle(e.target.value)}
              placeholder="Handle e.g. @addiscreator"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={socialFollowers} onChange={(e) => setSocialFollowers(Number(e.target.value))} placeholder="Followers" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
              <input type="number" value={socialViews} onChange={(e) => setSocialViews(Number(e.target.value))} placeholder="Avg views" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
              <input type="number" step="0.1" value={socialEr} onChange={(e) => setSocialEr(Number(e.target.value))} placeholder="ER %" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
              Add Social Account
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: ADVERTISING PACKAGES */}
      {tab === 'packages' && creator && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Advertising Packages ({creator.packages.length} / {user.effectivePlan.limits.maxPackages})
            </h2>
            {creator.packages.map((p) => (
              <div key={p.id} className="p-4 glass-card rounded-2xl flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{p.title} ({p.platform})</div>
                  <div className="text-xs text-slate-500">{p.deliverables}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">{p.priceEtb.toLocaleString()} ETB</div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/creator/packages/${p.id}`, { method: 'DELETE' });
                      await refreshUser();
                    }}
                    className="text-xs text-rose-500 hover:underline mt-1"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddPackage} className="lg:col-span-5 p-6 glass-card rounded-2xl space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Publish Package (ETB)</h3>
            <input type="text" required value={pkgTitle} onChange={(e) => setPkgTitle(e.target.value)} placeholder="Package title" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <select value={pkgPlatform} onChange={(e) => setPkgPlatform(e.target.value as SocialPlatform)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm">
              <option value="TikTok">TikTok</option>
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
              <option value="Facebook">Facebook</option>
            </select>
            <textarea rows={2} required value={pkgDeliverables} onChange={(e) => setPkgDeliverables(e.target.value)} placeholder="Deliverables (e.g. 1x 60s video + 2 story mentions)" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <input type="number" min={100} required value={pkgPrice} onChange={(e) => setPkgPrice(Number(e.target.value))} placeholder="Price in ETB" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
              Publish Advertising Package
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: BOOKINGS & DELIVERABLES */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Bookings & Active Collaborations</h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500">No collaboration bookings yet.</p>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="p-5 glass-card rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500">{b.brandName} · Status: <strong>{b.status}</strong></div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{b.title}</h3>
                  </div>
                  <div className="font-mono-tabular text-sm font-bold text-violet-600 dark:text-violet-300">{b.agreedPriceEtb.toLocaleString()} ETB</div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{b.deliverables}</p>
                {b.revisionNotes && <p className="text-xs text-amber-500">Revision note: {b.revisionNotes}</p>}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {!b.creatorConfirmed && b.status !== 'Cancelled' && (
                    <button type="button" onClick={() => handleBookingAction(b.id, 'confirm_agreement')} className="px-3 py-1.5 rounded btn-liquid-violet text-white text-xs font-semibold">
                      Confirm Agreement
                    </button>
                  )}
                  {(b.status === 'In Progress' || b.status === 'Agreed' || b.status === 'Revision Requested') && (
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <input
                        type="url"
                        value={subUrls[b.id] || ''}
                        onChange={(e) => setSubUrls((p) => ({ ...p, [b.id]: e.target.value }))}
                        placeholder="https:// link to submitted draft/post"
                        className="px-3 py-1.5 rounded border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs flex-1 min-w-[200px]"
                      />
                      <button type="button" onClick={() => handleBookingAction(b.id, 'submit_content')} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                        Submit Content
                      </button>
                    </div>
                  )}
                  {b.status !== 'Completed' && b.status !== 'Cancelled' && (
                    <button type="button" onClick={() => handleBookingAction(b.id, 'cancel')} className="px-3 py-1.5 rounded border border-slate-200 dark:border-white/15 text-xs">
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 5: AGENCY AUTHORIZATION CONSENT */}
      {tab === 'agencies' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Agency Representation Authorizations
          </h2>
          <p className="text-xs text-slate-500">
            Agencies can only list or manage your profile after you explicitly authorize them below.
          </p>
          {agencyRequests.length === 0 ? (
            <p className="text-sm text-slate-500">No agency representation invitations.</p>
          ) : (
            agencyRequests.map((reqItem) => (
              <div key={reqItem.id} className="p-4 glass-card rounded-2xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">{reqItem.agency_name}</div>
                  <div className="text-xs text-slate-500">Status: <strong>{reqItem.status}</strong> · {reqItem.commission_note}</div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleAgencyDecision(reqItem.id, 'authorized')} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                    Authorize
                  </button>
                  <button type="button" onClick={() => handleAgencyDecision(reqItem.id, 'revoked')} className="px-3 py-1.5 rounded border border-rose-500/40 text-rose-500 text-xs font-semibold">
                    Revoke / Decline
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 6: VERIFICATION APPLICATIONS */}
      {tab === 'verification' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleVerificationSubmit} className="lg:col-span-5 p-6 glass-card rounded-2xl space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Apply for Verification</h2>
            <p className="text-xs text-slate-500">Badges appear only after independent admin approval. Never share social passwords.</p>
            <select value={verType} onChange={(e) => setVerType(e.target.value as VerificationType)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm">
              <option value="identity">Identity Verified</option>
              <option value="social_account">Social Account Verified</option>
              <option value="audience_stats">Audience Statistics Verified</option>
            </select>
            <input type="text" required value={verLabel} onChange={(e) => setVerLabel(e.target.value)} placeholder="Account handle or ID label" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <textarea rows={3} required value={verSummary} onChange={(e) => setVerSummary(e.target.value)} placeholder="Describe supporting proof (bio verification code, analytics export link, etc.)" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
              Submit Verification Request
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Verification History</h3>
            {verifications.length === 0 ? (
              <p className="text-sm text-slate-500">No verification applications submitted yet.</p>
            ) : (
              verifications.map((v) => (
                <div key={v.id} className="p-4 glass-card rounded-2xl text-xs space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{v.verification_type} — {v.target_label}</span>
                    <span className={v.status === 'approved' ? 'text-emerald-500' : v.status === 'rejected' ? 'text-rose-500' : 'text-amber-500'}>{v.status}</span>
                  </div>
                  <p className="text-slate-500">{v.evidence_summary}</p>
                  {v.review_notes && <p className="text-slate-400">Admin Note: {v.review_notes}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
