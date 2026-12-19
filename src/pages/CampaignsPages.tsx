import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Campaign, CampaignApplication } from '../shared/types';
import { formatCurrency } from '../shared/plans';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PostJobPage } from './PostJobPage';

type CampaignsTab = 'open' | 'post' | 'applications';

export const CampaignsPage: React.FC = () => {
  const { apiFetch, currency, user } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as CampaignsTab | null;
  const activeTab: CampaignsTab =
    rawTab && ['open', 'post', 'applications'].includes(rawTab) ? rawTab : 'open';

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [myApps, setMyApps] = useState<CampaignApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('All');

  useEffect(() => {
    apiFetch<{ campaigns: Campaign[] }>('/api/campaigns')
      .then((d) => setCampaigns(d.campaigns))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch]);

  useEffect(() => {
    if (activeTab !== 'applications' || !user) return;
    if (user.role === 'creator') {
      apiFetch<{ applications: CampaignApplication[] }>('/api/applications/me')
        .then((d) => setMyApps(d.applications || []))
        .catch(() => setMyApps([]));
    } else if (user.role === 'brand') {
      apiFetch<{ applications: CampaignApplication[] }>('/api/analytics/brand')
        .then((d) => setMyApps(d.applications || []))
        .catch(() => setMyApps([]));
    }
  }, [activeTab, user, apiFetch]);

  const setTab = (next: CampaignsTab) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params);
  };

  const filtered = campaigns.filter((c) => {
    if (search.trim()) {
      const hay = `${c.title} ${c.description} ${c.brandName} ${c.niches.join(' ')}`.toLowerCase();
      if (!hay.includes(search.trim().toLowerCase())) return false;
    }
    if (platform !== 'All' && !c.platforms.includes(platform as any)) return false;
    return true;
  });

  const tabs: Array<{ key: CampaignsTab; label: string }> = [
    { key: 'open', label: `Open Campaigns (${campaigns.length})` },
    { key: 'post', label: 'Post a Campaign' },
    { key: 'applications', label: user?.role === 'brand' ? 'Received Proposals' : 'My Applications' },
  ];

  return (
    <div className="min-h-screen">
      {/* Unified Campaigns Tab Bar */}
      <div className="border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div role="tablist" aria-label="Campaign views" className="flex items-center gap-6 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(tab.key)}
                  className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selected
                      ? 'text-violet-600 dark:text-violet-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                  {selected && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#7C3AED] dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === 'post' && <PostJobPage />}

      {activeTab === 'open' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
                Open Paid Campaigns
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Select any campaign brief to inspect deliverables, budget, deadline, and submit your ETB proposal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('post')}
              className="btn-liquid px-4 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Post a Paid Brief
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaigns by title, niche, or brand..."
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 glass-card text-sm"
            />
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 glass-card text-sm"
            >
              <option value="All">All Platforms</option>
              <option value="TikTok">TikTok</option>
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
              <option value="Facebook">Facebook</option>
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((n) => (
                <div key={n} className="h-44 rounded-xl bg-slate-200 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card text-center text-sm text-slate-500">
              No campaigns match your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filtered.map((c) => (
                <Link
                  key={c.id}
                  to={`/campaigns/${c.id}`}
                  className="group p-6 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card flex flex-col justify-between gap-4 hover:border-violet-500 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A] dark:text-slate-200">
                        {c.brandName}
                        {c.brandVerified && <ShieldCheck className="w-3.5 h-3.5 text-violet-500" aria-hidden="true" />}
                      </span>
                      <span className={c.status === 'Active' ? 'text-violet-600 dark:text-violet-300 font-semibold' : 'text-[#D97706]'}>
                        {c.status}
                      </span>
                    </div>

                    <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
                      {c.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{c.objective}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.platforms.join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.niches.join(', ')}</span>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{c.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                      {formatCurrency(c.budgetMinEtb, currency)} – {formatCurrency(c.budgetMaxEtb, currency)}
                    </div>
                    <div className="text-slate-500 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" /> {c.location}</span>
                      <span className="inline-flex items-center gap-1"><Calendar className="w-3 h-3" aria-hidden="true" /> Due {c.deadline}</span>
                      <span className="font-mono-tabular">{c.applicationCount} applied</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'applications' && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">
              {user?.role === 'brand' ? 'Received Campaign Proposals' : 'My Campaign Applications'}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Track proposal status, quoted ETB fees, and collaboration decisions.
            </p>
          </div>

          {!user ? (
            <div className="p-8 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Sign in to view your submitted applications or review creator proposals.
              </p>
              <Link
                to="/login"
                className="inline-block px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold"
              >
                Sign in
              </Link>
            </div>
          ) : myApps.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {user.role === 'brand'
                  ? 'No creator proposals have been received yet.'
                  : 'You have not applied to any campaigns yet.'}
              </p>
              <button
                type="button"
                onClick={() => setTab(user.role === 'brand' ? 'post' : 'open')}
                className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold"
              >
                {user.role === 'brand' ? 'Post a Campaign' : 'Browse Open Campaigns'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myApps.map((app) => (
                <Link
                  key={app.id}
                  to={`/campaigns/${app.campaignId}`}
                  className="block p-5 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card hover:border-violet-500 transition-colors space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A] dark:text-white">
                      {app.campaignTitle || app.creatorName || 'Campaign Proposal'}
                    </span>
                    <span className="font-mono-tabular font-semibold text-violet-600 dark:text-violet-300">
                      {formatCurrency(app.proposedPriceEtb, currency)} · {app.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{app.pitch}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const CampaignDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { apiFetch, user, currency } = useApp();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [applications, setApplications] = useState<CampaignApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const [proposedPriceEtb, setProposedPriceEtb] = useState(5000);
  const [pitch, setPitch] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [applyMsg, setApplyMsg] = useState('');
  const [applyErr, setApplyErr] = useState('');

  const loadData = () => {
    apiFetch<{ campaign: Campaign; applications: CampaignApplication[] }>(`/api/campaigns/${id}`)
      .then((d) => {
        setCampaign(d.campaign);
        setApplications(d.applications);
        setProposedPriceEtb(Math.round((d.campaign.budgetMinEtb + d.campaign.budgetMaxEtb) / 2) || 5000);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [id, user?.id]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setApplyErr('');
    setApplyMsg('');
    try {
      await apiFetch(`/api/campaigns/${id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ proposedPriceEtb, pitch, portfolioUrl }),
      });
      setApplyMsg('Proposal submitted! You can track status changes in My Applications or your Dashboard.');
      setPitch('');
      loadData();
    } catch (err: any) {
      setApplyErr(err.message);
    }
  };

  const handleApplicationStatus = async (appId: string, status: string) => {
    await apiFetch(`/api/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-slate-500">Loading campaign...</div>;
  if (!campaign) return <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-slate-500">Campaign not found.</div>;

  const isBrandOwner = user?.role === 'brand' && user.brandProfile?.id === campaign.brandId;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Campaigns', to: '/campaigns' },
          { label: campaign.title },
        ]}
      />

      <div className="p-6 sm:p-8 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">{campaign.brandName}</span>
          <span className="font-semibold text-violet-600 dark:text-violet-300">{campaign.status} · Deadline {campaign.deadline}</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">{campaign.title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{campaign.description}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <div className="text-slate-500">Budget Range</div>
            <div className="font-mono-tabular font-bold text-[#0F172A] dark:text-white mt-0.5">
              {formatCurrency(campaign.budgetMinEtb, currency)} – {formatCurrency(campaign.budgetMaxEtb, currency)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Platforms</div>
            <div className="font-semibold text-[#0F172A] dark:text-white mt-0.5">{campaign.platforms.join(', ')}</div>
          </div>
          <div>
            <div className="text-slate-500">Target Audience</div>
            <div className="font-semibold text-[#0F172A] dark:text-white mt-0.5">{campaign.targetAudience}</div>
          </div>
          <div>
            <div className="text-slate-500">Timeline</div>
            <div className="font-semibold text-[#0F172A] dark:text-white mt-0.5">{campaign.timeline}</div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-sm">
          <div>
            <span className="font-semibold text-[#0F172A] dark:text-white">Deliverables: </span>
            <span className="text-slate-600 dark:text-slate-300">{campaign.deliverables}</span>
          </div>
          {campaign.requirements && (
            <div>
              <span className="font-semibold text-[#0F172A] dark:text-white">Requirements: </span>
              <span className="text-slate-600 dark:text-slate-300">{campaign.requirements}</span>
            </div>
          )}
        </div>
      </div>

      {/* Creator Apply Form */}
      {(!user || user.role === 'creator') && (
        <section className="p-6 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            Submit Proposal
          </h2>
          {applications.length > 0 && user?.role === 'creator' ? (
            <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-sm text-violet-500 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                You applied for {applications[0].proposedPriceEtb.toLocaleString()} ETB · Current Status:{' '}
                <strong>{applications[0].status}</strong>
              </span>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Proposed Price (ETB)</label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={proposedPriceEtb}
                    onChange={(e) => setProposedPriceEtb(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Portfolio Sample URL (optional)</label>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Proposal Pitch</label>
                <textarea
                  rows={3}
                  required
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  placeholder="Explain your creative concept, audience fit in Ethiopia, and turnaround plan..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm"
                />
              </div>
              {applyErr && <p className="text-xs text-rose-500">{applyErr}</p>}
              {applyMsg && <p className="text-xs text-violet-600 dark:text-violet-300">{applyMsg}</p>}
              <button
                type="submit"
                className="btn-liquid px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold"
              >
                {user ? 'Submit Application' : 'Sign in to Apply'}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Brand Applicant Review */}
      {isBrandOwner && (
        <section className="p-6 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
            Creator Applications ({applications.length})
          </h2>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-500">No creator applications received yet.</p>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="p-4 rounded-lg border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Link to={`/u/${app.creatorSlug}`} className="font-semibold text-sm text-[#0F172A] dark:text-white hover:underline">
                        {app.creatorName}
                      </Link>
                      <span className="text-xs font-mono-tabular text-violet-600 dark:text-violet-300 font-semibold">
                        {app.proposedPriceEtb.toLocaleString()} ETB
                      </span>
                      <span className="text-xs text-slate-500">· {app.status}</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{app.pitch}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {['Under Review', 'Shortlisted', 'Accepted', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleApplicationStatus(app.id, st)}
                        className={`px-2.5 py-1.5 rounded text-xs font-semibold border ${
                          app.status === st
                            ? 'bg-[#7C3AED] text-white border-violet-500'
                            : 'border-[#E2E8F0] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
