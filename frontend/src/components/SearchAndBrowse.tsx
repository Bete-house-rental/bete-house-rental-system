import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Heart,
  Hotel,
  LockKeyhole,
  MapPin,
  Maximize2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { HouseListing, PublicHousePreview, SearchFilters } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';
import { StatusBadge } from './StatusBadge';
import { searchHouseListings } from '../services/appData';

const EMPTY_FILTERS: SearchFilters = {
  query: '',
  subCity: 'all',
  furnished: 'all',
  guestHouse: 'all',
  minPrice: '',
  maxPrice: '',
  duration: 'all',
  status: 'available',
};

interface SearchAndBrowseProps {
  onSelectHouse: (house: HouseListing) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export const SearchAndBrowse: React.FC<SearchAndBrowseProps> = ({ onSelectHouse, onOpenAuth }) => {
  const {
    language,
    filters,
    setFilters,
    resetFilters,
    followedHouseIds,
    toggleFollowHouse,
    currentUser,
    publicPreviews,
  } = useApp();
  const [draftFilters, setDraftFilters] = useState<SearchFilters>(filters);
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Array<HouseListing | PublicHousePreview>>(publicPreviews);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState('');

  useEffect(() => setDraftFilters(filters), [filters]);

  useEffect(() => {
    if (!currentUser) setResults(publicPreviews);
  }, [currentUser?.id, publicPreviews]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError('');
      try {
        const rows = await searchHouseListings(filters, Boolean(currentUser));
        if (active) setResults(rows);
      } catch (error) {
        if (active) {
          setResults([]);
          setSearchError(error instanceof Error ? error.message : 'Could not load house listings.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [filters, currentUser?.id]);

  const activeFilterCount = useMemo(() => [
    filters.subCity !== 'all',
    filters.furnished !== 'all',
    filters.guestHouse !== 'all',
    Boolean(filters.minPrice),
    Boolean(filters.maxPrice),
    filters.duration !== 'all',
    filters.status !== 'all',
  ].filter(Boolean).length, [filters]);

  const applyFilters = (event?: FormEvent) => {
    event?.preventDefault();
    setFilters(draftFilters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    resetFilters();
  };

  const updateDraft = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setDraftFilters((previous) => ({ ...previous, [key]: value }));
  };

  const formatSubCity = (subCity: string) =>
    language === 'am' ? SUB_CITY_AM[subCity] || subCity : subCity;

  const previewResults = results as PublicHousePreview[];
  const fullResults = results as HouseListing[];

  return (
    <div className="pb-10">
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-white via-teal-50/70 to-slate-100">
        <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-teal-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-cyan-100/60 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-teal-800 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {language === 'am' ? 'ቤት ማግኘት ቀላል ሆኗል' : 'A simpler way to find your next home'}
            </div>
            <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              {language === 'am' ? 'ቤትዎን በቀላሉ ያግኙ።' : 'Find a place that feels like home.'}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              {language === 'am'
                ? 'BETE ተከራዮችን፣ የቤት ባለቤቶችን እና የተረጋገጡ ደላሎችን በአንድ ቀላል መድረክ ያገናኛል።'
                : 'BETE brings renters, property owners, and verified brokers together in one trusted place to discover and manage house rentals.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#house-previews" className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800">
                {language === 'am' ? 'ቤቶችን ይመልከቱ' : 'Explore houses'}
                <ArrowRight className="h-4 w-4" />
              </a>
              {!currentUser && (
                <button onClick={() => onOpenAuth('signup')} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50">
                  {language === 'am' ? 'መለያ ይፍጠሩ' : 'Create an account'}
                </button>
              )}
            </div>
          </div>

          <form onSubmit={applyFilters} className="mt-11 max-w-4xl rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={draftFilters.query}
                  onChange={(event) => updateDraft('query', event.target.value)}
                  placeholder={language === 'am' ? 'ንዑስ ከተማ ይፈልጉ...' : currentUser ? 'Search by sub-city, address or keyword...' : 'Search by sub-city...'}
                  className="w-full rounded-xl bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-teal-500"
                />
              </label>
              <button type="button" onClick={() => setShowFilters((open) => !open)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50">
                <SlidersHorizontal className="h-4 w-4" />
                {language === 'am' ? 'ማጣሪያ' : 'Filter'}
                {activeFilterCount > 0 && <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] text-white">{activeFilterCount}</span>}
              </button>
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800">
                <Search className="h-4 w-4" />
                {language === 'am' ? 'ፈልግ' : 'Search'}
              </button>
            </div>

            {showFilters && (
              <div className="mt-3 border-t border-slate-100 px-1 pt-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-xs font-semibold text-slate-600">
                    {t(language, 'filterSubCity')}
                    <select value={draftFilters.subCity} onChange={(e) => updateDraft('subCity', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                      <option value="all">{t(language, 'allSubCities')}</option>
                      {SUB_CITIES.map((city) => <option key={city} value={city}>{formatSubCity(city)}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    {t(language, 'filterFurnished')}
                    <select value={draftFilters.furnished} onChange={(e) => updateDraft('furnished', e.target.value as SearchFilters['furnished'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                      <option value="all">{t(language, 'allFurnished')}</option>
                      <option value="furnished">{t(language, 'furnishedOnly')}</option>
                      <option value="unfurnished">{t(language, 'unfurnishedOnly')}</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    {t(language, 'filterType')}
                    <select value={draftFilters.guestHouse} onChange={(e) => updateDraft('guestHouse', e.target.value as SearchFilters['guestHouse'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                      <option value="all">{t(language, 'allTypes')}</option>
                      <option value="guest_house">{t(language, 'guestHouseOnly')}</option>
                      <option value="residential">{t(language, 'residentialOnly')}</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    {t(language, 'filterMinPrice')}
                    <input type="number" min="0" value={draftFilters.minPrice} onChange={(e) => updateDraft('minPrice', e.target.value)} placeholder="15000" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-teal-500" />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    {t(language, 'filterMaxPrice')}
                    <input type="number" min="0" value={draftFilters.maxPrice} onChange={(e) => updateDraft('maxPrice', e.target.value)} placeholder="80000" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium outline-none focus:border-teal-500" />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    {t(language, 'filterDuration')}
                    <select value={draftFilters.duration} onChange={(e) => updateDraft('duration', e.target.value as SearchFilters['duration'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                      <option value="all">{t(language, 'durationAll')}</option>
                      <option value="flexible">{t(language, 'durationFlexible')}</option>
                      <option value="short">{t(language, 'durationShort')}</option>
                      <option value="6_months">{t(language, 'duration6Mo')}</option>
                      <option value="1_year_plus">{t(language, 'duration1Yr')}</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 sm:col-span-2 lg:col-span-1">
                    {t(language, 'filterStatus')}
                    <select value={draftFilters.status} onChange={(e) => updateDraft('status', e.target.value as SearchFilters['status'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                      <option value="all">{t(language, 'statusAll')}</option>
                      <option value="available">{t(language, 'statusAvailable')}</option>
                      <option value="reserved">{t(language, 'statusReserved')}</option>
                      <option value="rented">{t(language, 'statusRented')}</option>
                    </select>
                  </label>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button type="button" onClick={clearFilters} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">
                    <RotateCcw className="h-4 w-4" />
                    {t(language, 'clearFilters')}
                  </button>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setShowFilters(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                      {language === 'am' ? 'ዝጋ' : 'Close'}
                    </button>
                    <button type="button" onClick={() => applyFilters()} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800">
                      {language === 'am' ? 'ማጣሪያዎችን ተግብር' : 'Apply Filters'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>

          {activeFilterCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-bold">{language === 'am' ? 'የተመረጡ ማጣሪያዎች:' : 'Selected filters:'}</span>
              {filters.subCity !== 'all' && <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">{formatSubCity(filters.subCity)}</span>}
              {filters.furnished !== 'all' && <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">{filters.furnished}</span>}
              {filters.guestHouse !== 'all' && <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">{filters.guestHouse === 'guest_house' ? 'Guest house' : 'Residential'}</span>}
              {(filters.minPrice || filters.maxPrice) && <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">{filters.minPrice || '0'} – {filters.maxPrice || 'Any'} ETB</span>}
              {filters.duration !== 'all' && <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">{filters.duration.replace(/_/g, ' ')}</span>}
              {filters.status !== 'all' && <span className="rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">{filters.status}</span>}
              <button onClick={clearFilters} className="inline-flex items-center gap-1 font-bold text-teal-700 hover:text-teal-900"><X className="h-3 w-3" />Clear</button>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">{language === 'am' ? 'የቤት ዝርዝሮች' : 'Discover BETE'}</p>
            <h2 id="house-previews" className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {language === 'am' ? 'የሚገኙ ቤቶች' : 'Explore available homes'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {currentUser
                ? (language === 'am' ? 'የቤቶችን ሙሉ መረጃ ይመልከቱ።' : 'You are signed in. Open a listing to see all details.')
                : (language === 'am' ? 'የቅድመ እይታ መረጃ ብቻ ይታያል። ሙሉ መረጃ ለማየት ይግቡ።' : 'Browse limited previews. Sign in to unlock full listing details.')}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">
            {loading ? '…' : results.length} {language === 'am' ? 'ውጤቶች' : 'listings'}
          </div>
        </div>

        {searchError && <div role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{searchError}</div>}

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => <div key={item} className="h-72 animate-pulse rounded-2xl bg-slate-200" />)}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <h3 className="text-lg font-bold text-slate-800">{t(language, 'noResultsTitle')}</h3>
            <p className="mt-1 text-sm text-slate-500">{t(language, 'noResultsDesc')}</p>
            <button onClick={clearFilters} className="mt-4 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800">{t(language, 'clearFilters')}</button>
          </div>
        ) : !currentUser ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {previewResults.map((preview) => (
              <button key={preview.id} type="button" onClick={() => onOpenAuth('login')} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg">
                <div className="relative h-56 overflow-hidden bg-slate-100">
                  {preview.images[0] ? <img src={preview.images[0]} alt="House preview" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-teal-50 to-slate-200"><Hotel className="h-12 w-12 text-teal-700/50" /></div>}
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-teal-800 shadow-sm">{preview.status}</span>
                  <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm"><LockKeyhole className="h-4 w-4" /></span>
                  <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-2 shadow-sm">
                    <span className="text-base font-extrabold text-slate-900">{preview.priceMonthly.toLocaleString()} ETB</span>
                    <span className="ml-1 text-xs text-slate-500">/ month</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><MapPin className="h-4 w-4 text-teal-700" />{formatSubCity(preview.subCity)}</p>
                    <p className="mt-1 text-xs text-slate-500">{preview.isGuestHouse ? 'Guest house' : 'Residential house'} · {preview.furnished ? 'Furnished' : 'Unfurnished'}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-teal-700 group-hover:text-teal-900">Unlock <ArrowRight className="h-3.5 w-3.5" /></span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fullResults.map((house) => {
              const isFollowed = followedHouseIds.includes(house.id);
              return (
                <article key={house.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg">
                  <button type="button" onClick={() => onSelectHouse(house)} className="relative block h-56 w-full overflow-hidden bg-slate-100 text-left">
                    {house.images[0] ? <img src={house.images[0]} alt={house.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-teal-50 to-slate-200"><Hotel className="h-12 w-12 text-teal-700/50" /></div>}
                    <span className="absolute left-3 top-3"><StatusBadge status={house.status} /></span>
                    <span className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-2 text-base font-extrabold text-slate-900 shadow-sm">{house.priceMonthly.toLocaleString()} ETB <span className="text-xs font-medium text-slate-500">/ month</span></span>
                  </button>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-teal-700"><MapPin className="h-3.5 w-3.5 shrink-0" />{house.neighborhood}, {formatSubCity(house.subCity)}</p>
                      <button type="button" onClick={() => void toggleFollowHouse(house.id)} aria-label={isFollowed ? 'Unsave house' : 'Save house'} className={`rounded-full p-2 transition ${isFollowed ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500 hover:text-rose-600'}`}><Heart className={`h-4 w-4 ${isFollowed ? 'fill-current' : ''}`} /></button>
                    </div>
                    <h3 className="mt-2 line-clamp-1 text-base font-extrabold text-slate-900">{language === 'am' && house.titleAm ? house.titleAm : house.title}</h3>
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-y border-slate-100 py-3 text-xs font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1"><BedDouble className="h-4 w-4 text-slate-400" />{house.bedrooms}</span>
                      <span className="inline-flex items-center gap-1"><Bath className="h-4 w-4 text-slate-400" />{house.bathrooms}</span>
                      <span className="inline-flex items-center gap-1"><Maximize2 className="h-3.5 w-3.5 text-slate-400" />{house.areaSqm} m²</span>
                      <span className="inline-flex items-center gap-1"><Hotel className="h-3.5 w-3.5 text-slate-400" />{house.isGuestHouse ? 'Guest house' : 'Residential'}</span>
                    </div>
                    <button type="button" onClick={() => onSelectHouse(house)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 transition hover:bg-teal-700 hover:text-white">
                      {t(language, 'viewDetails')} <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">{language === 'am' ? 'እንዴት ይሰራል?' : 'Simple by design'}</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">{language === 'am' ? 'BETE እንዴት ይረዳዎታል' : 'How BETE works'}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{language === 'am' ? 'በጥቂት ደረጃዎች ቤት ያግኙ።' : 'A clear path from browsing to finding your next home.'}</p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              { number: '01', title: language === 'am' ? 'ቤቶችን ይፈልጉ' : 'Explore previews', description: language === 'am' ? 'በአካባቢ እና በዋጋ ይፈልጉ።' : 'Browse house photos, sub-cities, and monthly rent.' },
              { number: '02', title: language === 'am' ? 'መለያ ይፍጠሩ' : 'Create your account', description: language === 'am' ? 'ሙሉ የቤት መረጃዎችን ለማየት ይግቡ።' : 'Sign in to unlock full listing details and trusted contacts.' },
              { number: '03', title: language === 'am' ? 'ቀጣዩን ደረጃ ይውሰዱ' : 'Connect with confidence', description: language === 'am' ? 'ጥያቄ ይላኩ እና ከባለቤቶች ወይም ደላሎች ጋር ይገናኙ።' : 'Send rental requests and communicate through BETE.' },
            ].map((step) => (
              <div key={step.number} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
                <span className="text-xs font-extrabold tracking-widest text-teal-700">{step.number}</span>
                <h3 className="mt-3 text-base font-extrabold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
          {!currentUser && <div className="mt-8 text-center"><button onClick={() => onOpenAuth('signup')} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white hover:bg-teal-800">{language === 'am' ? 'አሁን ይጀምሩ' : 'Get started with BETE'} <ArrowRight className="h-4 w-4" /></button></div>}
        </div>
      </section>
    </div>
  );
};
