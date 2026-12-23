import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  Lock,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { StayDuration, UserRole } from '../types';
import { recoverSecurityQuestions } from '../services/auth';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';
import { PREDEFINED_SECURITY_QUESTIONS, REQUIRED_SECURITY_QUESTIONS, SecurityQuestionDraft, evaluatePassword, validateEmail, validateSecurityQuestionSetup } from '../utils/authValidation';

interface AuthModalProps {
  initialMode: 'login' | 'signup';
  onClose: () => void;
  onOwnerSignedUp: () => void;
  onAuthSuccess: () => void;
}

const PasswordRequirements: React.FC<{ password: string }> = ({ password }) => {
  const evaluation = evaluatePassword(password);
  const rules = [
    ['minLength', 'At least 8 characters'],
    ['hasUppercase', 'One uppercase letter (A-Z)'],
    ['hasLowercase', 'One lowercase letter (a-z)'],
    ['hasNumber', 'One number (0-9)'],
    ['hasSpecial', 'One special character (!@#$...)'],
  ] as const;
  const strength = evaluation.isValid ? (password.length >= 10 ? 'Strong' : 'Good') : password ? 'Needs work' : '—';
  return <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2"><div className="flex items-center justify-between text-[11px] font-semibold"><span className="text-slate-600">Password strength</span><span className="text-slate-500">{strength}</span></div><div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200"><div className={'h-full rounded-full transition-all ' + (evaluation.isValid ? 'w-full bg-emerald-500' : evaluation.score >= 3 ? 'w-2/3 bg-amber-500' : password ? 'w-1/3 bg-rose-500' : 'w-0')} /></div><ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">{rules.map(([key,label]) => <li key={key} className={'flex items-center gap-1.5 text-[11px] ' + (evaluation.checks[key] ? 'text-emerald-700' : 'text-slate-500')}><CheckCircle2 className={'h-3.5 w-3.5 ' + (evaluation.checks[key] ? 'text-emerald-600' : 'text-slate-300')} /><span>{label}</span></li>)}</ul></div>;
};

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode,
  onClose,
  onOwnerSignedUp,
  onAuthSuccess,
}) => {
  const { language, login, register, requestPasswordReset, resendConfirmationEmail } = useApp();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  // true once the person picked "Owner" and must now choose Landlord or Broker
  const [ownerPickerOpen, setOwnerPickerOpen] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [securityRecoveryMode, setSecurityRecoveryMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [signupStep, setSignupStep] = useState<'details' | 'security'>('details');
  const [securityDrafts, setSecurityDrafts] = useState<SecurityQuestionDraft[]>(() => Array.from({ length: REQUIRED_SECURITY_QUESTIONS }, () => ({ questionId: '', answer: '', confirmAnswer: '' })));

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Common Signup fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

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
  const [operatingSubCities, setOperatingSubCities] = useState<string[]>(['Bole', 'Yeka']);
  const [allowDirectText, setAllowDirectText] = useState(true);
  const [specialization, setSpecialization] = useState('Residential Homes & Furnished Apartments');
  const [bio, setBio] = useState('');

  // Owner fields
  const [ownerSubCity, setOwnerSubCity] = useState('Bole');
  const [ownerRentEstimate, setOwnerRentEstimate] = useState('35000');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const res = await login(loginEmail, loginPassword);
      if (!res.ok) {
        const message = res.error || 'Login failed';
        setError(message);
        if (message.toLowerCase().includes('security-question setup expired')) setSecurityRecoveryMode(true);
        return;
      }
      onAuthSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSecurityRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validation = validateSecurityQuestionSetup(securityDrafts);
    if (!validation.valid) { setError(validation.error || 'Complete all three security questions.'); return; }
    setSubmitting(true);
    try {
      const recovered = await recoverSecurityQuestions(validation.normalized);
      if (!recovered.ok) { setError(recovered.error || 'Could not recover security questions.'); return; }
      const result = await login(loginEmail, loginPassword);
      if (!result.ok) { setError(result.error || 'Security setup is complete, but sign-in failed. Please sign in again.'); setSecurityRecoveryMode(false); return; }
      onAuthSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not recover security questions.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSubCity = (sc: string) => {
    setOperatingSubCities((prev) =>
      prev.includes(sc) ? prev.filter((item) => item !== sc) : [...prev, sc]
    );
  };

  const handleAdvanceToSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedRole) return;
    if (!name.trim() || !phone.trim()) { setError('Full name and phone number are required.'); return; }
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) { setError(emailCheck.error || 'Enter a valid email address.'); return; }
    const passwordCheck = evaluatePassword(password);
    if (!passwordCheck.isValid) { setError(passwordCheck.error || 'Choose a stronger password.'); return; }
    if (!confirmPassword) { setError('Please confirm your password.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (selectedRole === 'broker' && !licenseNumber.trim()) { setError('Broker license number is required.'); return; }
    setSignupStep('security');
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    if (!selectedRole) return;
    const securityCheck = validateSecurityQuestionSetup(securityDrafts);
    if (!securityCheck.valid) { setError(securityCheck.error || 'Complete all security questions.'); return; }
    setSubmitting(true);
    try {
      const res = await register({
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
        securityQuestions: securityCheck.normalized,
      });
      if (!res.ok) {
        setError(res.error || 'Registration failed');
        return;
      }
      if (res.requiresEmailConfirmation) {
        setPendingConfirmationEmail(email.trim().toLowerCase());
        setSuccessMessage('Your account has been created. Check your email to confirm it. Then sign in to finish security setup before entering Bete.');
        setMode('login');
        setLoginEmail(email.trim().toLowerCase());
        return;
      }
      onClose();
      if (selectedRole === 'owner') onOwnerSignedUp();
      else onAuthSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    setError('');
    setSuccessMessage('');
    const targetEmail = pendingConfirmationEmail || loginEmail;
    setSubmitting(true);
    try {
      const result = await resendConfirmationEmail(targetEmail);
      if (!result.ok) {
        setError(result.error || 'Could not resend the confirmation email.');
        return;
      }
      setPendingConfirmationEmail(targetEmail.trim().toLowerCase());
      setSuccessMessage('A new confirmation email has been requested. Check your inbox and spam folder. If Supabase reports a rate limit, wait before requesting another email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend the confirmation email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const result = await requestPasswordReset(resetEmail);
      if (!result.ok) {
        setError(result.error || 'Could not send the password reset email.');
        return;
      }
      setSuccessMessage('If an account exists for that email, Supabase will send a password reset link. Check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the password reset email.');
    } finally {
      setSubmitting(false);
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
                setForgotMode(false);
                setError('');
                setSuccessMessage('');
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
                setSignupStep('details');
                setSecurityDrafts(Array.from({ length: REQUIRED_SECURITY_QUESTIONS }, () => ({ questionId: '', answer: '', confirmAnswer: '' })));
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
          {successMessage && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">{successMessage}</div>}
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' && forgotMode ? (
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Reset your password</h2>
              <p className="mt-1 text-xs text-slate-500">Enter the email address associated with your Bete account.</p>
              <form onSubmit={handlePasswordResetRequest} className="mt-5 space-y-4">
                <label className="block text-xs font-semibold text-slate-700">Email address
                  <input type="email" required value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                </label>
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white disabled:opacity-60">{submitting ? 'Sending…' : 'Send reset link'}</button>
              </form>
              <button type="button" onClick={() => { setForgotMode(false); setSuccessMessage(''); setError(''); }} className="mt-4 text-xs font-bold text-teal-700 hover:underline">Back to sign in</button>
            </div>
          ) : mode === 'login' && securityRecoveryMode ? (
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Recover security-question setup</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">Your account was created, but its original security-question setup could not be matched. Confirm your sign-in details above and choose three new questions to finish setup.</p>
              <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-800">Your new answers are securely hashed and linked only to the account you are currently signed in to.</div>
              <form onSubmit={handleSecurityRecovery} className="mt-4 space-y-3">
                {securityDrafts.map((draft, index) => <div key={index} className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="text-xs font-bold text-slate-700">Security question {index + 1}</h3><select required value={draft.questionId} onChange={(event) => setSecurityDrafts((items) => items.map((item, i) => i === index ? { ...item, questionId: event.target.value } : item))} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"><option value="">Choose a question</option>{PREDEFINED_SECURITY_QUESTIONS.map((question) => <option key={question.id} value={question.id} disabled={securityDrafts.some((item, i) => i !== index && item.questionId === question.id)}>{language === 'am' ? question.label_am : question.label_en}</option>)}</select><input required minLength={2} maxLength={200} type="password" autoComplete="off" value={draft.answer} onChange={(event) => setSecurityDrafts((items) => items.map((item, i) => i === index ? { ...item, answer: event.target.value } : item))} placeholder="Your answer" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/><input required minLength={2} maxLength={200} type="password" autoComplete="off" value={draft.confirmAnswer} onChange={(event) => setSecurityDrafts((items) => items.map((item, i) => i === index ? { ...item, confirmAnswer: event.target.value } : item))} placeholder="Confirm your answer" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/></div>)}
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white disabled:opacity-60">{submitting ? 'Saving security setup…' : 'Save questions and continue'}</button>
                <button type="button" onClick={() => { setSecurityRecoveryMode(false); setError(''); }} className="w-full text-xs font-semibold text-teal-700 hover:underline">Back to sign in</button>
              </form>
            </div>
          ) : mode === 'login' ? (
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
                  <div className="relative">
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-11 text-sm focus:border-teal-500 focus:outline-none"
                    />
                    <button type="button" onClick={() => setShowLoginPassword((visible) => !visible)} aria-label={showLoginPassword ? 'Hide password' : 'Show password'} aria-pressed={showLoginPassword} className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-teal-700">
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Please wait…' : t(language, 'login')}
                </button>
              </form>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">\n                <button type="button" onClick={() => { setForgotMode(true); setResetEmail(loginEmail); setError(''); setSuccessMessage(''); }} className="text-xs font-semibold text-teal-700 hover:underline">Forgot password?</button>\n                {pendingConfirmationEmail && <button type="button" disabled={submitting} onClick={() => void handleResendConfirmation()} className="text-xs font-semibold text-teal-700 hover:underline disabled:opacity-50">{submitting ? 'Requesting…' : 'Resend confirmation email'}</button>}\n              </div>

              <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                Demo accounts are disabled. Create an account or sign in with your own credentials.
              </p>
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
            <form onSubmit={signupStep === 'details' ? handleAdvanceToSecurity : handleSignupSubmit} className="space-y-4">
              {signupStep === 'details' ? <>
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
                  <div className="relative">
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-11 text-sm focus:border-teal-500 focus:outline-none"
                    />
                    <button type="button" onClick={() => setShowSignupPassword((visible) => !visible)} aria-label={showSignupPassword ? 'Hide password' : 'Show password'} aria-pressed={showSignupPassword} className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-teal-700">
                      {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <PasswordRequirements password={password} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Confirm password</label>
                  <div className="relative">
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-11 text-sm focus:border-teal-500 focus:outline-none"
                    />
                    <button type="button" onClick={() => setShowSignupPassword((visible) => !visible)} aria-label={showSignupPassword ? 'Hide passwords' : 'Show passwords'} aria-pressed={showSignupPassword} className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-teal-700">
                      {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && <p className={'mt-1 text-[11px] font-medium ' + (password === confirmPassword ? 'text-emerald-700' : 'text-rose-600')}>{password === confirmPassword ? 'Passwords match' : 'Passwords do not match'}</p>}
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

                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                    Your licence details will be reviewed by the Bete team. Broker accounts cannot publish listings until verification is approved.
                  </p>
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

              <button type="submit" className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700">Continue to security questions</button>
              </> : <>
                <button type="button" onClick={() => { setSignupStep('details'); setError(''); }} className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"><ArrowLeft className="h-3.5 w-3.5" /> Back to account details</button>
                <div><h2 className="mt-3 text-xl font-extrabold text-slate-900">Set up your security questions</h2><p className="mt-1 text-xs text-slate-500">Choose three different questions. Your answers are securely hashed before storage.</p></div>
                {securityDrafts.map((draft, index) => <div key={index} className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4"><h3 className="text-xs font-bold text-slate-700">Security question {index + 1}</h3><select required value={draft.questionId} onChange={(event) => setSecurityDrafts((items) => items.map((item, i) => i === index ? { ...item, questionId: event.target.value } : item))} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"><option value="">Choose a question</option>{PREDEFINED_SECURITY_QUESTIONS.map((question) => <option key={question.id} value={question.id} disabled={securityDrafts.some((item, i) => i !== index && item.questionId === question.id)}>{language === 'am' ? question.label_am : question.label_en}</option>)}</select><input required minLength={2} maxLength={200} type="password" autoComplete="off" value={draft.answer} onChange={(event) => setSecurityDrafts((items) => items.map((item, i) => i === index ? { ...item, answer: event.target.value } : item))} placeholder="Your answer" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/><input required minLength={2} maxLength={200} type="password" autoComplete="off" value={draft.confirmAnswer} onChange={(event) => setSecurityDrafts((items) => items.map((item, i) => i === index ? { ...item, confirmAnswer: event.target.value } : item))} placeholder="Confirm your answer" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"/></div>)}
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Creating account…' : 'Complete registration'}</button>
              </>}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
