import React, { useMemo, useState } from 'react';
import { Check, MapPin, MessageSquare, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';

interface BrokerMatcherModalProps {
  onClose: () => void;
  onOpenMessages: (threadKey?: string) => void;
}

export const BrokerMatcherModal: React.FC<BrokerMatcherModalProps> = ({
  onClose,
  onOpenMessages,
}) => {
  const { language, users, currentUser, brokerRequests, sendBrokerMatchRequest } = useApp();

  const [location, setLocation] = useState(currentUser?.ownerSubCity || 'Bole');
  const [expectedRent, setExpectedRent] = useState(
    String(currentUser?.ownerRentEstimate || 35000)
  );
  const [isFurnished, setIsFurnished] = useState(true);
  const [isGuestHouse, setIsGuestHouse] = useState(false);
  const [propertyType, setPropertyType] = useState('2-Bedroom Apartment');
  const [notes, setNotes] = useState('');
  const [requestError, setRequestError] = useState('');
  const [sending, setSending] = useState(false);

  const matchedBrokers = useMemo(() => {
    const brokers = users.filter((u) => u.role === 'broker' && u.isLicensedVerified);
    return brokers
      .map((b) => {
        let score = 0;
        if ((b.operatingSubCities || []).includes(location)) score += 3;
        if (isGuestHouse && b.specialization?.toLowerCase().includes('guest')) score += 2;
        if (isFurnished && b.specialization?.toLowerCase().includes('furnished')) score += 2;
        if (b.allowDirectText) score += 1;
        return { broker: b, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [users, location, isGuestHouse, isFurnished]);

  const handleRequestBroker = async (brokerId: string) => {
    if (sending) return false;
    setRequestError('');
    setSending(true);
    try {
      const result = await sendBrokerMatchRequest(
        brokerId, location, Number(expectedRent) || 35000, isFurnished, isGuestHouse, propertyType, notes
      );
      if (!result.ok) setRequestError(result.error || 'Could not send the broker request.');
      return result.ok;
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Could not send the broker request.');
      return false;
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {t(language, 'matcherTitle')}
              </h2>
              <p className="text-xs text-slate-500">{t(language, 'matcherSubtitle')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {requestError && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{requestError}</div>}
          {/* Owner's Common Questions */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t(language, 'matcherWhereLabel')}
                </label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  {SUB_CITIES.map((sc) => (
                    <option key={sc} value={sc}>
                      {language === 'am' ? `${SUB_CITY_AM[sc]} (${sc})` : sc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t(language, 'matcherRentLabel')}
                </label>
                <input
                  type="number"
                  value={expectedRent}
                  onChange={(e) => setExpectedRent(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {t(language, 'matcherPropertyTypeLabel')}
                </label>
                <input
                  type="text"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isFurnished}
                  onChange={(e) => setIsFurnished(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                {t(language, 'furnishedOnly')}
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={isGuestHouse}
                  onChange={(e) => setIsGuestHouse(e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                {t(language, 'guestHouseOnly')}
              </label>
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t(language, 'matcherNotesLabel')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>

          {/* Matched Brokers List */}
          <div>
            <h3 className="mb-3 text-sm font-extrabold text-slate-900">
              {t(language, 'matcherResultsTitle')}
            </h3>
            <div className="space-y-3">
              {matchedBrokers.map(({ broker, score }) => {
                const existingReq = currentUser
                  ? brokerRequests.find(
                      (r) => r.ownerId === currentUser.id && r.brokerId === broker.id
                    )
                  : undefined;

                const areaMatch = (broker.operatingSubCities || []).includes(location);

                return (
                  <div
                    key={broker.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {broker.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 border border-teal-200">
                          <ShieldCheck className="h-3 w-3" />
                          {broker.licenseNumber}
                        </span>
                        {areaMatch && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                            {language === 'am' ? 'በአካባቢዎ የሚሰራ' : 'Matches your area'}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-amber-700">
                        {broker.specialization}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{broker.bio}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(broker.operatingSubCities || []).map((sc) => (
                          <span
                            key={sc}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            <MapPin className="h-2.5 w-2.5 text-teal-600" />
                            {language === 'am' ? SUB_CITY_AM[sc] || sc : sc}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                      {existingReq ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 border border-emerald-200">
                          <Check className="h-3.5 w-3.5" />
                          {existingReq.status === 'accepted'
                            ? t(language, 'acceptedClientLabel')
                            : t(language, 'brokerRequestSent')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => void handleRequestBroker(broker.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {sending ? 'Sending…' : t(language, 'sendBrokerRequestBtn')}
                        </button>
                      )}

                      {broker.allowDirectText ? (
                        <button
                          type="button"
                          disabled={sending}
                          onClick={async () => {
                            if (!existingReq) {
                              const sent = await handleRequestBroker(broker.id);
                              if (!sent) return;
                            }
                            onClose();
                            if (currentUser) onOpenMessages(`broker:${currentUser.id}:${broker.id}`);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          {t(language, 'textBrokerBtn')}
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-400">
                          {t(language, 'brokerTextDisabled')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              {t(language, 'skipMatcherBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
