import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { AgencyProfile, Booking, CampaignApplication, CreatorProfile, StorefrontThemeId } from '../shared/types';
import { normalizeStorefrontThemeId } from '../shared/themes';
import { StorefrontThemeSelector } from '../components/StorefrontThemeSelector';
import { WorkspaceBar } from '../components/WorkspaceBar';

export const AgencyDashboard: React.FC = () => {
  const { user, apiFetch } = useApp();
  const [workspace, setWorkspace] = useState<{
    agency: AgencyProfile;
    authorizations: any[];
    teamMembers: any[];
    bookings: Booking[];
    applications: CampaignApplication[];
  } | null>(null);
  const [allCreators, setAllCreators] = useState<CreatorProfile[]>([]);
  const [inviteCreatorId, setInviteCreatorId] = useState('');
  const [commissionNote, setCommissionNote] = useState('Non-exclusive Addis Ababa campaign representation');
  const [teamName, setTeamName] = useState('');
  const [teamEmail, setTeamEmail] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [savingTheme, setSavingTheme] = useState(false);

  const loadWorkspace = () => {
    if (!user || user.role !== 'agency') return;
    apiFetch<any>('/api/agency/workspace').then(setWorkspace).catch(() => {});
    apiFetch<{ creators: CreatorProfile[] }>('/api/creators').then((d) => {
      setAllCreators(d.creators);
      if (d.creators[0]) setInviteCreatorId(d.creators[0].id);
    }).catch(() => {});
  };

  useEffect(() => {
    loadWorkspace();
  }, [user?.id]);

  if (!user || user.role !== 'agency') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Agency Dashboard</h1>
        <p className="text-sm text-slate-500">Sign in with an Agency account to manage authorized creators.</p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold">
          Go to Login
        </Link>
      </div>
    );
  }

  const handleInviteCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/agency/invite-creator', {
        method: 'POST',
        body: JSON.stringify({ creatorId: inviteCreatorId, commissionNote }),
      });
      setMsg('Invitation sent! The creator will appear as authorized only after they explicitly accept.');
      loadWorkspace();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await apiFetch('/api/agency/team-members', {
        method: 'POST',
        body: JSON.stringify({ name: teamName, email: teamEmail }),
      });
      setTeamName(''); setTeamEmail('');
      setMsg('Team member added.');
      loadWorkspace();
    } catch (error: any) {
      setErr(error.message);
    }
  };

  const handleSaveTheme = async (themeStyle: StorefrontThemeId) => {
    setErr(''); setMsg('');
    setSavingTheme(true);
    try {
      await apiFetch('/api/agency/theme', {
        method: 'PATCH',
        body: JSON.stringify({ themeStyle }),
      });
      setMsg(`Agency animated backdrop updated to ${themeStyle}.`);
      loadWorkspace();
    } catch (error: any) {
      setErr(error.message);
    } finally {
      setSavingTheme(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <WorkspaceBar />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200/80 dark:border-white/10">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
            Agency Dashboard — {workspace?.agency.name || user.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Plan: <strong>{user.effectivePlan.name}</strong> ({user.subscriptionActive ? 'Active' : 'Subscription Required'})
          </p>
        </div>
        {workspace?.agency && (
          <Link to={`/agencies/${workspace.agency.slug}`} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold">
            View Public Agency Profile
          </Link>
        )}
      </div>

      {!user.subscriptionActive && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-600 dark:text-amber-300 flex items-center justify-between gap-4">
          <span>Agencies require an active paid monthly plan (Starter 999 ETB, Pro 1,999 ETB, or Elite 3,999 ETB) to invite creators or add team members.</span>
          <Link to="/subscriptions" className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 font-semibold shrink-0">Activate Plan</Link>
        </div>
      )}

      {err && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">{err}</div>}
      {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-500">{msg}</div>}

      {workspace && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              ['Authorized Creators', `${workspace.agency.authorizedCreatorCount} / ${user.effectivePlan.limits.maxAuthorizedCreators}`],
              ['Team Members', `${workspace.agency.teamMemberCount} / ${user.effectivePlan.limits.maxTeamMembers}`],
              ['Active Roster Bookings', workspace.bookings.length.toString()],
              ['Roster Applications', workspace.applications.length.toString()],
            ].map(([lbl, val]) => (
              <div key={lbl} className="p-5 rounded-xl border border-slate-200 dark:border-white/10 glass-card">
                <div className="text-xs text-slate-500">{lbl}</div>
                <div className="font-mono-tabular text-xl font-bold text-slate-900 dark:text-white mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Creator Representation Roster
              </h2>
              <p className="text-xs text-slate-500">
                Only creators with status <strong>authorized</strong> count as represented talent. Pending or revoked invitations are never displayed publicly.
              </p>
              {workspace.authorizations.length === 0 ? (
                <p className="text-sm text-slate-500">No creators invited yet.</p>
              ) : (
                workspace.authorizations.map((a) => (
                  <div key={a.id} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 glass-card flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {a.avatar_url && <img src={a.avatar_url} alt={a.display_name} className="w-10 h-10 rounded-lg object-cover" />}
                      <div>
                        <Link to={`/creators/${a.slug}`} className="text-sm font-bold text-slate-900 dark:text-white hover:underline">
                          {a.display_name}
                        </Link>
                        <div className="text-xs text-slate-500">{a.location} · {a.commission_note}</div>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold capitalize ${a.status === 'authorized' ? 'text-emerald-500' : a.status === 'pending' ? 'text-amber-500' : 'text-rose-500'}`}>
                      {a.status}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5 space-y-6">
              <form onSubmit={handleInviteCreator} className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Invite Creator to Roster</h3>
                <select value={inviteCreatorId} onChange={(e) => setInviteCreatorId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm">
                  {allCreators.map((c) => (
                    <option key={c.id} value={c.id}>{c.displayName} ({c.location})</option>
                  ))}
                </select>
                <input type="text" value={commissionNote} onChange={(e) => setCommissionNote(e.target.value)} placeholder="Representation terms note" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
                <button type="submit" className="w-full py-2.5 rounded-lg bg-violet-600 text-white text-xs font-semibold">
                  Send Representation Request
                </button>
              </form>

              <form onSubmit={handleAddTeam} className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Agency Team Members ({workspace.teamMembers.length + 1} / {user.effectivePlan.limits.maxTeamMembers})
                </h3>
                <input type="text" required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Manager Name" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
                <input type="email" required value={teamEmail} onChange={(e) => setTeamEmail(e.target.value)} placeholder="Manager Email" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
                <button type="submit" className="w-full py-2.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10">
                  Add Team Member
                </button>
              </form>
            </div>
          </div>

          <section className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card">
            <StorefrontThemeSelector
              currentTheme={normalizeStorefrontThemeId(workspace.agency.themeStyle)}
              planId={user.effectivePlan.id}
              subscriptionActive={user.subscriptionActive}
              role="agency"
              saving={savingTheme}
              onSelect={handleSaveTheme}
            />
          </section>
        </>
      )}
    </div>
  );
};
