import React, { useState } from 'react';
import { X } from 'lucide-react';
import { HouseListing, StayDuration } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM } from '../i18n/translations';

interface EditHouseModalProps {
  house: HouseListing;
  onClose: () => void;
}

export const EditHouseModal: React.FC<EditHouseModalProps> = ({ house, onClose }) => {
  const { language, updateHouse } = useApp();
  const [title, setTitle] = useState(house.title);
  const [titleAm, setTitleAm] = useState(house.titleAm || '');
  const [description, setDescription] = useState(house.description);
  const [descriptionAm, setDescriptionAm] = useState(house.descriptionAm || '');
  const [address, setAddress] = useState(house.address);
  const [subCity, setSubCity] = useState(house.subCity);
  const [neighborhood, setNeighborhood] = useState(house.neighborhood);
  const [priceMonthly, setPriceMonthly] = useState(String(house.priceMonthly));
  const [bedrooms, setBedrooms] = useState(String(house.bedrooms));
  const [bathrooms, setBathrooms] = useState(String(house.bathrooms));
  const [areaSqm, setAreaSqm] = useState(String(house.areaSqm));
  const [furnished, setFurnished] = useState(house.furnished);
  const [isGuestHouse, setIsGuestHouse] = useState(house.isGuestHouse);
  const [stayDurationNote, setStayDurationNote] = useState<StayDuration>(house.stayDurationNote);
  const [googleMapsUrl, setGoogleMapsUrl] = useState(house.googleMapsUrl);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const result = await updateHouse(house.id, {
      title: title.trim(),
      titleAm: titleAm.trim() || title.trim(),
      description: description.trim(),
      descriptionAm: descriptionAm.trim() || description.trim(),
      address: address.trim(),
      subCity,
      neighborhood: neighborhood.trim(),
      priceMonthly: Number(priceMonthly),
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      areaSqm: Number(areaSqm),
      furnished,
      isGuestHouse,
      stayDurationNote,
      googleMapsUrl: googleMapsUrl.trim(),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error || 'The listing could not be updated.');
      return;
    }
    onClose();
  };

  const fieldClass = 'mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal focus:border-teal-500 focus:outline-none';

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Edit property listing</h2>
            <p className="mt-1 text-xs text-slate-500">Update the details renters see when browsing your property.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-6">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</p>}
          <label className="block text-xs font-semibold text-slate-700">Listing title<input required value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass} /></label>
          <label className="block text-xs font-semibold text-slate-700">Amharic title<input value={titleAm} onChange={(event) => setTitleAm(event.target.value)} className={fieldClass} /></label>
          <label className="block text-xs font-semibold text-slate-700">Description<textarea required rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className={fieldClass} /></label>
          <label className="block text-xs font-semibold text-slate-700">Amharic description<textarea rows={3} value={descriptionAm} onChange={(event) => setDescriptionAm(event.target.value)} className={fieldClass} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">Sub-city<select value={subCity} onChange={(event) => setSubCity(event.target.value)} className={fieldClass}>{SUB_CITIES.map((item) => <option key={item} value={item}>{language === 'am' ? SUB_CITY_AM[item] || item : item}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">Neighborhood<input required value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} className={fieldClass} /></label>
          </div>
          <label className="block text-xs font-semibold text-slate-700">Full address<input required value={address} onChange={(event) => setAddress(event.target.value)} className={fieldClass} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">Monthly rent (ETB)<input required type="number" min="500" max="10000000" step="1" required value={priceMonthly} onChange={(event) => setPriceMonthly(event.target.value)} className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Area (m²)<input required type="number" min="10" max="5000" step="1" required value={areaSqm} onChange={(event) => setAreaSqm(event.target.value)} className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Bedrooms<input required type="number" min="0" max="20" step="1" required value={bedrooms} onChange={(event) => setBedrooms(event.target.value)} className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Bathrooms<input required type="number" min="1" max="15" step="1" required value={bathrooms} onChange={(event) => setBathrooms(event.target.value)} className={fieldClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Minimum stay<select value={stayDurationNote} onChange={(event) => setStayDurationNote(event.target.value as StayDuration)} className={fieldClass}><option value="flexible">Flexible</option><option value="short">Short stay</option><option value="6_months">6 months</option><option value="1_year_plus">1 year or more</option></select></label>
            <label className="text-xs font-semibold text-slate-700">Google Maps link<input type="url" value={googleMapsUrl} onChange={(event) => setGoogleMapsUrl(event.target.value)} className={fieldClass} /></label>
          </div>
          <div className="flex flex-wrap gap-5 rounded-xl bg-slate-50 p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={furnished} onChange={(event) => setFurnished(event.target.checked)} className="h-4 w-4 accent-teal-600" /> Furnished</label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={isGuestHouse} onChange={(event) => setIsGuestHouse(event.target.checked)} className="h-4 w-4 accent-teal-600" /> Guest house</label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">{saving ? 'Saving…' : 'Save listing'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};
