import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Home,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { OwnerType, StayDuration, User as AppUser, UserRole } from '../types';
import { useApp } from '../context/AppContext';
import { SUB_CITIES, SUB_CITY_AM, t } from '../i18n/translations';
import {
  PREDEFINED_SECURITY_QUESTIONS,
  REQUIRED_RECOVERY_ANSWERS,
  REQUIRED_SECURITY_QUESTIONS,
  SecurityQuestionDraft,
  SecurityQuestionOption,
  evaluatePassword,
  validateEmail,
  validateSecurityQuestionSetup,
} from '../utils/authValidation';
import {
  fetchSecurityQuestionCatalog,
  requestRecoveryQuestions,
  resetPasswordWithToken,
  verifyRecoveryAnswers,
} from '../services/auth';

interface AuthModalProps {
  initialMode: 'login' | 'signup';
  onClose: () => void;
  onAuthSuccess: (user: AppUser) => void;
}

type ModalMode = 'login' | 'signup' | 'forgot';
type SignupStep = 'role' | 'ownerType' | 'details' | 'security';
type RecoveryStep = 'email' | 'questions' | 'reset' | 'done';

const PasswordRequirements: React.FC<{ password: string }> = ({ password }) => {
  const evaluation = useMemo(() => evaluatePassword(password), [password]);

  const strengthStyle =
    evaluation.level === 'strong'
      ? { label: 'Strong', bar: 'bg-emerald-500 w-full', text: 'text-emerald-700' }
      : evaluation.level === 'medium'
      ? { label: 'Medium', bar: 'bg-amber-500 w-2/3', text: 'text-amber-700' }
      : { label: 'Weak', bar: 'bg-rose-500 w-1/3', text: 'text-rose-700' };

  const rules = [
    { key: 'minLength', label: 'At least 8 characters', ok: evaluation.checks.minLength },
    { key: 'hasUppercase', label: 'One uppercase letter (A-Z)', ok: evaluation.checks.hasUppercase },
    { key: 'hasLowercase', label: 'One lowercase letter (a-z)', ok: evaluation.checks.hasLowercase },
    { key: 'hasNumber', label: 'One number (0-9)', ok: evaluation.checks.hasNumber },
    { key: 'hasSpecial', label: 'One special character (!@#$...)', ok: evaluation.checks.hasSpecial },
  ];

  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <span className="text-slate-600">Password strength</span>
        <span className={password ? strengthStyle.text : 'text-slate-400'}>
          {password ? strengthStyle.label : '—'}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-200 ${
            password ? strengthStyle.bar : 'w-0'
          }`}
        />
      </div>
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 text-[11px] ${
              rule.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'
            }`}
          >
            <CheckCircle2
              className={`h-3.5 w-3.5 shrink-0 ${
                rule.ok ? 'text-emerald-600' : 'text-slate-300'
              }`}
            />
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

