import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Booking, Campaign, CampaignApplication } from '../shared/types';
import { formatCurrency } from '../shared/plans';
import { WorkspaceBar } from '../components/WorkspaceBar';

interface BrandAnalytics {
  metrics: {
    totalCampaigns: number;
    activeCampaigns: number;
    completedCampaigns: number;
    applicationsReceived: number;
    shortlistedCreators: number;
    acceptedCollaborations: number;
    completedCollaborations: number;
    totalCommittedBudgetEtb: number;
    avgProposalEtb: number;
  };
  campaigns: Campaign[];
  applications: CampaignApplication[];
  bookings: Booking[];
  insights: string[];
}

export const BrandDashboard: React.FC = () => {
  const { user, apiFetch, currency } = useApp();
  const [tab, setTab] = useState<'intelligence' | 'campaigns' | 'bookings'>('intelligence');
  const [data, setData] = useState<BrandAnalytics | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  // Create campaign form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState('Product launch');
  const [platforms, setPlatforms] = useState('TikTok');
  const [niches, setNiches] = useState('Food');
  const [budgetMin, setBudgetMin] = useState(3000);
  const [budgetMax, setBudgetMax] = useState(10000);
  const [deliverables, setDeliverables] = useState('1x 60s TikTok video + Story tag');
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10));

  // Review state
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewScore, setReviewScore] = useState(5);

  const loadAll = () => {
    if (!user || user.role !== 'brand') return;
    apiFetch<BrandAnalytics>('/api/analytics/brand').then(setData).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  if (!user || user.role !== 'brand') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Brand Dashboard</h1>
        <p className="text-sm text-slate-500">Sign in with a Brand account to access Campaign Intelligence.</p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold">
          Go to Login
        </Link>
      </div>
    );
  }

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          objective,
          platforms: [platforms],
          niches: [niches],
          budgetMinEtb: budgetMin,
          budgetMaxEtb: budgetMax,
          deliverables,
          deadline,
          location: user.brandProfile?.location || 'Addis Ababa',
          targetAudience: 'Ethiopian consumers 18-34',
          timeline: '2 weeks',
        }),
      });
      setTitle(''); setDescription('');
      setMsg('Campaign published to the marketplace.');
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
        body: JSON.stringify({ action, revisionNotes: 'Please adjust captions and product angle.' }),
      });
      setMsg(`Booking updated (${action}).`);
      loadAll();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBookingId) return;
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: reviewBookingId,
          professionalism: reviewScore,
          communication: reviewScore,
          contentQuality: reviewScore,
          timeliness: reviewScore,
          experience: reviewScore,
          comment: reviewComment,
        }),
      });
      setReviewBookingId(null);
      setReviewComment('');
      setMsg('Verified collaboration review published.');
      loadAll();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <WorkspaceBar />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200/80 dark:border-white/10">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
            Brand Dashboard — {user.brandProfile?.companyName || user.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Plan: <strong>{user.effectivePlan.name}</strong> (Active campaign limit: {user.effectivePlan.limits.maxActiveCampaigns})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['intelligence', 'Campaign Intelligence'],
            ['campaigns', 'Publish & Manage Campaigns'],
            ['bookings', 'Collaborations & Deliverables'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
                tab === k ? 'bg-violet-600 text-white' : 'border border-slate-200 dark:border-white/15'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {err && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">{err}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500">{msg}</div>}

      {tab === 'intelligence' && data && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ['Active Campaigns', `${data.metrics.activeCampaigns} / ${data.metrics.totalCampaigns}`],
              ['Applications Received', data.metrics.applicationsReceived.toLocaleString()],
              ['Avg. Creator Proposal', formatCurrency(data.metrics.avgProposalEtb, currency)],
              ['Committed Budget', formatCurrency(data.metrics.totalCommittedBudgetEtb, currency)],
            ].map(([label, val]) => (
              <div key={label} className="p-5 rounded-xl border border-slate-200 dark:border-white/10 glass-card">
                <div className="text-xs text-slate-500">{label}</div>
                <div className="font-mono-tabular text-xl font-bold text-slate-900 dark:text-white mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Campaign Insights</h2>
              {data.insights.length === 0 ? (
                <p className="text-xs text-slate-500">All active campaigns and creator deliverables are on track.</p>
              ) : (
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {data.insights.map((ins, i) => <li key={i}>• {ins}</li>)}
                </ul>
              )}
              <div className="pt-2">
                <Link to="/ai-advisor" className="text-xs font-semibold text-violet-500 hover:underline">
                  Get AI Creator Recommendations →
                </Link>
              </div>
            </div>

            <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Recent Applicants</h2>
              {data.applications.length === 0 ? (
                <p className="text-xs text-slate-500">No applications received yet.</p>
              ) : (
                data.applications.slice(0, 5).map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-white/5">
                    <Link to={`/campaigns/${a.campaignId}`} className="font-semibold hover:text-violet-500">
                      {a.creatorName} — {a.campaignTitle}
                    </Link>
                    <span className="font-mono-tabular">{a.proposedPriceEtb.toLocaleString()} ETB · {a.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'campaigns' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleCreateCampaign} className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Publish Paid Job (ETB)</h2>
              <Link to="/post-job" className="text-xs font-semibold text-violet-500 hover:underline whitespace-nowrap">
                Full Guided Form →
              </Link>
            </div>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Campaign Title" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Campaign brief & goals" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <div className="grid grid-cols-3 gap-2">
              <select value={objective} onChange={(e) => setObjective(e.target.value)} className="px-2 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs">
                <option value="Brand awareness">Brand awareness</option>
                <option value="Product launch">Product launch</option>
                <option value="Product promotion">Product promotion</option>
                <option value="UGC production">UGC production</option>
              </select>
              <select value={platforms} onChange={(e) => setPlatforms(e.target.value)} className="px-2 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs">
                <option value="TikTok">TikTok</option>
                <option value="Instagram">Instagram</option>
                <option value="YouTube">YouTube</option>
                <option value="Facebook">Facebook</option>
              </select>
              <select value={niches} onChange={(e) => setNiches(e.target.value)} className="px-2 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs">
                <option value="Food">Food</option>
                <option value="Fashion">Fashion</option>
                <option value="Technology">Technology</option>
                <option value="Lifestyle">Lifestyle</option>
                <option value="UGC">UGC</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" min={500} required value={budgetMin} onChange={(e) => setBudgetMin(Number(e.target.value))} placeholder="Min ETB" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
              <input type="number" min={budgetMin} required value={budgetMax} onChange={(e) => setBudgetMax(Number(e.target.value))} placeholder="Max ETB" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
            </div>
            <input type="text" required value={deliverables} onChange={(e) => setDeliverables(e.target.value)} placeholder="Deliverables" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
            <button type="submit" className="btn-liquid w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">
              Publish Paid Job
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Your Published Campaigns</h2>
            {data.campaigns.map((c) => (
              <div key={c.id} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 glass-card flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Link to={`/campaigns/${c.id}`} className="font-semibold text-sm text-slate-900 dark:text-white hover:text-violet-500">
                    {c.title}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {c.status} · {c.applicationCount} applicants · Due {c.deadline}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/campaigns/${c.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: c.status === 'Active' ? 'Paused' : 'Active' }),
                      });
                      loadAll();
                    }}
                    className="px-3 py-1.5 rounded border border-slate-200 dark:border-white/15 text-xs font-semibold"
                  >
                    {c.status === 'Active' ? 'Pause' : 'Resume'}
                  </button>
                  <Link to={`/campaigns/${c.id}`} className="px-3 py-1.5 rounded bg-violet-600 text-white text-xs font-semibold">
                    Manage Applicants
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bookings' && data && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Active Bookings & Deliverables</h2>
          {data.bookings.length === 0 ? (
            <p className="text-sm text-slate-500">No direct bookings or accepted campaign collaborations yet.</p>
          ) : (
            data.bookings.map((b) => (
              <div key={b.id} className="p-5 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-2.5">
                <div className="flex justify-between">
                  <div>
                    <div className="text-xs text-slate-500">Creator: <strong>{b.creatorName}</strong> · Status: <strong>{b.status}</strong></div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{b.title}</h3>
                  </div>
                  <div className="font-mono-tabular text-sm font-bold text-violet-500">{b.agreedPriceEtb.toLocaleString()} ETB</div>
                </div>
                {b.submissionUrl && (
                  <div className="text-xs">
                    Submitted Deliverable: <a href={b.submissionUrl} target="_blank" rel="noopener noreferrer" className="text-violet-500 underline">{b.submissionUrl}</a>
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {b.status === 'Content Submitted' && (
                    <>
                      <button type="button" onClick={() => handleBookingAction(b.id, 'approve_complete')} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold">
                        Approve & Complete
                      </button>
                      <button type="button" onClick={() => handleBookingAction(b.id, 'request_revision')} className="px-3 py-1.5 rounded border border-amber-500/40 text-amber-500 text-xs font-semibold">
                        Request Revision
                      </button>
                    </>
                  )}
                  {b.status === 'Completed' && (
                    <button type="button" onClick={() => setReviewBookingId(b.id)} className="px-3 py-1.5 rounded bg-violet-600 text-white text-xs font-semibold">
                      Leave Verified Review
                    </button>
                  )}
                </div>

                {reviewBookingId === b.id && (
                  <form onSubmit={handleSubmitReview} className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
                    <div className="flex items-center gap-3 text-xs">
                      <label>Overall Rating (1-5):</label>
                      <select value={reviewScore} onChange={(e) => setReviewScore(Number(e.target.value))} className="px-2 py-1 rounded border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5">
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                      </select>
                    </div>
                    <textarea rows={2} required value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Write honest collaboration feedback..." className="w-full px-3 py-2 rounded border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs" />
                    <button type="submit" className="px-4 py-1.5 rounded bg-violet-600 text-white text-xs font-semibold">Publish Review</button>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
