import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AiAdvisorResult } from '../shared/types';
import { formatCurrency } from '../shared/plans';

export const AiAdvisorPage: React.FC = () => {
  const { language, apiFetch, currency } = useApp();
  const [prompt, setPrompt] = useState(
    'I own a restaurant in Addis Ababa. I want to promote a new menu to young customers. My budget is 10,000 ETB.'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AiAdvisorResult | null>(null);

  const presets = [
    'I own a restaurant in Addis Ababa. I want to promote a new menu to young customers. My budget is 10,000 ETB.',
    'We are launching an Ethiopian modest fashion capsule in Addis Ababa with a 18,000 ETB budget for TikTok and Instagram.',
    'We built an Amharic mobile finance app and need tech & business creators for authentic tutorials under 20,000 ETB.',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch<AiAdvisorResult>('/api/ai/advisor', {
        method: 'POST',
        body: JSON.stringify({ prompt, language }),
      });
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Could not reach AI Creator Advisor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="max-w-3xl space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-violet-500">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Bilingual English & አማርኛ Campaign Intelligence</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
          AI Creator Advisor
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Describe your business, campaign goal, target city, and ETB budget. Our advisor queries live Medrek creator records—never fabricating profiles, prices, or marketing guarantees.
        </p>
      </div>

      <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-4">
        <div className="flex flex-wrap gap-2">
          {presets.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setPrompt(p)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs text-slate-700 dark:text-slate-300 hover:border-violet-500 text-left"
            >
              Preset {idx + 1}: {p.slice(0, 52)}...
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            rows={4}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            aria-label="Campaign brief prompt"
            className="w-full rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 p-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-violet-500"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Responds in {language === 'am' ? 'አማርኛ (Amharic)' : 'English'} · Relevance ranked strictly before plan tier
            </span>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {loading ? 'Searching Creator Database...' : 'Find My Ideal Creators'}
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-sm text-rose-500">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-8">
          <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Advisor Assessment</h2>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{result.summary}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-100 dark:border-white/10 text-xs">
              <div><div className="text-slate-500">Business</div><div className="font-semibold">{result.extractedBrief.businessType}</div></div>
              <div><div className="text-slate-500">Objective</div><div className="font-semibold">{result.extractedBrief.objective}</div></div>
              <div><div className="text-slate-500">Audience</div><div className="font-semibold">{result.extractedBrief.targetAudience}</div></div>
              <div><div className="text-slate-500">Budget</div><div className="font-mono-tabular font-semibold">{result.extractedBrief.budgetEtb ? formatCurrency(result.extractedBrief.budgetEtb, currency) : 'Flexible'}</div></div>
              <div><div className="text-slate-500">Location</div><div className="font-semibold">{result.extractedBrief.location}</div></div>
              <div><div className="text-slate-500">Platforms</div><div className="font-semibold">{result.extractedBrief.platforms.join(', ')}</div></div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Matched Creators from Database ({result.recommendations.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {result.recommendations.map((rec) => (
                <div key={rec.creatorId} className="p-5 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-3">
                  <div className="flex items-center gap-3.5">
                    <img src={rec.avatarUrl} alt={rec.displayName} className="w-14 h-14 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">{rec.displayName}</h3>
                      <div className="text-xs text-violet-500 font-semibold">{rec.suggestedDeliverable}</div>
                      {rec.estimatedPackageEtb !== null && (
                        <div className="text-xs font-mono-tabular text-slate-500">
                          From {formatCurrency(rec.estimatedPackageEtb, currency)}
                        </div>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rec.matchRationale}</p>
                  <div className="text-[11px] text-amber-600 dark:text-amber-400">{rec.dataTrustNote}</div>
                  <div className="pt-2 flex gap-2">
                    <Link to={`/creators/${rec.creatorSlug}`} className="px-4 py-2 rounded-lg bg-violet-600 text-white text-xs font-semibold">
                      View Profile & Book
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Suggested Campaign Structure & Budget</h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {result.campaignStructure.map((step, i) => <li key={i}>• {step}</li>)}
              </ul>
              <p className="pt-2 text-xs text-slate-700 dark:text-slate-200 font-medium">{result.budgetAllocation}</p>
            </div>
            <div className="p-6 rounded-xl border border-slate-200 dark:border-white/10 glass-card space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Follow-up Questions</h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {result.followUpQuestions.map((q, i) => <li key={i}>• {q}</li>)}
              </ul>
              <p className="pt-2 text-[11px] text-slate-500">{result.accuracyDisclaimer}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
