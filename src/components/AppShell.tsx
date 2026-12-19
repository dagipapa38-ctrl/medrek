import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Globe, LayoutDashboard, LogIn, Megaphone, Moon, Sun, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Footer } from './Footer';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { language, setLanguage, t, theme, toggleTheme, user } = useApp();
  const location = useLocation();

  const profileTarget = user
    ? user.role === 'creator' && user.creatorProfile?.slug
      ? `/u/${user.creatorProfile.slug}`
      : user.role === 'agency' && user.agencyProfile?.slug
      ? `/agencies/${user.agencyProfile.slug}`
      : '/settings'
    : '/login';

  const navItems = [
    {
      key: 'explore',
      to: '/explore',
      label: t('navExplore'),
      icon: Compass,
      match: (path: string) =>
        ['/explore', '/discover', '/creators', '/freelancers', '/services', '/agencies', '/u/'].some(
          (prefix) => path === prefix || path.startsWith(prefix === '/u/' ? '/u/' : `${prefix}/`)
        ),
    },
    {
      key: 'campaigns',
      to: '/campaigns',
      label: t('navCampaignsShort'),
      icon: Megaphone,
      match: (path: string) =>
        path === '/campaigns' || path.startsWith('/campaigns/') || path === '/post-job',
    },
    {
      key: 'dashboard',
      to: '/dashboard',
      label: t('navDashboard'),
      icon: LayoutDashboard,
      match: (path: string) =>
        path === '/dashboard' ||
        path.startsWith('/dashboard/') ||
        path === '/admin' ||
        path === '/messages' ||
        path === '/notifications' ||
        path === '/subscriptions',
    },
    {
      key: 'profile',
      to: profileTarget,
      label: user ? t('navProfile') : t('navLogin'),
      icon: user ? User : LogIn,
      match: (path: string) =>
        user
          ? path === '/settings' || (Boolean(user.creatorProfile?.slug) && path === `/u/${user.creatorProfile?.slug}`)
          : path === '/login' || path === '/register',
    },
  ];

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F7F4EE] dark:bg-[#060814] text-[#0E1124] dark:text-slate-100 overflow-x-clip">
      {/* Ambient Fixed 3D Liquid Violet Orbs Behind Translucent Glass Pages */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="liquid-blob-a absolute -top-40 -left-32 w-[560px] h-[560px] rounded-full bg-violet-600/15 dark:bg-violet-600/22 blur-[120px]" />
        <div className="liquid-blob-b absolute top-1/3 -right-40 w-[520px] h-[520px] rounded-full bg-indigo-500/12 dark:bg-indigo-600/20 blur-[130px]" />
        <div className="liquid-blob-c absolute -bottom-48 left-1/3 w-[620px] h-[440px] rounded-full bg-fuchsia-500/10 dark:bg-fuchsia-600/14 blur-[140px]" />
      </div>

      {/* Unified Glassmorphism Header — strictly 4 primary nav links */}
      <header className="sticky top-0 z-40 border-b border-[#0E1124]/10 dark:border-white/10 bg-[#F7F4EE]/80 dark:bg-[#060814]/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            className="font-display text-xl font-extrabold tracking-tight text-[#0E1124] dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2.5 group"
          >
            <span
              className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 shadow-[0_0_18px_rgba(124,58,237,0.55)] flex items-center justify-center text-white text-xs font-black transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              መ
            </span>
            <span>መድረክ</span>
          </Link>

          {/* Desktop 4-item Primary Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-8 text-sm font-medium">
            {navItems.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#7C3AED] dark:text-violet-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0E1124] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-indigo-400 shadow-[0_0_10px_rgba(139,92,246,0.85)]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Compact Utility Controls (Language + Theme only) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'am' : 'en')}
              aria-label={language === 'en' ? 'Switch language to Amharic' : 'Switch language to English'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#0E1124]/12 dark:border-white/15 bg-white/60 dark:bg-white/[0.06] backdrop-blur-md text-[#0E1124] dark:text-slate-100 hover:border-violet-500/50 transition-all whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#7C3AED] dark:text-violet-400" aria-hidden="true" />
              <span>{language === 'en' ? 'አማርኛ' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light ivory theme' : 'Switch to midnight navy theme'}
              className="p-2 rounded-xl border border-[#0E1124]/12 dark:border-white/15 bg-white/60 dark:bg-white/[0.06] backdrop-blur-md text-[#0E1124] dark:text-slate-100 hover:border-violet-500/50 transition-all shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" /> : <Moon className="w-4 h-4 text-violet-700" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 pb-20 lg:pb-0">{children}</main>

      <Footer />

      {/* Mobile 4-Item Fixed Glassmorphism Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#0E1124]/10 dark:border-white/12 bg-[#F7F4EE]/90 dark:bg-[#060814]/88 backdrop-blur-xl"
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.match(location.pathname);
            return (
              <Link
                key={item.key}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-[#7C3AED] dark:text-violet-300 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0E1124] dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="truncate max-w-full px-1">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
