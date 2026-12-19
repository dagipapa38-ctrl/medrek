import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { CreatorProfilePage } from './pages/CreatorProfilePage';
import { AgencyProfilePage } from './pages/AgenciesPages';
import { CampaignDetailPage, CampaignsPage } from './pages/CampaignsPages';
import { PostJobPage } from './pages/PostJobPage';
import { AiAdvisorPage } from './pages/AiAdvisorPage';
import { PricingPage, SubscriptionsPage } from './pages/PricingAndSubscriptionsPages';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { DashboardRedirect } from './pages/DashboardRedirect';
import { CreatorDashboard } from './pages/CreatorDashboard';
import { BrandDashboard } from './pages/BrandDashboard';
import { AgencyDashboard } from './pages/AgencyDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { NotFoundPage } from './pages/NotFoundPage';
import {
  AboutPage,
  AccountSettingsPage,
  ContactPage,
  HelpAndFaqPage,
  HowItWorksPage,
  LegalDocumentsPage,
  MessagesPage,
  NotificationsPage,
  ReviewsPage,
  SolutionAudiencePage,
} from './pages/SecondaryPages';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />

            {/* Unified Explore hub + legacy aliases so no link ever breaks */}
            <Route path="/explore" element={<ExplorePage defaultTab="creators" />} />
            <Route path="/discover" element={<ExplorePage defaultTab="creators" />} />
            <Route path="/creators" element={<ExplorePage defaultTab="creators" />} />
            <Route path="/services" element={<ExplorePage defaultTab="services" />} />
            <Route path="/freelancers" element={<ExplorePage defaultTab="freelancers" />} />
            <Route path="/agencies" element={<ExplorePage defaultTab="agencies" />} />

            {/* Canonical public profile routes */}
            <Route path="/u/:username" element={<CreatorProfilePage />} />
            <Route path="/creators/:slug" element={<CreatorProfilePage />} />
            <Route path="/agencies/:slug" element={<AgencyProfilePage />} />

            {/* Unified Campaigns hub + detail + legacy /post-job */}
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
            <Route path="/post-job" element={<PostJobPage />} />

            {/* Secondary & resources */}
            <Route path="/ai-advisor" element={<AiAdvisorPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/for-creators" element={<SolutionAudiencePage audience="creators" />} />
            <Route path="/for-brands" element={<SolutionAudiencePage audience="brands" />} />
            <Route path="/for-agencies" element={<SolutionAudiencePage audience="agencies" />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/help" element={<HelpAndFaqPage mode="help" />} />
            <Route path="/faq" element={<HelpAndFaqPage mode="faq" />} />
            <Route path="/reviews" element={<ReviewsPage />} />

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Unified role-aware Dashboard */}
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="/admin" element={<Navigate to="/dashboard/admin" replace />} />
            <Route path="/dashboard/creator" element={<CreatorDashboard />} />
            <Route path="/dashboard/agency" element={<AgencyDashboard />} />
            <Route path="/dashboard/brand" element={<BrandDashboard />} />
            <Route path="/dashboard/admin" element={<AdminDashboard />} />

            {/* Account utilities */}
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/settings" element={<AccountSettingsPage />} />

            {/* Legal */}
            <Route path="/legal" element={<LegalDocumentsPage />} />
            <Route path="/legal/:doc" element={<LegalDocumentsPage />} />

            {/* True 404 page */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </AppProvider>
  );
}
