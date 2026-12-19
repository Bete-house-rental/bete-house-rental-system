import { supabase } from '../lib/supabase';
import { User, UserRole } from '../types';

interface ProfileRow {
  id: string;
  role: UserRole;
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
  requiresEmailConfirmation?: boolean;
}

export function mapProfile(row: ProfileRow): User {
  return {
    id: row.id,
    role: row.role,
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
    return { ok: false, error: error?.message || 'Unable to sign in.' };
  }

  try {
    const profile = await fetchUserProfile(data.user.id);
    if (!profile) return { ok: false, error: 'Your account profile is not ready yet. Please try again.' };
    return { ok: true, data: profile };
  } catch (profileError) {
    return { ok: false, error: profileError instanceof Error ? profileError.message : 'Unable to load your profile.' };
  }
}

export async function signUp(input: SignUpInput): Promise<AuthResult<User>> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const phone = input.phone.trim();

  if (!name || !phone || !email || !input.password) {
    return { ok: false, error: 'Complete all required fields.' };
  }
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (input.password.length < 8) {
    return { ok: false, error: 'Your password must contain at least 8 characters.' };
  }

  const metadata: Record<string, unknown> = {
    role: input.role,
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
    options: { data: metadata },
  });

  if (error) return { ok: false, error: error.message };
  if (!data.user) return { ok: false, error: 'Supabase did not return a user account.' };

  if (!data.session) {
    return {
      ok: true,
      requiresEmailConfirmation: true,
    };
  }

  try {
    const profile = await fetchUserProfile(data.user.id);
    if (!profile) return { ok: false, error: 'Your account was created, but its profile is not available yet. Please sign in again.' };
    return { ok: true, data: profile };
  } catch (profileError) {
    return { ok: false, error: profileError instanceof Error ? profileError.message : 'Account created, but the profile could not be loaded.' };
  }
}

export async function signOut(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut();
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function restoreSession(): Promise<User | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) return null;
  return fetchUserProfile(data.session.user.id);
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(normalizedEmail)) {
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
