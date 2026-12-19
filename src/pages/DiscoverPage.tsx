import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Scale, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CreatorProfile, SocialPlatform } from '../shared/types';
import { DiscoveryFilters, filterAndSortCreators, getCreatorMinPackagePrice, getCreatorPrimaryFollowers } from '../shared/matching';
import { formatCurrency } from '../shared/plans';
import { CreatorCard } from '../components/CreatorCard';

const NICHES = [
  'Fashion', 'Beauty', 'Lifestyle', 'Food', 'Travel', 'Technology',
  'Education', 'Entertainment', 'Comedy', 'Gaming', 'Sports',
  'Business', 'Entrepreneurship', 'Music', 'Automotive', 'Fitness',
  'Product Reviews', 'UGC',
];

export const DiscoverPage: React.FC = () => {
  const { apiFetch, user, compareIds, toggleCompare, clearCompare, currency } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [creators, setCreators] = useState<CreatorProfile[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedSearches, setSavedSearches] = useState<Array<{ id: string; label: string; filters_json: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);

  const [filters, setFilters] = useState<DiscoveryFilters>(() => ({
    q: searchParams.get('q') || '',
    platform: (searchParams.get('platform') as SocialPlatform) || 'All',
    niche: searchParams.get('niche') || 'All',
    location: searchParams.get('location') || 'All',
    language: 'All',
    minFollowers: undefined,
    minAvgViews: undefined,
    minEngagement: undefined,
    audienceLocation: 'All',
    maxBudgetEtb: undefined,
    availableOnly: false,
    verifiedOnly: false,
    agencyOnly: false,
    sortBy: (searchParams.get('sortBy') as DiscoveryFilters['sortBy']) || 'promo_rank',
  }));

  useEffect(() => {
    setLoading(true);
    apiFetch<{ creators: CreatorProfile[] }>('/api/creators')
      .then((d) => setCreators(d.creators))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [apiFetch]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ creatorIds: string[] }>('/api/saved-creators').then((d) => setSavedIds(d.creatorIds)).catch(() => {});
    apiFetch<{ searches: Array<{ id: string; label: string; filters_json: string }> }>('/api/saved-searches')
      .then((d) => setSavedSearches(d.searches))
      .catch(() => {});
  }, [user, apiFetch]);

  const handleToggleSave = async (creatorId: string) => {
    if (!user) return;
    const res = await apiFetch<{ saved: boolean }>(`/api/saved-creators/${creatorId}`, { method: 'POST' });
    setSavedIds((prev) => (res.saved ? [...prev, creatorId] : prev.filter((id) => id !== creatorId)));
  };

  const handleSaveSearch = async () => {
    if (!user) return;
    const label = filters.q || `${filters.platform} · ${filters.niche} · ${filters.location}`;
    await apiFetch('/api/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ label, filters }),
    });
    const d = await apiFetch<{ searches: Array<{ id: string; label: string; filters_json: string }> }>('/api/saved-searches');
    setSavedSearches(d.searches);
  };

  const results = filterAndSortCreators(creators, filters);
  const comparedCreators = creators.filter((c) => compareIds.includes(c.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Discover Ethiopian Creators
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Search verified and self-reported creator profiles from Addis Ababa and across Ethiopia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={handleSaveSearch}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Search</span>
            </button>
          )}

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
            >
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Compare ({compareIds.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={filters.q || ''}
              onChange={(e) => {
                const q = e.target.value;
                setFilters((f) => ({ ...f, q }));
                if (q) setSearchParams({ q });
                else setSearchParams({});
              }}
              placeholder="Search @adonaymada, @kmoneyinethiopia, comedy, fashion, Addis Ababa..."
              aria-label="Search creators"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 glass-card text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          <select
            value={filters.sortBy || 'promo_rank'}
            onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value as DiscoveryFilters['sortBy'] }))}
            aria-label="Sort creators"
            className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 glass-card text-sm text-slate-900 dark:text-white"
          >
            <option value="promo_rank">Sort: Promo Rank (#1–#11)</option>
            <option value="most_likes">Sort: Most Total Likes</option>
            <option value="relevant">Sort: Most Relevant</option>
            <option value="followers">Sort: Most Followers</option>
            <option value="views">Sort: Highest Avg. Views</option>
            <option value="engagement">Sort: Highest Engagement</option>
            <option value="price_low">Sort: Lowest ETB Price</option>
            <option value="reviews">Sort: Most Reviewed</option>
            <option value="recent">Sort: Recently Added</option>
          </select>
        </div>

        {showFilters && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 glass-card grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <select
              value={filters.platform || 'All'}
              onChange={(e) => setFilters((f) => ({ ...f, platform: e.target.value as SocialPlatform | 'All' }))}
              aria-label="Platform filter"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white"
            >
              <option value="All">All Platforms</option>
              <option value="TikTok">TikTok</option>
              <option value="Instagram">Instagram</option>
              <option value="YouTube">YouTube</option>
              <option value="Facebook">Facebook</option>
              <option value="Telegram">Telegram</option>
            </select>

            <select
              value={filters.niche || 'All'}
              onChange={(e) => setFilters((f) => ({ ...f, niche: e.target.value }))}
              aria-label="Niche filter"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white"
            >
              <option value="All">All Niches</option>
              {NICHES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            <select
              value={filters.location || 'All'}
              onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
              aria-label="Location filter"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white"
            >
              <option value="All">All Cities</option>
              <option value="Addis Ababa">Addis Ababa</option>
              <option value="Hawassa">Hawassa</option>
              <option value="Adama">Adama</option>
              <option value="Bahir Dar">Bahir Dar</option>
              <option value="Dire Dawa">Dire Dawa</option>
            </select>

            <select
              value={filters.language || 'All'}
              onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
              aria-label="Language filter"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white"
            >
              <option value="All">All Languages</option>
              <option value="Amharic">Amharic</option>
              <option value="English">English</option>
              <option value="Afaan Oromo">Afaan Oromo</option>
              <option value="Tigrigna">Tigrigna</option>
            </select>

            <input
              type="number"
              min={0}
              value={filters.maxBudgetEtb ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, maxBudgetEtb: e.target.value ? Number(e.target.value) : undefined }))}
              placeholder="Max Budget (ETB)"
              aria-label="Maximum budget in ETB"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white"
            />

            <input
              type="number"
              min={0}
              value={filters.minFollowers ?? ''}
              onChange={(e) => setFilters((f) => ({ ...f, minFollowers: e.target.value ? Number(e.target.value) : undefined }))}
              placeholder="Min Followers"
              aria-label="Minimum followers"
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white"
            />

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 col-span-1">
              <input
                type="checkbox"
                checked={Boolean(filters.availableOnly)}
                onChange={(e) => setFilters((f) => ({ ...f, availableOnly: e.target.checked }))}
              />
              <span>Available now</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 col-span-1">
              <input
                type="checkbox"
                checked={Boolean(filters.verifiedOnly)}
                onChange={(e) => setFilters((f) => ({ ...f, verifiedOnly: e.target.checked }))}
              />
              <span>Verified only</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 col-span-1">
              <input
                type="checkbox"
                checked={Boolean(filters.agencyOnly)}
                onChange={(e) => setFilters((f) => ({ ...f, agencyOnly: e.target.checked }))}
              />
              <span>Agency represented</span>
            </label>

            <div className="col-span-2 sm:col-span-3 flex items-center justify-end gap-3">
              {savedSearches.length > 0 && (
                <select
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setFilters(JSON.parse(e.target.value));
                  }}
                  aria-label="Load saved search"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs"
                  defaultValue=""
                >
                  <option value="">Saved Searches ({savedSearches.length})</option>
                  {savedSearches.map((s) => (
                    <option key={s.id} value={s.filters_json}>{s.label}</option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    q: '',
                    platform: 'All',
                    niche: 'All',
                    location: 'All',
                    language: 'All',
                    availableOnly: false,
                    verifiedOnly: false,
                    agencyOnly: false,
                    sortBy: 'relevant',
                  })
                }
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Reset all filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results count */}
      <div className="mt-6 mb-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-tabular">{results.length} creator(s) found</span>
        <span className="hidden sm:inline">Metrics are displayed per platform and never artificially merged.</span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 rounded-xl bg-slate-200 dark:bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="p-12 text-center rounded-xl border border-slate-200 dark:border-white/10 glass-card">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">No creators match your criteria</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Try widening your budget, removing a verification filter, or ask the AI Creator Advisor.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link to="/ai-advisor" className="px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold">
              Ask AI Creator Advisor
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((c) => (
            <CreatorCard
              key={c.id}
              creator={c}
              saved={savedIds.includes(c.id)}
              onToggleSave={user ? handleToggleSave : undefined}
            />
          ))}
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl rounded-xl border border-slate-200 dark:border-white/15 glass-card p-6 max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Creator Comparison ({comparedCreators.length})
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    clearCompare();
                    setCompareOpen(false);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  aria-label="Close comparison"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                    <th className="py-2 pr-4">Metric</th>
                    {comparedCreators.map((c) => (
                      <th key={c.id} className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                        {c.displayName}
                        <button
                          type="button"
                          onClick={() => toggleCompare(c.id)}
                          className="ml-2 text-rose-500 hover:underline font-normal"
                        >
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-500">Location</td>
                    {comparedCreators.map((c) => <td key={c.id} className="py-2.5 px-3">{c.location}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-500">Niches</td>
                    {comparedCreators.map((c) => <td key={c.id} className="py-2.5 px-3">{c.niches.join(', ')}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-500">Top Platform Reach</td>
                    {comparedCreators.map((c) => (
                      <td key={c.id} className="py-2.5 px-3 font-mono-tabular">
                        {c.socialAccounts[0]?.platform}: {getCreatorPrimaryFollowers(c).toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-500">Starting Package</td>
                    {comparedCreators.map((c) => {
                      const p = getCreatorMinPackagePrice(c);
                      return (
                        <td key={c.id} className="py-2.5 px-3 font-mono-tabular">
                          {p !== null ? formatCurrency(p, currency) : 'Custom quote'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-500">Verification</td>
                    {comparedCreators.map((c) => (
                      <td key={c.id} className="py-2.5 px-3">
                        {c.identityVerified ? 'Identity Verified' : 'Pending / Self-reported'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
