import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => (
  <div className="max-w-xl mx-auto px-4 sm:px-6 py-24 text-center space-y-6">
    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#7C3AED]/10 text-violet-600 dark:text-violet-300 mx-auto">
      <Compass className="w-7 h-7" aria-hidden="true" />
    </div>
    <div className="space-y-2">
      <p className="text-xs font-mono-tabular font-semibold uppercase tracking-widest text-[#D97706]">
        Error 404
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white">
        Page not found
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
        The link you followed may have moved or no longer exists. Explore verified Ethiopian creators, services, and open campaigns on Medrek.
      </p>
    </div>
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
      <Link
        to="/explore"
        className="btn-liquid inline-flex items-center gap-2 px-6 py-3 rounded-xl btn-liquid-violet text-white text-sm font-semibold"
      >
        <span>Explore Medrek</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </Link>
      <Link
        to="/"
        className="px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white"
      >
        Back to Home
      </Link>
    </div>
  </div>
);
