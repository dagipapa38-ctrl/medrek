import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Scale, ShieldCheck } from 'lucide-react';
import { CreatorProfile } from '../shared/types';
import { getCreatorMinPackagePrice, getCreatorPrimaryFollowers } from '../shared/matching';
import { formatCurrency } from '../shared/plans';
import { useApp } from '../context/AppContext';

interface CreatorCardProps {
  creator: CreatorProfile;
  saved?: boolean;
  onToggleSave?: (creatorId: string) => void;
}

export const CreatorCard: React.FC<CreatorCardProps> = ({ creator, saved = false, onToggleSave }) => {
  const { language, currency, t, compareIds, toggleCompare } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const primaryAccount = creator.socialAccounts[0];
  const topFollowers = getCreatorPrimaryFollowers(creator);
  const minPrice = getCreatorMinPackagePrice(creator);
  const isComparing = compareIds.includes(creator.id);

  const displayName = language === 'am' && creator.displayNameAm ? creator.displayNameAm : creator.displayName;
  const headline = language === 'am' && creator.headlineAm ? creator.headlineAm : creator.headline;

  const verificationLabel = creator.identityVerified || creator.socialVerified
    ? t('verifiedLabel')
    : primaryAccount?.trustStatus === 'reviewed'
    ? t('reviewedLabel')
    : t('selfReported');

  const objectPosition = creator.avatarUrl.includes('image_665d0e90')
    ? 'object-[50%_42%]'
    : creator.avatarUrl.includes('image_b1469b38')
    ? 'object-[50%_18%]'
    : 'object-[50%_20%]';

  return (
    <Link
      to={`/u/${creator.slug}`}
      className="group flex flex-col rounded-2xl glass-card card-float-3d overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
    >
      <div className="relative aspect-[4/3] bg-[#0B0F24] overflow-hidden">
        {creator.avatarUrl && !imgFailed ? (
          <img
            src={creator.avatarUrl}
            alt={`${displayName} — Ethiopian creator`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05] ${objectPosition}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-950 to-[#060814] text-white font-display text-3xl font-bold">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060814]/95 via-[#060814]/25 to-transparent" />

        {/* Subtle glassmorphic corner actions */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(creator.id);
            }}
            aria-label={`${isComparing ? 'Remove from' : 'Add to'} comparison: ${displayName}`}
            title={isComparing ? t('comparing') : t('compare')}
            className={`p-2 rounded-xl backdrop-blur-md border transition-all ${
              isComparing
                ? 'bg-gradient-to-br from-violet-600 to-fuchsia-600 border-violet-300 text-white shadow-[0_0_14px_rgba(139,92,246,0.6)]'
                : 'bg-[#060814]/55 border-white/20 text-white/90 hover:bg-violet-600/70'
            }`}
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          {onToggleSave && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleSave(creator.id);
              }}
              aria-label={`${saved ? 'Unsave' : 'Save'} ${displayName}`}
              title={saved ? t('savedCreator') : t('saveCreator')}
              className={`p-2 rounded-xl backdrop-blur-md border transition-all ${
                saved
                  ? 'bg-amber-500 border-amber-200 text-white'
                  : 'bg-[#060814]/55 border-white/20 text-white/90 hover:bg-violet-600/70'
              }`}
            >
              {saved ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />}
            </button>
          )}
        </div>

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {creator.promoRank !== null && (
                <span className="font-mono-tabular text-xs font-bold text-amber-300 shrink-0">
                  #{creator.promoRank}
                </span>
              )}
              <h3 className="font-display text-base font-semibold truncate">{displayName}</h3>
              {creator.identityVerified && (
                <ShieldCheck className="w-4 h-4 text-violet-300 shrink-0" aria-label="Identity Verified" />
              )}
            </div>
            <p className="text-xs text-violet-200/85 truncate">
              {primaryAccount?.handle ? `${primaryAccount.handle} · ` : ''}
              {creator.location}
            </p>
          </div>
          {minPrice !== null && (
            <span className="text-xs font-mono-tabular font-semibold text-amber-300 whitespace-nowrap shrink-0">
              {t('startingFrom')} {formatCurrency(minPrice, currency)}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>{creator.niches.slice(0, 2).join(' / ')}</span>
            {creator.totalLikesLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular font-semibold text-[#0E1124] dark:text-violet-200">
                  {creator.totalLikesLabel} likes
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className={creator.identityVerified ? 'text-[#7C3AED] dark:text-violet-300 font-semibold' : ''}>
              {verificationLabel}
            </span>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 line-clamp-2 leading-snug">
            {headline}
          </p>
        </div>

        {creator.socialAccounts.length > 0 && (
          <div className="pt-2.5 border-t border-[#0E1124]/10 dark:border-white/10 grid grid-cols-3 gap-2 text-xs">
            <div>
              <div className="text-slate-500 dark:text-slate-400">{primaryAccount.platform}</div>
              <div className="font-mono-tabular font-semibold text-[#0E1124] dark:text-white">
                {topFollowers.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">{t('avgViews')}</div>
              <div className="font-mono-tabular font-semibold text-[#0E1124] dark:text-white">
                {primaryAccount.avgViews.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-slate-400">
                {creator.likeRatio ? 'Like Ratio' : t('engagement')}
              </div>
              <div className="font-mono-tabular font-semibold text-[#0E1124] dark:text-violet-200">
                {creator.likeRatio ? creator.likeRatio.replace(' ratio', '') : `${primaryAccount.engagementRate}%`}
              </div>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
};
