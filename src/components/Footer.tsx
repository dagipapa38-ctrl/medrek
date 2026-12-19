import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CurrencyCode } from '../shared/types';

export const Footer: React.FC = () => {
  const { language, setLanguage, currency, setCurrency } = useApp();

  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#050712] text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link to="/" className="font-display text-xl font-extrabold text-white inline-flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-600 shadow-[0_0_16px_rgba(124,58,237,0.5)] flex items-center justify-center text-white text-xs font-black" aria-hidden="true">
                መ
              </span>
              <span>መድረክ</span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">
              {language === 'am'
                ? 'ትክክለኛ ኢንፍሉዌንሰሮችን ያግኙ። የተሻሉ ዘመቻዎችን ይፍጠሩ። አብረው ያድጉ።'
                : 'One luxury platform where Ethiopian businesses discover creative talent, launch campaigns, and manage partnerships.'}
            </p>
            <p className="text-xs text-slate-500">Addis Ababa, Ethiopia · ETB</p>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="font-semibold text-white">Resources</h3>
            <ul className="space-y-2">
              <li><Link to="/how-it-works" className="hover:text-violet-300 transition-colors">How It Works</Link></li>
              <li><Link to="/pricing" className="hover:text-violet-300 transition-colors">Plans & Pricing (ETB)</Link></li>
              <li><Link to="/ai-advisor" className="hover:text-violet-300 transition-colors">AI Creator Advisor</Link></li>
              <li><Link to="/reviews" className="hover:text-violet-300 transition-colors">Verified Reviews</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="font-semibold text-white">Support</h3>
            <ul className="space-y-2">
              <li><Link to="/about" className="hover:text-violet-300 transition-colors">About Medrek</Link></li>
              <li><Link to="/help" className="hover:text-violet-300 transition-colors">Help Center</Link></li>
              <li><Link to="/faq" className="hover:text-violet-300 transition-colors">FAQs</Link></li>
              <li><Link to="/contact" className="hover:text-violet-300 transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <h3 className="font-semibold text-white">Legal & Trust</h3>
            <ul className="space-y-2">
              <li><Link to="/legal/terms-of-service" className="hover:text-violet-300 transition-colors">Terms of Service</Link></li>
              <li><Link to="/legal/privacy-policy" className="hover:text-violet-300 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/legal/verification-policy" className="hover:text-violet-300 transition-colors">Verification Policy</Link></li>
              <li><Link to="/legal" className="hover:text-violet-300 transition-colors">Legal Center</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <p className="text-slate-500">© {new Date().getFullYear()} መድረክ (Medrek). Built for Ethiopia’s Creator Economy.</p>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <span>Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'am')}
                className="bg-white/[0.06] border border-white/15 rounded-lg px-2.5 py-1 text-white"
              >
                <option value="en" className="bg-[#0B0F24]">English</option>
                <option value="am" className="bg-[#0B0F24]">አማርኛ</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span>Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-white/[0.06] border border-white/15 rounded-lg px-2.5 py-1 text-white"
              >
                <option value="ETB" className="bg-[#0B0F24]">ETB</option>
                <option value="KES" className="bg-[#0B0F24]">KES (Preview)</option>
                <option value="USD" className="bg-[#0B0F24]">USD (Preview)</option>
              </select>
            </label>
          </div>
        </div>
      </div>
    </footer>
  );
};
