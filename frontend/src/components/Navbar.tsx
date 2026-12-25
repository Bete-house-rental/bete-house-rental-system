import React, { useState } from 'react';
import {
  Bell,
  Building2,
  Globe,
  Home,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';

interface NavbarProps {
  activeView: 'browse' | 'dashboard' | 'brokers' | 'messages' | 'followed';
  onNavigate: (view: 'browse' | 'dashboard' | 'brokers' | 'messages' | 'followed') => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeView, onNavigate, onOpenAuth, theme, onToggleTheme }) => {
  const { language, toggleLanguage, currentUser, logout, notifications, markNotificationRead, markAllNotificationsRead } =
    useApp();
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const roleBadgeLabel =
    currentUser?.role === 'client'
      ? t(language, 'roleBadgeClient')
      : currentUser?.role === 'broker'
      ? t(language, 'roleBadgeBroker')
      : t(language, 'roleBadgeOwner');

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => onNavigate('browse')}
          className="flex items-center gap-2.5 text-left transition hover:opacity-85"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                {t(language, 'brandName')}
              </span>
              <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-bold text-teal-700 border border-teal-200">
                ቤቴ
              </span>
            </div>
            <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {t(language, 'brandTagline')}
            </p>
          </div>
        </button>

        {/* Center Nav Links */}
        <nav className="hidden items-center gap-1 md:flex">
          <button
            onClick={() => onNavigate('browse')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              activeView === 'browse'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            {currentUser?.role === 'client' ? 'Find a home' : currentUser?.role === 'owner' ? 'Explore homes' : currentUser?.role === 'broker' ? 'Property market' : t(language, 'navBrowse')}
          </button>

          {currentUser && (
            <button
              onClick={() => onNavigate('brokers')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                activeView === 'brokers'
                  ? 'bg-teal-50 text-teal-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              {t(language, 'navBrokers')}
            </button>
          )}

          {currentUser && (
            <>
              <button
                onClick={() => onNavigate('dashboard')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  activeView === 'dashboard'
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                {currentUser?.role === 'client' ? 'My rental journey' : currentUser?.role === 'owner' ? 'Property workspace' : 'Broker workspace'}
              </button>

              <button
                onClick={() => onNavigate('followed')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  activeView === 'followed' ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Heart className="h-4 w-4" />
                Followed Houses
              </button>
              <button
                onClick={() => onNavigate('messages')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  activeView === 'messages'
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                {t(language, 'navMessages')}
              </button>
            </>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-pressed={theme === 'dark'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 shadow-xs transition hover:bg-slate-100"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {/* Amharic / English Toggle */}
          <button
            onClick={toggleLanguage}
            title="Switch Language / ቋንቋ ቀይር"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            <Globe className="h-3.5 w-3.5 text-teal-600" />
            <span>{language === 'en' ? 'አማርኛ' : 'English'}</span>
          </button>

          {currentUser ? (
            <>
              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-teal-700"
                  aria-label={t(language, 'navNotifications')}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                        {t(language, 'notificationsTab')}
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-xs font-semibold text-teal-600 hover:text-teal-700"
                        >
                          {t(language, 'markAllRead')}
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">
                          {t(language, 'noNotifications')}
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.read
                                ? 'border-slate-100 bg-slate-50 text-slate-600'
                                : 'border-teal-200 bg-teal-50/60 text-slate-800'
                            }`}
                          >
                            <p className="font-bold">
                              {language === 'am' ? n.titleAm : n.titleEn}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed">
                              {language === 'am' ? n.bodyAm : n.bodyEn}
                            </p>
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => void markNotificationRead(n.id)}
                                className="mt-2 text-[10px] font-bold text-teal-700 hover:text-teal-900 hover:underline"
                              >
                                Mark as read
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Chip */}
              <button
                onClick={() => onNavigate('dashboard')}
                className="hidden items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-left transition hover:bg-teal-100/70 sm:flex"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <div className="leading-tight">
                  <div className="text-xs font-bold text-slate-900">{currentUser.name}</div>
                  <div className="text-[10px] font-semibold text-teal-700">{roleBadgeLabel}</div>
                </div>
              </button>

              <button
                onClick={() => {
                  logout();
                  onNavigate('browse');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                title={t(language, 'logout')}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden lg:inline">{t(language, 'logout')}</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <LogIn className="h-3.5 w-3.5 text-teal-600" />
                {t(language, 'login')}
              </button>
              <button
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t(language, 'createAccount')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom-ish Quick Nav */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 bg-slate-50/70 px-4 py-1.5 md:hidden">
        <button
          onClick={() => onNavigate('browse')}
          className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${
            activeView === 'browse' ? 'bg-teal-600 text-white' : 'text-slate-600'
          }`}
        >
          {currentUser?.role === 'client' ? 'Find a home' : currentUser?.role === 'owner' ? 'Explore homes' : currentUser?.role === 'broker' ? 'Property market' : t(language, 'navBrowse')}
        </button>
        {currentUser && (
          <button
            onClick={() => onNavigate('brokers')}
            className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${
              activeView === 'brokers' ? 'bg-teal-600 text-white' : 'text-slate-600'
            }`}
          >
            {t(language, 'navBrokers')}
          </button>
        )}
        {currentUser && (
          <>
            <button
              onClick={() => onNavigate('dashboard')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${
                activeView === 'dashboard' ? 'bg-teal-600 text-white' : 'text-slate-600'
              }`}
            >
              {currentUser?.role === 'client' ? 'My rental journey' : currentUser?.role === 'owner' ? 'Property workspace' : 'Broker workspace'}
            </button>
            <button
              onClick={() => onNavigate('followed')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${
                activeView === 'followed' ? 'bg-teal-600 text-white' : 'text-slate-600'
              }`}
            >
              Followed
            </button>
            <button
              onClick={() => onNavigate('messages')}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${
                activeView === 'messages' ? 'bg-teal-600 text-white' : 'text-slate-600'
              }`}
            >
              {t(language, 'navMessages')}
            </button>
          </>
        )}
      </div>
    </header>
  );
};