function createEmptySecurityDrafts(): SecurityQuestionDraft[] {
  return Array.from({ length: REQUIRED_SECURITY_QUESTIONS }, () => ({
    questionId: '',
    answer: '',
    confirmAnswer: '',
  }));
}

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode,
  onClose,
  onAuthSuccess,
}) => {
  const { language, login, register } = useApp();
  const [mode, setMode] = useState<ModalMode>(initialMode);
  const [signupStep, setSignupStep] = useState<SignupStep>('role');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [selectedOwnerType, setSelectedOwnerType] = useState<OwnerType | null>(null);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [pendingAuthUser, setPendingAuthUser] = useState<AppUser | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Predefined security questions catalog
  const [questionCatalog, setQuestionCatalog] = useState<SecurityQuestionOption[]>(
    PREDEFINED_SECURITY_QUESTIONS
  );

  useEffect(() => {
    let mounted = true;
    fetchSecurityQuestionCatalog().then((items) => {
      if (mounted && items.length >= REQUIRED_SECURITY_QUESTIONS) {
        setQuestionCatalog(items);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Common signup fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Client fields
  const [phonePrivate, setPhonePrivate] = useState(true);
  const [preferredSubCity, setPreferredSubCity] = useState('Bole');
  const [budgetMax, setBudgetMax] = useState('45000');
  const [preferredFurnished, setPreferredFurnished] = useState<'any' | 'furnished' | 'unfurnished'>('any');
  const [preferredDuration, setPreferredDuration] = useState<StayDuration>('flexible');
  const [householdSize, setHouseholdSize] = useState('2 Adults');

  // Broker fields (no verification performed in this sprint)
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseAuthority, setLicenseAuthority] = useState('Addis Ababa Trade & Industry Bureau');
  const [operatingSubCities, setOperatingSubCities] = useState<string[]>(['Bole', 'Yeka']);
  const [allowDirectText, setAllowDirectText] = useState(true);
  const [specialization, setSpecialization] = useState('Residential Homes & Furnished Apartments');
  const [bio, setBio] = useState('');

  // Landlord fields
  const [ownerSubCity, setOwnerSubCity] = useState('Bole');
  const [ownerRentEstimate, setOwnerRentEstimate] = useState('35000');

  // Security question setup fields (3 distinct questions)
  const [securityDrafts, setSecurityDrafts] = useState<SecurityQuestionDraft[]>(
    createEmptySecurityDrafts
  );

  // Forgot password recovery state
  const [recoveryStep, setRecoveryStep] = useState<RecoveryStep>('email');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryQuestions, setRecoveryQuestions] = useState<SecurityQuestionOption[]>([]);
  const [recoverySelections, setRecoverySelections] = useState<
    { questionId: string; answer: string }[]
  >(
    Array.from({ length: REQUIRED_RECOVERY_ANSWERS }, () => ({
      questionId: '',
      answer: '',
    }))
  );
  const [recoveryToken, setRecoveryToken] = useState('');
  const [recoveryExpiresAt, setRecoveryExpiresAt] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const isBrokerSignup = selectedRole === 'owner' && selectedOwnerType === 'broker';
  const isLandlordSignup = selectedRole === 'owner' && selectedOwnerType === 'landlord';

  const getQuestionLabel = (q: SecurityQuestionOption) =>
    language === 'am' ? q.label_am : q.label_en;

  const resetMessages = () => {
    setError('');
    setWarning('');
  };

  const resetForgotState = () => {
    setRecoveryStep('email');
    setRecoveryQuestions([]);
    setRecoverySelections(
      Array.from({ length: REQUIRED_RECOVERY_ANSWERS }, () => ({
        questionId: '',
        answer: '',
      }))
    );
    setRecoveryToken('');
    setRecoveryExpiresAt('');
    setRemainingAttempts(null);
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const toggleSubCity = (sc: string) => {
    setOperatingSubCities((prev) =>
      prev.includes(sc) ? prev.filter((item) => item !== sc) : [...prev, sc]
    );
  };

  const updateSecurityDraft = (
    index: number,
    field: keyof SecurityQuestionDraft,
    value: string
  ) => {
    setSecurityDrafts((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const updateRecoverySelection = (
    index: number,
    field: 'questionId' | 'answer',
    value: string
  ) => {
    setRecoverySelections((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const emailCheck = validateEmail(loginEmail);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(emailCheck.email, loginPassword);
      if (!res.ok || !res.user) {
        setError(res.error || 'Login failed.');
        return;
      }
      onAuthSuccess(res.user);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceToSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!selectedRole) return;
    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    const pwdCheck = evaluatePassword(password);
    if (!pwdCheck.isValid) {
      setError(pwdCheck.error || 'Please choose a stronger password.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    if (isBrokerSignup && !licenseNumber.trim()) {
      setError('Broker license number is required.');
      return;
    }

    setSignupStep('security');
  };

  const handleFinalSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!selectedRole) return;

    const sqCheck = validateSecurityQuestionSetup(securityDrafts);
    if (!sqCheck.valid) {
      setError(sqCheck.error || 'Please complete all security questions.');
      return;
    }

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        role: selectedRole,
        ownerType: selectedRole === 'owner' ? selectedOwnerType || 'landlord' : undefined,
        name: name.trim(),
        email: emailCheck.email,
        phone: phone.trim(),
        password,
        phonePrivate,
        preferredSubCity,
        budgetMax: Number(budgetMax) || 40000,
        preferredFurnished,
        preferredDuration,
        householdSize,
        licenseNumber: isBrokerSignup ? licenseNumber.trim().toUpperCase() : undefined,
        licenseAuthority: isBrokerSignup ? licenseAuthority.trim() : undefined,
        operatingSubCities: isBrokerSignup ? operatingSubCities : undefined,
        specialization: isBrokerSignup ? specialization.trim() : undefined,
        allowDirectText: isBrokerSignup ? allowDirectText : undefined,
        bio: isBrokerSignup ? bio.trim() : undefined,
        ownerSubCity: isLandlordSignup ? ownerSubCity : undefined,
        ownerRentEstimate: isLandlordSignup ? Number(ownerRentEstimate) || 35000 : undefined,
        securityQuestions: sqCheck.normalized,
      });

      if (!res.ok || !res.user) {
        setError(res.error || 'Registration failed.');
        return;
      }

      if (res.warning) {
        setPendingAuthUser(res.user);
        setWarning(res.warning);
        return;
      }

      onClose();
      onAuthSuccess(res.user);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestRecoveryQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const emailCheck = validateEmail(recoveryEmail);
    if (!emailCheck.valid) {
      setError(emailCheck.error || 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestRecoveryQuestions(emailCheck.email);
      if (!res.ok || !res.data) {
        setError(res.error || 'Unable to retrieve security questions.');
        return;
      }
      setRecoveryEmail(emailCheck.email);
      setRecoveryQuestions(res.data.questions);
      setRecoverySelections([
        { questionId: res.data.questions[0]?.id || '', answer: '' },
        { questionId: res.data.questions[1]?.id || '', answer: '' },
      ]);
      setRemainingAttempts(null);
      setRecoveryStep('questions');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRecoveryAnswers = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const [first, second] = recoverySelections;
    if (!first?.questionId || !second?.questionId) {
      setError('Please select two security questions.');
      return;
    }
    if (first.questionId === second.questionId) {
      setError('Please select two different security questions.');
      return;
    }
    if (!first.answer.trim() || !second.answer.trim()) {
      setError('Please provide answers for both selected security questions.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyRecoveryAnswers(recoveryEmail, [
        { questionId: first.questionId, answer: first.answer.trim() },
        { questionId: second.questionId, answer: second.answer.trim() },
      ]);

      if (!res.ok || !res.data) {
        if (typeof res.remainingAttempts === 'number') {
          setRemainingAttempts(res.remainingAttempts);
        }
        setError(res.error || 'Unable to verify your answers.');
        return;
      }

      setRecoveryToken(res.data.recoveryToken);
      setRecoveryExpiresAt(res.data.expiresAt);
      setRemainingAttempts(null);
      setRecoveryStep('reset');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const pwdCheck = evaluatePassword(newPassword);
    if (!pwdCheck.isValid) {
      setError(pwdCheck.error || 'Please choose a stronger password.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPasswordWithToken(recoveryEmail, recoveryToken, newPassword);
      if (!res.ok) {
        setError(res.error || 'Unable to update password.');
        return;
      }
      setRecoveryToken('');
      setNewPassword('');
      setConfirmNewPassword('');
      setRecoveryStep('done');
    } finally {
      setSubmitting(false);
    }
  };

  const currentRoleBadge =
    selectedRole === 'client'
      ? t(language, 'roleClientTitle')
      : isBrokerSignup
      ? t(language, 'roleBrokerTitle')
      : t(language, 'roleOwnerTitle');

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
                resetMessages();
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
                setSignupStep('role');
                setSelectedRole(null);
                setSelectedOwnerType(null);
                resetMessages();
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

          {warning && (
            <div className="mb-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <div className="flex items-start gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Your account was created and signed in, but security questions could not be
                  saved yet: {warning}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (pendingAuthUser) onAuthSuccess(pendingAuthUser);
                }}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                Continue to dashboard
              </button>
            </div>
          )}

          {/* ======================== LOGIN ======================== */}
          {mode === 'login' && (
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {t(language, 'authLoginTitle')}
              </h2>
              <p className="mt-1 text-xs text-slate-500">{t(language, 'authLoginSubtitle')}</p>

              <form onSubmit={handleLoginSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'emailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      {t(language, 'passwordLabel')}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setRecoveryEmail(loginEmail.trim());
                        resetForgotState();
                        resetMessages();
                      }}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t(language, 'login')}
                </button>
              </form>
            </div>
          )}

          {/* ======================== FORGOT PASSWORD ======================== */}
          {mode === 'forgot' && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetMessages();
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to login
              </button>

              <div className="mt-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Recover your password
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verify your email and answer 2 of your configured security questions.
                  </p>
                </div>
              </div>

              {recoveryStep === 'email' && (
                <form
                  onSubmit={handleRequestRecoveryQuestions}
                  noValidate
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Registered email address
                    </label>
                    <input
                      type="email"
                      required
                      value={recoveryEmail}
                      onChange={(e) => setRecoveryEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Continue to security questions
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {recoveryStep === 'questions' && (
                <form
                  onSubmit={handleVerifyRecoveryAnswers}
                  noValidate
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 text-xs text-teal-900">
                    Select and answer any <strong>{REQUIRED_RECOVERY_ANSWERS}</strong> of your
                    configured security questions.
                    {typeof remainingAttempts === 'number' && (
                      <span className="ml-1 font-semibold text-rose-700">
                        ({remainingAttempts} attempt{remainingAttempts === 1 ? '' : 's'} remaining)
                      </span>
                    )}
                  </div>

                  {recoverySelections.map((sel, index) => (
                    <div
                      key={index}
                      className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <label className="block text-xs font-bold text-slate-700">
                        Security question #{index + 1}
                      </label>
                      <select
                        value={sel.questionId}
                        onChange={(e) =>
                          updateRecoverySelection(index, 'questionId', e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <option value="">Select a question...</option>
                        {recoveryQuestions.map((q) => {
                          const usedElsewhere = recoverySelections.some(
                            (other, otherIdx) => otherIdx !== index && other.questionId === q.id
                          );
                          return (
                            <option key={q.id} value={q.id} disabled={usedElsewhere}>
                              {getQuestionLabel(q)}
                            </option>
                          );
                        })}
                      </select>
                      <input
                        type="text"
                        required
                        value={sel.answer}
                        onChange={(e) => updateRecoverySelection(index, 'answer', e.target.value)}
                        placeholder="Enter your answer"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  ))}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryStep('email');
                        resetMessages();
                      }}
                      className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Change email
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Verify answers
                    </button>
                  </div>
                </form>
              )}

              {recoveryStep === 'reset' && (
                <form onSubmit={handleResetPasswordSubmit} noValidate className="mt-5 space-y-4">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    Identity verified. Create your new password below.
                    {recoveryExpiresAt && (
                      <span className="block mt-1 text-[11px] text-emerald-700">
                        Recovery authorization expires at{' '}
                        {new Date(recoveryExpiresAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        (valid for 10 minutes).
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      New password
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create a strong password"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                    <PasswordRequirements password={newPassword} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Confirm new password
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Update password
                  </button>
                </form>
              )}

              {recoveryStep === 'done' && (
                <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
                  <h3 className="text-base font-extrabold text-slate-900">
                    Password updated successfully
                  </h3>
                  <p className="text-xs text-slate-600">
                    You can now log in with your new password. Your old password no longer works.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail(recoveryEmail);
                      setLoginPassword('');
                      setMode('login');
                      resetForgotState();
                      resetMessages();
                    }}
                    className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    Return to login
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ======================== SIGNUP STEP 1: CLIENT OR OWNER ======================== */}
          {mode === 'signup' && signupStep === 'role' && (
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
                    setSelectedOwnerType(null);
                    setSignupStep('details');
                    resetMessages();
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
                    setSelectedRole('owner');
                    setSelectedOwnerType(null);
                    setSignupStep('ownerType');
                    resetMessages();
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
          )}

          {/* ======================== SIGNUP STEP 1b: LANDLORD OR BROKER ======================== */}
          {mode === 'signup' && signupStep === 'ownerType' && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  setSelectedOwnerType(null);
                  setSignupStep('role');
                  resetMessages();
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
                    setSelectedOwnerType('landlord');
                    setSignupStep('details');
                    resetMessages();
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
                    setSelectedRole('owner');
                    setSelectedOwnerType('broker');
                    setSignupStep('details');
                    resetMessages();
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
          )}

          {/* ======================== SIGNUP STEP 2: ACCOUNT DETAILS ======================== */}
          {mode === 'signup' && signupStep === 'details' && selectedRole && (
            <form onSubmit={handleAdvanceToSecurity} noValidate className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep(selectedRole === 'client' ? 'role' : 'ownerType');
                    resetMessages();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t(language, 'backToRoles')}
                </button>
                <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                  {currentRoleBadge} · Step 1 of 2
                </span>
              </div>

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
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'emailLabel')}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {t(language, 'passwordLabel')}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                  <PasswordRequirements password={password} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Confirm password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* CLIENT SPECIFIC FIELDS */}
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
                        {t(language, 'filterDuration')}
                      </label>
                      <select
                        value={preferredDuration}
                        onChange={(e) => setPreferredDuration(e.target.value as StayDuration)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <option value="flexible">{t(language, 'durationFlexible')}</option>
                        <option value="short">{t(language, 'durationShort')}</option>
                        <option value="6_months">{t(language, 'duration6Mo')}</option>
                        <option value="1_year_plus">{t(language, 'duration1Yr')}</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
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

              {/* BROKER SPECIFIC FIELDS (credentials saved without auto-verification) */}
              {isBrokerSignup && (
                <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-teal-800">
                    Broker Credentials
                  </h3>
                  <p className="text-[11px] text-teal-900">
                    Your broker license credentials will be saved with your profile. Broker
                    verification will be completed in a future review step (accounts start as
                    unverified).
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {t(language, 'brokerLicenseLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        placeholder="AA-BRK-2026-4410"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono uppercase"
                      />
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
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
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
                        placeholder="Rental broker serving Addis Ababa..."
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

              {/* LANDLORD SPECIFIC FIELDS */}
              {isLandlordSignup && (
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
              >
                Next: Set up security questions
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* ======================== SIGNUP STEP 3: SECURITY QUESTIONS ======================== */}
          {mode === 'signup' && signupStep === 'security' && selectedRole && (
            <form onSubmit={handleFinalSignupSubmit} noValidate className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep('details');
                    resetMessages();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to details
                </button>
                <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
                  {currentRoleBadge} · Step 2 of 2
                </span>
              </div>

              <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <KeyRound className="h-4 w-4 text-teal-600" />
                  Security Questions Setup
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Choose {REQUIRED_SECURITY_QUESTIONS} different security questions and confirm your
                  answers. Answers are securely hashed on the backend and used if you ever need to
                  recover your password (2 correct answers required).
                </p>
              </div>

              <div className="space-y-3">
                {securityDrafts.map((draft, index) => (
                  <div
                    key={index}
                    className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <label className="block text-xs font-bold text-slate-700">
                      Question #{index + 1}
                    </label>
                    <select
                      required
                      value={draft.questionId}
                      onChange={(e) =>
                        updateSecurityDraft(index, 'questionId', e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <option value="">Select a predefined question...</option>
                      {questionCatalog.map((q) => {
                        const alreadyUsed = securityDrafts.some(
                          (other, otherIdx) => otherIdx !== index && other.questionId === q.id
                        );
                        return (
                          <option key={q.id} value={q.id} disabled={alreadyUsed}>
                            {getQuestionLabel(q)}
                          </option>
                        );
                      })}
                    </select>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={draft.answer}
                        onChange={(e) => updateSecurityDraft(index, 'answer', e.target.value)}
                        placeholder="Your answer"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={draft.confirmAnswer}
                        onChange={(e) =>
                          updateSecurityDraft(index, 'confirmAnswer', e.target.value)
                        }
                        placeholder="Confirm answer"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {t(language, 'createAccount')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
