import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM } from '../i18n/translations';

interface ProfileSettingsModalProps {
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({ onClose }) => {
  const { language, currentUser, updateProfile } = useApp();
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [agencyName, setAgencyName] = useState(currentUser?.agencyName || '');
  const [phonePrivate, setPhonePrivate] = useState(Boolean(currentUser?.phonePrivate));
  const [preferredSubCity, setPreferredSubCity] = useState(currentUser?.preferredSubCity || 'Bole');
  const [budgetMax, setBudgetMax] = useState(String(currentUser?.budgetMax || 45000));
  const [preferredFurnished, setPreferredFurnished] = useState(currentUser?.preferredFurnished || 'any');
  const [preferredDuration, setPreferredDuration] = useState(currentUser?.preferredDuration || 'flexible');
  const [householdSize, setHouseholdSize] = useState(currentUser?.householdSize || '2 Adults');
  const [ownerSubCity, setOwnerSubCity] = useState(currentUser?.ownerSubCity || 'Bole');
  const [ownerRentEstimate, setOwnerRentEstimate] = useState(String(currentUser?.ownerRentEstimate || 35000));
  const [specialization, setSpecialization] = useState(currentUser?.specialization || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [allowDirectText, setAllowDirectText] = useState(currentUser?.allowDirectText ?? true);
  const [operatingSubCities, setOperatingSubCities] = useState(currentUser?.operatingSubCities || []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!currentUser) return null;

  const toggleSubCity = (subCity: string) => {
    setOperatingSubCities((previous) =>
      previous.includes(subCity)
        ? previous.filter((item) => item !== subCity)
        : [...previous, subCity]
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!name.trim() || !phone.trim()) { setError('Full name and phone number are required.'); return; }
    if (phone.trim().replace(/[^0-9+]/g, '').length < 7) { setError('Enter a valid phone number.'); return; }
    setSaving(true);
    const result = await updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      agencyName: agencyName.trim(),
      phonePrivate,
      ...(currentUser.role === 'client'
        ? {
            preferredSubCity,
            budgetMax: Number(budgetMax),
            preferredFurnished,
            preferredDuration,
            householdSize,
          }
        : {}),
      ...(currentUser.role === 'owner'
        ? { ownerSubCity, ownerRentEstimate: Number(ownerRentEstimate) }
        : {}),
      ...(currentUser.role === 'broker'
        ? { specialization, bio, allowDirectText, operatingSubCities }
        : {}),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error || 'Your profile could not be updated.');
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Edit profile</h2>
            <p className="mt-1 text-xs text-slate-500">Update your Bete account information.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-6">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Full name
              <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Phone number
              <input required value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
            </label>
          </div>

          <label className="block text-xs font-semibold text-slate-700">
            Agency name
            <input value={agencyName} onChange={(event) => setAgencyName(event.target.value)} placeholder="Your agency or company (optional)" className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">Email address
              <input value={currentUser.email} readOnly disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-500" />
            </label>
            <label className="text-xs font-semibold text-slate-700">Account role
              <input value={currentUser.role} readOnly disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal capitalize text-slate-500" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={phonePrivate} onChange={(event) => setPhonePrivate(event.target.checked)} className="h-4 w-4 accent-teal-600" />
            Keep my phone number private from public profile viewers
          </label>

          {currentUser.role === 'client' && (
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold text-slate-800">Rental preferences</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-700">
                  Preferred sub-city
                  <select value={preferredSubCity} onChange={(event) => setPreferredSubCity(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal">
                    {SUB_CITIES.map((item) => <option key={item} value={item}>{language === 'am' ? SUB_CITY_AM[item] || item : item}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Maximum monthly budget (ETB)
                  <input type="number" min="1" value={budgetMax} onChange={(event) => setBudgetMax(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Furnishing
                  <select value={preferredFurnished} onChange={(event) => setPreferredFurnished(event.target.value as 'any' | 'furnished' | 'unfurnished')} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal">
                    <option value="any">Any</option><option value="furnished">Furnished</option><option value="unfurnished">Unfurnished</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Preferred duration
                  <select value={preferredDuration} onChange={(event) => setPreferredDuration(event.target.value as typeof preferredDuration)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal">
                    <option value="flexible">Flexible</option><option value="short">Short stay</option><option value="6_months">6 months</option><option value="1_year_plus">1 year or more</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-700">
                Household size
                <input value={householdSize} onChange={(event) => setHouseholdSize(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
              </label>
            </div>
          )}

          {currentUser.role === 'owner' && (
            <div className="grid gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Property sub-city
                <select value={ownerSubCity} onChange={(event) => setOwnerSubCity(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal">
                  {SUB_CITIES.map((item) => <option key={item} value={item}>{language === 'am' ? SUB_CITY_AM[item] || item : item}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Estimated monthly rent (ETB)
                <input type="number" min="1" value={ownerRentEstimate} onChange={(event) => setOwnerRentEstimate(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
              </label>
            </div>
          )}

          {currentUser.role === 'broker' && (
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold text-slate-800">Broker profile</h3>
              <label className="block text-xs font-semibold text-slate-700">
                Specialization
                <input value={specialization} onChange={(event) => setSpecialization(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Bio
                <textarea value={bio} onChange={(event) => setBio(event.target.value)} rows={3} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal" />
              </label>
              <div className="flex flex-wrap gap-2">
                {SUB_CITIES.map((item) => (
                  <button key={item} type="button" onClick={() => toggleSubCity(item)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${operatingSubCities.includes(item) ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>
                    {language === 'am' ? SUB_CITY_AM[item] || item : item}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={allowDirectText} onChange={(event) => setAllowDirectText(event.target.checked)} className="h-4 w-4 accent-teal-600" />
                Allow direct messages
              </label>
              <p className="text-[11px] text-amber-700">Your licence number and verification status are managed by the Bete team.</p>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
