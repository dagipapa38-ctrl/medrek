import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ReviewItem } from '../shared/types';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { WorkspaceBar } from '../components/WorkspaceBar';

export const HowItWorksPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-10">
    <div className="space-y-2">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
        How መድረክ (Medrek) Works
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Find the Right Influencers. Create Better Campaigns. Grow Together.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="p-6 glass-card rounded-2xl space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">For Brands & Businesses</h2>
        <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>1. Describe your campaign brief or consult the AI Creator Advisor.</li>
          <li>2. Search Ethiopian creators by TikTok, Instagram, YouTube, niche, and ETB rate.</li>
          <li>3. Compare separated platform metrics & verification status.</li>
          <li>4. Publish a campaign or send direct package bookings.</li>
          <li>5. Confirm terms, review submitted content, and leave a verified review.</li>
        </ol>
      </div>
      <div className="p-6 glass-card rounded-2xl space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">For Creators & Influencers</h2>
        <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>1. Build your public creator profile & transparent ETB advertising packages.</li>
          <li>2. Generate a clean downloadable Media Kit for brands.</li>
          <li>3. Track explainable match scores in Growth & Opportunities.</li>
          <li>4. Apply to active brand campaigns with custom proposals.</li>
          <li>5. Collaborate, deliver content, and earn verified reputation.</li>
        </ol>
      </div>
      <div className="p-6 glass-card rounded-2xl space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">For Talent Agencies</h2>
        <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <li>1. Activate one of the three Agency monthly plans in ETB.</li>
          <li>2. Invite creators—only explicit creator authorizations join your roster.</li>
          <li>3. Assign team managers and organize agency talent portfolios.</li>
          <li>4. Coordinate brand inquiries and track collaboration pipelines.</li>
        </ol>
      </div>
    </div>
  </div>
);

export const SolutionAudiencePage: React.FC<{ audience: 'creators' | 'brands' | 'agencies' }> = ({ audience }) => {
  const copy = {
    creators: {
      title: 'For Ethiopian Influencers & Content Creators',
      subtitle: 'Turn your audience into structured brand partnerships with clear ETB packages, Growth & Opportunities intelligence, and downloadable media kits.',
      points: [
        'Public storefront & downloadable Media Kit without sharing social passwords',
        'Explainable match scores showing which Addis Ababa & national campaigns fit your niche',
        'Direct package bookings with milestone tracking and revision protection',
        'Full control over agency representation—require explicit consent before any agency lists you',
      ],
      cta: 'Join as a Creator',
      link: '/register?role=creator',
    },
    brands: {
      title: 'For Brands & Businesses in Ethiopia',
      subtitle: 'Discover vetted Ethiopian creators, launch targeted campaigns in ETB, and use the AI Creator Advisor to build smarter creator rosters.',
      points: [
        'AI Creator Advisor grounded in real database records—never fabricated stats',
        'Filter by TikTok, Instagram, YouTube, city, Amharic/English, and ETB budget',
        'Campaign Intelligence dashboard tracking proposals, shortlists, and deliverables',
        'Five-layer verification clarity distinguishing self-reported vs. admin-reviewed metrics',
      ],
      cta: 'Start as a Brand',
      link: '/register?role=brand',
    },
    agencies: {
      title: 'For Influencer & Talent Agencies',
      subtitle: 'Manage authorized Ethiopian creators, team managers, and multi-brand campaigns in one dedicated agency console.',
      points: [
        'Dedicated agency storefront showcasing only explicitly authorized talent',
        'Role-based team seats and structured creator invitation workflows',
        'Unified booking & campaign tracking across your entire roster',
        'Transparent paid monthly plans (Starter 999 ETB, Pro 1,999 ETB, Elite 3,999 ETB)',
      ],
      cta: 'Register an Agency',
      link: '/register?role=agency',
    },
  }[audience];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">{copy.title}</h1>
      <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">{copy.subtitle}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {copy.points.map((pt) => (
          <div key={pt} className="p-5 glass-card rounded-2xl flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-300 mt-0.5 shrink-0" aria-hidden="true" />
            <span className="text-sm text-slate-700 dark:text-slate-200">{pt}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <Link to={copy.link} className="px-6 py-3 rounded-xl btn-liquid-violet text-white text-sm font-semibold">
          {copy.cta}
        </Link>
        <Link to="/pricing" className="px-6 py-3 rounded-xl border border-slate-200 dark:border-white/15 text-sm font-semibold">
          View ETB Pricing
        </Link>
      </div>
    </div>
  );
};

