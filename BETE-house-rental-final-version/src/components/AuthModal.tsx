import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Home,
  Lock,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { StayDuration, UserRole } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';

interface AuthModalProps {
  initialMode: 'login' | 'signup';
  onClose: () => void;
  onOwnerSignedUp: () => void;
  onAuthSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode,
  onClose,
  onOwnerSignedUp,
  onAuthSuccess,
}) => {
  const { language, login, demoLogin, register } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  // true once the person picked "Owner" and must now choose Landlord or Broker
  const [ownerPickerOpen, setOwnerPickerOpen] = useState(false);
  // demo login: true once "Owner" was tapped and Landlord / Broker are shown
  const [demoOwnerOpen, setDemoOwnerOpen] = useState(false);
  const [error, setError] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Common Signup fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Client fields
  const [phonePrivate, setPhonePrivate] = useState(true);
  const [preferredSubCity, setPreferredSubCity] = useState('Bole');
  const [budgetMax, setBudgetMax] = useState('45000');
  const [preferredFurnished, setPreferredFurnished] = useState<'any' | 'furnished' | 'unfurnished'>('any');
  const [preferredDuration, setPreferredDuration] = useState<StayDuration>('flexible');
  const [householdSize, setHouseholdSize] = useState('2 Adults');

  // Broker fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseAuthority, setLicenseAuthority] = useState('Addis Ababa Trade & Industry Bureau');
  const [licenseCertified, setLicenseCertified] = useState(false);
  const [licenseVerifiedStep, setLicenseVerifiedStep] = useState(false);
  const [operatingSubCities, setOperatingSubCities] = useState<string[]>(['Bole', 'Yeka']);
  const [allowDirectText, setAllowDirectText] = useState(true);
  const [specialization, setSpecialization] = useState('Residential Homes & Furnished Apartments');
  const [bio, setBio] = useState('');

  // Owner fields
  const [ownerSubCity, setOwnerSubCity] = useState('Bole');
  const [ownerRentEstimate, setOwnerRentEstimate] = useState('35000');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(loginEmail, loginPassword);
    if (!res.ok) {
      setError(res.error || 'Login failed');
      return;
    }
    onAuthSuccess();
    onClose();
  };

  const handleDemo = (role: UserRole) => {
    demoLogin(role);
    onAuthSuccess();
    onClose();
  };

  const handleVerifyLicense = () => {
    setError('');
    const lic = licenseNumber.trim().toUpperCase();
    if (!(lic.startsWith('AA-BRK') || lic.startsWith('BRK-')) || lic.length < 6 || !licenseCertified) {
      setLicenseVerifiedStep(false);
      setError(t(language, 'brokerVerifyError'));
      return;
    }
    setLicenseVerifiedStep(true);
  };

  const toggleSubCity = (sc: string) => {
    setOperatingSubCities((prev) =>
      prev.includes(sc) ? prev.filter((item) => item !== sc) : [...prev, sc]
    );
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedRole) return;

    if (selectedRole === 'broker' && !licenseVerifiedStep) {
      setError(t(language, 'brokerVerifyError'));
      return;
    }

    const res = register({
      role: selectedRole,
      name,
      email,
      phone,
      password,
      phonePrivate,
      preferredSubCity,
      budgetMax: Number(budgetMax) || 40000,
      preferredFurnished,
      preferredDuration,
      householdSize,
      licenseNumber,
      licenseAuthority,
      operatingSubCities,
      specialization,
      allowDirectText,
      bio,
      ownerSubCity,
      ownerRentEstimate: Number(ownerRentEstimate) || 35000,
    });

    if (!res.ok) {
      setError(res.error || 'Registration failed');
      return;
    }

    onClose();
    if (selectedRole === 'owner') {
      onOwnerSignedUp();
    } else {
      onAuthSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-6">
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Tabs */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setDemoOwnerOpen(false);
                setError('');
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-teal-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              {t(language, 'login')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setSelectedRole(null);
                setOwnerPickerOpen(false);
                setError('');
              }}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                mode === 'signup' ? 'bg-white text-teal-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              {t(language, 'createAccount')}
            </button>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {t(language, 'authLoginTitle')}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{t(language, 'authLoginSubtitle')}</p>

              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'emailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="client@bete.et"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'passwordLabel')}
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
                >
                  {t(language, 'login')}
                </button>
              </form>

              {/* Quick Demo Login */}
              <div className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                <p className="text-xs font-bold text-teal-900">{t(language, 'demoQuickLogin')}</p>
                {!demoOwnerOpen ? (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleDemo('client')}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:border-teal-400 hover:text-teal-700"
                    >
                      <User className="h-4 w-4 text-teal-600" />
                      {t(language, 'demoClient')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDemoOwnerOpen(true)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:border-amber-400 hover:text-amber-700"
                    >
                      <Home className="h-4 w-4 text-amber-600" />
                      {t(language, 'demoOwner')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => setDemoOwnerOpen(false)}
                      className="mb-2 inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      {t(language, 'backToRoles')}
                    </button>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => handleDemo('owner')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:border-amber-400 hover:text-amber-700"
                      >
                        <Home className="h-4 w-4 text-amber-600" />
                        {t(language, 'demoLandlord')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDemo('broker')}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:border-teal-400 hover:text-teal-700"
                      >
                        <ShieldCheck className="h-4 w-4 text-teal-600" />
                        {t(language, 'demoBroker')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : !selectedRole && !ownerPickerOpen ? (
            /* Step 1: Pick Tenant or Owner */
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {t(language, 'authSignupTitle')}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{t(language, 'authSignupSubtitle')}</p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('client');
                    setError('');
                  }}
                  className="flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-4 text-left transition hover:border-teal-500 hover:bg-teal-50/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                    <User className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                    {t(language, 'roleTenantGroupTitle')}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {t(language, 'roleClientDesc')}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOwnerPickerOpen(true);
                    setError('');
                  }}
                  className="flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-4 text-left transition hover:border-amber-500 hover:bg-amber-50/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                    {t(language, 'roleOwnerGroupTitle')}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {t(language, 'roleOwnerGroupDesc')}
                  </p>
                </button>
              </div>
            </div>
          ) : !selectedRole ? (
            /* Step 1b (inside Owner): choose Landlord or Broker */
            <div>
              <button
                type="button"
                onClick={() => {
                  setOwnerPickerOpen(false);
                  setError('');
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t(language, 'backToRoles')}
              </button>
              <h2 className="mt-3 text-xl font-extrabold text-slate-900">
                {t(language, 'ownerTypeTitle')}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{t(language, 'ownerTypeSubtitle')}</p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('owner');
                    setError('');
                  }}
                  className="flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-4 text-left transition hover:border-amber-500 hover:bg-amber-50/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Home className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                    {t(language, 'roleOwnerTitle')}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {t(language, 'roleOwnerDesc')}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('broker');
                    setError('');
                  }}
                  className="flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-4 text-left transition hover:border-teal-500 hover:bg-teal-50/40"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-extrabold text-slate-900">
                    {t(language, 'roleBrokerTitle')}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {t(language, 'roleBrokerDesc')}
                  </p>
                </button>
              </div>
            </div>
          ) : (
            /* Step 2: Role-specific Registration Form */
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    // Tenants go back to Tenant/Owner; Landlord/Broker go back to the Owner choice
                    if (selectedRole === 'client') setOwnerPickerOpen(false);
                    setSelectedRole(null);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t(language, 'backToRoles')}
                </button>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 border border-teal-200">
                  {selectedRole === 'client'
                    ? t(language, 'roleClientTitle')
                    : selectedRole === 'broker'
                    ? t(language, 'roleBrokerTitle')
                    : t(language, 'roleOwnerTitle')}
                </span>
              </div>

              {/* Common Basic Info */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'fullNameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Abebe Bikila"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'phoneLabel')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251 911 00 00 00"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'emailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'passwordLabel')}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* CLIENT SPECIFIC QUESTIONS + PRIVACY */}
              {selectedRole === 'client' && (
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    {t(language, 'clientQuestionsTitle')}
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        {t(language, 'preferredSubCityLabel')}
                      </label>
                      <select
                        value={preferredSubCity}
                        onChange={(e) => setPreferredSubCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        {SUB_CITIES.map((sc) => (
                          <option key={sc} value={sc}>
                            {language === 'am' ? `${SUB_CITY_AM[sc]} (${sc})` : sc}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        {t(language, 'maxBudgetLabel')}
                      </label>
                      <input
                        type="number"
                        value={budgetMax}
                        onChange={(e) => setBudgetMax(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        {t(language, 'filterFurnished')}
                      </label>
                      <select
                        value={preferredFurnished}
                        onChange={(e) =>
                          setPreferredFurnished(e.target.value as typeof preferredFurnished)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <option value="any">{t(language, 'allFurnished')}</option>
                        <option value="furnished">{t(language, 'furnishedOnly')}</option>
                        <option value="unfurnished">{t(language, 'unfurnishedOnly')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        {t(language, 'householdSizeLabel')}
                      </label>
                      <input
                        type="text"
                        value={householdSize}
                        onChange={(e) => setHouseholdSize(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {/* Privacy Toggle */}
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-teal-200 bg-white p-3">
                    <input
                      type="checkbox"
                      checked={phonePrivate}
                      onChange={(e) => setPhonePrivate(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-teal-600"
                    />
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                        <Lock className="h-3.5 w-3.5 text-teal-600" />
                        {t(language, 'clientPrivacyLabel')}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {t(language, 'clientPrivacyHint')}
                      </p>
                    </div>
                  </label>
                </div>
              )}

              {/* BROKER SPECIFIC QUESTIONS + LICENSE VERIFICATION */}
              {selectedRole === 'broker' && (
                <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-teal-800">
                    {t(language, 'brokerVerificationTitle')}
                  </h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t(language, 'brokerLicenseLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={licenseNumber}
                        onChange={(e) => {
                          setLicenseNumber(e.target.value);
                          setLicenseVerifiedStep(false);
                        }}
                        placeholder="AA-BRK-2026-4410"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono uppercase"
                      />
                      <p className="mt-1 text-[10px] text-slate-500">
                        {t(language, 'brokerLicenseHint')}
                      </p>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t(language, 'brokerAuthorityLabel')}
                      </label>
                      <input
                        type="text"
                        value={licenseAuthority}
                        onChange={(e) => setLicenseAuthority(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={licenseCertified}
                      onChange={(e) => {
                        setLicenseCertified(e.target.checked);
                        setLicenseVerifiedStep(false);
                      }}
                      className="h-4 w-4 accent-teal-600"
                    />
                    {t(language, 'brokerConfirmAuth')}
                  </label>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleVerifyLicense}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {t(language, 'brokerVerifyBtn')}
                    </button>
                    {licenseVerifiedStep && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        {t(language, 'brokerVerifiedBadge')}
                      </span>
                    )}
                  </div>

                  <div className="border-t border-teal-200/70 pt-3">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      {t(language, 'brokerSubCitiesLabel')}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SUB_CITIES.map((sc) => {
                        const active = operatingSubCities.includes(sc);
                        return (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => toggleSubCity(sc)}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                              active
                                ? 'border-teal-600 bg-teal-600 text-white'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            {language === 'am' ? SUB_CITY_AM[sc] : sc}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t(language, 'brokerSpecializationLabel')}
                      </label>
                      <input
                        type="text"
                        value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t(language, 'brokerBioLabel')}
                      </label>
                      <input
                        type="text"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Trusted rental broker in Addis..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={allowDirectText}
                      onChange={(e) => setAllowDirectText(e.target.checked)}
                      className="h-4 w-4 accent-teal-600"
                    />
                    {t(language, 'brokerAllowTextLabel')}
                  </label>
                </div>
              )}

              {/* HOUSE OWNER SPECIFIC QUESTIONS (NO LICENSE) */}
              {selectedRole === 'owner' && (
                <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-amber-800">
                    {t(language, 'ownerQuestionsTitle')}
                  </h3>
                  <p className="text-xs text-amber-900">{t(language, 'ownerNoLicenseNote')}</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t(language, 'ownerPrimaryAreaLabel')}
                      </label>
                      <select
                        value={ownerSubCity}
                        onChange={(e) => setOwnerSubCity(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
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
                        {t(language, 'ownerExpectedRentLabel')}
                      </label>
                      <input
                        type="number"
                        value={ownerRentEstimate}
                        onChange={(e) => setOwnerRentEstimate(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
              >
                {t(language, 'createAccount')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
