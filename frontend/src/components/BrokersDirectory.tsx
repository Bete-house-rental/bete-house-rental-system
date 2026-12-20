import React from 'react';
import { Building2, MapPin, MessageSquare, Phone, ShieldCheck, Sparkles } from 'lucide-react';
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
  const { language, users, houses, currentUser } = useApp();
  const brokers = users.filter((u) => u.role === 'broker' && u.isLicensedVerified);

  if (!currentUser) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-3xl border border-teal-200 bg-white p-8 shadow-sm">
          <ShieldCheck className="mx-auto h-10 w-10 text-teal-600" />
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{language === 'am' ? 'የተረጋገጡ ደላሎች ዝርዝር' : 'Verified broker directory'}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
            {language === 'am' ? 'የተረጋገጡ ደላሎችን መገለጫ እና የመገኛ መረጃ ለማየት ይግቡ ወይም መለያ ይፍጠሩ።' : 'Create an account or log in to view verified broker profiles and contact information.'}
          </p>
          <button onClick={() => onOpenAuth('login')} className="mt-6 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700">
            Log in to view brokers
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-3xl border border-teal-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 border border-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t(language, 'brokerVerifiedBadge')}
          </div>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            {t(language, 'navBrokers')}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {language === 'am'
              ? 'ሁሉም የቤቴ ደላሎች ፈቃድ ቁጥራቸው የተረጋገጠ ነው። የቤት ባለቤቶች ተስማሚ ደላላ መምረጥ ይችላሉ።'
              : 'Every broker on Bete passes license verification before posting unlimited properties or representing house owners.'}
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
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {broker.licenseNumber}
                    </span>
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
    </section>
  );
};