export const AboutPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-6">
    <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
      About መድረክ (Medrek)
    </h1>
    <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
      Starting in Addis Ababa, መድረክ (Medrek) is Ethiopia’s dedicated influencer marketing and creator collaboration platform. Our mission is straightforward: help Ethiopian creators build respected businesses, help agencies represent authorized talent professionally, and help brands invest confidently in creator-led storytelling.
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
      <div className="p-6 glass-card rounded-2xl space-y-2">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Ethiopia First, Pan-African Ambition</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Built around Ethiopian Birr (ETB) pricing, Telebirr & CBE Birr subscription verification, and full English & Amharic localization—architected to scale across Africa.
        </p>
      </div>
      <div className="p-6 glass-card rounded-2xl space-y-2">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Strict Platform Integrity</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          We never fabricate statistics, never merge separate platform counts into misleading totals, never allow paid plans to guarantee verification, and never turn into a general freelance marketplace.
        </p>
      </div>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const { apiFetch } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Brand Partnerships');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, topic, message }),
      });
      setSent(true);
      setName(''); setEmail(''); setMessage('');
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Contact Medrek</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Addis Ababa Operations · Inquiries regarding brand campaigns, agency onboarding, or payment verification.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-6 glass-card rounded-2xl space-y-4">
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm">
          <option value="Brand Partnerships">Brand Partnerships</option>
          <option value="Creator Onboarding">Creator Onboarding</option>
          <option value="Agency Support">Agency Support</option>
          <option value="Payment Verification">Telebirr / CBE Birr Verification</option>
        </select>
        <textarea rows={4} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm" />
        {err && <p className="text-xs text-rose-500">{err}</p>}
        {sent && <p className="text-xs text-emerald-500">Thank you! Your inquiry has been saved for our Addis Ababa team.</p>}
        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
          <Mail className="w-4 h-4" aria-hidden="true" />
          <span>Send Message</span>
        </button>
      </form>
    </div>
  );
};

type HelpCategoryId = 'all' | 'account' | 'payments' | 'campaigns' | 'creators' | 'brands' | 'trust';

const HELP_CATEGORIES: Array<{ id: Exclude<HelpCategoryId, 'all'>; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'account', label: 'Account & Profile', desc: 'Roles, settings & passwords', icon: User },
  { id: 'payments', label: 'Payments & ETB', desc: 'Telebirr, CBE Birr & billing', icon: CreditCard },
  { id: 'campaigns', label: 'Campaigns', desc: 'Posting briefs & applying', icon: Megaphone },
  { id: 'creators', label: 'Creators', desc: 'Portfolios, themes & kits', icon: Users },
  { id: 'brands', label: 'Brands & Agencies', desc: 'Shortlists & authorized talent', icon: Building2 },
  { id: 'trust', label: 'Trust & Verification', desc: 'Badges & honest metrics', icon: ShieldCheck },
];

