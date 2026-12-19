import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock, Sparkles } from 'lucide-react';
import { PlanTierId, StorefrontThemeId } from '../shared/types';
import { canUseStorefrontTheme, STOREFRONT_THEMES } from '../shared/themes';

interface StorefrontThemeSelectorProps {
  currentTheme: StorefrontThemeId;
  planId: PlanTierId;
  subscriptionActive: boolean;
  role: 'creator' | 'agency';
  onSelect: (themeId: StorefrontThemeId) => Promise<void> | void;
  saving?: boolean;
  previewOnly?: boolean;
}

export const StorefrontThemeSelector: React.FC<StorefrontThemeSelectorProps> = ({
  currentTheme,
  planId,
  subscriptionActive,
  role,
  onSelect,
  saving = false,
  previewOnly = false,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-500" aria-hidden="true" />
            <span>{previewOnly ? 'Preview Animated Liquid Background Themes' : 'Storefront Animated Liquid Background'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {previewOnly
              ? 'Test any animated liquid backdrop live. Creators & Agencies save their theme based on their active ETB package.'
              : 'Your selected liquid motion backdrop animates behind your public profile photo and brand banner.'}
          </p>
        </div>
        {!previewOnly && (
          <Link
            to="/subscriptions"
            className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap"
          >
            Upgrade Package for More Themes →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {STOREFRONT_THEMES.map((theme) => {
          const unlocked = previewOnly || canUseStorefrontTheme(planId, theme.id, subscriptionActive);
          const isSelected = currentTheme === theme.id;
          const upgradePlan = role === 'agency' ? theme.requiredAgencyPlan : theme.requiredCreatorPlan;

          return (
            <div
              key={theme.id}
              className={`rounded-xl border p-3.5 transition-all ${
                isSelected
                  ? 'border-violet-500 bg-violet-500/10'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131C]'
              }`}
            >
              <div className={`h-14 rounded-lg bg-gradient-to-r ${theme.swatchGradient} relative overflow-hidden mb-3`}>
                <div className="liquid-blob-a absolute -top-4 -left-4 w-20 h-20 rounded-full bg-white/25 blur-xl" />
                <div className="liquid-blob-b absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/20 blur-xl" />
                <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[11px] font-semibold text-white">
                  <span>{theme.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-white" aria-hidden="true" />}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 truncate">{theme.tierLabel}</span>
                {unlocked ? (
                  <button
                    type="button"
                    disabled={saving || isSelected}
                    onClick={() => onSelect(theme.id)}
                    className={`px-3 py-1 rounded-md font-semibold whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90'
                    }`}
                  >
                    {isSelected ? 'Active' : previewOnly ? 'Preview' : 'Apply Theme'}
                  </button>
                ) : (
                  <Link
                    to={`/subscriptions?plan=${upgradePlan}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 font-semibold whitespace-nowrap"
                  >
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    <span>Unlock</span>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
