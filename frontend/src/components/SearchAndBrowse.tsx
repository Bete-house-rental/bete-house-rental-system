import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, Bath, BedDouble, CheckCircle2, Heart, Hotel, LockKeyhole, MapPin,
  Maximize2, Search, SlidersHorizontal, Sparkles, X, ShieldCheck, MessageCircle,
} from 'lucide-react';
import { HouseListing, PublicHousePreview, SearchFilters } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';
import { StatusBadge } from './StatusBadge';
import { searchHouseListings } from '../services/appData';

const EMPTY_FILTERS: SearchFilters = {
  query: '', subCity: 'all', neighborhood: '', furnished: 'all', guestHouse: 'all',
  minPrice: '', maxPrice: '', minBedrooms: '', maxBedrooms: '', minBathrooms: '', maxBathrooms: '', minArea: '', maxArea: '', duration: 'all', status: 'all', sortBy: 'recent',
};

interface SearchAndBrowseProps {
  onSelectHouse: (house: HouseListing | PublicHousePreview) => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

const demoSteps = [
  { number: '01', title: 'Discover homes', text: 'Search by neighborhood and explore real listing previews.', icon: Search },
  { number: '02', title: 'See the full picture', text: 'Open listing details; owner contact information stays private until you sign in.', icon: LockKeyhole },
  { number: '03', title: 'Connect directly', text: 'Send a rental request and keep your conversations in BETE.', icon: MessageCircle },
];

export const SearchAndBrowse: React.FC<SearchAndBrowseProps> = ({ onSelectHouse, onOpenAuth }) => {
  const {
    language, filters, setFilters, resetFilters, followedHouseIds, toggleFollowHouse,
    currentUser, publicPreviews,
  } = useApp();
  const [draftFilters, setDraftFilters] = useState<SearchFilters>(filters);
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Array<HouseListing | PublicHousePreview>>(publicPreviews);
  const [loading, setLoading] = useState(true);
  const [searchError, setSearchError] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Keep the visible page valid when a new search returns fewer results.
  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(results.length / pageSize));
    if (page > lastPage) setPage(lastPage);
  }, [results.length, page, pageSize]);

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
    }, filters.query.trim() ? 350 : 120);
    return () => { active = false; window.clearTimeout(timer); };
  }, [filters, currentUser?.id]);

  const activeFilterCount = useMemo(() => [
    filters.subCity !== 'all', Boolean(filters.neighborhood), filters.furnished !== 'all', filters.guestHouse !== 'all',
    Boolean(filters.minPrice), Boolean(filters.maxPrice), Boolean(filters.minBedrooms), Boolean(filters.maxBedrooms),
    Boolean(filters.minBathrooms), Boolean(filters.maxBathrooms), Boolean(filters.minArea), Boolean(filters.maxArea),
    filters.duration !== 'all', filters.status !== 'all',
  ].filter(Boolean).length, [filters]);

  const applyFilters = (event?: FormEvent) => {
    event?.preventDefault();
    setFilters(draftFilters);
    setPage(1);
    setShowFilters(false);
  };
  const clearFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setPage(1);
    resetFilters();
    setShowFilters(false);
  };
  const updateDraft = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) =>
    setDraftFilters((previous) => ({ ...previous, [key]: value }));
  const formatSubCity = (subCity: string) => language === 'am' ? SUB_CITY_AM[subCity] || subCity : subCity;
  const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
  const pageResults = results.slice((page - 1) * pageSize, page * pageSize);
  const previewResults = pageResults as PublicHousePreview[];
  const fullResults = pageResults as HouseListing[];

  const quickAreas = ['Bole', 'Kirkos', 'Yeka', 'Arada', 'Lideta'];
  const filterSummary = [
    filters.subCity !== 'all' ? formatSubCity(filters.subCity) : '',
    filters.furnished !== 'all' ? filters.furnished : '',
    filters.guestHouse !== 'all' ? (filters.guestHouse === 'guest_house' ? 'Guest house' : 'Residential') : '',
    filters.minPrice || filters.maxPrice ? (filters.minPrice || '0') + '–' + (filters.maxPrice || 'Any') + ' ETB' : '',
    filters.neighborhood,
    filters.duration !== 'all' ? filters.duration.replace(/_/g, ' ') : '',
    filters.status !== 'all' ? filters.status : '',
    filters.sortBy !== 'recent' ? filters.sortBy.replace(/_/g, ' ') : '',
  ].filter(Boolean);

  return (
    <div className="bete-homepage pb-0">
      <section className="bete-home-hero relative overflow-hidden bg-[#f4f8f6]">
        <div className="absolute -left-32 -top-24 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.02fr_.98fr] lg:gap-14 lg:py-20">
          <div className="relative z-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3.5 py-2 text-xs font-bold text-teal-800 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" /> A better way to rent in Addis Ababa
            </div>
            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl lg:text-[3.65rem]">
              Find a place to call <span className="text-teal-700">home.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              BETE brings renters, property owners, and verified brokers into one organized rental space.
              Discover homes, compare the essentials, and take the next step with more confidence.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#house-previews" className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:-translate-y-0.5 hover:bg-teal-800">
                Explore homes <ArrowRight className="h-4 w-4" />
              </a>
              {!currentUser && <button onClick={() => onOpenAuth('signup')} className="rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-800 transition hover:border-teal-400 hover:text-teal-800">Join BETE</button>}
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-teal-700" /> Verified broker profiles</span>
              <span className="inline-flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-teal-700" /> Protected listing details</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[620px]">
            <div className="absolute -right-4 -top-5 h-28 w-28 rounded-full border-[18px] border-teal-100/70" />
            <div className="relative grid grid-cols-[1.15fr_.85fr] gap-3">
              <div className="overflow-hidden rounded-[2rem] rounded-tr-[5rem] shadow-2xl shadow-slate-900/15">
                <img src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9" alt="Modern welcoming home exterior" className="h-[330px] w-full object-cover sm:h-[420px]" onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85'; }} />
              </div>
              <div className="mt-12 flex flex-col gap-3">
                <div className="overflow-hidden rounded-[1.6rem] shadow-xl">
                  <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=700&q=85" alt="Bright modern living room" className="h-48 w-full object-cover sm:h-56" />
                </div>
                <div className="rounded-2xl border border-white bg-white p-4 shadow-lg">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-teal-700">BETE promise</p>
                  <p className="mt-1 text-sm font-extrabold leading-5 text-slate-900">Find. Connect. Feel at home.</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">A clearer rental journey, all in one place.</p>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 left-3 rounded-2xl border border-white bg-white/95 px-4 py-3 shadow-xl backdrop-blur">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800"><CheckCircle2 className="h-4 w-4 text-teal-700" /> A more organized rental journey</div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-20 mx-auto -mt-1 max-w-7xl px-4 sm:px-6">
        <form onSubmit={applyFilters} className="relative rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10 sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-700" />
              <input
                value={draftFilters.query}
                onChange={(event) => updateDraft('query', event.target.value)}
                placeholder={currentUser ? 'Search neighborhood, address or keyword' : 'Search a sub-city in Addis Ababa'}
                className="w-full rounded-xl bg-slate-50 py-4 pl-12 pr-4 text-sm text-slate-900 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-teal-500"
              />
            </label>
            <button type="button" onClick={() => setShowFilters((open) => !open)} aria-expanded={showFilters} className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-bold transition ${showFilters ? 'border-teal-300 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-700 hover:border-teal-300 hover:bg-teal-50'}`}>
              <SlidersHorizontal className="h-4 w-4" /> Filters
              {activeFilterCount > 0 && <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] text-white">{activeFilterCount}</span>}
            </button>
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 py-3 text-sm font-bold text-white transition hover:bg-teal-800">
              Search <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {!currentUser && <p className="mt-2 pl-1 text-[11px] text-slate-500">Guest search shows safe listing previews only. Sign in to explore full details.</p>}
          {showFilters && (
            <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-40 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/15 sm:p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div><h3 className="text-base font-extrabold text-slate-900">Refine your search</h3><p className="mt-1 text-xs text-slate-500">Choose only what matters. You can change these anytime.</p></div>
                <button type="button" onClick={() => setShowFilters(false)} aria-label="Close filters" className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <label className="text-xs font-semibold text-slate-600">Sub-city
                  <select value={draftFilters.subCity} onChange={(e) => updateDraft('subCity', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                    <option value="all">Any sub-city</option>{SUB_CITIES.map((city) => <option key={city} value={city}>{formatSubCity(city)}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">Neighborhood
                  <input value={draftFilters.neighborhood} onChange={(e) => updateDraft('neighborhood', e.target.value)} placeholder="e.g. Atlas" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Furnishing
                  <select value={draftFilters.furnished} onChange={(e) => updateDraft('furnished', e.target.value as SearchFilters['furnished'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                    <option value="all">Any</option><option value="furnished">Furnished</option><option value="unfurnished">Unfurnished</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">Property type
                  <select value={draftFilters.guestHouse} onChange={(e) => updateDraft('guestHouse', e.target.value as SearchFilters['guestHouse'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                    <option value="all">All types</option><option value="guest_house">Guest house</option><option value="residential">Residential</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">Minimum monthly rent (ETB)
                  <input type="number" min="0" value={draftFilters.minPrice} onChange={(e) => updateDraft('minPrice', e.target.value)} placeholder="No minimum" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Maximum monthly rent (ETB)
                  <input type="number" min="0" value={draftFilters.maxPrice} onChange={(e) => updateDraft('maxPrice', e.target.value)} placeholder="No maximum" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-teal-500" />
                </label>
                <label className="text-xs font-semibold text-slate-600">Minimum bedrooms<input type="number" min="0" max="20" value={draftFilters.minBedrooms} onChange={(e) => updateDraft('minBedrooms', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600">Maximum bedrooms<input type="number" min="0" max="20" value={draftFilters.maxBedrooms} onChange={(e) => updateDraft('maxBedrooms', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600">Minimum bathrooms<input type="number" min="1" max="15" value={draftFilters.minBathrooms} onChange={(e) => updateDraft('minBathrooms', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600">Maximum bathrooms<input type="number" min="1" max="15" value={draftFilters.maxBathrooms} onChange={(e) => updateDraft('maxBathrooms', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600">Minimum area (m²)<input type="number" min="10" max="5000" value={draftFilters.minArea} onChange={(e) => updateDraft('minArea', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600">Maximum area (m²)<input type="number" min="10" max="5000" value={draftFilters.maxArea} onChange={(e) => updateDraft('maxArea', e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600">Sort by<select value={draftFilters.sortBy} onChange={(e) => updateDraft('sortBy', e.target.value as SearchFilters['sortBy'])} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="recent">Recently updated</option><option value="price_low">Price: low to high</option><option value="price_high">Price: high to low</option></select></label>
                <label className="text-xs font-semibold text-slate-600">Rental duration
                  <select value={draftFilters.duration} onChange={(e) => updateDraft('duration', e.target.value as SearchFilters['duration'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                    <option value="all">Any duration</option><option value="flexible">Flexible</option><option value="short">Short stay</option><option value="6_months">6 months</option><option value="1_year_plus">1 year or more</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">Listing status
                  <select value={draftFilters.status} onChange={(e) => updateDraft('status', e.target.value as SearchFilters['status'])} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 outline-none focus:border-teal-500">
                    <option value="all">Available and reserved</option><option value="available">Available</option><option value="reserved">Reserved</option>
                  </select>
                </label>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button type="button" onClick={clearFilters} className="text-sm font-semibold text-slate-500 hover:text-slate-900">Clear all</button>
                <div className="flex gap-2"><button type="button" onClick={() => setShowFilters(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button type="button" onClick={() => applyFilters()} className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800">Show results</button></div>
              </div>
            </div>
          )}
        </form>
        <div className="flex flex-wrap items-center gap-2 py-4 text-xs">
          <span className="mr-1 font-bold text-slate-500">Popular areas</span>
          {quickAreas.map((area) => <button key={area} type="button" onClick={() => { const next = { ...filters, query: area, subCity: 'all' }; setDraftFilters(next); setFilters(next); setPage(1); }} className={`rounded-full border px-3 py-1.5 font-semibold transition ${filters.query.toLowerCase() === area.toLowerCase() ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800'}`}>{area}</button>)}
          {filterSummary.length > 0 && <span className="ml-auto text-slate-500">{filterSummary.join(' · ')}</span>}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">The BETE collection</p>
            <h2 id="house-previews" className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Homes worth exploring</h2>
            <p className="mt-1 text-sm text-slate-500">{currentUser ? 'Open a listing to see its complete details.' : 'Explore photo previews and key rental information. Sign in to unlock full details.'}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600">{loading ? '…' : results.length} matching listings</div>
        </div>
        {searchError && <div role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{searchError}</div>}
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((item) => <div key={item} className="h-72 animate-pulse rounded-2xl bg-slate-200" />)}</div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><h3 className="text-lg font-bold text-slate-800">{t(language, 'noResultsTitle')}</h3><p className="mt-1 text-sm text-slate-500">{t(language, 'noResultsDesc')}</p><button onClick={clearFilters} className="mt-4 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white">{t(language, 'clearFilters')}</button></div>
        ) : !currentUser ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {previewResults.map((preview) => <button key={preview.id} type="button" onClick={() => onSelectHouse(preview)} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg">
              <div className="relative h-56 overflow-hidden bg-slate-100">
                {preview.images[0] ? <img src={preview.images[0]} alt="House preview" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-teal-50 to-slate-200"><Hotel className="h-12 w-12 text-teal-700/50" /></div>}
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-teal-800 shadow-sm">{preview.status}</span><span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm"><LockKeyhole className="h-4 w-4" /></span>
                <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-2 shadow-sm"><span className="text-base font-extrabold text-slate-900">{preview.priceMonthly.toLocaleString()} ETB</span><span className="ml-1 text-xs text-slate-500">/ month</span></div>
              </div>
              <div className="flex items-center justify-between gap-3 p-4"><div><p className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><MapPin className="h-4 w-4 text-teal-700" />{formatSubCity(preview.subCity)}</p><p className="mt-1 text-xs text-slate-500">{preview.isGuestHouse ? 'Guest house' : 'Residential house'} · {preview.furnished ? 'Furnished' : 'Unfurnished'}</p></div><span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-teal-700">View details <ArrowRight className="h-3.5 w-3.5" /></span></div>
            </button>)}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fullResults.map((house) => {
              const isFollowed = followedHouseIds.includes(house.id);
              return <article key={house.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg">
                <button type="button" onClick={() => onSelectHouse(house)} className="relative block h-56 w-full overflow-hidden bg-slate-100 text-left">
                  {house.images[0] ? <img src={house.images[0]} alt={house.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center bg-gradient-to-br from-teal-50 to-slate-200"><Hotel className="h-12 w-12 text-teal-700/50" /></div>}
                  <span className="absolute left-3 top-3"><StatusBadge status={house.status} /></span><span className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-2 text-base font-extrabold text-slate-900 shadow-sm">{house.priceMonthly.toLocaleString()} ETB <span className="text-xs font-medium text-slate-500">/ month</span></span>
                </button>
                <div className="p-4"><div className="flex items-center justify-between gap-3"><p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-teal-700"><MapPin className="h-3.5 w-3.5 shrink-0" />{house.neighborhood}, {formatSubCity(house.subCity)}</p><button type="button" onClick={() => void toggleFollowHouse(house.id)} aria-label={isFollowed ? 'Unsave house' : 'Save house'} className={`rounded-full p-2 transition ${isFollowed ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500 hover:text-rose-600'}`}><Heart className={`h-4 w-4 ${isFollowed ? 'fill-current' : ''}`} /></button></div>
                  <h3 className="mt-2 line-clamp-1 text-base font-extrabold text-slate-900">{language === 'am' && house.titleAm ? house.titleAm : house.title}</h3>
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-y border-slate-100 py-3 text-xs font-medium text-slate-600"><span className="inline-flex items-center gap-1"><BedDouble className="h-4 w-4 text-slate-400" />{house.bedrooms}</span><span className="inline-flex items-center gap-1"><Bath className="h-4 w-4 text-slate-400" />{house.bathrooms}</span><span className="inline-flex items-center gap-1"><Maximize2 className="h-3.5 w-3.5 text-slate-400" />{house.areaSqm} m²</span><span className="inline-flex items-center gap-1"><Hotel className="h-3.5 w-3.5 text-slate-400" />{house.isGuestHouse ? 'Guest house' : 'Residential'}</span></div>
                  <button type="button" onClick={() => onSelectHouse(house)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 transition hover:bg-teal-700 hover:text-white">{t(language, 'viewDetails')} <ArrowRight className="h-3.5 w-3.5" /></button>
                </div>
              </article>;
            })}
          </div>
        )}
        {!loading && results.length > 0 && <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <p className="text-sm text-slate-500">Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, results.length)} of {results.length} listings</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40">Previous</button>
            <span className="px-2 text-sm font-semibold text-slate-600">Page {page} of {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40">Next</button>
          </div>
        </div>}
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[.9fr_1.1fr]">
            <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Built around your rental journey</p><h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">More than listings.<br /><span className="text-teal-700">A better way to rent.</span></h2><p className="mt-4 max-w-lg text-sm leading-7 text-slate-600">BETE is designed to make the rental process clearer for everyone. Renters can discover options, owners can publish their properties, and verified brokers can manage listings and connect with clients.</p>
              <div className="mt-6 space-y-3">{['Browse property previews before creating an account', 'Unlock complete listing details as a member', 'Save homes, send rental requests, and message in one place'].map((line) => <p key={line} className="flex items-start gap-2 text-sm font-medium text-slate-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />{line}</p>)}</div>
              {!currentUser && <button onClick={() => onOpenAuth('signup')} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white hover:bg-teal-800">Create your free account <ArrowRight className="h-4 w-4" /></button>}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="overflow-hidden rounded-3xl"><img src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=85" alt="Sunlit modern living space" className="h-56 w-full object-cover sm:h-72" /></div>
              <div className="mt-9 overflow-hidden rounded-3xl"><img src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85" alt="Contemporary house interior" className="h-56 w-full object-cover sm:h-72" /></div>
              <div className="bete-home-promise col-span-2 rounded-3xl bg-[#eaf4f0] p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-widest text-teal-800">A simple experience</p><p className="mt-2 text-lg font-extrabold text-slate-900">From the first search to the next conversation.</p><p className="mt-1 text-sm leading-6 text-slate-600">Everything you need to move forward, thoughtfully organized.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">See the journey</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">How BETE works</h2><p className="mt-3 text-sm leading-7 text-slate-600">A quick walkthrough of what happens when you use BETE.</p></div>
        <div className="mt-9 grid gap-5 md:grid-cols-3">
          {demoSteps.map((step) => { const Icon = step.icon; return <article key={step.number} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-extrabold tracking-widest text-teal-700">{step.number}</span><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="h-5 w-5" /></span></div><h3 className="mt-5 text-lg font-extrabold text-slate-900">{step.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p></article>; })}
        </div>
      </section>

      {!currentUser && <section className="bg-teal-800"><div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-4 py-12 text-center sm:px-6 md:flex-row md:text-left"><div><p className="text-xs font-bold uppercase tracking-widest text-teal-200">Your next place starts here</p><h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">Ready to find your next home?</h2><p className="mt-2 text-sm text-teal-100">Join BETE and explore the full rental experience.</p></div><div className="flex flex-wrap justify-center gap-3"><button onClick={() => onOpenAuth('signup')} className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-900 transition hover:bg-teal-50">Create account</button><button onClick={() => onOpenAuth('login')} className="rounded-xl border border-teal-400 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700">Log in</button></div></div></section>}
    </div>
  );
};
