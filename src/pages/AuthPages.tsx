import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp, SessionUser } from '../context/AppContext';
import { UserRole } from '../shared/types';

export const LoginPage: React.FC = () => {
  const { apiFetch, setSession } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [mode, setMode] = useState<'standard' | 'admin'>('standard');
  const [adminStatus, setAdminStatus] = useState<{ adminConfigured: boolean; adminExists: boolean; hasEnvPasscode: boolean } | null>(null);
  const [claimName, setClaimName] = useState('Medrek Administrator');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ adminConfigured: boolean; adminExists: boolean; hasEnvPasscode: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, [apiFetch]);

  const routeByRole = (role: UserRole) => {
    if (role === 'creator') navigate('/dashboard/creator');
    else if (role === 'agency') navigate('/dashboard/agency');
    else if (role === 'brand') navigate('/dashboard/brand');
    else navigate('/dashboard/admin');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          adminPasscode: mode === 'admin' ? adminPasscode : undefined,
        }),
      });
      setSession(res.token, res.user);
      routeByRole(res.user.role);
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/admin-claim', {
        method: 'POST',
        body: JSON.stringify({ email, password, name: claimName }),
      });
      setSession(res.token, res.user);
      navigate('/dashboard/admin');
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSession = async (role: 'creator' | 'agency' | 'brand') => {
    setErr('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setSession(res.token, res.user);
      routeByRole(res.user.role);
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Sign in to መድረክ</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Access your creator, agency, brand, or administrator workspace.
        </p>
      </div>

      <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-5">
        <div className="flex rounded-lg p-1 bg-slate-100 dark:bg-white/5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setMode('standard'); setErr(''); }}
            className={`flex-1 py-2 rounded-md ${mode === 'standard' ? 'bg-white dark:bg-[#1C1C28] text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
          >
            Account Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('admin'); setErr(''); }}
            className={`flex-1 py-2 rounded-md ${mode === 'admin' ? 'bg-white dark:bg-[#1C1C28] text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
          >
            Admin Access
          </button>
        </div>

        {mode === 'admin' && adminStatus && !adminStatus.adminConfigured ? (
          <form onSubmit={handleClaimAdmin} className="space-y-4">
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-300">
              First-run setup: No administrator has been claimed yet. Create the initial server-hashed Admin account below.
            </div>
            <div>
              <label htmlFor="admin-claim-name" className="block text-xs font-semibold mb-1">Admin Name</label>
              <input
                id="admin-claim-name"
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-claim-email" className="block text-xs font-semibold mb-1">Admin Email</label>
              <input
                id="admin-claim-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@medrek.et"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-claim-password" className="block text-xs font-semibold mb-1">Admin Password (min 8 characters)</label>
              <input
                id="admin-claim-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>
            {err && <p className="text-xs text-rose-500">{err}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
            >
              Claim & Sign In as Admin
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required={!(mode === 'admin' && adminStatus?.hasEnvPasscode)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <input
                type="password"
                required={!(mode === 'admin' && adminStatus?.hasEnvPasscode)}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>
            {mode === 'admin' && adminStatus?.hasEnvPasscode && (
              <div>
                <label className="block text-xs font-semibold mb-1">Environment Admin Passcode (if set)</label>
                <input
                  type="password"
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                />
              </div>
            )}
            {err && <p className="text-xs text-rose-500">{err}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {/* Quick Preview Workspaces (Non-Admin Showcase Accounts) */}
        <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2.5">
          <div className="text-xs font-semibold text-slate-500 text-center">
            Preview Showcase Workspaces
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemoSession('creator')}
              className="py-2 px-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Demo Creator
            </button>
            <button
              type="button"
              onClick={() => handleDemoSession('brand')}
              className="py-2 px-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Demo Brand
            </button>
            <button
              type="button"
              onClick={() => handleDemoSession('agency')}
              className="py-2 px-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Demo Agency
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500">
        New to Medrek?{' '}
        <Link to="/register" className="text-violet-500 font-semibold hover:underline">
          Create a Creator, Agency, or Brand account
        </Link>
      </p>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { apiFetch, setSession } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialRole = (searchParams.get('role') as 'creator' | 'agency' | 'brand') || 'creator';
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'creator' | 'agency' | 'brand'>(
    ['creator', 'agency', 'brand'].includes(initialRole) ? initialRole : 'creator'
  );

  // Step 1: Identity
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+251');
  const [password, setPassword] = useState('');

  // Step 2: Role-specific profile
  const [location, setLocation] = useState('Addis Ababa');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [niches, setNiches] = useState<string[]>(['Lifestyle']);
  const [primaryPlatform, setPrimaryPlatform] = useState('TikTok');
  const [primaryHandle, setPrimaryHandle] = useState('');
  const [followers, setFollowers] = useState(10000);
  const [packageTitle, setPackageTitle] = useState('Sponsored TikTok Spotlight');
  const [packagePriceEtb, setPackagePriceEtb] = useState(3500);

  const [agencyName, setAgencyName] = useState('');
  const [tagline, setTagline] = useState('');
  const [yearsExperience, setYearsExperience] = useState(2);

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Food & Hospitality');
  const [website, setWebsite] = useState('');
  const [marketingGoals, setMarketingGoals] = useState('');

  // Step 3: Review & Legal Acceptance
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          role,
          name,
          email,
          phone,
          password,
          location,
          headline,
          bio,
          niches,
          primaryPlatform,
          primaryHandle,
          followers,
          packageTitle,
          packagePriceEtb,
          agencyName,
          tagline,
          yearsExperience,
          companyName,
          industry,
          website,
          marketingGoals,
          acceptedTerms,
        }),
      });
      setSession(res.token, res.user);
      if (role === 'creator') navigate('/dashboard/creator');
      else if (role === 'agency') navigate('/subscriptions');
      else navigate('/dashboard/brand');
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Create Your መድረክ Account
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Step {step} of 3 — {step === 1 ? 'Select Role & Identity' : step === 2 ? 'Profile & Capabilities' : 'Review & Confirm'}
        </p>
        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
          <div className="h-full bg-violet-600 transition-all" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-2">Account Type</label>
              <div className="grid grid-cols-3 gap-2.5">
                {(['creator', 'agency', 'brand'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`py-2.5 px-3 rounded-lg border text-xs font-semibold capitalize ${
                      role === r
                        ? 'border-violet-600 bg-violet-600/15 text-violet-600 dark:text-violet-300'
                        : 'border-slate-200 dark:border-white/15'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone (Ethiopia)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password (min 6 characters)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!name || !email || password.length < 6) {
                    setErr('Please fill name, email, and a password (min 6 chars).');
                    return;
                  }
                  setErr('');
                  setStep(2);
                }}
                className="px-5 py-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold"
              >
                Save & Continue
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Primary City / Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
              />
            </div>

            {role === 'creator' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">Creator Headline</label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Addis Food & Hospitality Creator"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Primary Platform</label>
                    <select
                      value={primaryPlatform}
                      onChange={(e) => setPrimaryPlatform(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    >
                      <option value="TikTok">TikTok</option>
                      <option value="Instagram">Instagram</option>
                      <option value="YouTube">YouTube</option>
                      <option value="Facebook">Facebook</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Handle</label>
                    <input
                      type="text"
                      value={primaryHandle}
                      onChange={(e) => setPrimaryHandle(e.target.value)}
                      placeholder="@yourhandle"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Followers (Self-reported)</label>
                    <input
                      type="number"
                      min={0}
                      value={followers}
                      onChange={(e) => setFollowers(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">First Package Title</label>
                    <input
                      type="text"
                      value={packageTitle}
                      onChange={(e) => setPackageTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Starting Price (ETB)</label>
                    <input
                      type="number"
                      min={100}
                      value={packagePriceEtb}
                      onChange={(e) => setPackagePriceEtb(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Primary Niche</label>
                  <select
                    value={niches[0]}
                    onChange={(e) => setNiches([e.target.value])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  >
                    {['Fashion', 'Beauty', 'Lifestyle', 'Food', 'Travel', 'Technology', 'Business', 'Entertainment', 'UGC'].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {role === 'agency' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">Agency Name</label>
                  <input
                    type="text"
                    required
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Tagline</label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Years of Experience</label>
                  <input
                    type="number"
                    min={1}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
              </>
            )}

            {role === 'brand' && (
              <>
                <div>
                  <label className="block text-xs font-semibold mb-1">Company / Brand Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Industry</label>
                    <input
                      type="text"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Website (optional)</label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Marketing Goals</label>
                  <textarea
                    rows={2}
                    value={marketingGoals}
                    onChange={(e) => setMarketingGoals(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
              </>
            )}

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(1)} className="px-4 py-2 text-xs font-semibold">
                Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="px-5 py-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold">
                Review & Continue
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Review Registration</h2>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-white/5 text-xs space-y-1.5">
              <div><strong>Role:</strong> {role}</div>
              <div><strong>Name:</strong> {name}</div>
              <div><strong>Email:</strong> {email}</div>
              <div><strong>City:</strong> {location}</div>
              {role === 'agency' && (
                <div className="text-amber-500 pt-1">
                  Note: Agencies must activate one of the 3 paid monthly Agency plans after signup to invite and manage creators.
                </div>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I accept the{' '}
                <Link to="/legal/terms-of-service" target="_blank" className="text-violet-500 underline">Terms of Service</Link>{' '}
                and{' '}
                <Link to="/legal/privacy-policy" target="_blank" className="text-violet-500 underline">Privacy Policy</Link>.
              </span>
            </label>

            {err && <p className="text-xs text-rose-500">{err}</p>}

            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(2)} className="px-4 py-2 text-xs font-semibold">
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
