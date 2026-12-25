import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { HouseListing, PublicHousePreview } from './types';
import { Navbar } from './components/Navbar';
import { SearchAndBrowse } from './components/SearchAndBrowse';
import { HouseDetailModal } from './components/HouseDetailModal';
import { AuthModal } from './components/AuthModal';
import { BrokersDirectory } from './components/BrokersDirectory';
import { BrokerMatcherModal } from './components/BrokerMatcherModal';
import { PostHouseModal } from './components/PostHouseModal';
import { Dashboard } from './components/Dashboard';
import { FollowedHousesPage } from './components/FollowedHousesPage';
import { MessagesPanel } from './components/MessagesPanel';
import { PasswordRecoveryPanel } from './components/PasswordRecoveryPanel';
import { t } from './i18n/translations';

type Theme = 'light' | 'dark';

const BeteAppContent: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(() => {
    try { return localStorage.getItem('bete-theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('bete-theme', theme); } catch { /* Storage is optional. */ }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => current === 'light' ? 'dark' : 'light');
  const { language, currentUser, houses, dataLoading, dataError, passwordRecovery } = useApp();
  const [activeView, setActiveView] = useState<'browse' | 'dashboard' | 'brokers' | 'messages' | 'followed'>(
    'browse'
  );
  const [selectedHouse, setSelectedHouse] = useState<HouseListing | PublicHousePreview | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);
  const [showMatcher, setShowMatcher] = useState(false);
  const [showPostHouse, setShowPostHouse] = useState(false);
  const [activeThreadKey, setActiveThreadKey] = useState<string | undefined>(undefined);

  const handleOpenMessages = (threadKey?: string) => {
    setActiveThreadKey(threadKey);
    setActiveView('messages');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1">
        {dataError && (
          <div role="alert" className="mx-auto mt-4 max-w-7xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:px-6">
            {dataError}. Please check the Supabase connection and project configuration.
          </div>
        )}
        {dataLoading && houses.length === 0 && !dataError && (
          <p className="mx-auto max-w-7xl px-4 py-6 text-sm text-slate-500 sm:px-6">Loading Bete listings…</p>
        )}
        {activeView === 'browse' && (
          <SearchAndBrowse
            onSelectHouse={(h) => setSelectedHouse(h)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
        )}

        {activeView === 'brokers' && currentUser && (
          <BrokersDirectory
            onOpenMatcher={() => setShowMatcher(true)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onOpenMessages={handleOpenMessages}
          />
        )}
        {activeView === 'brokers' && !currentUser && (
          <section className="mx-auto max-w-2xl px-4 py-20 text-center">
            <h1 className="text-2xl font-extrabold text-slate-900">Sign in to explore verified brokers</h1>
            <p className="mt-2 text-sm text-slate-600">Broker profiles and contact information are available to registered BETE members.</p>
            <button onClick={() => setAuthModalMode('login')} className="mt-5 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800">Log in to continue</button>
          </section>
        )}

        {activeView === 'dashboard' && currentUser && (
          <Dashboard
            onBrowse={() => setActiveView('browse')}
            onSelectHouse={(h) => setSelectedHouse(h)}
            onOpenPostHouse={() => setShowPostHouse(true)}
            onOpenMatcher={() => setShowMatcher(true)}
            onOpenMessages={handleOpenMessages}
          />
        )}

        {activeView === 'followed' && currentUser && (
          <FollowedHousesPage onSelectHouse={(h) => setSelectedHouse(h)} onBrowse={() => setActiveView('browse')} />
        )}

        {activeView === 'messages' && currentUser && (
          <MessagesPanel initialThreadKey={activeThreadKey} />
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
          <p className="font-semibold text-slate-700">{t(language, 'footerGroup')}</p>
          <p>{t(language, 'footerScope')}</p>
        </div>
      </footer>

      {passwordRecovery && <PasswordRecoveryPanel />}

      {selectedHouse && (
        <HouseDetailModal
          house={selectedHouse}
          onClose={() => setSelectedHouse(null)}
          onOpenAuth={(mode) => {
            setSelectedHouse(null);
            setAuthModalMode(mode);
          }}
          onOpenMessages={handleOpenMessages}
        />
      )}

      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onOwnerSignedUp={() => {
            setActiveView('dashboard');
            setShowMatcher(true);
          }}
          onAuthSuccess={() => setActiveView('dashboard')}
        />
      )}

      {showMatcher && (
        <BrokerMatcherModal
          onClose={() => setShowMatcher(false)}
          onOpenMessages={handleOpenMessages}
        />
      )}

      {showPostHouse && (
        <PostHouseModal
          onClose={() => setShowPostHouse(false)}
          onOpenMatcher={() => setShowMatcher(true)}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <BeteAppContent />
    </AppProvider>
  );
}
