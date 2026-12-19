import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PlanDefinition, PlanTierId, SubscriptionPayment } from '../shared/types';
import { formatCurrency } from '../shared/plans';

import { STOREFRONT_THEMES } from '../shared/themes';
import { WorkspaceBar } from '../components/WorkspaceBar';

export const PricingPage: React.FC = () => {
  const { apiFetch, language, currency, user } = useApp();
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [selectedRole, setSelectedRole] = useState<'creator' | 'agency' | 'brand'>('creator');
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch<{ plans: PlanDefinition[] }>('/api/plans')
      .then((d) => setPlans(d.plans))
      .catch(() => {});
  }, [apiFetch]);

  const rolePlans = plans.filter((p) => p.role === selectedRole);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-10">
      <div className="max-w-2xl space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          Monthly Plans in Ethiopian Birr (ETB)
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Transparent monthly pricing. Paid subscriptions unlock advanced animated liquid storefront themes and activate after Telebirr or CBE Birr manual verification.
        </p>
      </div>

      {/* Role Segmented Switch */}
      <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-white/10">
        {(['creator', 'agency', 'brand'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setSelectedRole(r)}
            className={`px-5 py-2 rounded-lg text-xs font-semibold capitalize transition-colors ${
              selectedRole === r
                ? 'bg-white dark:bg-[#14141D] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {r === 'creator' ? 'Creator Plans (4)' : r === 'agency' ? 'Agency Plans (3 Paid)' : 'Brand Plans (3)'}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-2 ${rolePlans.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-6`}>
        {rolePlans.map((plan) => {
          const planThemes = STOREFRONT_THEMES.filter((th) => th.allowedPlans.includes(plan.id));
          return (
            <div
              key={plan.id}
              className="glass-card card-float-3d p-6 rounded-2xl flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {language === 'am' ? plan.nameAm : plan.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {language === 'am' ? plan.positioningAm : plan.positioning}
                  </p>
                </div>
                <div className="font-display tabular-nums text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {formatCurrency(plan.priceEtb, currency)}
                  <span className="font-sans text-xs font-normal text-slate-500"> / month</span>
                </div>
                {plan.role !== 'brand' && planThemes.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      Unlocked Liquid Themes ({planThemes.length}/6)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {planThemes.map((th) => (
                        <span key={th.id} className="inline-flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-300">
                          <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-tr ${th.swatchGradient}`} />
                          {th.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  {(language === 'am' ? plan.featuresAm : plan.features).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (user) {
                    navigate(`/subscriptions?plan=${plan.id}`);
                  } else {
                    navigate(`/register?role=${plan.role}`);
                  }
                }}
                className="btn-liquid-violet w-full py-2.5 rounded-xl text-white text-xs font-semibold transition-all"
              >
                {plan.priceEtb === 0 ? 'Start Free Plan' : 'Select Monthly Plan'}
              </button>
            </div>
          );
        })}
      </div>

      {selectedRole === 'agency' && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Note: Agency accounts require one of the three paid monthly plans above. Only creators who explicitly authorize representation count toward your creator limit.
        </p>
      )}
    </div>
  );
};

export const SubscriptionsPage: React.FC = () => {
  const { apiFetch, user, refreshUser, language, currency } = useApp();
  const [searchParams] = useSearchParams();
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [instructions, setInstructions] = useState<{
    telebirrNumber: string;
    cbeBirrAccount: string;
    noteEn: string;
    noteAm: string;
  } | null>(null);

  const requestedPlan = (searchParams.get('plan') || '') as PlanTierId | '';
  const [selectedPlanId, setSelectedPlanId] = useState<PlanTierId | ''>(requestedPlan);
  const [paymentMethod, setPaymentMethod] = useState<'Telebirr' | 'CBE Birr' | 'Bank Transfer'>('Telebirr');
  const [transactionReference, setTransactionReference] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [evidenceDataUrl, setEvidenceDataUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (requestedPlan) {
      setSelectedPlanId(requestedPlan);
    }
  }, [requestedPlan]);

  const loadSubData = () => {
    apiFetch<{ plans: PlanDefinition[] }>('/api/plans').then((d) => setPlans(d.plans)).catch(() => {});
    apiFetch<{ payment_instructions?: any }>('/api/settings/public')
      .then((d) => {
        if (d.payment_instructions) setInstructions(d.payment_instructions);
      })
      .catch(() => {});
    if (user) {
      apiFetch<{ payments: SubscriptionPayment[] }>('/api/subscriptions/me')
        .then((d) => setPayments(d.payments))
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadSubData();
  }, [user?.id]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Sign in to manage subscriptions</h1>
        <Link to="/login" className="btn-liquid-violet inline-block px-5 py-2.5 rounded-xl text-white text-sm font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  const eligiblePlans = plans.filter((p) => p.role === user.role);
  const defaultUpgradePlan =
    eligiblePlans.find((p) => p.id !== user.planId && p.priceEtb > 0) || eligiblePlans[0];
  const activePlanId =
    (selectedPlanId && eligiblePlans.some((p) => p.id === selectedPlanId) ? selectedPlanId : '') ||
    defaultUpgradePlan?.id ||
    user.planId;
  const activePlanObj = eligiblePlans.find((p) => p.id === activePlanId);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150000) {
      setErr('Evidence screenshot must be under 150 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setEvidenceDataUrl(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch<{ activated: boolean; message?: string }>('/api/subscriptions/pay', {
        method: 'POST',
        body: JSON.stringify({
          planId: activePlanId,
          paymentMethod,
          transactionReference,
          evidenceNote,
          evidenceDataUrl,
        }),
      });
      setMsg(res.activated ? 'Free plan activated.' : res.message || 'Payment submitted for admin verification.');
      setTransactionReference('');
      setEvidenceNote('');
      setEvidenceDataUrl(null);
      await refreshUser();
      loadSubData();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <WorkspaceBar />
      <div className="glass-card p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Current Subscription</div>
          <h1 className="font-display text-2xl font-bold text-[#0E1124] dark:text-white mt-0.5">
            {user.effectivePlan?.name} ({formatCurrency(user.effectivePlan?.priceEtb || 0, currency)}/mo)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Status: {user.subscriptionActive ? 'Active' : 'Expired / Pending Activation'}
            {user.subscriptionExpiresAt ? ` · Expires ${new Date(user.subscriptionExpiresAt).toLocaleDateString()}` : ''}
          </p>
        </div>
        <Link to="/pricing" className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline">
          Compare All Plans
        </Link>
      </div>

      {/* 3-Step Telebirr / CBE Birr Verification Stepper */}
      {(() => {
        const hasPending = payments.some((p: any) => p.status === 'pending');
        const stepActive = transactionReference.trim().length >= 3 || hasPending ? 3 : activePlanObj && activePlanObj.priceEtb > 0 ? 2 : 1;
        const steps = [
          { n: 1, title: 'Select Plan', desc: activePlanObj ? `${activePlanObj.name} (${formatCurrency(activePlanObj.priceEtb, currency)})` : 'Pick monthly ETB tier' },
          { n: 2, title: `Pay via ${paymentMethod}`, desc: paymentMethod === 'Telebirr' ? (instructions?.telebirrNumber || 'Telebirr merchant') : (instructions?.cbeBirrAccount || 'CBE Birr account') },
          { n: 3, title: 'Submit Reference & Review', desc: hasPending ? 'Payment awaiting admin approval' : 'Enter receipt reference below' },
        ];
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3" aria-label="Payment verification steps">
            {steps.map((s) => {
              const done = s.n < stepActive || (s.n === 3 && hasPending);
              const current = s.n === stepActive;
              return (
                <div
                  key={s.n}
                  className={`p-4 rounded-2xl border flex items-start gap-3 transition-all backdrop-blur-md ${
                    current
                      ? 'border-violet-500/60 bg-violet-500/10 shadow-[0_0_24px_rgba(124,58,237,0.18)]'
                      : done
                      ? 'border-emerald-500/40 glass-card'
                      : 'glass-card'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      done
                        ? 'bg-emerald-500 text-white'
                        : current
                        ? 'bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white shadow-md shadow-violet-600/40'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : s.n}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0E1124] dark:text-white">{s.n}. {s.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{s.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Payment Instructions & Manual Reference Submission */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-card p-6 rounded-2xl space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">
            Payment Instructions (ETB)
          </h2>
          {instructions && (
            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10">
                <div className="font-semibold text-[#0E1124] dark:text-white">Telebirr</div>
                <div className="font-mono-tabular mt-0.5">{instructions.telebirrNumber}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/60 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10">
                <div className="font-semibold text-[#0E1124] dark:text-white">CBE Birr / CBE</div>
                <div className="font-mono-tabular mt-0.5">{instructions.cbeBirrAccount}</div>
              </div>
              <p className="leading-relaxed">
                {language === 'am' ? instructions.noteAm : instructions.noteEn}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 glass-card p-6 rounded-2xl space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Submit Monthly Subscription Payment
          </h2>
          <form onSubmit={handleSubmitPayment} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sub-plan-select" className="block text-xs font-semibold mb-1">Select Plan</label>
                <select
                  id="sub-plan-select"
                  value={activePlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value as PlanTierId)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                >
                  {eligiblePlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.priceEtb.toLocaleString()} ETB/mo
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="sub-method-select" className="block text-xs font-semibold mb-1">Payment Method</label>
                <select
                  id="sub-method-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                >
                  <option value="Telebirr">Telebirr</option>
                  <option value="CBE Birr">CBE Birr</option>
                  <option value="Bank Transfer">Bank Transfer (Admin Approved)</option>
                </select>
              </div>
            </div>

            {activePlanObj && activePlanObj.priceEtb > 0 && (
              <>
                <div>
                  <label htmlFor="sub-tx-ref" className="block text-xs font-semibold mb-1">
                    Transaction Reference Number (Required — Duplicate references are rejected)
                  </label>
                  <input
                    id="sub-tx-ref"
                    type="text"
                    required
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                    placeholder="e.g. TB99482104A"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label htmlFor="sub-notes" className="block text-xs font-semibold mb-1">Supporting Notes (Sender Name / Phone)</label>
                  <input
                    id="sub-notes"
                    type="text"
                    value={evidenceNote}
                    onChange={(e) => setEvidenceNote(e.target.value)}
                    placeholder="Optional sender phone or receipt detail"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="sub-receipt-file" className="block text-xs font-semibold mb-1">Receipt Screenshot (Optional, max 150 KB)</label>
                  <input id="sub-receipt-file" type="file" accept="image/*" onChange={handleFileChange} className="text-xs" />
                </div>
              </>
            )}

            {err && <p className="text-xs text-rose-500">{err}</p>}
            {msg && <p className="text-xs text-emerald-500">{msg}</p>}

            <button
              type="submit"
              className="btn-liquid-violet px-5 py-2.5 rounded-xl text-white text-xs font-semibold"
            >
              {activePlanObj?.priceEtb === 0 ? 'Switch to Free Plan' : 'Submit Payment for Admin Review'}
            </button>
          </form>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Payment Verification History</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-500">No subscription payment submissions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 px-3">Plan</th>
                  <th className="py-2 px-3">Method</th>
                  <th className="py-2 px-3">Reference</th>
                  <th className="py-2 px-3">Amount</th>
                  <th className="py-2 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {payments.map((p: any) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="py-2.5 px-3">{p.plan_id}</td>
                    <td className="py-2.5 px-3">{p.payment_method}</td>
                    <td className="py-2.5 px-3 font-mono-tabular">{p.transaction_reference}</td>
                    <td className="py-2.5 px-3 font-mono-tabular">{p.amount_etb.toLocaleString()} ETB</td>
                    <td className="py-2.5 pl-3 font-semibold capitalize">
                      <span className={p.status === 'approved' ? 'text-emerald-500' : p.status === 'rejected' ? 'text-rose-500' : 'text-amber-500'}>
                        {p.status}
                      </span>
                      {p.admin_notes ? ` — ${p.admin_notes}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
