import React, { useEffect, useState } from 'react';
import {
  Bath,
  BedDouble,
  Calendar,
  ExternalLink,
  Heart,
  Lock,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { HouseListing, PublicHousePreview } from '../types';
import { useApp } from '../context/AppContext';
import { fetchHouseListingById } from '../services/appData';
import { SUB_CITY_AM, t } from '../i18n/translations';
import { StatusBadge } from './StatusBadge';

interface HouseDetailModalProps {
  house: HouseListing | PublicHousePreview;
  onClose: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenMessages: (threadKey?: string) => void;
}

export const HouseDetailModal: React.FC<HouseDetailModalProps> = ({
  house,
  onClose,
  onOpenAuth,
  onOpenMessages,
}) => {
  const {
    language,
    currentUser,
    getUserById,
    followedHouseIds,
    toggleFollowHouse,
    rentalRequests,
    sendRentalRequest,
  } = useApp();

  const [activeImg, setActiveImg] = useState(0);
  const [desiredDuration, setDesiredDuration] = useState('6 Months (discussable)');
  const [moveInDate, setMoveInDate] = useState('2027-01-10');
  const [messageText, setMessageText] = useState('');
  const [sentNotice, setSentNotice] = useState(false);
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resolvedHouse, setResolvedHouse] = useState<HouseListing | null>(null);
  const [detailError, setDetailError] = useState('');
  const displayHouse = resolvedHouse || house;
  const isPublicPreview = 'ownerName' in displayHouse;

  useEffect(() => {
    setResolvedHouse(null);
    setDetailError('');
  }, [house.id]);

  useEffect(() => {
    if (!currentUser || !('ownerName' in house)) return;
    let active = true;
    void fetchHouseListingById(house.id)
      .then((fullHouse) => {
        if (!active) return;
        if (fullHouse) setResolvedHouse(fullHouse);
        else setDetailError('Listing not found or is no longer available.');
      })
      .catch((error) => {
        if (active) setDetailError(error instanceof Error ? error.message : 'Could not load full listing details.');
      });
    return () => { active = false; };
  }, [currentUser?.id, house.id]);

  const poster = currentUser && 'postedById' in displayHouse
    ? getUserById(displayHouse.postedById)
    : undefined;
  const posterName = 'ownerName' in displayHouse ? displayHouse.ownerName : poster?.name;
  const posterRole = 'ownerRole' in displayHouse ? displayHouse.ownerRole : displayHouse.postedByRole;
  const posterIsVerified = 'ownerIsLicensedVerified' in displayHouse
    ? displayHouse.ownerIsLicensedVerified
    : Boolean(poster?.isLicensedVerified);
  const isFollowed = followedHouseIds.includes(displayHouse.id);

  const existingRequest = currentUser && 'postedById' in displayHouse
    ? rentalRequests.find((r) => r.houseId === displayHouse.id && r.clientId === currentUser.id)
    : undefined;

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    setSubmitting(true);
    try {
      const result = await sendRentalRequest(displayHouse.id, desiredDuration, moveInDate, messageText);
      if (!result.ok) {
        setActionError(result.error || 'Could not send your rental request.');
        return;
      }
      setSentNotice(true);
      setMessageText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not send your rental request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFollow = async () => {
    setActionError('');
    const result = await toggleFollowHouse(displayHouse.id);
    if (!result.ok) setActionError(result.error || 'Could not update your saved listings.');
  };
  const mapEmbedUrl = `https://maps.google.com/maps?q=${displayHouse.mapLat},${displayHouse.mapLng}&z=15&output=embed`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={displayHouse.status} size="md" />
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {displayHouse.furnished ? t(language, 'furnished') : t(language, 'unfurnished')}
            </span>
            {displayHouse.isGuestHouse && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                {t(language, 'guestHouse')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (!currentUser) onOpenAuth('login');
                else void handleToggleFollow();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                isFollowed
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFollowed ? 'fill-current' : ''}`} />
              {isFollowed ? t(language, 'followingHouse') : t(language, 'followHouse')}
            </button>
            <button
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-6">
          {detailError && <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{detailError}</div>}
          {/* Gallery */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="h-72 overflow-hidden rounded-2xl bg-slate-100 sm:h-80">
                <img
                  src={displayHouse.images[activeImg] || displayHouse.images[0]}
                  alt={displayHouse.title}
                  className="h-full w-full object-cover"
                />
              </div>
              {displayHouse.images.length > 1 && (
                <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {displayHouse.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImg(idx)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        activeImg === idx ? 'border-teal-600' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Price & Responsible Contact Card */}
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                <div className="text-2xl font-extrabold text-slate-900">
                  {displayHouse.priceMonthly.toLocaleString()} {t(language, 'etb')}
                  <span className="text-sm font-medium text-slate-500">
                    {' '}
                    {t(language, 'perMonth')}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-teal-200/70 pt-3 text-center text-xs">
                  <div className="rounded-xl bg-white p-2">
                    <BedDouble className="mx-auto h-4 w-4 text-teal-600" />
                    <div className="mt-1 font-bold text-slate-800">{displayHouse.bedrooms}</div>
                    <div className="text-[10px] text-slate-500">{t(language, 'bedrooms')}</div>
                  </div>
                  <div className="rounded-xl bg-white p-2">
                    <Bath className="mx-auto h-4 w-4 text-teal-600" />
                    <div className="mt-1 font-bold text-slate-800">{displayHouse.bathrooms}</div>
                    <div className="text-[10px] text-slate-500">{t(language, 'bathrooms')}</div>
                  </div>
                  <div className="rounded-xl bg-white p-2">
                    <Maximize2 className="mx-auto h-4 w-4 text-teal-600" />
                    <div className="mt-1 font-bold text-slate-800">{displayHouse.areaSqm}</div>
                    <div className="text-[10px] text-slate-500">{t(language, 'sqm')}</div>
                  </div>
                </div>
              </div>

              {/* Responsible Broker / Owner */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {t(language, 'responsibleParty')}
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                    {posterName?.charAt(0).toUpperCase() || 'B'}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{posterName || 'Property contact'}</div>
                    {posterRole === 'broker' && posterIsVerified ? (
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {t(language, 'verifiedBroker')}
                      </div>
                    ) : posterRole === 'broker' ? (
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <UserCheck className="h-3.5 w-3.5" />
                        {language === 'am' ? 'ማረጋገጫ በመጠባበቅ ላይ' : 'Broker verification pending'}
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <UserCheck className="h-3.5 w-3.5" />
                        {t(language, 'houseOwner')}
                      </div>
                    )}
                  </div>
                </div>

                {poster?.licenseNumber && (
                  <div className="mt-2.5 rounded-lg bg-white px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200">
                    <span className="font-semibold">{t(language, 'licenseLabel')}:</span>{' '}
                    <span className="font-mono font-bold text-teal-700">{poster.licenseNumber}</span>
                  </div>
                )}

                {isPublicPreview ? (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{currentUser ? 'Loading your contact access…' : 'Sign in to view contact details.'}</span>
                  </div>
                ) : poster && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                    {poster.phonePrivate ? (
                      <>
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                        <span>{t(language, 'phonePrivateNote')}</span>
                      </>
                    ) : (
                      <>
                        <Phone className="h-3.5 w-3.5 text-teal-600" />
                        <span className="font-semibold">{poster.phone}</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Title & Description */}
          <div className="mt-6">
            <h2 className="text-2xl font-extrabold text-slate-900">
              {language === 'am' && displayHouse.titleAm ? displayHouse.titleAm : displayHouse.title}
            </h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
              <MapPin className="h-4 w-4" />
              {displayHouse.address} · {displayHouse.neighborhood},{' '}
              {language === 'am' ? SUB_CITY_AM[displayHouse.subCity] || displayHouse.subCity : displayHouse.subCity}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {language === 'am' ? 'መጨረሻ የተዘመነው' : 'Last updated'}: {new Date(displayHouse.updatedAt).toLocaleString(language === 'am' ? 'am-ET' : 'en-ET')}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {language === 'am' && displayHouse.descriptionAm ? displayHouse.descriptionAm : displayHouse.description}
            </p>
          </div>

          {/* Google Map Embed */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {t(language, 'locationAndMap')}
              </h3>
              <a
                href={displayHouse.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t(language, 'openInGoogleMaps')}
              </a>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <iframe
                title={`Google Map - ${displayHouse.title}`}
                src={mapEmbedUrl}
                className="h-60 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Send Request & Start Communication */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <h3 className="text-base font-bold text-slate-900">
              {t(language, 'requestAndChatTitle')}
            </h3>

            {!currentUser ? (
              <div className="mt-3 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-xs text-slate-600">
                  {language === 'am'
                    ? 'ከደላላው ወይም ከባለቤቱ ጋር ለመነጋገር እና የኪራይ ጥያቄ ለመላክ መለያ ያስፈልጋል።'
                    : 'Create an account or log in to send a request and message the responsible broker or owner.'}
                </p>
                <button
                  onClick={() => onOpenAuth('signup')}
                  className="rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700"
                >
                  {t(language, 'loginToRequestBtn')}
                </button>
              </div>
            ) : 'postedById' in displayHouse && currentUser.id === displayHouse.postedById ? (
              <p className="mt-2 text-xs font-semibold text-teal-700">
                {language === 'am'
                  ? 'ይህ የእርስዎ ቤት ነው — ሁኔታውን እና ዋጋውን በ "የእኔ ገጽ" ማስተካከል ይችላሉ።'
                  : 'This is your own listing — manage status and incoming requests in My Workspace.'}
              </p>
            ) : existingRequest || sentNotice ? (
              <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
                <p className="text-xs font-semibold text-emerald-800">
                  {sentNotice ? t(language, 'requestSentSuccess') : t(language, 'alreadyRequested')}
                </p>
                <button
                  onClick={() => {
                    onClose();
                    onOpenMessages(
                      existingRequest ? `rental:${existingRequest.id}` : undefined
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {t(language, 'openChatBtn')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'desiredDurationLabel')}
                    </label>
                    <select
                      value={desiredDuration}
                      onChange={(e) => setDesiredDuration(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                    >
                      <option value="Flexible (to discuss with broker)">
                        {t(language, 'durationFlexible')}
                      </option>
                      <option value="1–3 Months">{t(language, 'durationShort')}</option>
                      <option value="6 Months">{t(language, 'duration6Mo')}</option>
                      <option value="1+ Year">{t(language, 'duration1Yr')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {t(language, 'moveInLabel')}
                      </span>
                    </label>
                    <input
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                    />
                  </div>
                </div>

                <textarea
                  rows={3}
                  required
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t(language, 'messagePlaceholder')}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 focus:border-teal-500 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Sending…' : t(language, 'sendRentalRequest')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
