import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Mail, Search, ShieldAlert, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../shared/plans';
import { WorkspaceBar } from '../components/WorkspaceBar';

type AdminTab = 'overview' | 'users' | 'payments' | 'verifications' | 'inquiries' | 'plans' | 'audit';

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | boolean | null | undefined>>) {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const AdminDashboard: React.FC = () => {
  const { user, apiFetch, currency } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<any>(null);
  const [planPrices, setPlanPrices] = useState<Record<string, number>>({});
  const [userSearch, setUserSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadAdmin = () => {
    if (!user || user.role !== 'admin') return;
    apiFetch<any>('/api/admin/overview')
      .then((d) => {
        setData(d);
        const priceMap: Record<string, number> = {};
        for (const p of d.plans) priceMap[p.id] = p.priceEtb;
        setPlanPrices(priceMap);
      })
      .catch((e) => setErr(e.message));
  };

  useEffect(() => {
    loadAdmin();
  }, [user?.id]);

  const filteredUsers = useMemo(() => {
    const list: any[] = data?.users || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q)
    );
  }, [data?.users, userSearch]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="glass-card rounded-2xl p-10 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0E1124] dark:text-white">
            Administrator Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Server-verified Administrator access is required. Use the Admin Access tab on the login page to sign in or claim first-run admin credentials.
          </p>
          <Link to="/login" className="btn-liquid-violet inline-block px-6 py-2.5 rounded-xl text-white text-xs font-semibold">
            Go to Admin Access
          </Link>
        </div>
      </div>
    );
  }

  const handlePaymentDecision = async (id: string, decision: 'approved' | 'rejected') => {
    setErr(''); setMsg('');
    try {
      await apiFetch(`/api/admin/payments/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          adminNotes: decision === 'approved' ? 'Transaction verified in ledger' : 'Transaction reference could not be matched',
        }),
      });
      setMsg(`Payment ${decision}.`);
      loadAdmin();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleVerificationDecision = async (id: string, decision: 'approved' | 'rejected') => {
    setErr(''); setMsg('');
    try {
      await apiFetch(`/api/admin/verifications/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          reviewNotes: decision === 'approved' ? 'Verified by Medrek Trust Team' : 'Insufficient supporting evidence',
        }),
      });
      setMsg(`Verification ${decision}.`);
      loadAdmin();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleToggleSuspend = async (targetUser: any) => {
    setErr(''); setMsg('');
    const nextSuspended = !targetUser.is_suspended;
    try {
      await apiFetch(`/api/admin/users/${targetUser.id}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended: nextSuspended }),
      });
      setMsg(`${targetUser.name} ${nextSuspended ? 'suspended (active sessions revoked)' : 'restored'}.`);
      loadAdmin();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleInquiryStatus = async (inquiryId: string, status: 'open' | 'resolved') => {
    setErr(''); setMsg('');
    try {
      await apiFetch(`/api/admin/inquiries/${inquiryId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg(`Inquiry marked ${status}.`);
      loadAdmin();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleUpdatePlanPrice = async (planId: string) => {
    setErr(''); setMsg('');
    try {
      await apiFetch(`/api/admin/plans/${planId}`, {
        method: 'PATCH',
        body: JSON.stringify({ priceEtb: planPrices[planId] }),
      });
      setMsg(`Updated ${planId} price to ${planPrices[planId]} ETB.`);
      loadAdmin();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleExportUsersCsv = () => {
    const users: any[] = data?.users || [];
    downloadCsv(
      `medrek-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Name', 'Email', 'Role', 'Plan', 'Suspended', 'Created At'],
      users.map((u) => [u.id, u.name, u.email, u.role, u.plan_id, u.is_suspended ? 'yes' : 'no', u.created_at])
    );
    setMsg(`Exported ${users.length} users to CSV.`);
  };

  const handleExportPaymentsCsv = () => {
    const payments: any[] = data?.payments || [];
    downloadCsv(
      `medrek-payments-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'User', 'Email', 'Plan', 'Method', 'Reference', 'Amount ETB', 'Status', 'Created At'],
      payments.map((p) => [p.id, p.user_name, p.user_email, p.plan_id, p.payment_method, p.transaction_reference, p.amount_etb, p.status, p.created_at])
    );
    setMsg(`Exported ${payments.length} payment submissions to CSV.`);
  };

  const openInquiriesCount = data?.stats?.openInquiries ?? (data?.inquiries || []).filter((i: any) => i.status !== 'resolved').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <WorkspaceBar />
      <div className="glass-card rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0E1124] dark:text-white">
            Medrek <span className="text-gradient-violet">Admin Console</span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Platform governance, user access control, Telebirr/CBE Birr verification, support inbox, and live CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            ['overview', 'Analytics'],
            ['users', `Users (${data?.stats?.totalUsers ?? 0})`],
            ['payments', `Payments (${data?.stats?.pendingPayments ?? 0})`],
            ['verifications', `Verifications (${data?.stats?.pendingVerifications ?? 0})`],
            ['inquiries', `Inbox (${openInquiriesCount})`],
            ['plans', 'ETB Pricing'],
            ['audit', 'Audit Logs'],
          ] as Array<[AdminTab, string]>).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                tab === k
                  ? 'btn-liquid-violet text-white'
                  : 'border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-violet-500/10 hover:border-violet-400/40'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {err && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">{err}</div>}
      {msg && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500">{msg}</div>}

      {data && tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              ['Total Users', data.stats.totalUsers],
              ['Creators / Agencies', `${data.stats.activeCreators} / ${data.stats.activeAgencies}`],
              ['Campaigns / Bookings', `${data.stats.totalCampaigns} / ${data.stats.totalBookings}`],
              ['Approved Revenue', formatCurrency(data.stats.approvedRevenueEtb, currency)],
              ['Open Inquiries', openInquiriesCount],
              ['AI Advisor Calls', data.stats.aiCallsCount],
            ].map(([lbl, val]) => (
              <div key={String(lbl)} className="glass-card card-float-3d rounded-2xl p-5">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{lbl}</div>
                <div className="font-mono-tabular text-xl font-bold text-[#0E1124] dark:text-white mt-1.5">{val}</div>
              </div>
            ))}
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0E1124] dark:text-white">Platform Activity Overview</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Live counts queried directly from Medrek SQLite tables.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportUsersCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-500/30 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/10"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Users CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPaymentsCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-violet-500/30 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/10"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Payments CSV</span>
                </button>
              </div>
            </div>
            {(() => {
              const chartItems = [
                { label: 'Users', value: Number(data.stats.totalUsers || 0), gradient: 'from-[#4F46E5] to-[#7C3AED]' },
                { label: 'Creators', value: Number(data.stats.activeCreators || 0), gradient: 'from-[#7C3AED] to-[#A855F7]' },
                { label: 'Agencies', value: Number(data.stats.activeAgencies || 0), gradient: 'from-[#9333EA] to-[#D946EF]' },
                { label: 'Campaigns', value: Number(data.stats.totalCampaigns || 0), gradient: 'from-[#6366F1] to-[#8B5CF6]' },
                { label: 'Bookings', value: Number(data.stats.totalBookings || 0), gradient: 'from-[#7C3AED] to-[#C084FC]' },
                { label: 'AI Calls', value: Number(data.stats.aiCallsCount || 0), gradient: 'from-[#4338CA] to-[#9333EA]' },
              ];
              const maxVal = Math.max(1, ...chartItems.map((i) => i.value));
              return (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 items-end h-44 pt-6 border-t border-slate-200/70 dark:border-white/10">
                  {chartItems.map((bar) => {
                    const pct = Math.max(bar.value > 0 ? 14 : 5, Math.round((bar.value / maxVal) * 100));
                    return (
                      <div key={bar.label} className="flex flex-col items-center justify-end h-full gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-[#0E1124] dark:text-white">{bar.value}</span>
                        <div className="w-full max-w-[54px] h-28 bg-slate-200/70 dark:bg-white/[0.06] rounded-t-xl flex items-end overflow-hidden border border-white/10">
                          <div
                            className={`w-full rounded-t-xl transition-all duration-500 bg-gradient-to-t ${bar.gradient} shadow-[0_0_20px_rgba(124,58,237,0.45)]`}
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">{bar.label}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0E1124] dark:text-white">Featured Creators Curation</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.creators.map((c: any) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold truncate text-[#0E1124] dark:text-white">{c.displayName}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/admin/creators/${c.id}/featured`, {
                        method: 'PATCH',
                        body: JSON.stringify({ featured: !c.featured }),
                      });
                      loadAdmin();
                    }}
                    className={`px-2.5 py-1 rounded-lg font-semibold shrink-0 transition-all ${
                      c.featured ? 'btn-liquid-violet text-white' : 'border border-slate-300 dark:border-white/15 hover:border-violet-400'
                    }`}
                  >
                    {c.featured ? 'Featured' : 'Set Featured'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {data && tab === 'users' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-violet-500" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">
                Users Management ({filteredUsers.length})
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, role..."
                  className="glass-input pl-8 pr-3 py-2 rounded-xl text-xs w-56"
                />
              </div>
              <button
                type="button"
                onClick={handleExportUsersCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-violet-500/30 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/10"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Plan</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                {filteredUsers.map((u) => {
                  const isSuspended = Boolean(u.is_suspended);
                  const isSelfOrAdmin = u.id === user.id || u.role === 'admin';
                  return (
                    <tr key={u.id} className="hover:bg-violet-500/[0.04]">
                      <td className="py-3 pr-3 font-semibold text-[#0E1124] dark:text-white">{u.name}</td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                      <td className="py-3 px-3 capitalize text-violet-600 dark:text-violet-300 font-medium">{u.role}</td>
                      <td className="py-3 px-3 font-mono-tabular">{u.plan_id}</td>
                      <td className="py-3 px-3">
                        <span className={`font-semibold ${isSuspended ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {isSelfOrAdmin ? (
                          <span className="text-[11px] text-slate-400">Protected</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(u)}
                            className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                              isSuspended
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-rose-600/15 text-rose-500 border border-rose-500/30 hover:bg-rose-600 hover:text-white'
                            }`}
                          >
                            <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                            <span>{isSuspended ? 'Restore' : 'Suspend'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && tab === 'payments' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">Manual Telebirr & CBE Birr Verification</h2>
            <button
              type="button"
              onClick={handleExportPaymentsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-violet-500/30 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/10"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
          {data.payments.length === 0 ? (
            <p className="text-sm text-slate-500">No subscription payment submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {data.payments.map((p: any) => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-sm text-[#0E1124] dark:text-white">
                      {p.user_name} ({p.user_email}) — {p.plan_id}
                    </div>
                    <div className="font-mono-tabular text-slate-600 dark:text-slate-300">
                      {p.payment_method} · Ref: <strong>{p.transaction_reference}</strong> · {p.amount_etb.toLocaleString()} ETB
                    </div>
                    {p.evidence_note && <div className="text-slate-500">Note: {p.evidence_note}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.status === 'pending' ? (
                      <>
                        <button type="button" onClick={() => handlePaymentDecision(p.id, 'approved')} className="btn-liquid-violet px-3.5 py-1.5 rounded-lg text-white font-semibold">
                          Approve & Activate
                        </button>
                        <button type="button" onClick={() => handlePaymentDecision(p.id, 'rejected')} className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">
                          Reject
                        </button>
                      </>
                    ) : (
                      <span className={`font-semibold capitalize ${p.status === 'approved' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {p.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {data && tab === 'verifications' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">Verification Review Queue</h2>
          {data.verifications.length === 0 ? (
            <p className="text-sm text-slate-500">No pending verification applications.</p>
          ) : (
            <div className="space-y-3">
              {data.verifications.map((v: any) => (
                <div key={v.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-sm text-[#0E1124] dark:text-white">
                      {v.user_name} ({v.user_role}) — {v.verification_type}
                    </div>
                    <div>Target: <strong>{v.target_label}</strong></div>
                    <div className="text-slate-500">{v.evidence_summary}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {v.status === 'pending' ? (
                      <>
                        <button type="button" onClick={() => handleVerificationDecision(v.id, 'approved')} className="btn-liquid-violet px-3.5 py-1.5 rounded-lg text-white font-semibold">
                          Approve Badge
                        </button>
                        <button type="button" onClick={() => handleVerificationDecision(v.id, 'rejected')} className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">
                          Reject
                        </button>
                      </>
                    ) : (
                      <span className={`font-semibold capitalize ${v.status === 'approved' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {v.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {data && tab === 'inquiries' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-violet-500" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">
              Contact Inquiries Inbox ({(data.inquiries || []).length})
            </h2>
          </div>
          {!data.inquiries || data.inquiries.length === 0 ? (
            <p className="text-sm text-slate-500">No contact form inquiries received yet.</p>
          ) : (
            <div className="space-y-3">
              {data.inquiries.map((inq: any) => {
                const resolved = inq.status === 'resolved';
                return (
                  <div key={inq.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-xs">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#0E1124] dark:text-white">{inq.name}</span>
                        <span className="text-slate-500">({inq.email})</span>
                        <span className="font-semibold text-violet-600 dark:text-violet-300">· {inq.topic}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">{inq.message}</p>
                      <div className="text-[11px] text-slate-400">{new Date(inq.created_at).toLocaleString()}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-semibold capitalize ${resolved ? 'text-emerald-500' : 'text-amber-500'}`}>
                        {resolved ? 'Resolved' : 'Open'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleInquiryStatus(inq.id, resolved ? 'open' : 'resolved')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
                          resolved
                            ? 'border border-slate-300 dark:border-white/15 hover:bg-white/10'
                            : 'btn-liquid-violet text-white'
                        }`}
                      >
                        {resolved ? 'Reopen' : 'Mark Resolved'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {data && tab === 'plans' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">Editable Monthly ETB Plan Pricing</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.plans.map((p: any) => (
              <div key={p.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-sm text-[#0E1124] dark:text-white">{p.name}</div>
                  <div className="text-slate-500 capitalize">{p.role} plan</div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={planPrices[p.id] ?? p.priceEtb}
                    onChange={(e) => setPlanPrices((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))}
                    className="glass-input w-24 px-2.5 py-1.5 rounded-lg font-mono-tabular"
                  />
                  <span>ETB</span>
                  <button type="button" onClick={() => handleUpdatePlanPrice(p.id)} className="btn-liquid-violet px-3 py-1.5 rounded-lg text-white font-semibold">
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data && tab === 'audit' && (
        <div className="glass-card rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">Audit Logs</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 px-3">Action</th>
                  <th className="py-2 px-3">Entity</th>
                  <th className="py-2 pl-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                {data.auditLogs.map((l: any) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 font-mono-tabular">{new Date(l.created_at).toLocaleString()}</td>
                    <td className="py-2 px-3 font-semibold text-violet-600 dark:text-violet-300">{l.action}</td>
                    <td className="py-2 px-3">{l.entity_type} ({l.entity_id})</td>
                    <td className="py-2 pl-3 font-mono-tabular text-slate-500">{l.details_json}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
