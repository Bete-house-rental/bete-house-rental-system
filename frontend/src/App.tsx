import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { HouseListing } from './types';
import { Navbar } from './components/Navbar';
import { SearchAndBrowse } from './components/SearchAndBrowse';
import { HouseDetailModal } from './components/HouseDetailModal';
import { AuthModal } from './components/AuthModal';
import { BrokersDirectory } from './components/BrokersDirectory';
import { BrokerMatcherModal } from './components/BrokerMatcherModal';
import { PostHouseModal } from './components/PostHouseModal';
import { Dashboard } from './components/Dashboard';
import { MessagesPanel } from './components/MessagesPanel';
import { t } from './i18n/translations';

type Theme = 'light' | 'dark';

interface BeteAppContentProps {
  theme: Theme;
  onToggleTheme: () => void;
}

const BeteAppContent: React.FC<BeteAppContentProps> = ({ theme, onToggleTheme }) => {
  const { language, currentUser } = useApp();
  const [activeView, setActiveView] = useState<'browse' | 'dashboard' | 'brokers' | 'messages'>(
    'browse'
  );
  const [selectedHouse, setSelectedHouse] = useState<HouseListing | null>(null);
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
        theme={theme}
        onToggleTheme={onToggleTheme}
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
      />

      <main className="flex-1">
        {activeView === 'browse' && (
          <SearchAndBrowse
            onSelectHouse={(h) => setSelectedHouse(h)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
          />
        )}

        {activeView === 'brokers' && (
          <BrokersDirectory
            onOpenMatcher={() => setShowMatcher(true)}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onOpenMessages={handleOpenMessages}
          />
        )}

        {activeView === 'dashboard' && currentUser && (
          <Dashboard
            onSelectHouse={(h) => setSelectedHouse(h)}
            onOpenPostHouse={() => setShowPostHouse(true)}
            onOpenMatcher={() => setShowMatcher(true)}
            onOpenMessages={handleOpenMessages}
          />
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
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('bete-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('bete-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'));
  };

  return (
    <AppProvider>
      <BeteAppContent theme={theme} onToggleTheme={toggleTheme} />
    </AppProvider>
  );
}