const HELP_FAQS: Array<{ id: string; category: Exclude<HelpCategoryId, 'all'>; q: string; a: string }> = [
  {
    id: 'faq-1',
    category: 'payments',
    q: 'How do I verify my Telebirr or CBE Birr subscription payment?',
    a: 'Select your monthly plan under Subscriptions, send the exact ETB amount to the listed Medrek account, and submit your unique transaction reference number. An administrator reviews your reference and activates your plan.',
  },
  {
    id: 'faq-2',
    category: 'payments',
    q: 'What happens if my subscription expires?',
    a: 'Your profile, packages, portfolio items, campaigns, and history are never deleted. Your account simply reverts to free-tier limits for new additions until you renew.',
  },
  {
    id: 'faq-3',
    category: 'trust',
    q: 'Why does Medrek separate self-reported metrics from verified stats?',
    a: 'Transparency builds real commercial trust. Self-reported follower counts are clearly labeled until an administrator reviews supporting evidence under our verification policy.',
  },
  {
    id: 'faq-4',
    category: 'brands',
    q: 'Can an agency add a creator without permission?',
    a: 'No. Agencies can only send an invitation; the creator must explicitly authorize representation inside their Creator Dashboard before appearing on the agency roster.',
  },
  {
    id: 'faq-5',
    category: 'campaigns',
    q: 'How do brands launch campaigns and review creator applications?',
    a: 'Open Campaigns, switch to Post a Campaign, and publish your brief with ETB budget, target platforms, and deadline. Creators apply with custom proposals you can shortlist and manage inside your Brand Dashboard.',
  },
  {
    id: 'faq-6',
    category: 'creators',
    q: 'How do I edit my bio, portfolio items, and storefront backdrop?',
    a: 'Sign in as a Creator, open your Creator Dashboard, and use the Profile & Portfolio tab to update your details and add showcase work. Use Storefront Theme to switch liquid motion backdrops unlocked by your plan.',
  },
  {
    id: 'faq-7',
    category: 'account',
    q: 'How can I change my password or download a copy of my account data?',
    a: 'Visit Settings from the workspace bar inside your dashboard. You can update your notification preferences, change your password under Security & Password, and export a JSON copy of your records under Data Export.',
  },
  {
    id: 'faq-8',
    category: 'trust',
    q: 'Does Medrek hold escrow or ask for social media passwords?',
    a: 'No. Medrek never asks for your TikTok, Instagram, or YouTube passwords. Brand-to-creator collaboration fees are settled directly between both parties after confirming deliverables and terms.',
  },
];

