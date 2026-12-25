import React from 'react';
import { Heart, Home, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HouseListing } from '../types';
import { StatusBadge } from './StatusBadge';

interface FollowedHousesPageProps {
  onSelectHouse: (house: HouseListing) => void;
  onBrowse: () => void;
}

export const FollowedHousesPage: React.FC<FollowedHousesPageProps> = ({ onSelectHouse, onBrowse }) => {
  const { currentUser, houses, followedHouseIds, followedHouseHistory, toggleFollowHouse, dismissFollowedHouseHistory } = useApp();
  if (!currentUser) return null;
  const followed = houses.filter((house) => followedHouseIds.includes(house.id));
  const run = async (action: () => Promise<{ok:boolean;error?:string}>) => {
    const result = await action();
    if (!result.ok) window.alert(result.error || 'The change could not be saved.');
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <header className="rounded-3xl bg-gradient-to-br from-sky-950 via-teal-900 to-emerald-900 p-7 text-white">
        <div className="flex items-center gap-2 text-sm font-bold text-teal-100"><Heart className="h-5 w-5" /> YOUR SHORTLIST</div>
        <h1 className="mt-3 text-3xl font-extrabold">Followed Houses</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/75">Compare saved properties, track current availability and rent, and see when an owner removes a listing.</p>
      </header>

      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">Current listings ({followed.length})</h2>
          <button onClick={onBrowse} className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700">Browse houses</button>
        </div>
        {followed.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center">
            <Home className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No followed houses yet</p>
            <p className="mt-1 text-xs text-slate-500">Use the heart on a property to add it to your shortlist.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {followed.map((house) => (
              <article key={house.id} className="overflow-hidden rounded-2xl border border-slate-200">
                <button onClick={() => onSelectHouse(house)} className="block w-full text-left">
                  <img src={house.images[0]} alt={house.title} className="h-40 w-full object-cover" />
                  <div className="space-y-2 p-4">
                    <h3 className="font-bold text-slate-900">{house.title}</h3>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-teal-700">{house.priceMonthly.toLocaleString()} ETB/month</span>
                      <StatusBadge status={house.status} />
                    </div>
                    <p className="text-[11px] text-slate-500">{house.neighborhood}, {house.subCity}</p>
                    <p className="text-[11px] text-slate-500">Updated {new Date(house.updatedAt).toLocaleString()}</p>
                  </div>
                </button>
                <div className="border-t border-slate-100 p-3">
                  <button onClick={() => void run(() => toggleFollowHouse(house.id))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-rose-200 hover:text-rose-700">Unfollow</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {followedHouseHistory.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-extrabold text-slate-900">Removed listings ({followedHouseHistory.length})</h2>
          <div className="space-y-2">
            {followedHouseHistory.map((item) => (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-700">Listing removed by owner · {item.neighborhood || item.subCity || 'Addis Ababa'} · {item.priceMonthly.toLocaleString()} ETB/month</p>
                  <p className="mt-1 text-[11px] text-slate-500">Removed {new Date(item.removedAt).toLocaleString()}</p>
                </div>
                <button onClick={() => void run(() => dismissFollowedHouseHistory(item.id))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
