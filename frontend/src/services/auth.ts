import { supabase } from '../lib/supabase';
import { User, UserRole } from '../types';
import { evaluatePassword, validateEmail } from '../utils/authValidation';

interface ProfileRow {
  id: string;
  role: UserRole;
  owner_type: 'broker' | 'landlord' | null;
  full_name: string;
  email: string;
  phone: string;
  phone_private: boolean | null;
  preferred_sub_city: string | null;
  budget_max: number | null;
  preferred_furnished: User['preferredFurnished'] | null;
  preferred_duration: User['preferredDuration'] | null;
  household_size: string | null;
  license_number: string | null;
  license_authority: string | null;
  is_licensed_verified: boolean | null;
  operating_sub_cities: string[] | null;
  specialization: string | null;
  allow_direct_text: boolean | null;
  bio: string | null;
  commission_note: string | null;
  owner_sub_city: string | null;
  owner_rent_estimate: number | null;
  created_at: string;
}

export interface SignUpInput {
  securityQuestions: { questionId: string; answer: string }[];
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  password: string;
  phonePrivate?: boolean;
  preferredSubCity?: string;
  budgetMax?: number;
  preferredFurnished?: User['preferredFurnished'];
  preferredDuration?: User['preferredDuration'];
  householdSize?: string;
  licenseNumber?: string;
  licenseAuthority?: string;
  operatingSubCities?: string[];
  specialization?: string;
  allowDirectText?: boolean;
  bio?: string;
  ownerSubCity?: string;
  ownerRentEstimate?: number;
}

export interface AuthResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function mapProfile(row: ProfileRow): User {
  return {
    id: row.id,
    // Aron stores brokers as role='owner' with owner_type='broker'.
    // Normalize that database representation to the UI's existing broker role.
    role: row.role === 'owner' && row.owner_type === 'broker' ? 'broker' : row.role,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
    phonePrivate: Boolean(row.phone_private),
    preferredSubCity: row.preferred_sub_city || undefined,
    budgetMax: row.budget_max ?? undefined,
    preferredFurnished: row.preferred_furnished || undefined,
    preferredDuration: row.preferred_duration || undefined,
    householdSize: row.household_size || undefined,
    licenseNumber: row.license_number || undefined,
    licenseAuthority: row.license_authority || undefined,
    isLicensedVerified: Boolean(row.is_licensed_verified),
    operatingSubCities: row.operating_sub_cities || [],
    specialization: row.specialization || undefined,
    allowDirectText: row.allow_direct_text ?? true,
    bio: row.bio || undefined,
    commissionNote: row.commission_note || undefined,
    ownerSubCity: row.owner_sub_city || undefined,
    ownerRentEstimate: row.owner_rent_estimate ?? undefined,
  };
}

export async function fetchUserProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapProfile(data as ProfileRow) : null;
}

function explainAuthSetupError(message: string): string {
  const normalized = message.toLowerCase();
  if (
    normalized.includes('database error saving new user') ||
    normalized.includes('could not find the table') ||
    normalized.includes('relation "profiles" does not exist') ||
    normalized.includes('schema cache')
  ) {
    return 'Bete authentication is not fully configured in Supabase. The base schema and Sprint 1–2 setup scripts must be applied, including the on_auth_user_created profile trigger. Ask the project administrator to complete backend/supabase/SPRINT_1_2_SETUP.md.';
  }
  return message;
}

async function clearIncompleteAuthSession(): Promise<void> {
  // Only clear this browser's session. A failed setup in one tab must not
  // revoke valid sessions on the user's other tabs or devices.
  await supabase.auth.signOut({ scope: 'local' });
}

const SECURITY_SETUP_URL = String(import.meta.env.VITE_SUPABASE_URL || '') + '/functions/v1/security-question-setup';
async function callSecuritySetup(action: 'stage' | 'finalize' | 'recover', payload: Record<string, unknown>, accessToken?: string): Promise<{ok:boolean;error?:string}> {
  try {
    const response = await fetch(SECURITY_SETUP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''), ...(accessToken ? { Authorization: 'Bearer ' + accessToken } : {}) }, body: JSON.stringify({ action, ...payload }) });
    const result = await response.json().catch(() => ({}));
    return response.ok && result.ok ? { ok: true } : { ok: false, error: result.error || 'Security-question setup failed.' };
  } catch { return { ok: false, error: 'Could not reach the security-question setup service. Please try again.' }; }
}

