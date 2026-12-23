import React, { useState } from 'react';
import {
  AlertCircle,
  ImagePlus,
  MapPin,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { StayDuration } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';

interface PostHouseModalProps {
  onClose: () => void;
  onOpenMatcher: () => void;
}

const SUB_CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Bole: { lat: 8.9974, lng: 38.7892 },
  Yeka: { lat: 9.0195, lng: 38.8421 },
  Kirkos: { lat: 9.0156, lng: 38.7654 },
  Lideta: { lat: 9.0112, lng: 38.7418 },
  Arada: { lat: 9.0355, lng: 38.7521 },
  'Nifas Silk-Lafto': { lat: 8.9922, lng: 38.7388 },
  'Kolfe Keranio': { lat: 9.0102, lng: 38.7045 },
  Gulele: { lat: 9.0542, lng: 38.7445 },
  'Akaky Kaliti': { lat: 8.8981, lng: 38.7791 },
  'Lemi Kura': { lat: 9.0265, lng: 38.8762 },
};

export const PostHouseModal: React.FC<PostHouseModalProps> = ({ onClose, onOpenMatcher }) => {
  const { language, currentUser, houses, users, createHouse } = useApp();
  const [submitting, setSubmitting] = useState(false);

  const ownerPostedCount = currentUser
    ? houses.filter((h) => h.postedById === currentUser.id).length
    : 0;
  const isOwnerLimitReached = currentUser?.role === 'owner' && ownerPostedCount >= 1;
  const isBrokerUnverified = currentUser?.role === 'broker' && !currentUser.isLicensedVerified;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subCity, setSubCity] = useState('Bole');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [priceMonthly, setPriceMonthly] = useState('35000');
  const [furnished, setFurnished] = useState(true);
  const [isGuestHouse, setIsGuestHouse] = useState(false);
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('1');
  const [areaSqm, setAreaSqm] = useState('95');
  const [stayDurationNote, setStayDurationNote] = useState<StayDuration>('flexible');
  const [mapLat, setMapLat] = useState('8.9974');
  const [mapLng, setMapLng] = useState('38.7892');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('https://www.google.com/maps?q=8.9974,38.7892');
  const [photoInput, setPhotoInput] = useState('');
  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
  ]);
  const [ownerClientId, setOwnerClientId] = useState('');
  const [error, setError] = useState('');

  const brokerClients =
    currentUser?.role === 'broker'
      ? users.filter((u) => (currentUser.clientOwnerIds || []).includes(u.id))
      : [];

  const handleSubCityChange = (sc: string) => {
    setSubCity(sc);
    const coords = SUB_CITY_COORDS[sc];
    if (coords) {
      setMapLat(String(coords.lat));
      setMapLng(String(coords.lng));
      setGoogleMapsUrl(`https://www.google.com/maps?q=${coords.lat},${coords.lng}`);
    }
  };

  const handleAddPhotoUrl = () => {
    if (!photoInput.trim()) return;
    setImages((prev) => [...prev, photoInput.trim()]);
    setPhotoInput('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Each image must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImages((prev) => [...prev, reader.result as string]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await createHouse({
        title,
        description,
        address,
        subCity,
        neighborhood: neighborhood || subCity,
        priceMonthly: Number(priceMonthly),
        furnished,
        isGuestHouse,
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        areaSqm: Number(areaSqm),
        stayDurationNote,
        images,
        mapLat: Number(mapLat) || 8.9974,
        mapLng: Number(mapLng) || 38.7892,
        googleMapsUrl,
        ownerClientId: ownerClientId || undefined,
      });
      if (!result.ok) {
        setError(result.error || 'Failed to publish house.');
        return;
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish house.');
    } finally {
      setSubmitting(false);
    }
  };
  const mapEmbed = `https://maps.google.com/maps?q=${Number(mapLat) || 8.9974},${
    Number(mapLng) || 38.7892
  }&z=15&output=embed`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {t(language, 'postHouseTitle')}
          </h2>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {isBrokerUnverified ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
              <h3 className="mt-3 text-lg font-extrabold text-slate-900">Broker verification pending</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">Your licence details have been submitted. The Bete team must verify your licence before you can publish property listings.</p>
              <button type="button" onClick={onClose} className="mt-5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700">Close</button>
            </div>
          ) : isOwnerLimitReached ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-amber-600" />
              <h3 className="mt-3 text-lg font-extrabold text-slate-900">
                {t(language, 'ownerLimitTitle')}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{t(language, 'ownerLimitDesc')}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMatcher();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700"
                >
                  <Sparkles className="h-4 w-4" />
                  {t(language, 'findBrokerBtn')}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              {brokerClients.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {language === 'am'
                      ? 'ለተቀበሉት የቤት ባለቤት ደንበኛ መመዝገብ (አማራጭ)'
                      : 'Representing an Accepted Owner Client (Optional)'}
                  </label>
                  <select
                    value={ownerClientId}
                    onChange={(e) => setOwnerClientId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <option value="">-- Direct Broker Listing --</option>
                    {brokerClients.map((oc) => (
                      <option key={oc.id} value={oc.id}>
                        {oc.name} ({oc.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'houseTitleLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Bright 2-Bedroom Apartment near Bole Edna Mall"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'filterSubCity')}
                  </label>
                  <select
                    value={subCity}
                    onChange={(e) => handleSubCityChange(e.target.value)}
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
                    {t(language, 'houseNeighborhoodLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Bole Atlas / CMC / Sarbet"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'houseAddressLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Cameroon St, 200m from Medhanialem Church"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'housePriceLabel')}
                  </label>
                  <input
                    type="number"
                    required
                    min={500} max={10000000} step={1}
                    value={priceMonthly}
                    onChange={(e) => setPriceMonthly(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'filterDuration')}
                  </label>
                  <select
                    value={stayDurationNote}
                    onChange={(e) => setStayDurationNote(e.target.value as StayDuration)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <option value="flexible">{t(language, 'durationFlexible')}</option>
                    <option value="short">{t(language, 'durationShort')}</option>
                    <option value="6_months">{t(language, 'duration6Mo')}</option>
                    <option value="1_year_plus">{t(language, 'duration1Yr')}</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {t(language, 'houseBedsLabel')}
                    </label>
                    <input
                      type="number"
                      min={0} max={20} step={1}
                      required
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {t(language, 'houseBathsLabel')}
                    </label>
                    <input
                      type="number"
                      min={1} max={15} step={1}
                      required
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {t(language, 'houseAreaLabel')}
                    </label>
                    <input
                      type="number"
                      min={10} max={5000} step={1}
                      required
                      value={areaSqm}
                      onChange={(e) => setAreaSqm(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={furnished}
                      onChange={(e) => setFurnished(e.target.checked)}
                      className="h-4 w-4 accent-teal-600"
                    />
                    {t(language, 'furnishedOnly')}
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isGuestHouse}
                      onChange={(e) => setIsGuestHouse(e.target.checked)}
                      className="h-4 w-4 accent-teal-600"
                    />
                    {t(language, 'guestHouseOnly')}
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'houseDescLabel')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Water reservoir, backup generator, security, nearby transport..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-xs"
                  />
                </div>
              </div>

              {/* Photos Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <label className="block text-xs font-bold text-slate-800">
                  {t(language, 'housePhotosLabel')}
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={photoInput}
                    onChange={(e) => setPhotoInput(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoUrl}
                    className="inline-flex items-center gap-1 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-teal-600" />
                    {t(language, 'addPhotoUrlBtn')}
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100">
                    <Upload className="h-3.5 w-3.5" />
                    {t(language, 'uploadPhotoBtn')}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      className="relative h-16 w-24 overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                      {images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-rose-600 shadow-xs"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Google Maps Section */}
              <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                  <MapPin className="h-4 w-4 text-teal-600" />
                  {t(language, 'googleMapSection')}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {t(language, 'latitudeLabel')}
                    </label>
                    <input
                      type="text"
                      value={mapLat}
                      onChange={(e) => {
                        setMapLat(e.target.value);
                        setGoogleMapsUrl(`https://www.google.com/maps?q=${e.target.value},${mapLng}`);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {t(language, 'longitudeLabel')}
                    </label>
                    <input
                      type="text"
                      value={mapLng}
                      onChange={(e) => {
                        setMapLng(e.target.value);
                        setGoogleMapsUrl(`https://www.google.com/maps?q=${mapLat},${e.target.value}`);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      {t(language, 'googleMapUrlLabel')}
                    </label>
                    <input
                      type="url"
                      value={googleMapsUrl}
                      onChange={(e) => setGoogleMapsUrl(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div className="overflow-hidden rounded-xl border border-teal-200 bg-white">
                  <iframe
                    title="Google Maps Preview"
                    src={mapEmbed}
                    className="h-44 w-full border-0"
                    loading="lazy"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-teal-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700"
                >
                  {t(language, 'publishHouseBtn')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
