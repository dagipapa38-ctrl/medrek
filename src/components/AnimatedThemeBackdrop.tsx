import React from 'react';
import { StorefrontThemeId } from '../shared/types';
import { getStorefrontTheme } from '../shared/themes';

interface AnimatedThemeBackdropProps {
  themeStyle?: StorefrontThemeId | string | null;
  className?: string;
}

const THEME_PALETTES: Record<
  StorefrontThemeId,
  {
    baseBg: string;
    orbOne: string;
    orbTwo: string;
    orbThree: string;
    ribbon: string;
  }
> = {
  'obsidian-minimal': {
    baseBg: 'bg-slate-950/95 dark:bg-[#0B0B10]',
    orbOne: 'bg-violet-600/25',
    orbTwo: 'bg-indigo-500/20',
    orbThree: 'bg-slate-500/15',
    ribbon: 'from-violet-500/10 via-transparent to-indigo-500/10',
  },
  'addis-aurora': {
    baseBg: 'bg-[#120D24]',
    orbOne: 'bg-violet-500/45',
    orbTwo: 'bg-fuchsia-500/40',
    orbThree: 'bg-indigo-400/35',
    ribbon: 'from-violet-500/25 via-fuchsia-500/15 to-indigo-500/25',
  },
  'abyssinia-gold': {
    baseBg: 'bg-[#161006]',
    orbOne: 'bg-amber-500/45',
    orbTwo: 'bg-orange-500/35',
    orbThree: 'bg-yellow-400/25',
    ribbon: 'from-amber-500/25 via-orange-400/15 to-yellow-500/20',
  },
  'habesha-emerald': {
    baseBg: 'bg-[#061613]',
    orbOne: 'bg-emerald-500/40',
    orbTwo: 'bg-teal-400/35',
    orbThree: 'bg-cyan-500/25',
    ribbon: 'from-emerald-500/25 via-teal-400/15 to-cyan-500/20',
  },
  'crimson-spotlight': {
    baseBg: 'bg-[#1A080D]',
    orbOne: 'bg-rose-600/45',
    orbTwo: 'bg-red-500/35',
    orbThree: 'bg-amber-500/25',
    ribbon: 'from-rose-600/25 via-red-500/15 to-amber-500/20',
  },
  'quantum-liquid': {
    baseBg: 'bg-[#08101C]',
    orbOne: 'bg-sky-500/45',
    orbTwo: 'bg-violet-600/40',
    orbThree: 'bg-emerald-400/35',
    ribbon: 'from-sky-500/25 via-violet-500/20 to-emerald-400/25',
  },
};

export const AnimatedThemeBackdrop: React.FC<AnimatedThemeBackdropProps> = ({
  themeStyle,
  className = '',
}) => {
  const theme = getStorefrontTheme(themeStyle);
  const palette = THEME_PALETTES[theme.id];

  return (
    <div
      aria-hidden="true"
      data-testid={`animated-theme-${theme.id}`}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${palette.baseBg} ${className}`}
    >
      {/* Flowing GPU-composited liquid mesh blobs */}
      <div
        className={`liquid-blob-a absolute -top-24 -left-20 w-[420px] h-[420px] rounded-full blur-3xl opacity-80 ${palette.orbOne}`}
      />
      <div
        className={`liquid-blob-b absolute -bottom-28 -right-16 w-[460px] h-[460px] rounded-full blur-3xl opacity-75 ${palette.orbTwo}`}
      />
      <div
        className={`liquid-blob-a absolute top-1/3 left-1/2 -translate-x-1/2 w-[360px] h-[240px] rounded-full blur-3xl opacity-65 ${palette.orbThree}`}
      />
      {/* Subtle diagonal liquid glass sheen */}
      <div className={`absolute inset-0 bg-gradient-to-br ${palette.ribbon}`} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,transparent_35%,rgba(5,6,12,0.55)_100%)]" />
    </div>
  );
};
