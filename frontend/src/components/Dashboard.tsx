import React, { useState } from 'react';
import {
  Bell,
  Building2,
  Check,
  Edit3,
  Heart,
  Home,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { HouseListing, ListingStatus } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITY_AM, t } from '../i18n/translations';
import { StatusBadge } from './StatusBadge';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { EditHouseModal } from './EditHouseModal';

interface DashboardProps {
  onBrowse: () => void;
  onSelectHouse: (house: HouseListing) => void;
  onOpenPostHouse: () => void;
  onOpenMatcher: () => void;
  onOpenMessages: (threadKey?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onBrowse,
  onSelectHouse,
  onOpenPostHouse,
  onOpenMatcher,
  onOpenMessages,
}) => {
  const {
    language,
    currentUser,
    houses,
    users,
    rentalRequests,
    brokerRequests,
    followedHouseIds,
    followedHouseHistory,
    dismissFollowedHouseHistory,
    toggleFollowHouse,
    notifications,
    getUserById,
    updateHouseStatus,
    updateHousePrice,
    updateRentalRequestStatus,
    respondToBrokerRequest,
    markAllNotificationsRead,
    deleteHouse,
  } = useApp();

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [actionError, setActionError] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [editingHouse, setEditingHouse] = useState<HouseListing | null>(null);

  const runAction = async (action: () => Promise<{ ok: boolean; error?: string }>) => {
    setActionError('');
    const result = await action();
    if (!result.ok) setActionError(result.error || 'The change could not be saved.');
    return result.ok;
  };

  if (!currentUser) return null;

  const myListings = houses.filter((h) => h.postedById === currentUser.id);
  const incomingRentalReqs = rentalRequests.filter((r) => r.recipientId === currentUser.id);
  const mySentRentalReqs = rentalRequests.filter((r) => r.clientId === currentUser.id);
  const followedHouses = houses.filter((h) => followedHouseIds.includes(h.id));

  const incomingBrokerReqs = brokerRequests.filter((b) => b.brokerId === currentUser.id);
  const myOwnerBrokerReqs = brokerRequests.filter((b) => b.ownerId === currentUser.id);

  const acceptedOwnerClients =
    currentUser.role === 'broker'
      ? users.filter((u) => (currentUser.clientOwnerIds || []).includes(u.id))
      : [];

  const canPostListing = currentUser.role === 'owner' ? myListings.length < 1 : currentUser.isLicensedVerified === true;

  const dashboardSummary = currentUser.role === 'client'
    ? [
        { label: 'Saved homes', value: followedHouses.length, detail: 'Properties you are keeping an eye on' },
        { label: 'Rental requests', value: mySentRentalReqs.length, detail: 'Your submitted rental enquiries' },
        { label: 'Unread updates', value: notifications.filter((item) => !item.read).length, detail: 'New activity on your account' },
      ]
    : currentUser.role === 'owner'
    ? [
        { label: 'My listings', value: myListings.length, detail: 'Properties you manage' },
        { label: 'Rental enquiries', value: incomingRentalReqs.length, detail: 'Requests from prospective tenants' },
        { label: 'Broker connections', value: myOwnerBrokerReqs.filter((item) => item.status === 'accepted').length, detail: 'Accepted broker relationships' },
      ]
    : [
        { label: 'Managed listings', value: myListings.length, detail: 'Properties posted by your account' },
        { label: 'Owner enquiries', value: incomingBrokerReqs.filter((item) => item.status === 'pending').length, detail: 'Requests waiting for your response' },
        { label: 'Connected owners', value: acceptedOwnerClients.length, detail: 'Owners you currently represent' },
      ];

  const rolePresentation = currentUser.role === 'client'
    ? {
        eyebrow: 'YOUR RENTAL JOURNEY',
        title: 'Find your next place to call home.',
        description: 'Discover homes, save the ones you love, and keep every viewing request and conversation in one place.',
        actionLabel: 'Explore available homes',
        action: onBrowse,
        Icon: Home,
        background: 'from-sky-950 via-teal-900 to-emerald-900',
        accent: 'border-sky-200/20 bg-sky-300/10',
      }
    : currentUser.role === 'owner'
    ? {
        eyebrow: 'LANDLORD PROPERTY DESK',
        title: 'Your property. Your decisions.',
        description: 'Publish and manage your listing, review tenant enquiries, and connect with a verified broker when you need support.',
        actionLabel: myListings.length >= 1 ? 'Find a verified broker' : 'Post your property',
        action: myListings.length >= 1 ? onOpenMatcher : onOpenPostHouse,
        Icon: Building2,
        background: 'from-emerald-950 via-teal-900 to-slate-900',
        accent: 'border-emerald-200/20 bg-emerald-300/10',
      }
    : {
        eyebrow: 'BROKERAGE WORKSPACE',
        title: 'Build trust. Manage every connection.',
        description: 'Review representation requests, coordinate with property owners, and manage eligible listings from one professional workspace.',
        actionLabel: currentUser.isLicensedVerified ? 'Create a property listing' : 'Browse the property market',
        action: currentUser.isLicensedVerified ? onOpenPostHouse : onBrowse,
        Icon: ShieldCheck,
        background: 'from-slate-950 via-indigo-950 to-teal-900',
        accent: 'border-indigo-200/20 bg-indigo-300/10',
      };

  const RoleIcon = rolePresentation.Icon;

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {actionError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{actionError}</div>}

      <section aria-label="Role-specific dashboard overview" className="space-y-4">
        <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${rolePresentation.background} p-6 text-white shadow-lg sm:p-8`}>
          <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-6 h-36 w-36 rounded-full border border-white/10" />
          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className={`mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold tracking-[0.16em] text-white ${rolePresentation.accent}`}>
                <RoleIcon className="h-4 w-4" />
                {rolePresentation.eyebrow}
              </div>
              <h2 className="max-w-xl text-2xl font-extrabold tracking-tight sm:text-3xl">
                {rolePresentation.title}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">{rolePresentation.description}</p>
              <p className="mt-5 text-xs font-semibold text-white/60">
                {language === 'am' ? 'እንኳን ደህና መጡ' : 'Welcome back'}, {currentUser.name.split(' ')[0]}
              </p>
            </div>
            <button
              onClick={rolePresentation.action}
              disabled={currentUser.role === 'broker' && !currentUser.isLicensedVerified && rolePresentation.actionLabel === 'Create a property listing'}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-100"
            >
              {rolePresentation.actionLabel}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {dashboardSummary.map((item) => (
            <article key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-semibold text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900">{item.value}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Top Role Summary Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 border border-teal-200">
              {currentUser.role === 'client'
                ? t(language, 'roleBadgeClient')
                : currentUser.role === 'broker'
                ? t(language, 'roleBadgeBroker')
                : t(language, 'roleBadgeOwner')}
            </span>
            {currentUser.role === 'broker' && (
              <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold ${currentUser.isLicensedVerified ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
                {currentUser.isLicensedVerified ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                {currentUser.isLicensedVerified ? 'Verified licence' : 'Licence pending review'}{currentUser.licenseNumber ? ' · ' + currentUser.licenseNumber : ''}
              </span>
            )}
            {currentUser.role === 'client' && currentUser.phonePrivate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                <Lock className="h-3 w-3" />
                {t(language, 'privacyActiveLabel')}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{currentUser.name}</h1>
          <p className="text-xs text-slate-500">
            {currentUser.email} · {currentUser.phone}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {currentUser.role === 'client' && (
            <button onClick={onBrowse} className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700">
              <Home className="h-4 w-4" /> Browse homes
            </button>
          )}
          <button onClick={() => setProfileOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">Edit profile</button>
          {currentUser.role === 'owner' && (
            <button
              onClick={onOpenMatcher}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-700 hover:bg-teal-100"
            >
              <Sparkles className="h-4 w-4" />
              {t(language, 'findBrokerBtn')}
            </button>
          )}

          {(currentUser.role === 'broker' || currentUser.role === 'owner') && (
            <button
              onClick={onOpenPostHouse}
              disabled={!canPostListing}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition ${
                canPostListing
                  ? 'bg-teal-600 text-white hover:bg-teal-700'
                  : 'cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200'
              }`}
            >
              <Plus className="h-4 w-4" />
              {currentUser.role === 'broker' && !currentUser.isLicensedVerified ? 'Licence pending review' : t(language, 'postNewHouseBtn')}
            </button>
          )}
        </div>
      </div>

      {/* Owner 1-House Quota Info Banner */}
      {currentUser.role === 'owner' && (
        <div
          className={`flex flex-col justify-between gap-2 rounded-2xl border p-4 sm:flex-row sm:items-center ${
            myListings.length >= 1
              ? 'border-amber-200 bg-amber-50/70 text-amber-900'
              : 'border-teal-200 bg-teal-50/60 text-teal-900'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            <Home className="h-4 w-4 shrink-0" />
            <span>
              <strong>{t(language, 'ownerQuotaBanner')}:</strong>{' '}
              {myListings.length >= 1
                ? t(language, 'ownerQuotaUsed')
                : t(language, 'ownerQuotaFree')}
            </span>
          </div>
          {myListings.length >= 1 && (
            <button
              onClick={onOpenMatcher}
              className="shrink-0 text-xs font-bold underline hover:opacity-80"
            >
              {t(language, 'findBrokerBtn')} →
            </button>
          )}
        </div>
      )}

      {/* BROKER / OWNER: MY LISTINGS + STATUS MANAGEMENT */}
      {(currentUser.role === 'broker' || currentUser.role === 'owner') && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Building2 className="h-5 w-5 text-teal-600" />
              {t(language, 'myListingsTab')} ({myListings.length})
            </h2>
          </div>

          {myListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              {language === 'am'
                ? 'እስካሁን የለጠፉት ቤት የለም። አዲስ ቤት ለመለጠፍ ከላይ ያለውን ቁልፍ ይጫኑ።'
                : 'You have not posted any houses yet. Use "+ Post New House" above to add a verified listing.'}
            </div>
          ) : (
            <div className="space-y-4">
              {myListings.map((house) => (
                <div
                  key={house.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 lg:flex-row lg:items-center"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={house.images[0]}
                      alt={house.title}
                      onClick={() => onSelectHouse(house)}
                      className="h-20 w-28 shrink-0 cursor-pointer rounded-xl object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={house.status} />
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                          <MapPin className="h-3 w-3 text-teal-600" />
                          {house.neighborhood},{' '}
                          {language === 'am' ? SUB_CITY_AM[house.subCity] : house.subCity}
                        </span>
                      </div>
                      <h3
                        onClick={() => onSelectHouse(house)}
                        className="mt-1 cursor-pointer text-sm font-bold text-slate-900 hover:text-teal-700"
                      >
                        {language === 'am' && house.titleAm ? house.titleAm : house.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-2">
                        {editingPriceId === house.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              value={priceDraft}
                              onChange={(e) => setPriceDraft(e.target.value)}
                              className="w-28 rounded-lg border border-teal-400 bg-white px-2 py-1 text-xs font-bold"
                            />
                            <button
                              onClick={() => {
                                void runAction(() => updateHousePrice(house.id, Number(priceDraft))).then((saved) => {
                                  if (saved) setEditingPriceId(null);
                                });
                              }}
                              className="rounded-lg bg-teal-600 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              {t(language, 'savePriceBtn')}
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-sm font-extrabold text-teal-700">
                              {house.priceMonthly.toLocaleString()} {t(language, 'etb')}
                            </span>
                            <button
                              onClick={() => {
                                setEditingPriceId(house.id);
                                setPriceDraft(String(house.priceMonthly));
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-teal-700"
                            >
                              <Edit3 className="h-3 w-3" />
                              {t(language, 'editPriceBtn')}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Listing status and owner-controlled deletion */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => setEditingHouse(house)} className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100">Edit listing</button>
                    <span className="mr-1 text-[11px] font-bold text-slate-500">
                      {t(language, 'changeStatusLabel')}
                    </span>
                    {(
                      [
                        { key: 'available', label: t(language, 'statusAvailable') },
                        { key: 'reserved', label: t(language, 'statusReserved') },
                        { key: 'rented', label: t(language, 'statusRented') },
                      ] as { key: ListingStatus; label: string }[]
                    ).map((st) => (
                      <button
                        key={st.key}
                        onClick={() => void runAction(() => updateHouseStatus(house.id, st.key))}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                          house.status === st.key
                            ? st.key === 'available'
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : st.key === 'reserved'
                              ? 'border-amber-500 bg-amber-500 text-white'
                              : 'border-slate-700 bg-slate-700 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Delete this property listing permanently?')) {
                          void runAction(() => deleteHouse(house.id));
                        }
                      }}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      Delete listing
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BROKER: INCOMING HOUSE OWNER REQUESTS & ACCEPTED CLIENTS */}
      {currentUser.role === 'broker' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <UserCheck className="h-5 w-5 text-amber-600" />
              {t(language, 'ownerRequestsTab')} ({incomingBrokerReqs.length})
            </h2>
            {incomingBrokerReqs.length === 0 ? (
              <p className="text-xs text-slate-500">
                {language === 'am'
                  ? 'እስካሁን ከቤት ባለቤቶች የመጣ ጥያቄ የለም።'
                  : 'No house owner requests yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {incomingBrokerReqs.map((req) => {
                  const owner = getUserById(req.ownerId);
                  return (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{owner?.name}</span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-bold capitalize text-teal-700 border border-slate-200">
                          {req.status}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">
                        {req.houseLocation} · {req.expectedRent.toLocaleString()} ETB/mo ·{' '}
                        {req.propertyType}
                      </p>
                      {req.notes && <p className="mt-1 text-slate-500">{req.notes}</p>}

                      <div className="mt-3 flex flex-wrap gap-2">
                        {req.status === 'pending' && (
                          <>
                            <button
                              onClick={() => void runAction(() => respondToBrokerRequest(req.id, true))}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {t(language, 'acceptBtn')}
                            </button>
                            <button
                              onClick={() => void runAction(() => respondToBrokerRequest(req.id, false))}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600 hover:bg-slate-100"
                            >
                              <X className="h-3.5 w-3.5" />
                              {t(language, 'declineBtn')}
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => onOpenMessages(`broker:${req.ownerId}:${req.brokerId}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 font-bold text-teal-700 hover:bg-teal-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          {t(language, 'openChatBtn')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Users className="h-5 w-5 text-teal-600" />
              {t(language, 'myClientsTab')} ({acceptedOwnerClients.length})
            </h2>
            {acceptedOwnerClients.length === 0 ? (
              <p className="text-xs text-slate-500">
                {language === 'am'
                  ? 'የቤት ባለቤት ጥያቄዎችን ሲቀበሉ እዚህ እንደ ደንበኛ ይታያሉ።'
                  : 'Accepted house owners appear here as your clients.'}
              </p>
            ) : (
              <div className="space-y-3">
                {acceptedOwnerClients.map((oc) => (
                  <div
                    key={oc.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{oc.name}</div>
                      <div className="text-slate-500">
                        {oc.phone} · {oc.ownerSubCity}
                      </div>
                    </div>
                    <button
                      onClick={() => onOpenMessages(`broker:${oc.id}:${currentUser.id}`)}
                      className="rounded-xl bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-700"
                    >
                      {t(language, 'openChatBtn')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* OWNER: SENT BROKER REQUESTS */}
      {currentUser.role === 'owner' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-teal-600" />
              {language === 'am' ? 'የተላኩ የደላላ ጥያቄዎች' : 'My Broker Connections'} (
              {myOwnerBrokerReqs.length})
            </h2>
            <button
              onClick={onOpenMatcher}
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              + {t(language, 'findBrokerBtn')}
            </button>
          </div>
          {myOwnerBrokerReqs.length === 0 ? (
            <p className="text-xs text-slate-500">
              {language === 'am'
                ? 'እስካሁን ለደላላ ጥያቄ አልላኩም። ተስማሚ ደላላ ለማግኘት ከላይ ያለውን ቁልፍ ይጫኑ።'
                : 'No broker requests sent yet. Click "Find a Suitable Broker" to match with a licensed broker.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {myOwnerBrokerReqs.map((breq) => {
                const broker = getUserById(breq.brokerId);
                return (
                  <div
                    key={breq.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{broker?.name}</div>
                      <div className="text-teal-700 font-semibold">{broker?.licenseNumber}</div>
                      <div className="mt-1 text-slate-500">
                        Status: <strong className="capitalize">{breq.status}</strong>
                      </div>
                    </div>
                    <button
                      onClick={() => onOpenMessages(`broker:${breq.ownerId}:${breq.brokerId}`)}
                      className="rounded-xl bg-teal-600 px-3 py-1.5 font-bold text-white hover:bg-teal-700"
                    >
                      {t(language, 'openChatBtn')}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BROKER / OWNER: INCOMING CLIENT RENTAL REQUESTS */}
      {(currentUser.role === 'broker' || currentUser.role === 'owner') && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
            <MessageSquare className="h-5 w-5 text-teal-600" />
            {t(language, 'incomingRequestsTab')} ({incomingRentalReqs.length})
          </h2>
          {incomingRentalReqs.length === 0 ? (
            <p className="text-xs text-slate-500">
              {language === 'am' ? 'እስካሁን የኪራይ ጥያቄ የለም።' : 'No client rental requests yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {incomingRentalReqs.map((req) => {
                const client = getUserById(req.clientId);
                const house = houses.find((h) => h.id === req.houseId);
                return (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">{client?.name}</span>
                        {client?.phonePrivate ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200">
                            <Lock className="h-2.5 w-2.5" />
                            {t(language, 'privacyActiveLabel')}
                          </span>
                        ) : (
                          <span className="text-teal-700 font-semibold">{client?.phone}</span>
                        )}
                      </div>
                      <p className="mt-1 font-semibold text-teal-800">{house?.title}</p>
                      <p className="mt-0.5 text-slate-600">
                        Duration: {req.desiredDuration} · Move-in: {req.moveInDate}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {house && house.status === 'available' && (
                        <button
                          onClick={() => {
                            void runAction(async () => {
                              const statusResult = await updateHouseStatus(house.id, 'reserved');
                              if (!statusResult.ok) return statusResult;
                              return updateRentalRequestStatus(req.id, 'discussing');
                            });
                          }}
                          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 font-bold text-amber-800 hover:bg-amber-100"
                        >
                          {language === 'am' ? 'ቤቱን ተይዟል አድርግ' : 'Mark House Reserved'}
                        </button>
                      )}
                      <button
                        onClick={() => onOpenMessages(`rental:${req.id}`)}
                        className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3.5 py-1.5 font-bold text-white hover:bg-teal-700"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        {t(language, 'openChatBtn')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CLIENT: SENT RENTAL REQUESTS & FOLLOWED HOUSES */}
      {currentUser.role === 'client' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <MessageSquare className="h-5 w-5 text-teal-600" />
              {t(language, 'myRequestsTab')} ({mySentRentalReqs.length})
            </h2>
            {mySentRentalReqs.length === 0 ? (
              <p className="text-xs text-slate-500">
                {language === 'am'
                  ? 'እስካሁን ጥያቄ አልላኩም። ቤቶችን ይመልከቱ እና ጥያቄ ይላኩ።'
                  : 'No requests sent yet. Browse houses to request a viewing and chat.'}
              </p>
            ) : (
              <div className="space-y-3">
                {mySentRentalReqs.map((req) => {
                  const house = houses.find((h) => h.id === req.houseId);
                  const recipient = getUserById(req.recipientId);
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs"
                    >
                      <div>
                        <div
                          onClick={() => house && onSelectHouse(house)}
                          className="cursor-pointer font-bold text-slate-900 hover:text-teal-700"
                        >
                          {house?.title}
                        </div>
                        <div className="mt-0.5 text-slate-500">
                          Contact: {recipient?.name} ({recipient?.role})
                        </div>
                        <div className="mt-1">{house && <StatusBadge status={house.status} />}</div>
                      </div>
                      <button
                        onClick={() => onOpenMessages(`rental:${req.id}`)}
                        className="shrink-0 rounded-xl bg-teal-600 px-3.5 py-2 font-bold text-white hover:bg-teal-700"
                      >
                        {t(language, 'openChatBtn')}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Heart className="h-5 w-5 text-rose-500" />
              {t(language, 'savedHousesTab')} ({followedHouses.length})
            </h2>
            {followedHouses.length === 0 ? (
              <p className="text-xs text-slate-500">
                {language === 'am'
                  ? 'ለውጦችን ለመከታተል በቤቶች ላይ የልብ ምልክቱን ይጫኑ።'
                  : 'Click the heart icon on any listing to get real-time price & status alerts.'}
              </p>
            ) : (
              <div className="space-y-3">
                {followedHouses.map((h) => (
                  <div
                    key={h.id}
                    onClick={() => onSelectHouse(h)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 hover:border-teal-300"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={h.images[0]}
                        alt={h.title}
                        className="h-14 w-20 rounded-xl object-cover"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{h.title}</div>
                        <div className="text-xs font-extrabold text-teal-700">
                          {h.priceMonthly.toLocaleString()} {t(language, 'etb')}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-500">
                          Updated {new Date(h.updatedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={h.status} />
                      <button
                        type="button"
                        aria-label="Unfollow listing"
                        onClick={(event) => { event.stopPropagation(); void runAction(() => toggleFollowHouse(h.id)); }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-rose-200 hover:text-rose-700"
                      >
                        Unfollow
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {followedHouseHistory.length > 0 && (
              <div className="mt-5 border-t border-slate-200 pt-4">
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-slate-500">Previously followed · removed listings</h3>
                <div className="space-y-2">
                  {followedHouseHistory.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">{language === 'am' && item.titleAm ? item.titleAm : item.title}</p>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Listing removed by owner · {item.neighborhood || item.subCity || 'Addis Ababa'} · {item.priceMonthly.toLocaleString()} ETB/month
                        </p>
                      </div>
                      <button type="button" onClick={() => void runAction(() => dismissFollowedHouseHistory(item.id))} className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:text-rose-700">
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* REAL-TIME NOTIFICATIONS FEED */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Bell className="h-5 w-5 text-amber-500" />
            {t(language, 'notificationsTab')}
          </h2>
          {notifications.some((n) => !n.read) && (
            <button
              onClick={() => void runAction(markAllNotificationsRead)}
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              {t(language, 'markAllRead')}
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-xs text-slate-500">{t(language, 'noNotifications')}</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-3.5 text-xs ${
                  n.read
                    ? 'border-slate-100 bg-slate-50 text-slate-600'
                    : 'border-teal-200 bg-teal-50/50 text-slate-800'
                }`}
              >
                <div className="font-bold">{language === 'am' ? n.titleAm : n.titleEn}</div>
                <p className="mt-0.5 text-slate-600">{language === 'am' ? n.bodyAm : n.bodyEn}</p>
              </div>
            ))}
          </div>
        )}
      </div>
          {profileOpen && <ProfileSettingsModal onClose={() => setProfileOpen(false)} />}
      {editingHouse && <EditHouseModal house={editingHouse} onClose={() => setEditingHouse(null)} />}
</section>
  );
};
