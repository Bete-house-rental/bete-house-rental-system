import React from 'react';
import { Building2, Clock3, MapPin, MessageSquare, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUB_CITY_AM, t } from '../i18n/translations';

interface BrokersDirectoryProps {
  onOpenMatcher: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenMessages: (threadKey?: string) => void;
}

export const BrokersDirectory: React.FC<BrokersDirectoryProps> = ({
  onOpenMatcher,
  onOpenAuth,
  onOpenMessages,
}) => {
  const { language, users, houses, currentUser, dataLoading, dataError } = useApp();
  const brokers = users.filter((u) => u.role === 'broker');

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-3xl border border-teal-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 border border-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            {language === 'am' ? 'የደላላዎች ዝርዝር' : 'BROKER DIRECTORY'}
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            {t(language, 'navBrokers')}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {language === 'am'
              ? 'የደላላዎችን ዝርዝር እና የፈቃድ ማረጋገጫ ሁኔታቸውን ይመልከቱ።'
              : 'Browse all brokers and check each broker’s current licence verification status before choosing who to work with.'}
          </p>
        </div>

        <button
          onClick={() => {
            if (!currentUser) onOpenAuth('signup');
            else onOpenMatcher();
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Sparkles className="h-4 w-4" />
          {t(language, 'findBrokerBtn')}
        </button>
      </div>

      {dataError && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          {language === 'am' ? 'የደላላ መረጃ መጫን አልተቻለም።' : 'Broker information could not be loaded: ' + dataError}
        </div>
      )}

      {dataLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-600">
          {language === 'am' ? 'ደላላዎችን በመጫን ላይ...' : 'Loading broker directory…'}
        </div>
      ) : brokers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-teal-600" />
          <h3 className="mt-3 text-base font-bold text-slate-900">{language === 'am' ? 'ደላላ አልተገኘም' : 'No broker profiles found'}</h3>
          <p className="mt-1 text-sm text-slate-600">{language === 'am' ? 'የደላላ መለያዎች ሲገኙ እዚህ ይታያሉ።' : 'Broker accounts will appear here once their public profiles are available.'}</p>
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {brokers.map((broker) => {
          const listingCount = houses.filter((h) => h.postedById === broker.id).length;
          return (
            <div
              key={broker.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-teal-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-lg font-extrabold text-white">
                    {broker.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{broker.name}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${broker.isLicensedVerified
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border border-amber-300 bg-amber-50 text-amber-800'}`}
                      >
                        {broker.isLicensedVerified ? (
                          <><ShieldCheck className="h-3 w-3" /> {language === 'am' ? 'የተረጋገጠ' : 'Verified'}</>
                        ) : (
                          <><Clock3 className="h-3 w-3" /> {language === 'am' ? 'ማረጋገጫ በመጠባበቅ ላይ' : 'Pending Verification'}</>
                        )}
                      </span>
                      {broker.licenseNumber && (
                        <span className="text-xs font-semibold text-teal-700">{broker.licenseNumber}</span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  <Building2 className="mr-1 inline h-3.5 w-3.5 text-teal-600" />
                  {listingCount}
                </span>
              </div>

              <p className="mt-3 text-xs font-semibold text-amber-700">{broker.specialization}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{broker.bio}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {(broker.operatingSubCities || []).map((sc) => (
                  <span
                    key={sc}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                  >
                    <MapPin className="h-3 w-3 text-teal-600" />
                    {language === 'am' ? SUB_CITY_AM[sc] || sc : sc}
                  </span>
                ))}
              </div>

              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 mt-4 text-xs">
                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                  {broker.phone}
                </span>

                {broker.allowDirectText ? (
                  <button
                    onClick={() => {
                      if (!currentUser) {
                        onOpenAuth('login');
                      } else if (currentUser.role === 'owner') {
                        onOpenMatcher();
                      } else {
                        onOpenMessages(`broker:${currentUser.id}:${broker.id}`);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 font-bold text-teal-700 hover:bg-teal-600 hover:text-white transition"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {t(language, 'textBrokerBtn')}
                  </button>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400">
                    {language === 'am' ? 'ጥያቄ መጀመሪያ ይላኩ' : 'Request first'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}
    </section>
  );
};