export async function signIn(email: string, password: string): Promise<AuthResult<User>> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, error: 'Enter your email and password.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error || !data.user) {
    const message = error?.message || 'Unable to sign in.';
    return { ok: false, error: explainAuthSetupError(message) };
  }

  try {
    const profile = await fetchUserProfile(data.user.id);
    if (!profile) {
      await clearIncompleteAuthSession();
      return { ok: false, error: 'Your Supabase login succeeded, but Bete could not find your profile. The on_auth_user_created trigger or profile permissions may be missing. Complete the Supabase setup in backend/supabase/SPRINT_1_2_SETUP.md, then try again.' };
    }
    if (data.user.user_metadata?.security_questions_required === true) {
      const securitySetup = await callSecuritySetup('finalize', {}, data.session?.access_token);
      if (!securitySetup.ok) { return { ok: false, error: securitySetup.error || 'Complete your security-question setup before continuing.' }; }
      const metadataUpdate = await supabase.auth.updateUser({ data: { security_questions_required: false, security_setup_nonce: null } });
      if (metadataUpdate.error) { await clearIncompleteAuthSession(); return { ok: false, error: 'Security questions were saved, but account setup could not be finalized. Please sign in again.' }; }
    }
    return { ok: true, data: profile };
  } catch (profileError) {
    await clearIncompleteAuthSession();
    const message = profileError instanceof Error ? profileError.message : 'Unable to load your profile.';
    return { ok: false, error: explainAuthSetupError(message) };
  }
}

export async function signUp(input: SignUpInput): Promise<AuthResult<User>> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const phone = input.phone.trim();

  if (!name || !phone || !email || !input.password) {
    return { ok: false, error: 'Complete all required fields.' };
  }
  const emailCheck = validateEmail(email);
  if (!emailCheck.valid) return { ok: false, error: emailCheck.error || 'Enter a valid email address.' };
  const passwordCheck = evaluatePassword(input.password);
  if (!passwordCheck.isValid) return { ok: false, error: passwordCheck.error || 'Choose a stronger password.' };
  if (!['client', 'owner', 'broker'].includes(input.role)) {
    return { ok: false, error: 'Choose a supported account role.' };
  }
  if (!Array.isArray(input.securityQuestions) || input.securityQuestions.length !== 3 ||
      input.securityQuestions.some((item) => !item.questionId?.trim() || !item.answer?.trim()) ||
      new Set(input.securityQuestions.map((item) => item.questionId)).size !== 3) {
    return { ok: false, error: 'Choose three different security questions and provide an answer for each.' };
  }

  const securitySetupNonce = crypto.randomUUID() + crypto.randomUUID();
  const metadata: Record<string, unknown> = {
    role: input.role,
    security_questions_required: true,
    security_setup_nonce: securitySetupNonce,
    full_name: name,
    phone,
    phone_private: Boolean(input.phonePrivate),
  };

  if (input.role === 'client') {
    Object.assign(metadata, {
      preferred_sub_city: input.preferredSubCity || 'Bole',
      budget_max: input.budgetMax || 45000,
      preferred_furnished: input.preferredFurnished || 'any',
      preferred_duration: input.preferredDuration || 'flexible',
      household_size: input.householdSize || '2 Adults',
    });
  }

  if (input.role === 'broker') {
    Object.assign(metadata, {
      license_number: input.licenseNumber?.trim().toUpperCase() || '',
      license_authority: input.licenseAuthority || 'Addis Ababa Trade & Industry Bureau',
      operating_sub_cities: input.operatingSubCities || [],
      specialization: input.specialization || 'Residential Homes & Apartments',
      allow_direct_text: input.allowDirectText ?? true,
      bio: input.bio || '',
    });
  }

  if (input.role === 'owner') {
    Object.assign(metadata, {
      owner_sub_city: input.ownerSubCity || 'Bole',
      owner_rent_estimate: input.ownerRentEstimate || 35000,
    });
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: metadata,
    },
  });

  if (error) return { ok: false, error: explainAuthSetupError(error.message) };
  if (!data.user) return { ok: false, error: 'Supabase did not return a user account.' };

  // Supabase can return an existing user with no identities for duplicate
  // email signups. Never let that attempt overwrite the real signup's staged answers.
  if (!data.user.identities?.length) {
    return { ok: false, error: 'An account with this email already exists. Sign in instead.' };
  }

  // Stage only after Supabase has confirmed that this request created the user.
  // This prevents a duplicate signup attempt from replacing another attempt's nonce.
  const staged = await callSecuritySetup('stage', { email, registrationNonce: securitySetupNonce, items: input.securityQuestions });
  if (!staged.ok) {
    return { ok: false, error: 'Your account was created, but security questions could not be saved. Sign in and use security setup recovery to finish registration.' };
  }

  if (!data.session) {
    return { ok: false, error: 'Registration did not create an active session. Email confirmation may still be enabled in Supabase Auth; disable Confirm email for the BETE project, then try again.' };
  }

  try {
    const profile = await fetchUserProfile(data.user.id);
    if (!profile) {
      await clearIncompleteAuthSession();
      return { ok: false, error: 'Your account was created, but Bete could not find its profile. The on_auth_user_created trigger may be missing. Complete the Supabase setup in backend/supabase/SPRINT_1_2_SETUP.md, then sign in again.' };
    }
    const securitySetup = await callSecuritySetup('finalize', {}, data.session.access_token);
    if (!securitySetup.ok) { await clearIncompleteAuthSession(); return { ok: false, error: securitySetup.error || 'Could not complete security-question setup.' }; }
    const metadataUpdate = await supabase.auth.updateUser({ data: { security_questions_required: false, security_setup_nonce: null } });
    if (metadataUpdate.error) { await clearIncompleteAuthSession(); return { ok: false, error: 'Security questions were saved, but account setup could not be finalized.' }; }
    return { ok: true, data: profile };
  } catch (profileError) {
    await clearIncompleteAuthSession();
    const message = profileError instanceof Error ? profileError.message : 'Account created, but the profile could not be loaded.';
    return { ok: false, error: explainAuthSetupError(message) };
  }
}


