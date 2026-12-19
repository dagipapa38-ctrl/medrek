import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CreditCard, LogOut, MessageSquare, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const WorkspaceBar: React.FC = () => {
  const { user, logout, apiFetch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [badges, setBadges] = useState({ unreadNotifications: 0, messageCount: 0 });

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    const load = () => {
      apiFetch<{ unreadNotifications: number; messageCount: number }>('/api/workspace/badges')
        .then((d) => {
          if (mounted && d) setBadges(d);
        })
        .catch(() => {});
    };
    load();
    const timer = window.setInterval(load, 30000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [user?.id, location.pathname, apiFetch]);

  if (!user) return null;

  const links = [
    { to: '/messages', label: 'Messages', icon: MessageSquare, badge: 0 },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: badges.unreadNotifications },
    { to: '/subscriptions', label: 'Plan & Billing', icon: CreditCard, badge: 0 },
    { to: '/settings', label: 'Settings', icon: Settings, badge: 0 },
  ];

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl glass-card">
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
        {links.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-violet-600/25 to-indigo-600/25 border border-violet-500/40 text-violet-700 dark:text-violet-200 font-semibold shadow-[0_0_16px_rgba(124,58,237,0.2)]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-violet-500/10 hover:text-violet-700 dark:hover:text-white border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[10px] font-bold">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <button
        type="button"
        onClick={async () => {
          await logout();
          navigate('/');
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 transition-colors whitespace-nowrap"
      >
        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </div>
  );
};
