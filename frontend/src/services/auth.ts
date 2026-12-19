import type { Session } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabase } from '../lib/supabase';
import { OwnerType, StayDuration, User, UserRole } from '../types';
import {
  PREDEFINED_SECURITY_QUESTIONS,
  SecurityQuestionOption,
  evaluatePassword,
  validateEmail,
  RECOVERY_SECURITY_QUESTION_IDS,
} from '../utils/authValidation';

interface ProfileRow {
  id: string;
  role: 'client' | 'owner' | 'broker';
  owner_type?: OwnerType | null;
  full_name: string;
  email: string;
  phone: string;
  phone_private: boolean | null;
  preferred_sub_city: string | null;
  budget_max: number | null;
  preferred_furnished: 'any' | 'furnished' | 'unfurnished' | null;
  preferred_duration: StayDuration | null;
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
  role: UserRole;
  ownerType?: OwnerType;
  name: string;
  email: string;
  phone: string;
  password: string;
  // Client fields
  phonePrivate?: boolean;
  preferredSubCity?: string;
  budgetMax?: number;
  preferredFurnished?: 'any' | 'furnished' | 'unfurnished';
  preferredDuration?: StayDuration;
  householdSize?: string;
  // Broker fields (verification is NOT performed in this sprint)
  licenseNumber?: string;
  licenseAuthority?: string;
  operatingSubCities?: string[];
  specialization?: string;
  allowDirectText?: boolean;
  bio?: string;
  // Landlord fields
  ownerSubCity?: string;
  ownerRentEstimate?: number;
  // Security questions (3 distinct questions)
  securityQuestions: { questionId: string; answer: string }[];
}

export interface AuthResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
  warning?: string;
  remainingAttempts?: number;
  locked?: boolean;
}

function getRecoveryEndpoint(): string {
  return `${SUPABASE_URL}/functions/v1/password-recovery`;
}

