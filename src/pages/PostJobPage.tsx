import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Banknote, Briefcase, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CampaignObjective, SocialPlatform } from '../shared/types';
import { AnimatedThemeBackdrop } from '../components/AnimatedThemeBackdrop';

const PLATFORMS: SocialPlatform[] = ['TikTok', 'Instagram', 'YouTube', 'Facebook', 'Telegram'];
const NICHES = [
  'Entertainment', 'Comedy', 'Fashion', 'Beauty', 'Lifestyle', 'Food',
  'Business', 'Technology', 'Education', 'Music', 'Product Reviews', 'UGC',
];

export const PostJobPage: React.FC = () => {
  const { user, apiFetch, setSession, language } = useApp();
  const navigate = useNavigate();

  // Job payload
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState<CampaignObjective>('Product promotion');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(['TikTok']);
  const [selectedNiches, setSelectedNiches] = useState<string[]>(['Entertainment']);
  const [location, setLocation] = useState('Addis Ababa');
  const [targetAudience, setTargetAudience] = useState('Ethiopian consumers 18-35');
  const [budgetMinEtb, setBudgetMinEtb] = useState<number>(8000);
  const [budgetMaxEtb, setBudgetMaxEtb] = useState<number>(25000);
  const [deliverables, setDeliverables] = useState('1x 60s TikTok promotional video + pinned link & Story tag');
  const [timeline, setTimeline] = useState('2 weeks');
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10));
  const [requirements, setRequirements] = useState('Clear spoken Amharic or bilingual captions; authentic product integration.');

  // Optional inline fast client registration if guest
  const [clientName, setClientName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPassword, setClientPassword] = useState('');
  const [clientPhone, setClientPhone] = useState('+251911');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(null);

  const togglePlatform = (p: SocialPlatform) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const toggleNiche = (n: string) => {
    setSelectedNiches((prev) =>
      prev.includes(n) ? (prev.length > 1 ? prev.filter((x) => x !== n) : prev) : [...prev, n]
    );
  };

  const handleDemoBrand = async () => {
    setError('');
    try {
      const res = await apiFetch<{ token: string; user: any }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ role: 'brand' }),
      });
      setSession(res.token, res.user);
    } catch (err: any) {
      setError(err.message || 'Could not start demo client session.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (budgetMinEtb <= 0 || budgetMaxEtb < budgetMinEtb) {
      setError('Paid jobs require a valid positive ETB budget range (Min > 0 and Max >= Min).');
      return;
    }

    setSubmitting(true);
    try {
      let authHeaders: Record<string, string> = {};

      // If guest, create a real Brand/Client account inline first using provided details
      if (!user) {
        if (!clientName.trim() || !companyName.trim() || !clientEmail.trim() || clientPassword.length < 6) {
          setError('Please sign in or complete your Client Name, Business Name, Email, and Password (6+ chars) to publish this paid job.');
          setSubmitting(false);
          return;
        }
        const regRes = await apiFetch<{ token: string; user: any }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            role: 'brand',
            name: clientName.trim(),
            companyName: companyName.trim(),
            email: clientEmail.trim(),
            password: clientPassword,
            phone: clientPhone.trim(),
            location,
            industry: selectedNiches[0] || 'Consumer Retail',
            acceptedTerms,
          }),
        });
        setSession(regRes.token, regRes.user);
        authHeaders = { Authorization: `Bearer ${regRes.token}` };
      } else if (user.role !== 'brand') {
        setError('Only Client / Brand accounts can publish paid jobs. Switch to a Client/Brand account or click Demo Client above.');
        setSubmitting(false);
        return;
      }

      const postRes = await apiFetch<{ campaign: { id: string } }>('/api/campaigns', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title,
          description,
          objective,
          platforms: selectedPlatforms,
          niches: selectedNiches,
          location,
          targetAudience,
          budgetMinEtb,
          budgetMaxEtb,
          deliverables,
          timeline,
          deadline,
          requirements,
        }),
      });
      setCreatedCampaignId(postRes.campaign.id);
    } catch (err: any) {
      setError(err.message || 'Could not publish paid job.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Liquid Header Strip */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/10 text-white py-12">
        <AnimatedThemeBackdrop themeStyle="abyssinia-gold" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Banknote className="w-4 h-4" aria-hidden="true" />
              <span>{language === 'am' ? 'የተከፈለ የብራንድ ዘመቻ እና ስራ ማተም' : 'Paid ETB Campaign & Job Publishing'}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
              {language === 'am' ? 'በETB የሚከፈል ስራ ይለጥፉ' : 'Post a Paid Job for Ethiopian Creators'}
            </h1>
            <p className="text-sm text-slate-200/90 leading-relaxed">
              {language === 'am'
                ? 'ግልጽ የብር በጀት (ETB) ያዘጋጁ እና ከኢትዮጵያ ከፍተኛ ፈጣሪዎች የዋጋ ጥያቄዎችን ይቀበሉ።'
                : 'Set a guaranteed ETB compensation range, choose your platforms and cities, and receive paid creator proposals directly.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to="/campaigns"
              className="btn-liquid px-4 py-2.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white whitespace-nowrap"
            >
              Browse Open Paid Jobs
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-6">
        {createdCampaignId ? (
          <div className="p-8 rounded-2xl border border-emerald-500/30 glass-card text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Paid Job Published Successfully
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
              Your paid campaign is now live in the marketplace. Creators can immediately review your deliverables and apply with their ETB compensation quote.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                to={`/campaigns/${createdCampaignId}`}
                className="btn-liquid px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
              >
                View Live Job & Applicants
              </Link>
              <Link
                to="/dashboard/brand"
                className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold"
              >
                Open Brand Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Quick Demo / Role Guidance Bar */}
            {!user ? (
              <div className="p-5 rounded-xl border border-violet-500/30 bg-violet-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-violet-500" aria-hidden="true" />
                    <span>Posting as a Client or Business</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Sign in with 1-click Demo Client below, or create your Brand Client profile right inside the form as you publish.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleDemoBrand}
                    className="btn-liquid px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    1-Click Demo Client Sign-In
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold whitespace-nowrap"
                  >
                    Existing Sign In
                  </button>
                </div>
              </div>
            ) : user.role !== 'brand' ? (
              <div className="p-5 rounded-xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-amber-700 dark:text-amber-300">
                  You are signed in as <strong>{user.name} ({user.role})</strong>. Creators browse and apply to paid jobs on the marketplace; switch to a Client/Brand session to post a new paid job.
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link
                    to="/campaigns"
                    className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap"
                  >
                    Apply for Paid Jobs
                  </Link>
                  <button
                    type="button"
                    onClick={handleDemoBrand}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold whitespace-nowrap"
                  >
                    Switch to Demo Client
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-between gap-3 text-xs text-emerald-700 dark:text-emerald-300">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Signed in as Brand Client: <strong>{user.brandProfile?.companyName || user.name}</strong> ({user.effectivePlan.name})
                  </span>
                </span>
                <Link to="/dashboard/brand" className="font-semibold underline whitespace-nowrap">
                  Manage Existing Jobs →
                </Link>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-6 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-white/10 glass-card">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  1. Paid Campaign Brief & Compensation
                </h2>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="job-title" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                      Job / Campaign Title
                    </label>
                    <input
                      id="job-title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Addis Ababa Mobile Wallet Launch — Paid TikTok Skit"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="job-desc" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                      Campaign Brief & Brand Goal
                    </label>
                    <textarea
                      id="job-desc"
                      rows={3}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your product, launch timeline, and why creators should apply..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="job-min-budget" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        Minimum Paid Budget (ETB)
                      </label>
                      <input
                        id="job-min-budget"
                        type="number"
                        min={500}
                        required
                        value={budgetMinEtb}
                        onChange={(e) => setBudgetMinEtb(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label htmlFor="job-max-budget" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        Maximum Paid Budget (ETB)
                      </label>
                      <input
                        id="job-max-budget"
                        type="number"
                        min={500}
                        required
                        value={budgetMaxEtb}
                        onChange={(e) => setBudgetMaxEtb(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="job-objective" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        Campaign Objective
                      </label>
                      <select
                        id="job-objective"
                        value={objective}
                        onChange={(e) => setObjective(e.target.value as CampaignObjective)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                      >
                        <option value="Product promotion">Product promotion</option>
                        <option value="Product launch">Product launch</option>
                        <option value="Brand awareness">Brand awareness</option>
                        <option value="Sales promotion">Sales promotion</option>
                        <option value="UGC production">UGC production</option>
                        <option value="Event promotion">Event promotion</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="job-location" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        City / Region
                      </label>
                      <input
                        id="job-location"
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="job-deadline" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        Application Deadline
                      </label>
                      <input
                        id="job-deadline"
                        type="date"
                        required
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold mb-2 text-slate-700 dark:text-slate-300">
                      Target Platforms
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {PLATFORMS.map((p) => {
                        const active = selectedPlatforms.includes(p);
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => togglePlatform(p)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              active
                                ? 'border-violet-500 bg-violet-600 text-white'
                                : 'border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold mb-2 text-slate-700 dark:text-slate-300">
                      Creator Niches
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {NICHES.map((n) => {
                        const active = selectedNiches.includes(n);
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => toggleNiche(n)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              active
                                ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-semibold'
                                : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="job-deliverables" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                      Required Paid Deliverables
                    </label>
                    <input
                      id="job-deliverables"
                      type="text"
                      required
                      value={deliverables}
                      onChange={(e) => setDeliverables(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="job-audience" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        Target Audience
                      </label>
                      <input
                        id="job-audience"
                        type="text"
                        value={targetAudience}
                        onChange={(e) => setTargetAudience(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="job-timeline" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                        Turnaround Timeline
                      </label>
                      <input
                        id="job-timeline"
                        type="text"
                        value={timeline}
                        onChange={(e) => setTimeline(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="job-reqs" className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                      Creator Requirements
                    </label>
                    <input
                      id="job-reqs"
                      type="text"
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Client Account Details (if guest) + Publish Action */}
              <div className="lg:col-span-4 space-y-6">
                {!user && (
                  <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      2. Client Business Account
                    </h2>
                    <p className="text-xs text-slate-500">
                      Creates your free Brand account automatically as your paid job goes live.
                    </p>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Your Full Name"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                    />
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Business / Brand Name"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                    />
                    <input
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="Business Email"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                    />
                    <input
                      type="tel"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+251 9..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                    />
                    <input
                      type="password"
                      value={clientPassword}
                      onChange={(e) => setClientPassword(e.target.value)}
                      placeholder="Create Password (6+ chars)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                    />
                    <label className="flex items-start gap-2 text-[11px] text-slate-500">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>I agree to Medrek’s Terms of Service & Paid Collaboration Guidelines.</span>
                    </label>
                  </div>
                )}

                <div className="p-6 rounded-2xl border border-slate-200 dark:border-white/10 glass-card space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-violet-600 dark:text-violet-400">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Paid Job Summary</span>
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex justify-between">
                      <span>Compensation Range</span>
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                        {budgetMinEtb.toLocaleString()} – {budgetMaxEtb.toLocaleString()} ETB
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Platforms</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{selectedPlatforms.join(', ')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Deadline</span>
                      <span className="font-mono-tabular">{deadline}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Creators apply with their proposed ETB fee. You shortlist, agree on terms, approve deliverables, and settle directly in ETB.
                  </p>

                  {error && (
                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-liquid w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <span>{submitting ? 'Publishing Paid Job...' : 'Publish Paid Job Now'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
