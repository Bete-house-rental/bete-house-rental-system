import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bath,
  BedDouble,
  CheckCircle2,
  Heart,
  Hotel,
  MessageCircle,
  MapPin,
  Maximize2,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { HouseListing } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';
import { StatusBadge } from './StatusBadge';

interface SearchAndBrowseProps {
  onSelectHouse: (house: HouseListing) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export const SearchAndBrowse: React.FC<SearchAndBrowseProps> = ({
  onSelectHouse,
  onOpenAuth,
}) => {
  const {
    language,
    houses,
    users,
    filters,
    setFilters,
    resetFilters,
    followedHouseIds,
    toggleFollowHouse,
    currentUser,
    getUserById,
  } = useApp();

  const [showFilters, setShowFilters] = useState(false);

  const handleSelectHouse = (house: HouseListing) => {
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    onSelectHouse(house);
  };

  const filteredHouses = useMemo(() => {
    return houses.filter((h) => {
      if (filters.query.trim()) {
        const q = filters.query.toLowerCase();
        const hay = `${h.title} ${h.titleAm || ''} ${h.address} ${h.subCity} ${h.neighborhood} ${h.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.subCity !== 'all' && h.subCity !== filters.subCity) return false;
      if (filters.furnished === 'furnished' && !h.furnished) return false;
      if (filters.furnished === 'unfurnished' && h.furnished) return false;
      if (filters.guestHouse === 'guest_house' && !h.isGuestHouse) return false;
      if (filters.guestHouse === 'residential' && h.isGuestHouse) return false;
      if (filters.minPrice && h.priceMonthly < Number(filters.minPrice)) return false;
      if (filters.maxPrice && h.priceMonthly > Number(filters.maxPrice)) return false;
      if (filters.duration !== 'all' && h.stayDurationNote !== filters.duration) return false;
      if (filters.status !== 'all' && h.status !== filters.status) return false;
      return true;
    });
  }, [houses, filters]);

  const verifiedBrokerCount = users.filter((u) => u.role === 'broker' && u.isLicensedVerified).length;
  const availableCount = houses.filter((h) => h.status === 'available').length;

  return (
    <div>
      {/* Light, Crisp White + Emerald Teal Hero Section */}
      <section className="marketplace-hero border-b border-slate-200 bg-gradient-to-b from-white via-teal-50/40 to-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-teal-700 shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                {t(language, 'heroBadge')}
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {t(language, 'heroTitle')}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {t(language, 'heroSubtitle')}
              </p>
            </div>

            {/* Quick Live Stats Pills */}
            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
                <div className="text-xl font-extrabold text-teal-700">{availableCount}</div>
                <div className="text-xs font-semibold text-slate-500">
                  {t(language, 'statListings')}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
                <div className="text-xl font-extrabold text-teal-700">{verifiedBrokerCount}</div>
                <div className="text-xs font-semibold text-slate-500">
                  {t(language, 'statBrokers')}
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <div className="flex items-center gap-1 text-sm font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Live
                </div>
                <div className="text-xs font-medium text-emerald-700">
                  {t(language, 'statRealtime')}
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar & Filter Panel */}
          <div className="marketplace-search mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder={t(language, 'searchPlaceholder')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((s) => !s)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  showFilters
                    ? 'border-teal-300 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {t(language, 'filtersToggle')}
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
              >
                <Search className="h-4 w-4" />
                {t(language, 'searchButton')}
              </button>
            </div>

            {showFilters && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  {/* Sub-city */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'filterSubCity')}
                    </label>
                    <select
                      value={filters.subCity}
                      onChange={(e) => setFilters((f) => ({ ...f, subCity: e.target.value }))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="all">{t(language, 'allSubCities')}</option>
                      {SUB_CITIES.map((sc) => (
                        <option key={sc} value={sc}>
                          {language === 'am' ? `${SUB_CITY_AM[sc]} (${sc})` : sc}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Furnished or Not */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'filterFurnished')}
                    </label>
                    <select
                      value={filters.furnished}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          furnished: e.target.value as typeof filters.furnished,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="all">{t(language, 'allFurnished')}</option>
                      <option value="furnished">{t(language, 'furnishedOnly')}</option>
                      <option value="unfurnished">{t(language, 'unfurnishedOnly')}</option>
                    </select>
                  </div>

                  {/* Guest House or Not */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'filterType')}
                    </label>
                    <select
                      value={filters.guestHouse}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          guestHouse: e.target.value as typeof filters.guestHouse,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="all">{t(language, 'allTypes')}</option>
                      <option value="guest_house">{t(language, 'guestHouseOnly')}</option>
                      <option value="residential">{t(language, 'residentialOnly')}</option>
                    </select>
                  </div>

                  {/* Price Range */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'filterMinPrice')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={filters.minPrice}
                      onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
                      placeholder="15000"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'filterMaxPrice')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={filters.maxPrice}
                      onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
                      placeholder="80000"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  {/* Stay Duration */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {t(language, 'filterDuration')}
                    </label>
                    <select
                      value={filters.duration}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          duration: e.target.value as typeof filters.duration,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-teal-500 focus:outline-none"
                    >
                      <option value="all">{t(language, 'durationAll')}</option>
                      <option value="flexible">{t(language, 'durationFlexible')}</option>
                      <option value="short">{t(language, 'durationShort')}</option>
                      <option value="6_months">{t(language, 'duration6Mo')}</option>
                      <option value="1_year_plus">{t(language, 'duration1Yr')}</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>{t(language, 'durationNoteHint')}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-600">
                        {t(language, 'filterStatus')}:
                      </span>
                      {(['all', 'available', 'reserved', 'rented'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setFilters((f) => ({ ...f, status: st }))}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            filters.status === st
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {st === 'all'
                            ? t(language, 'statusAll')
                            : st === 'available'
                            ? t(language, 'statusAvailable')
                            : st === 'reserved'
                            ? t(language, 'statusReserved')
                            : t(language, 'statusRented')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t(language, 'clearFilters')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How BETE works: an informative first-visit guide */}
      <section className="mx-auto max-w-7xl px-4 pb-3 pt-10 sm:px-6 lg:pt-14">
        <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
              {language === 'am' ? 'በቀላሉ ይጀምሩ' : 'A simpler way to find a home'}
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {language === 'am' ? 'BETE እንዴት ይሰራል?' : 'Find your next home with BETE.'}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              {language === 'am'
                ? 'ቤቶችን ይፈልጉ፣ ዝርዝሮችን ይመልከቱ፣ ከቤት ባለቤቶች ወይም ደላሎች ጋር ይገናኙ።'
                : 'Explore rental listings, discover the details that matter, then connect with the person who can help you take the next step.'}
            </p>
          </div>
          {!currentUser && (
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
            >
              {language === 'am' ? 'መለያ ይፍጠሩ' : 'Get started'}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Search className="h-5 w-5" />
            </div>
            <div className="mb-2 text-xs font-bold tracking-widest text-slate-400">01</div>
            <h3 className="text-base font-bold text-slate-900">{language === 'am' ? 'ቤት ይፈልጉ' : 'Explore available homes'}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {language === 'am'
                ? 'በአካባቢ፣ በዋጋ እና በቤት አይነት ይፈልጉ።'
                : 'Search by location, monthly budget, property type and the features you need. Preview listings before creating an account.'}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <UserCheck className="h-5 w-5" />
            </div>
            <div className="mb-2 text-xs font-bold tracking-widest text-slate-400">02</div>
            <h3 className="text-base font-bold text-slate-900">{language === 'am' ? 'ይግቡ እና ዝርዝር ይመልከቱ' : 'Sign in for the full picture'}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {language === 'am'
                ? 'መለያ ከፈጠሩ በኋላ የቤቱን ሙሉ መረጃ እና የሚያስተዋውቀውን ሰው ያያሉ።'
                : 'Create an account to see full property information and the listing contact details available to members.'}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="mb-2 text-xs font-bold tracking-widest text-slate-400">03</div>
            <h3 className="text-base font-bold text-slate-900">{language === 'am' ? 'ተገናኝተው ቀጣዩን እርምጃ ይውሰዱ' : 'Connect and take the next step'}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {language === 'am'
                ? 'ስለ ቤቱ ከባለቤቱ ወይም ከደላላው ጋር ይነጋገሩ።'
                : 'Reach out to the property owner or broker, ask questions and arrange the next steps directly.'}
            </p>
          </article>
        </div>

        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="text-sm font-bold text-slate-900">{language === 'am' ? 'ቤት ለመፈለግ ዝግጁ ነዎት?' : 'Ready to start your search?'}</div>
            <p className="mt-1 text-xs leading-5 text-slate-600">{language === 'am' ? 'ከላይ ያለውን ፍለጋ ይጠቀሙ ወይም ለተጨማሪ መዳረሻ ይግቡ።' : 'Use the search above to browse, or create an account to unlock the full member experience.'}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => document.getElementById('bete-listings')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-xs font-bold text-indigo-800 transition hover:bg-indigo-100">
              {language === 'am' ? 'ቤቶችን ይመልከቱ' : 'Browse homes'}
            </button>
            {!currentUser && <button type="button" onClick={() => onOpenAuth('signup')} className="rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-800">{language === 'am' ? 'ይመዝገቡ' : 'Create account'}</button>}
          </div>
        </div>
      </section>

      {/* Listings Grid */}
      <section id="bete-listings" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {!currentUser && (
          <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-teal-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
            <div className="text-sm text-slate-700">
              <span className="font-bold text-teal-800">
                {language === 'am' ? 'ያለ Login ቤቶችን ማየት ይችላሉ — ' : 'Browsing as a guest — '}
              </span>
              {language === 'am'
                ? 'ጥያቄ ለመላክ፣ ከደላላ ጋር ለማውራት ወይም ቤት ለመለጠፍ ይግቡ ወይም መለያ ይፍጠሩ።'
                : 'Log in or create an account to send rental requests, chat with brokers/owners, follow alerts, or post a house.'}
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                {t(language, 'login')}
              </button>
              <button
                onClick={() => onOpenAuth('signup')}
                className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
              >
                {t(language, 'createAccount')}
              </button>
            </div>
          </div>
        )}

        {filteredHouses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h3 className="text-lg font-bold text-slate-800">{t(language, 'noResultsTitle')}</h3>
            <p className="mt-1 text-sm text-slate-500">{t(language, 'noResultsDesc')}</p>
            <button
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              {t(language, 'clearFilters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredHouses.map((house) => {
              const poster = getUserById(house.postedById);
              const isFollowed = followedHouseIds.includes(house.id);

              return (
                <article
                  key={house.id}
                  className="marketplace-listing group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
                >
                  {/* Image */}
                  <div
                    onClick={() => handleSelectHouse(house)}
                    className="relative h-52 cursor-pointer overflow-hidden bg-slate-100"
                  >
                    <img
                      src={house.images[0]}
                      alt={house.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <StatusBadge status={house.status} />
                      {house.isGuestHouse && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 shadow-2xs">
                          <Hotel className="h-3 w-3" />
                          {t(language, 'guestHouse')}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!currentUser) {
                          onOpenAuth('login');
                        } else {
                          toggleFollowHouse(house.id);
                        }
                      }}
                      title={isFollowed ? t(language, 'followingHouse') : t(language, 'followHouse')}
                      className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition ${
                        isFollowed
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/90 text-slate-600 hover:bg-white hover:text-rose-500'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFollowed ? 'fill-current' : ''}`} />
                    </button>

                    <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-xs">
                      <span className="text-base font-extrabold text-slate-900">
                        {house.priceMonthly.toLocaleString()} {t(language, 'etb')}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {' '}
                        {t(language, 'perMonth')}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                        <MapPin className="h-3.5 w-3.5" />
                        {!currentUser ? (language === 'am' ? SUB_CITY_AM[house.subCity] || house.subCity : house.subCity) : <>{house.neighborhood},{' '}{language === 'am' ? SUB_CITY_AM[house.subCity] || house.subCity : house.subCity}</>}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {house.furnished ? t(language, 'furnished') : t(language, 'unfurnished')}
                      </span>
                    </div>

                    <h3
                      onClick={() => handleSelectHouse(house)}
                      className="mt-2 cursor-pointer text-base font-bold leading-snug text-slate-900 group-hover:text-teal-700 line-clamp-2"
                    >
                      {!currentUser
                        ? (language === 'am' ? 'የኪራይ ቤት ቅድመ እይታ' : 'Rental home preview')
                        : language === 'am' && house.titleAm ? house.titleAm : house.title}
                    </h3>

                    {/* Full property specifications are reserved for signed-in users. */}
                    {currentUser && <div className="mt-3 flex items-center gap-4 border-y border-slate-100 py-2.5 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-4 w-4 text-slate-400" />
                        {house.bedrooms} {t(language, 'bedrooms')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Bath className="h-4 w-4 text-slate-400" />
                        {house.bathrooms} {t(language, 'bathrooms')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                        {house.areaSqm} {t(language, 'sqm')}
                      </span>
                    </div>}

                    {/* Poster & CTA */}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      {currentUser && <div className="flex items-center gap-2 text-xs">
                        {house.postedByRole === 'broker' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                            <ShieldCheck className="h-4 w-4 text-teal-600" />
                            {poster?.name || t(language, 'verifiedBroker')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                            <UserCheck className="h-4 w-4 text-amber-600" />
                            {poster?.name || t(language, 'houseOwner')}
                          </span>
                        )}
                      </div>}

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSelectHouse(house)}
                          className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 transition hover:bg-teal-600 hover:text-white"
                        >
                          {currentUser ? t(language, 'viewDetails') : (language === 'am' ? 'ዝርዝሩን ለማየት ይግቡ' : 'Log in for details')}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
