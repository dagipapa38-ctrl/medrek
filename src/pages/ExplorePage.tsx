import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AgencyProfile, CreatorProfile } from '../shared/types';
import { formatCurrency } from '../shared/plans';
import { DiscoverPage } from './DiscoverPage';
import { CreatorCard } from '../components/CreatorCard';

export type ExploreTab = 'creators' | 'services' | 'freelancers' | 'agencies';

interface ExplorePageProps {
  defaultTab?: ExploreTab;
}

const FREELANCER_NICHES = new Set([
  'UGC',
  'Product Reviews',
  'Technology',
  'Education',
  'Business',
  'Entrepreneurship',
]);

export const ExplorePage: React.FC<ExplorePageProps> = ({ defaultTab = 'creators' }) => {
  const { apiFetch, currency, language } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab') as ExploreTab | null;
  const activeTab: ExploreTab =
    tabParam && ['creators', 'services', 'freelancers', 'agencies'].includes(tabParam)
      ? tabParam
      : defaultTab;

  const [creators, setCreators] = useState<CreatorProfile[]>([]);
  const [agencies, setAgencies] = useState<AgencyProfile[]>([]);
  const [serviceSearch, setServiceSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'creators') return;
    setLoading(true);
    const req =
      activeTab === 'agencies'
        ? apiFetch<{ agencies: AgencyProfile[] }>('/api/agencies').then((d) => setAgencies(d.agencies))
        : apiFetch<{ creators: CreatorProfile[] }>('/api/creators').then((d) => setCreators(d.creators));
    req.catch(() => {}).finally(() => setLoading(false));
  }, [activeTab, apiFetch]);

  const setTab = (next: ExploreTab) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params);
  };

  const services = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return creators
      .flatMap((c) =>
        c.packages.map((pkg) => ({
          id: pkg.id,
          creatorSlug: c.slug,
          creatorName: language === 'am' && c.displayNameAm ? c.displayNameAm : c.displayName,
          creatorAvatar: c.avatarUrl,
          creatorVerified: c.identityVerified,
          location: c.location,
          title: pkg.title,
          platform: pkg.platform,
          deliverables: pkg.deliverables,
          turnaroundDays: pkg.turnaroundDays,
          priceEtb: pkg.priceEtb,
        }))
      )
      .filter((s) => {
        if (!q) return true;
        return `${s.title} ${s.deliverables} ${s.platform} ${s.creatorName} ${s.location}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.priceEtb - b.priceEtb);
  }, [creators, serviceSearch, language]);

  const freelancers = useMemo(() => {
    return creators.filter(
      (c) =>
        c.creatorType === 'UGC Specialist' ||
        c.creatorType === 'Nano' ||
        c.creatorType === 'Micro' ||
        c.niches.some((n) => FREELANCER_NICHES.has(n))
    );
  }, [creators]);

  const tabs: Array<{ key: ExploreTab; label: string }> = [
    { key: 'creators', label: language === 'am' ? 'ፈጣሪዎች' : 'Creators' },
    { key: 'services', label: language === 'am' ? 'አገልግሎቶች' : 'Services' },
    { key: 'freelancers', label: language === 'am' ? 'ፍሪላንሰሮች' : 'Freelancers' },
    { key: 'agencies', label: language === 'am' ? 'ኤጀንሲዎች' : 'Agencies' },
  ];

  return (
    <div>
      {/* Unified Explore Tab Bar */}
      <div className="border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0F172A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div role="tablist" aria-label="Explore categories" className="flex items-center gap-6 overflow-x-auto no-scrollbar">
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
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#7C3AED] dark:bg-violet-400 shadow-[0_0_10px_rgba(168,85,247,0.75)]" />
                  )}
                </button>
              );
            })}
          </div>
          <Link
            to="/campaigns?tab=post"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg btn-liquid-violet text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            <span>Post Campaign</span>
          </Link>
        </div>
      </div>

      {/* Active Tab Content */}
      {activeTab === 'creators' && <DiscoverPage />}

      {activeTab === 'services' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
                Fixed-Price Creative Services
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Real ETB packages published directly by Medrek creators. Select any package to book on the creator’s profile.
              </p>
            </div>
            <input
              type="text"
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              placeholder="Search TikTok video, review, skit..."
              aria-label="Search creative services"
              className="w-full sm:w-72 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 glass-card text-sm"
            />
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-44 rounded-xl bg-slate-200 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="p-10 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card text-center text-sm text-slate-500">
              No service packages match your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((svc) => (
                <Link
                  key={svc.id}
                  to={`/u/${svc.creatorSlug}`}
                  className="group p-5 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card hover:border-violet-500 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-violet-600 dark:text-violet-300">{svc.platform}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {svc.turnaroundDays} days
                      </span>
                    </div>
                    <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
                      {svc.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {svc.deliverables}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={svc.creatorAvatar}
                        alt={svc.creatorName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover object-top shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate flex items-center gap-1">
                          <span className="truncate">{svc.creatorName}</span>
                          {svc.creatorVerified && <ShieldCheck className="w-3.5 h-3.5 text-violet-500 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{svc.location}</div>
                      </div>
                    </div>
                    <div className="font-mono-tabular text-sm font-bold text-[#0F172A] dark:text-white whitespace-nowrap">
                      {formatCurrency(svc.priceEtb, currency)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'freelancers' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
              Creative Freelancers & UGC Specialists
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Product reviewers, UGC video creators, tech explainers, and educators ready for direct ETB collaborations.
            </p>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 rounded-xl bg-slate-200 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : freelancers.length === 0 ? (
            <div className="p-10 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card text-center text-sm text-slate-500">
              No specialist profiles found yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {freelancers.map((c) => (
                <CreatorCard key={c.id} creator={c} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'agencies' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
                Authorized Talent Agencies
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Agencies managing creators who explicitly authorized representation on Medrek.
              </p>
            </div>
            <Link
              to="/register?role=agency"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline whitespace-nowrap"
            >
              <span>Register an Agency</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <div className="h-44 rounded-xl bg-slate-200 dark:bg-white/5 animate-pulse" />
          ) : agencies.length === 0 ? (
            <div className="p-10 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card text-center text-sm text-slate-500">
              No agencies registered yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {agencies.map((ag) => (
                <Link
                  key={ag.id}
                  to={`/agencies/${ag.slug}`}
                  className="group p-6 rounded-xl border border-slate-200/80 dark:border-white/10 glass-card hover:border-violet-500 transition-colors space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
                      {language === 'am' && ag.nameAm ? ag.nameAm : ag.name}
                    </h2>
                    {ag.verified && (
                      <ShieldCheck className="w-4 h-4 text-violet-500 shrink-0" aria-label="Agency Verified" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{ag.location} · {ag.yearsExperience} yrs experience</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{ag.tagline}</p>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span>{ag.specialties.slice(0, 2).join(' · ')}</span>
                    <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                      {ag.authorizedCreatorCount} creator(s)
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