export async function recoverSecurityQuestions(items: { questionId: string; answer: string }[]): Promise<AuthResult> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: 'Your sign-in session expired. Please sign in again.' };
  const result = await callSecuritySetup('recover', { items }, token);
  if (!result.ok) return { ok: false, error: result.error || 'Could not recover security questions.' };
  const metadataUpdate = await supabase.auth.updateUser({ data: { security_questions_required: false, security_setup_nonce: null } });
  if (metadataUpdate.error) return { ok: false, error: 'Security questions were saved, but account setup could not be finalized. Please sign in again.' };
  return { ok: true };
}

export async function signOut(): Promise<AuthResult> {
  // Bete's logout is for the current browser session, not every device.
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function restoreSession(): Promise<User | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) return null;

  const sessionUser = data.session.user;

  // Load the profile before attempting any optional account-finalization work.
  // A temporary Edge Function/network failure must never destroy a valid
  // Supabase session and turn a refresh into an unexpected logout.
  let profile: User | null;
  try {
    profile = await fetchUserProfile(sessionUser.id);
  } catch (profileError) {
    console.error('BETE session profile restoration failed:', profileError);
    return null;
  }
  if (!profile) {
    console.error('BETE session exists but its profile row is missing:', sessionUser.id);
    return null;
  }

  if (sessionUser.user_metadata?.security_questions_required === true) {
    const securitySetup = await callSecuritySetup('finalize', {}, data.session.access_token);
    if (securitySetup.ok) {
      const metadataUpdate = await supabase.auth.updateUser({
        data: { security_questions_required: false, security_setup_nonce: null },
      });
      if (metadataUpdate.error) {
        console.error('BETE security setup metadata finalization failed:', metadataUpdate.error);
      }
    } else {
      // Keep the authenticated session. The security setup can be recovered
      // without forcing the user through a password sign-in after every refresh.
      console.error('BETE security-question finalization needs attention:', securitySetup.error);
    }
  }

  return profile;
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: window.location.origin,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function updateAccountPassword(password: string): Promise<AuthResult> {
  if (password.length < 8) {
    return { ok: false, error: 'Your new password must contain at least 8 characters.' };
  }
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, error: error.message } : { ok: true };
}