async function callRecoveryFunction<T extends Record<string, unknown>>(
  body: Record<string, unknown>,
  accessToken?: string
): Promise<{ status: number; payload: T & { ok?: boolean; error?: string; locked?: boolean; remainingAttempts?: number } }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${accessToken || SUPABASE_ANON_KEY}`,
  };

  const response = await fetch(getRecoveryEndpoint(), {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as T & {
    ok?: boolean;
    error?: string;
    locked?: boolean;
    remainingAttempts?: number;
  };
  return { status: response.status, payload };
}

function normalizeRoleFields(
  rawRole: ProfileRow['role'],
  rawOwnerType?: OwnerType | null
): { role: UserRole; ownerType?: OwnerType } {
  if (rawRole === 'broker') {
    return { role: 'owner', ownerType: 'broker' };
  }
  if (rawRole === 'owner') {
    return {
      role: 'owner',
      ownerType: rawOwnerType === 'broker' ? 'broker' : 'landlord',
    };
  }
  return { role: 'client', ownerType: undefined };
}

export function mapProfileRowToUser(row: ProfileRow): User {
  const { role, ownerType } = normalizeRoleFields(row.role, row.owner_type);
  return {
    id: row.id,
    role,
    ownerType,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
    phonePrivate: Boolean(row.phone_private),
    preferredSubCity: row.preferred_sub_city ?? undefined,
    budgetMax: row.budget_max ?? undefined,
    preferredFurnished: row.preferred_furnished ?? undefined,
    preferredDuration: row.preferred_duration ?? undefined,
    householdSize: row.household_size ?? undefined,
    licenseNumber: row.license_number ?? undefined,
    licenseAuthority: row.license_authority ?? undefined,
    isLicensedVerified: Boolean(row.is_licensed_verified),
    operatingSubCities: row.operating_sub_cities ?? [],
    specialization: row.specialization ?? undefined,
    allowDirectText: row.allow_direct_text ?? true,
    bio: row.bio ?? undefined,
    commissionNote: row.commission_note ?? undefined,
    ownerSubCity: row.owner_sub_city ?? undefined,
    ownerRentEstimate: row.owner_rent_estimate ?? undefined,
    ...(role === 'owner' && ownerType === 'broker' ? { clientOwnerIds: [] } : {}),
    ...(role === 'owner' && ownerType === 'landlord' ? { connectedBrokerIds: [] } : {}),
  };
}

function buildUserFromSessionMetadata(sessionUser: Session['user']): User {
  const meta = (sessionUser.user_metadata || {}) as Record<string, unknown>;
  const rawRole = meta.role === 'owner' || meta.role === 'broker' ? meta.role : 'client';
  const rawOwnerType = meta.owner_type === 'broker' || meta.owner_type === 'landlord'
    ? meta.owner_type
    : undefined;
  const { role, ownerType } = normalizeRoleFields(rawRole, rawOwnerType);

  return {
    id: sessionUser.id,
    role,
    ownerType,
    name:
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : (sessionUser.email || '').split('@')[0] || 'User',
    email: sessionUser.email || '',
    phone: typeof meta.phone === 'string' ? meta.phone : '',
    createdAt: sessionUser.created_at || new Date().toISOString(),
    phonePrivate: Boolean(meta.phone_private),
    preferredSubCity: typeof meta.preferred_sub_city === 'string' ? meta.preferred_sub_city : undefined,
    budgetMax: typeof meta.budget_max === 'number' ? meta.budget_max : undefined,
    preferredFurnished:
      meta.preferred_furnished === 'furnished' ||
      meta.preferred_furnished === 'unfurnished' ||
      meta.preferred_furnished === 'any'
        ? meta.preferred_furnished
        : undefined,
    preferredDuration:
      meta.preferred_duration === 'flexible' ||
      meta.preferred_duration === 'short' ||
      meta.preferred_duration === '6_months' ||
      meta.preferred_duration === '1_year_plus'
        ? meta.preferred_duration
        : undefined,
    householdSize: typeof meta.household_size === 'string' ? meta.household_size : undefined,
    licenseNumber: typeof meta.license_number === 'string' ? meta.license_number : undefined,
    licenseAuthority: typeof meta.license_authority === 'string' ? meta.license_authority : undefined,
    isLicensedVerified: false,
    operatingSubCities: Array.isArray(meta.operating_sub_cities)
      ? meta.operating_sub_cities.filter((item): item is string => typeof item === 'string')
      : [],
    specialization: typeof meta.specialization === 'string' ? meta.specialization : undefined,
    allowDirectText: meta.allow_direct_text !== false,
    bio: typeof meta.bio === 'string' ? meta.bio : undefined,
    ownerSubCity: typeof meta.owner_sub_city === 'string' ? meta.owner_sub_city : undefined,
    ownerRentEstimate: typeof meta.owner_rent_estimate === 'number' ? meta.owner_rent_estimate : undefined,
  };
}

export async function fetchUserProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('Failed to fetch user profile:', error.message);
    return null;
  }
  if (!data) return null;
  return mapProfileRowToUser(data as ProfileRow);
}

export async function fetchSecurityQuestionCatalog(): Promise<SecurityQuestionOption[]> {
  try {
    const { data, error } = await supabase
      .from('security_question_catalog')
      .select('id, label_en, label_am')
      .eq('is_active', true);

    if (error || !data || data.length === 0) {
      return PREDEFINED_SECURITY_QUESTIONS.filter((item) =>
        (RECOVERY_SECURITY_QUESTION_IDS as readonly string[]).includes(item.id)
      );
    }
    const catalog = data as SecurityQuestionOption[];
    return catalog.filter((item) =>
      (RECOVERY_SECURITY_QUESTION_IDS as readonly string[]).includes(item.id)
    );
  } catch {
    return PREDEFINED_SECURITY_QUESTIONS.filter((item) =>
      (RECOVERY_SECURITY_QUESTION_IDS as readonly string[]).includes(item.id)
    );
  }
}

export async function setupSecurityQuestions(
  accessToken: string,
  items: { questionId: string; answer: string }[]
): Promise<AuthResult> {
  try {
    const { status, payload } = await callRecoveryFunction(
      { action: 'setup-security-questions', items },
      accessToken
    );

    if (status < 200 || status >= 300 || !payload.ok) {
      return {
        ok: false,
        error: payload.error || 'Unable to save security questions. Please try again.',
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Could not reach the password-recovery Edge Function to save security questions. Make sure backend/supabase/migrations/security_questions.sql and the Edge Function are deployed.',
    };
  }
}

export async function registerWithSupabase(input: SignUpInput): Promise<AuthResult<User>> {
  const emailCheck = validateEmail(input.email);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error };
  }

  const trimmedName = input.name.trim();
  const trimmedPhone = input.phone.trim();
  if (!trimmedName) {
    return { ok: false, error: 'Full name is required.' };
  }
  if (!trimmedPhone) {
    return { ok: false, error: 'Phone number is required.' };
  }

  const passwordCheck = evaluatePassword(input.password);
  if (!passwordCheck.isValid) {
    return { ok: false, error: passwordCheck.error };
  }

  const ownerType: OwnerType | undefined =
    input.role === 'owner'
      ? input.ownerType === 'broker'
        ? 'broker'
        : 'landlord'
      : undefined;

  if (input.role === 'owner' && ownerType === 'broker' && !(input.licenseNumber || '').trim()) {
    return { ok: false, error: 'Broker license number is required.' };
  }

  // Never send is_licensed_verified or passwords in profile/user metadata.
  const metadata: Record<string, unknown> = {
    role: input.role,
    ...(ownerType ? { owner_type: ownerType } : {}),
    full_name: trimmedName,
    phone: trimmedPhone,
    phone_private: Boolean(input.phonePrivate),
    ...(input.role === 'client'
      ? {
          preferred_sub_city: input.preferredSubCity || 'Bole',
          budget_max: input.budgetMax || 40000,
          preferred_furnished: input.preferredFurnished || 'any',
          preferred_duration: input.preferredDuration || 'flexible',
          household_size: input.householdSize || '1-2 people',
        }
      : {}),
    ...(input.role === 'owner' && ownerType === 'broker'
      ? {
          license_number: (input.licenseNumber || '').trim().toUpperCase(),
          license_authority:
            (input.licenseAuthority || '').trim() || 'Addis Ababa Trade & Industry Bureau',
          operating_sub_cities:
            input.operatingSubCities && input.operatingSubCities.length > 0
              ? input.operatingSubCities
              : ['Bole', 'Yeka'],
          specialization:
            (input.specialization || '').trim() || 'Residential & Apartments',
          allow_direct_text: input.allowDirectText ?? true,
          bio: (input.bio || '').trim(),
        }
      : {}),
    ...(input.role === 'owner' && ownerType === 'landlord'
      ? {
          owner_sub_city: input.ownerSubCity || 'Bole',
          owner_rent_estimate: input.ownerRentEstimate || 35000,
        }
      : {}),
  };

  const { data, error } = await supabase.auth.signUp({
    email: emailCheck.email,
    password: input.password,
    options: { data: metadata },
  });

  if (error) {
    return { ok: false, error: error.message || 'Registration failed.' };
  }

  if (!data.user) {
    return { ok: false, error: 'Registration failed. No user account was returned.' };
  }

  if (!data.session) {
    return {
      ok: false,
      error:
        'Account created, but no session was returned. Turn OFF "Confirm email" in Supabase Dashboard → Authentication → Providers → Email.',
    };
  }

  let warning: string | undefined;
  const sqResult = await setupSecurityQuestions(data.session.access_token, input.securityQuestions);
  if (!sqResult.ok) {
    warning = sqResult.error;
  }

  const profile = (await fetchUserProfile(data.user.id)) || buildUserFromSessionMetadata(data.user);
  return { ok: true, data: profile, warning };
}

export async function loginWithSupabase(
  rawEmail: string,
  password: string
): Promise<AuthResult<User>> {
  const emailCheck = validateEmail(rawEmail);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error };
  }
  if (!password) {
    return { ok: false, error: 'Password is required.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailCheck.email,
    password,
  });

  if (error) {
    return {
      ok: false,
      error:
        error.message === 'Invalid login credentials'
          ? 'Invalid email or password.'
          : error.message || 'Login failed.',
    };
  }

  if (!data.user) {
    return { ok: false, error: 'Login failed. Please try again.' };
  }

  const profile = (await fetchUserProfile(data.user.id)) || buildUserFromSessionMetadata(data.user);
  return { ok: true, data: profile };
}

export async function logoutFromSupabase(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, error: error.message || 'Logout failed.' };
  }
  return { ok: true };
}

export async function restoreSessionUser(): Promise<User | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) {
    return null;
  }
  return (await fetchUserProfile(data.session.user.id)) || buildUserFromSessionMetadata(data.session.user);
}

export function subscribeToAuthChanges(
  onUserChanged: (user: User | null) => void
): () => void {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session?.user) {
      onUserChanged(null);
      return;
    }
    const profile = (await fetchUserProfile(session.user.id)) || buildUserFromSessionMetadata(session.user);
    onUserChanged(profile);
  });

  return () => {
    subscription.unsubscribe();
  };
}

export async function requestRecoveryQuestions(
  rawEmail: string
): Promise<AuthResult<{ questions: SecurityQuestionOption[]; requiredCorrect: number }>> {
  const emailCheck = validateEmail(rawEmail);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error };
  }

  try {
    const { status, payload } = await callRecoveryFunction<{
      questions?: SecurityQuestionOption[];
      requiredCorrect?: number;
    }>({
      action: 'request-questions',
      email: emailCheck.email,
    });

    if (status < 200 || status >= 300 || !payload.ok || !payload.questions) {
      return {
        ok: false,
        error: payload.error || 'Unable to load security questions right now.',
      };
    }

    return {
      ok: true,
      data: {
        questions: payload.questions,
        requiredCorrect: payload.requiredCorrect ?? 2,
      },
    };
  } catch {
    return {
      ok: false,
      error:
        'Could not reach the password-recovery Edge Function. Please ensure it is deployed in Supabase.',
    };
  }
}

export async function verifyRecoveryAnswers(
  rawEmail: string,
  answers: { questionId: string; answer: string }[]
): Promise<AuthResult<{ recoveryToken: string; expiresAt: string }>> {
  const emailCheck = validateEmail(rawEmail);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error };
  }

  try {
    const { status, payload } = await callRecoveryFunction<{
      recoveryToken?: string;
      expiresAt?: string;
    }>({
      action: 'verify-answers',
      email: emailCheck.email,
      answers,
    });

    if (status < 200 || status >= 300 || !payload.ok || !payload.recoveryToken) {
      return {
        ok: false,
        error: payload.error || 'Unable to verify your answers. Please try again.',
        locked: Boolean(payload.locked),
        remainingAttempts: payload.remainingAttempts,
      };
    }

    return {
      ok: true,
      data: {
        recoveryToken: payload.recoveryToken,
        expiresAt: payload.expiresAt || '',
      },
    };
  } catch {
    return {
      ok: false,
      error:
        'Could not reach the password-recovery Edge Function. Please ensure it is deployed in Supabase.',
    };
  }
}

export async function resetPasswordWithToken(
  rawEmail: string,
  recoveryToken: string,
  newPassword: string
): Promise<AuthResult> {
  const emailCheck = validateEmail(rawEmail);
  if (!emailCheck.valid) {
    return { ok: false, error: emailCheck.error };
  }

  const pwdCheck = evaluatePassword(newPassword);
  if (!pwdCheck.isValid) {
    return { ok: false, error: pwdCheck.error };
  }

  try {
    const { status, payload } = await callRecoveryFunction({
      action: 'reset-password',
      email: emailCheck.email,
      recoveryToken,
      newPassword,
    });

    if (status < 200 || status >= 300 || !payload.ok) {
      return {
        ok: false,
        error: payload.error || 'Unable to reset password. Your recovery session may have expired.',
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Could not reach the password-recovery Edge Function. Please ensure it is deployed in Supabase.',
    };
  }
}
