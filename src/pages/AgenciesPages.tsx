import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AgencyProfile, CreatorProfile } from '../shared/types';
import { CreatorCard } from '../components/CreatorCard';
import { AnimatedThemeBackdrop } from '../components/AnimatedThemeBackdrop';
import { Breadcrumbs } from '../components/Breadcrumbs';

export const AgenciesPage: React.FC = () => {
  const { apiFetch, language } = useApp();
  const [agencies, setAgencies] = useState<AgencyProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ agencies: AgencyProfile[] }>('/api/agencies')
      .then((d) => setAgencies(d.agencies))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Ethiopian Influencer & Talent Agencies
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Agencies listed here manage creators who have explicitly authorized representation on Medrek.
          </p>
        </div>
        <Link
          to="/register?role=agency"
          className="btn-liquid-violet px-5 py-2.5 rounded-xl text-white text-xs font-semibold whitespace-nowrap"
        >
          Register an Agency
        </Link>
      </div>

      {loading ? (
        <div className="h-40 rounded-xl bg-slate-200 dark:bg-white/5 animate-pulse" />
      ) : agencies.length === 0 ? (
        <div className="p-10 rounded-xl border border-slate-200 dark:border-white/10 text-center text-sm text-slate-500">
          No agencies registered yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agencies.map((ag) => (
            <Link
              key={ag.id}
              to={`/agencies/${ag.slug}`}
              className="glass-card card-float-3d p-6 rounded-2xl hover:border-violet-500/60 transition-all space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-lg bg-violet-600/15 text-violet-500 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                </div>
                {ag.verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-500">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    Agency Verified
                  </span>
                )}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {language === 'am' && ag.nameAm ? ag.nameAm : ag.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{ag.location} · {ag.yearsExperience} yrs experience</p>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{ag.tagline}</p>
              <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs text-slate-500">
                <span>{ag.specialties.slice(0, 3).join(' · ')}</span>
                <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                  {ag.authorizedCreatorCount} authorized creator(s)
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export const AgencyProfilePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { apiFetch } = useApp();
  const [agency, setAgency] = useState<AgencyProfile | null>(null);
  const [creators, setCreators] = useState<CreatorProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setAgency(null);
    setCreators([]);
    const safeSlug = encodeURIComponent((slug || '').trim());
    apiFetch<{ agency: AgencyProfile; authorizedCreators: CreatorProfile[] }>(`/api/agencies/${safeSlug}`)
      .then((d) => {
        if (!active) return;
        setAgency(d.agency);
        setCreators(d.authorizedCreators);
      })
      .catch(() => {
        if (active) setAgency(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, apiFetch]);

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-16 text-sm text-slate-500">Loading agency profile...</div>;
  if (!agency) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Agency not found</h1>
        <Link to="/explore?tab=agencies" className="btn-liquid-violet inline-block px-4 py-2 rounded-xl text-white text-xs font-semibold">
          Browse Agencies
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Explore', to: '/explore' },
          { label: 'Agencies', to: '/explore?tab=agencies' },
          { label: agency.name },
        ]}
      />
      <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-slate-800 text-white p-8 space-y-4">
        <AnimatedThemeBackdrop themeStyle={agency.themeStyle} />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-3xl font-bold text-white">{agency.name}</h1>
              {agency.verified && <ShieldCheck className="w-5 h-5 text-sky-400" aria-label="Agency Verified" />}
            </div>
            <p className="text-sm text-slate-200 mt-1">
              {agency.location} · {agency.yearsExperience} years experience · {agency.authorizedCreatorCount} explicitly authorized creators
            </p>
          </div>
          <Link to="/messages" className="btn-liquid-violet px-5 py-2.5 rounded-xl text-white text-xs font-semibold">
            Send Brand Inquiry
          </Link>
        </div>
        <p className="relative z-10 text-sm text-slate-200 max-w-3xl leading-relaxed">{agency.description}</p>
        <div className="relative z-10 text-xs text-slate-300">
          Specialties: <span className="text-white font-medium">{agency.specialties.join(' · ')}</span>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Authorized Talent Roster ({creators.length})
        </h2>
        {creators.length === 0 ? (
          <p className="text-sm text-slate-500">No creators have authorized representation yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {creators.map((c) => (
              <CreatorCard key={c.id} creator={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