export const HelpAndFaqPage: React.FC<{ mode: 'help' | 'faq' }> = ({ mode }) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<HelpCategoryId>('all');
  const [openId, setOpenId] = useState<string | null>('faq-1');

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HELP_FAQS.filter((item) => {
      const catOk = category === 'all' || item.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    });
  }, [search, category]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: mode === 'help' ? 'Help Center' : 'FAQs' },
        ]}
      />

      <div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-[#0B0F24] text-white p-8 sm:p-10 space-y-5 shadow-[0_20px_60px_rgba(124,58,237,0.22)]">
        <div className="liquid-blob-a pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-violet-600/35 blur-3xl" />
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-300">
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>Medrek Support Center</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            {mode === 'help' ? 'How can we help you grow?' : 'Frequently Asked Questions'}
          </h1>
          <p className="text-sm text-slate-300">
            Search guides on Telebirr payments, campaign workflows, creator portfolios, and verification.
          </p>
        </div>

        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help topics (e.g. Telebirr, portfolio, agency, password)..."
            aria-label="Search help center"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>
      </div>

      {/* 6 Category Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {HELP_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(active ? 'all' : cat.id)}
              className={`p-4 rounded-2xl border text-left transition-all space-y-2 backdrop-blur-md ${
                active
                  ? 'border-violet-500/70 bg-violet-500/15 text-[#0E1124] dark:text-white shadow-[0_0_24px_rgba(124,58,237,0.22)]'
                  : 'glass-card hover:border-violet-400/60'
              }`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${active ? 'bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white' : 'bg-violet-500/10 text-violet-600 dark:text-violet-300'}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#0E1124] dark:text-white leading-snug">{cat.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">{cat.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>Showing {filteredFaqs.length} article{filteredFaqs.length === 1 ? '' : 's'}</span>
            {category !== 'all' && (
              <button type="button" onClick={() => setCategory('all')} className="text-violet-600 dark:text-violet-300 font-semibold hover:underline">
                Show all topics
              </button>
            )}
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="p-8 glass-card rounded-2xl text-center text-sm text-slate-500">
              No help articles matched "{search}". Try clearing your search or contact support.
            </div>
          ) : (
            filteredFaqs.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id} className="glass-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <span className="text-sm font-bold text-[#0F172A] dark:text-white">{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-violet-500' : ''}`} aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-0 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                      <p className="pt-3">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <aside className="lg:col-span-4 p-6 rounded-2xl border border-slate-200/80 dark:border-white/10 glass-card space-y-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-violet-600 dark:text-violet-300 flex items-center justify-center">
            <Mail className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Need direct help?</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Our Addis Ababa team assists with Telebirr / CBE Birr payment checks, brand onboarding, and creator verification questions.
          </p>
          <div className="flex flex-col gap-2">
            <Link to="/contact" className="w-full text-center px-4 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
              Contact Support
            </Link>
            <Link to="/legal" className="w-full text-center px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5">
              View Policies & Legal
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
};

export const ReviewsPage: React.FC = () => {
  const { apiFetch } = useApp();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  useEffect(() => {
    apiFetch<{ reviews: ReviewItem[] }>('/api/reviews').then((d) => setReviews(d.reviews)).catch(() => {});
  }, [apiFetch]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Reviews & Reputation</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Only verified participants of completed Medrek collaborations may publish ratings across Professionalism, Communication, Content Quality, Timeliness, and Collaboration Experience.
      </p>
      {reviews.length === 0 ? (
        <div className="p-8 glass-card rounded-2xl text-sm text-slate-500">
          No verified collaboration reviews have been published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {reviews.map((r) => (
            <div key={r.id} className="p-5 glass-card rounded-2xl space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold">{r.reviewerName} → {r.targetCreatorName}</span>
                <span className="font-mono-tabular text-amber-500 font-bold">{r.overallRating} / 5.0</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200">{r.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { user, apiFetch } = useApp();
  const [items, setItems] = useState<any[]>([]);

  const load = () => {
    if (!user) return;
    apiFetch<{ notifications: any[] }>('/api/notifications').then((d) => setItems(d.notifications)).catch(() => {});
  };
  useEffect(load, [user?.id]);

  if (!user) return <div className="max-w-3xl mx-auto px-4 py-16 text-sm text-slate-500">Sign in to view notifications.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-4">
      <WorkspaceBar />
      <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">Notifications</h1>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No notifications yet.</p>
      ) : (
        items.map((n) => (
          <div key={n.id} className={`p-4 rounded-xl border ${n.is_read ? 'border-slate-200/80 dark:border-white/10 glass-card' : 'border-violet-500/50 bg-emerald-500/5'} flex items-start justify-between gap-4`}>
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
            </div>
            {!n.is_read && (
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/api/notifications/${n.id}/read`, { method: 'POST' });
                  load();
                }}
                className="text-xs text-violet-600 dark:text-violet-300 font-semibold hover:underline shrink-0"
              >
                Mark read
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export const MessagesPage: React.FC = () => {
  const { user, apiFetch } = useApp();
  const [messages, setMessages] = useState<any[]>([]);
  const [directory, setDirectory] = useState<any[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [showNewComposer, setShowNewComposer] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!user) return;
    apiFetch<{ messages: any[]; directory: any[] }>('/api/messages')
      .then((d) => {
        setMessages(d.messages);
        setDirectory(d.directory);
        if (!selectedPartnerId) {
          if (d.messages.length > 0) {
            const first = d.messages[0];
            const partnerId = first.sender_user_id === user.id ? first.recipient_user_id : first.sender_user_id;
            setSelectedPartnerId(partnerId);
          } else if (d.directory[0]) {
            setSelectedPartnerId(d.directory[0].id);
          }
        }
      })
      .catch(() => {});
  };

  useEffect(load, [user?.id]);

  const threads = useMemo(() => {
    if (!user) return [];
    const map = new Map<string, { partnerId: string; partnerName: string; role: string; lastBody: string; lastAt: string; count: number }>();
    for (const m of messages) {
      const isMeSender = m.sender_user_id === user.id;
      const partnerId = isMeSender ? m.recipient_user_id : m.sender_user_id;
      const partnerName = isMeSender ? m.recipient_name : m.sender_name;
      const dirEntry = directory.find((d) => d.id === partnerId);
      const existing = map.get(partnerId);
      if (!existing) {
        map.set(partnerId, {
          partnerId,
          partnerName: partnerName || dirEntry?.name || 'Medrek Member',
          role: dirEntry?.role || 'member',
          lastBody: m.body,
          lastAt: m.created_at,
          count: 1,
        });
      } else {
        existing.count += 1;
        if (new Date(m.created_at) > new Date(existing.lastAt)) {
          existing.lastBody = m.body;
          existing.lastAt = m.created_at;
        }
      }
    }
    const list = Array.from(map.values()).sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
    const q = threadSearch.trim().toLowerCase();
    return q ? list.filter((t) => t.partnerName.toLowerCase().includes(q) || t.lastBody.toLowerCase().includes(q)) : list;
  }, [messages, directory, user, threadSearch]);

  const activeThreadMessages = useMemo(() => {
    if (!user || !selectedPartnerId) return [];
    return messages
      .filter(
        (m) =>
          (m.sender_user_id === user.id && m.recipient_user_id === selectedPartnerId) ||
          (m.recipient_user_id === user.id && m.sender_user_id === selectedPartnerId)
      )
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }, [messages, user, selectedPartnerId]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">Messages</h1>
        <p className="text-sm text-slate-500">Sign in to access protected in-app messaging.</p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  const activePartner = directory.find((d) => d.id === selectedPartnerId) || threads.find((t) => t.partnerId === selectedPartnerId);
  const activePartnerName = activePartner ? ('name' in activePartner ? activePartner.name : activePartner.partnerName) : 'Select a conversation';

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerId || !body.trim()) return;
    setErr('');
    setMsg('');
    setSending(true);
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ recipientUserId: selectedPartnerId, subject, body }),
      });
      setSubject('');
      setBody('');
      setShowNewComposer(false);
      setMsg('Message sent.');
      load();
      setTimeout(() => setMsg(''), 2500);
    } catch (error: any) {
      setErr(error.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <WorkspaceBar />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">Protected Messages</h1>
          <p className="text-xs text-slate-500">Private phone numbers and emails stay hidden while messaging inside Medrek.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewComposer((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg btn-liquid-violet text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Message</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200/80 dark:border-white/10 glass-card overflow-hidden min-h-[540px]">
        {/* Left pane: searchable thread list */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-white/10 flex flex-col">
          <div className="p-3 border-b border-slate-200/80 dark:border-white/10 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={threadSearch}
                onChange={(e) => setThreadSearch(e.target.value)}
                placeholder="Search conversations..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            {showNewComposer && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-[11px] font-semibold text-slate-500">Start conversation with:</label>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs"
                >
                  {directory.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.role})</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-y-auto max-h-[300px] lg:max-h-[480px] flex-1">
            {threads.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <MessageSquare className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
                <p className="text-xs text-slate-500">No conversations yet. Pick a member using New Message.</p>
              </div>
            ) : (
              threads.map((t) => {
                const active = t.partnerId === selectedPartnerId;
                return (
                  <button
                    key={t.partnerId}
                    type="button"
                    onClick={() => {
                      setSelectedPartnerId(t.partnerId);
                      setShowNewComposer(false);
                    }}
                    className={`w-full text-left p-4 transition-colors space-y-1 ${
                      active ? 'bg-emerald-500/10 border-l-2 border-violet-500' : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-white truncate">{t.partnerName}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{new Date(t.lastAt).toLocaleDateString()}</span>
                    </div>
                    <div className="text-[11px] uppercase tracking-wider text-violet-600 dark:text-violet-300 font-semibold">{t.role}</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{t.lastBody}</p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right pane: live thread + sticky reply composer */}
        <section className="lg:col-span-8 flex flex-col justify-between">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">{activePartnerName}</h2>
              {activePartner && (
                <div className="text-[11px] text-slate-500 capitalize">
                  {activePartner.role} · {activeThreadMessages.length} message{activeThreadMessages.length === 1 ? '' : 's'}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[380px] bg-[#F8FAFC] dark:bg-[#060814]/60">
            {activeThreadMessages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 py-16 text-center">
                No messages in this thread yet. Write your first collaboration message below.
              </div>
            ) : (
              activeThreadMessages.map((m) => {
                const mine = m.sender_user_id === user.id;
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs space-y-1 shadow-sm ${
                        mine
                          ? 'btn-liquid-violet text-white rounded-br-sm'
                          : 'glass-card border border-[#E2E8F0] dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {m.subject && (
                        <div className={`font-bold text-[11px] ${mine ? 'text-emerald-100' : 'text-violet-600 dark:text-violet-300'}`}>
                          {m.subject}
                        </div>
                      )}
                      <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                      <div className={`text-[10px] ${mine ? 'text-emerald-100/80' : 'text-slate-400'}`}>
                        {new Date(m.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-slate-200/80 dark:border-white/10 glass-card space-y-2">
            {showNewComposer && (
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject (optional)"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs"
              />
            )}
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write a message about deliverables, timelines, or rates..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
              />
              <button
                type="submit"
                disabled={sending || !selectedPartnerId}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl btn-liquid-violet text-white text-xs font-semibold disabled:opacity-50 shrink-0"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sending ? 'Sending...' : 'Send'}</span>
              </button>
            </div>
            {err && <p className="text-xs text-rose-500">{err}</p>}
            {msg && <p className="text-xs text-emerald-500">{msg}</p>}
          </form>
        </section>
      </div>
    </div>
  );
};

export const LegalDocumentsPage: React.FC = () => {
  const { doc } = useParams<{ doc?: string }>();
  const { apiFetch, language } = useApp();
  const [docs, setDocs] = useState<any[]>([]);
  const [activeDoc, setActiveDoc] = useState<any | null>(null);

  useEffect(() => {
    apiFetch<{ documents: any[] }>('/api/legal').then((d) => {
      setDocs(d.documents);
      const found = doc ? d.documents.find((x) => x.slug === doc) : d.documents[0];
      setActiveDoc(found ?? d.documents[0] ?? null);
    }).catch(() => {});
  }, [doc, apiFetch]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Legal Center', to: '/legal' },
          ...(activeDoc ? [{ label: language === 'am' ? activeDoc.title_am : activeDoc.title_en }] : []),
        ]}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <aside className="lg:col-span-4 space-y-1">
        <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
          <span>Legal & Policy Center ({docs.length})</span>
        </h1>
        <div className="space-y-1 max-h-[600px] overflow-y-auto pr-2">
          {docs.map((d) => (
            <Link
              key={d.slug}
              to={`/legal/${d.slug}`}
              className={`block px-3 py-2 rounded-lg text-xs font-medium ${
                activeDoc?.slug === d.slug
                  ? 'btn-liquid-violet text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              {language === 'am' ? d.title_am : d.title_en}
            </Link>
          ))}
        </div>
      </aside>

      <div className="lg:col-span-8 p-7 glass-card rounded-2xl space-y-4">
        {activeDoc ? (
          <>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {language === 'am' ? activeDoc.title_am : activeDoc.title_en}
            </h2>
            <div className="text-xs text-slate-500">
              Updated {new Date(activeDoc.updated_at).toLocaleDateString()} · Bilingual EN / አማ
            </div>
            <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed pt-2">
              {language === 'am' ? activeDoc.content_am : activeDoc.content_en}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500">Loading legal documents...</p>
        )}
      </div>
      </div>
    </div>
  );
};

type SettingsTabId = 'profile' | 'notifications' | 'security' | 'billing' | 'export';

export const AccountSettingsPage: React.FC = () => {
  const { user, apiFetch, refreshUser, logout } = useApp();
  const [tab, setTab] = useState<SettingsTabId>('profile');

  // Profile
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  // Notification preferences persisted in SQLite user_preferences
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    campaignAlerts: true,
    bookingAlerts: true,
    marketingTips: false,
  });
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Account deletion modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Status
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user?.name, user?.phone]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ preferences: typeof prefs }>('/api/account/preferences')
      .then((d) => {
        if (d.preferences) setPrefs(d.preferences);
      })
      .catch(() => {})
      .finally(() => setPrefsLoaded(true));
  }, [user?.id, apiFetch]);

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F172A] dark:text-white">Account Settings</h1>
        <p className="text-sm text-slate-500">Sign in to manage your profile, alerts, security, and data export.</p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  const dashboardHref =
    user.role === 'creator'
      ? '/dashboard/creator'
      : user.role === 'brand'
      ? '/dashboard/brand'
      : user.role === 'agency'
      ? '/dashboard/agency'
      : '/dashboard/admin';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg(''); setSaving(true);
    try {
      await apiFetch('/api/account/settings', {
        method: 'PATCH',
        body: JSON.stringify({ name, phone }),
      });
      await refreshUser();
      setMsg('Profile details saved.');
    } catch (error: any) {
      setErr(error.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setErr(''); setMsg(''); setSaving(true);
    try {
      const d = await apiFetch<{ preferences: typeof prefs }>('/api/account/preferences', {
        method: 'PATCH',
        body: JSON.stringify(prefs),
      });
      setPrefs(d.preferences);
      setMsg('Notification preferences saved.');
    } catch (error: any) {
      setErr(error.message || 'Unable to save notification preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setMsg('');
    if (newPassword.length < 6) {
      setErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr('New password and confirmation do not match.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/account/settings', {
        method: 'PATCH',
        body: JSON.stringify({ name: user.name, phone: user.phone, currentPassword, newPassword }),
      });
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setMsg('Password updated securely.');
    } catch (error: any) {
      setErr(error.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    setErr(''); setMsg(''); setExporting(true);
    try {
      const payload = await apiFetch<Record<string, unknown>>('/api/account/export');
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `medrek-account-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMsg('Account data downloaded as JSON.');
    } catch (error: any) {
      setErr(error.message || 'Data export failed.');
    } finally {
      setExporting(false);
    }
  };

  const navItems: Array<{ id: SettingsTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security & Password', icon: Lock },
    { id: 'billing', label: 'Plan & Billing', icon: CreditCard },
    { id: 'export', label: 'Data Export', icon: Download },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <WorkspaceBar />

      <div className="flex items-center gap-2.5">
        <Shield className="w-5 h-5 text-violet-500 dark:text-violet-400" aria-hidden="true" />
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0E1124] dark:text-white">Settings & Security</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Manage your Medrek account, notification preferences, password, billing, and data export.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <aside className="md:col-span-4 lg:col-span-3 glass-card rounded-2xl p-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setTab(item.id); setErr(''); setMsg(''); }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'btn-liquid-violet text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-violet-500/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <section className="md:col-span-8 lg:col-span-9 glass-card rounded-2xl p-6 space-y-5">
          {err && <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">{err}</div>}
          {msg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400">{msg}</div>}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Profile Details</h2>
                <p className="text-xs text-slate-500 mt-0.5">Signed in as {user.email} · Role: <strong className="capitalize">{user.role}</strong></p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="settings-name" className="block text-xs font-semibold mb-1">Full Name</label>
                  <input id="settings-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
                </div>
                <div>
                  <label htmlFor="settings-phone" className="block text-xs font-semibold mb-1">Phone Number</label>
                  <input id="settings-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251 9..." className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-sm" />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link to={dashboardHref} className="text-xs font-semibold text-violet-600 dark:text-violet-300 hover:underline">
                  Edit public profile & portfolio in Dashboard →
                </Link>
                <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Notification Preferences</h2>
                <p className="text-xs text-slate-500 mt-0.5">Saved directly to your account database record.</p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {[
                  { key: 'emailAlerts' as const, label: 'Email Alerts', desc: 'Important account updates, password changes, and plan status.' },
                  { key: 'campaignAlerts' as const, label: 'Campaign Alerts', desc: 'New matching briefs, applications, and shortlist updates.' },
                  { key: 'bookingAlerts' as const, label: 'Booking & Message Alerts', desc: 'Direct package bookings, revision notes, and new replies.' },
                  { key: 'marketingTips' as const, label: 'Product & Growth Tips', desc: 'Occasional creator marketing guides and platform announcements.' },
                ].map((row) => (
                  <div key={row.key} className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-white">{row.label}</div>
                      <div className="text-xs text-slate-500">{row.desc}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs[row.key]}
                      aria-label={row.label}
                      disabled={!prefsLoaded}
                      onClick={() => setPrefs((p) => ({ ...p, [row.key]: !p[row.key] }))}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${prefs[row.key] ? 'bg-[#7C3AED]' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${prefs[row.key] ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" disabled={saving || !prefsLoaded} onClick={handleSavePreferences} className="px-5 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-8">
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0E1124] dark:text-white">Security & Password</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Choose a strong password with at least 6 characters.</p>
                </div>
                <div className="max-w-md space-y-3">
                  <div>
                    <label htmlFor="sec-current" className="block text-xs font-semibold mb-1">Current Password</label>
                    <input id="sec-current" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="glass-input w-full px-3 py-2 rounded-xl text-sm" />
                  </div>
                  <div>
                    <label htmlFor="sec-new" className="block text-xs font-semibold mb-1">New Password</label>
                    <input id="sec-new" type="password" required minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="glass-input w-full px-3 py-2 rounded-xl text-sm" />
                  </div>
                  <div>
                    <label htmlFor="sec-confirm" className="block text-xs font-semibold mb-1">Confirm New Password</label>
                    <input id="sec-confirm" type="password" required minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="glass-input w-full px-3 py-2 rounded-xl text-sm" />
                  </div>
                  <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl btn-liquid-violet text-white text-xs font-semibold disabled:opacity-60">
                    {saving ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>

              <div className="pt-6 border-t border-rose-500/20">
                <div className="p-5 rounded-2xl border border-rose-500/30 bg-rose-500/5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-rose-500">Delete Account</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md">
                      Permanently remove your Medrek account, active sessions, and linked preferences. Demo showcase and admin accounts are protected.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setDeleteModalOpen(true); setDeleteConfirmText(''); setErr(''); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete Account</span>
                  </button>
                </div>
              </div>

              {deleteModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="delete-acct-title">
                  <div className="glass-card w-full max-w-md rounded-2xl p-6 space-y-4 border-rose-500/40">
                    <h3 id="delete-acct-title" className="font-display text-lg font-bold text-[#0E1124] dark:text-white">
                      Confirm Permanent Account Deletion
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Type <strong className="font-mono-tabular text-rose-500">DELETE</strong> below to confirm permanent removal of <strong>{user.email}</strong>.
                    </p>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="Type DELETE"
                      className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-tabular"
                    />
                    {err && <p className="text-xs text-rose-500">{err}</p>}
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setDeleteModalOpen(false)}
                        className="px-4 py-2 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting || deleteConfirmText.trim() !== 'DELETE'}
                        onClick={async () => {
                          setDeleting(true);
                          setErr('');
                          try {
                            await apiFetch('/api/account/me', { method: 'DELETE' });
                            setDeleteModalOpen(false);
                            await logout();
                            window.location.href = '/';
                          } catch (error: any) {
                            setErr(error.message || 'Unable to delete this account.');
                          } finally {
                            setDeleting(false);
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold"
                      >
                        {deleting ? 'Deleting...' : 'Permanently Delete'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'billing' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Plan & Billing</h2>
                <p className="text-xs text-slate-500 mt-0.5">Manage your monthly plan and Telebirr / CBE Birr payment verifications.</p>
              </div>
              <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">Current Active Plan</div>
                  <div className="font-display text-xl font-bold text-[#0F172A] dark:text-white mt-0.5">{user.effectivePlan?.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Status: <strong className={user.subscriptionActive ? 'text-violet-600 dark:text-violet-300' : 'text-amber-500'}>{user.subscriptionActive ? 'Active' : 'Free / Expired'}</strong>
                    {user.subscriptionExpiresAt ? ` · Expires ${new Date(user.subscriptionExpiresAt).toLocaleDateString()}` : ''}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link to="/pricing" className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-xs font-semibold hover:bg-white dark:hover:bg-white/5">
                    View Plans
                  </Link>
                  <Link to="/subscriptions" className="px-4 py-2 rounded-lg btn-liquid-violet text-white text-xs font-semibold">
                    Manage Subscription
                  </Link>
                </div>
              </div>
            </div>
          )}

          {tab === 'export' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">Download Your Data</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Export a clean JSON copy of your profile, notifications, and message history (password hashes are excluded).
                </p>
              </div>
              <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <div className="font-semibold text-[#0F172A] dark:text-white">JSON Account Archive</div>
                  <div>Includes profile info, active plan, messages, and notifications.</div>
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportData}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg btn-liquid-violet text-white text-xs font-semibold disabled:opacity-60"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{exporting ? 'Preparing...' : 'Download JSON'}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
