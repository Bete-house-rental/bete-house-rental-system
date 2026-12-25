import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppNotification,
  BrokerMatchRequest,
  ChatMessage,
  HouseListing,
  Language,
  ListingStatus,
  PublicHousePreview,
  RentalRequest,
  SearchFilters,
  User,
  UserRole,
} from '../types';
import { supabase } from '../lib/supabase';
import { fetchUserProfile, requestPasswordReset as sendResetEmail, restoreSession, signIn, signOut, signUp, updateAccountPassword } from '../services/auth';
import {
  loadWorkspace,
  mapBrokerRequestRow,
  mapHouseRow,
  mapMessageRow,
  mapNotificationRow,
  mapRentalRequestRow,
} from '../services/appData';

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  subCity: 'all',
  neighborhood: '',
  furnished: 'all',
  guestHouse: 'all',
  minPrice: '',
  maxPrice: '',
  minBedrooms: '',
  maxBedrooms: '',
  minBathrooms: '',
  maxBathrooms: '',
  minArea: '',
  maxArea: '',
  duration: 'all',
  status: 'all',
  sortBy: 'recent',
};

export interface RegisterPayload {
  role: UserRole;
  securityQuestions: { questionId: string; answer: string }[];
  name: string;
  email: string;
  phone: string;
  password: string;
  phonePrivate?: boolean;
  preferredSubCity?: string;
  budgetMax?: number;
  preferredFurnished?: 'any' | 'furnished' | 'unfurnished';
  preferredDuration?: 'flexible' | 'short' | '6_months' | '1_year_plus';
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

export interface CreateHousePayload {
  title: string;
  titleAm?: string;
  description: string;
  descriptionAm?: string;
  address: string;
  subCity: string;
  neighborhood: string;
  priceMonthly: number;
  furnished: boolean;
  isGuestHouse: boolean;
  bedrooms: number;
  bathrooms: number;
  areaSqm: number;
  stayDurationNote: 'flexible' | 'short' | '6_months' | '1_year_plus';
  images: string[];
  mapLat: number;
  mapLng: number;
  googleMapsUrl: string;
  ownerClientId?: string;
}

interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface FollowedHouseHistory {
  id: string; title: string; titleAm?: string | null; priceMonthly: number; status: string;
  subCity?: string | null; neighborhood?: string | null; removedAt: string;
}

interface AppContextValue {
  language: Language;
  toggleLanguage: () => void;
  setLanguage: (lang: Language) => void;
  users: User[];
  currentUser: User | null;
  houses: HouseListing[];
  publicPreviews: PublicHousePreview[];
  rentalRequests: RentalRequest[];
  brokerRequests: BrokerMatchRequest[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  followedHouseIds: string[];
  followedHouseHistory: FollowedHouseHistory[];
  dismissFollowedHouseHistory: (historyId: string) => Promise<ActionResult>;
  filters: SearchFilters;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  resetFilters: () => void;
  authLoading: boolean;
  passwordRecovery: boolean;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  updatePassword: (password: string) => Promise<ActionResult>;
  dismissPasswordRecovery: () => void;
  dataLoading: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;
  login: (email: string, password: string) => Promise<ActionResult<User>>;
  register: (payload: RegisterPayload) => Promise<ActionResult<User>>;
  logout: () => Promise<void>;
  toggleFollowHouse: (houseId: string) => Promise<ActionResult>;
  createHouse: (payload: CreateHousePayload) => Promise<ActionResult<HouseListing>>;
  updateHouseStatus: (houseId: string, status: ListingStatus) => Promise<ActionResult>;
  updateHousePrice: (houseId: string, newPrice: number) => Promise<ActionResult>;
  updateHouse: (houseId: string, updates: Partial<Pick<HouseListing, 'title' | 'titleAm' | 'description' | 'descriptionAm' | 'address' | 'subCity' | 'neighborhood' | 'priceMonthly' | 'furnished' | 'isGuestHouse' | 'bedrooms' | 'bathrooms' | 'areaSqm' | 'stayDurationNote' | 'googleMapsUrl'>>) => Promise<ActionResult>;
  deleteHouse: (houseId: string) => Promise<ActionResult>;
  updateProfile: (updates: Partial<Pick<User, 'name' | 'phone' | 'agencyName' | 'phonePrivate' | 'preferredSubCity' | 'budgetMax' | 'preferredFurnished' | 'preferredDuration' | 'householdSize' | 'ownerSubCity' | 'ownerRentEstimate' | 'operatingSubCities' | 'specialization' | 'allowDirectText' | 'bio' | 'commissionNote'>>) => Promise<ActionResult>;
  getUserById: (id: string) => User | undefined;
  sendRentalRequest: (houseId: string, desiredDuration: string, moveInDate: string, initialMessage: string) => Promise<ActionResult<RentalRequest>>;
  updateRentalRequestStatus: (requestId: string, status: RentalRequest['status']) => Promise<ActionResult>;
  sendBrokerMatchRequest: (brokerId: string, houseLocation: string, expectedRent: number, isFurnished: boolean, isGuestHouse: boolean, propertyType: string, notes: string) => Promise<ActionResult>;
  respondToBrokerRequest: (requestId: string, accept: boolean) => Promise<ActionResult>;
  sendMessage: (threadKey: string, receiverId: string, text: string, houseId?: string) => Promise<ActionResult>;
  markNotificationRead: (notificationId: string) => Promise<ActionResult>;
  markAllNotificationsRead: () => Promise<ActionResult>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  try {
    return localStorage.getItem('bete_language') === 'am' ? 'am' : 'en';
  } catch {
    return 'en';
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [houses, setHouses] = useState<HouseListing[]>([]);
  const [publicPreviews, setPublicPreviews] = useState<PublicHousePreview[]>([]);
  const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>([]);
  const [brokerRequests, setBrokerRequests] = useState<BrokerMatchRequest[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [followedHouseIds, setFollowedHouseIds] = useState<string[]>([]);
  const [followedHouseHistory, setFollowedHouseHistory] = useState<FollowedHouseHistory[]>([]);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem('bete_language', next);
    } catch {
      // Language preference is optional.
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'am' : 'en');
  }, [language, setLanguage]);

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const applyWorkspace = useCallback((data: Awaited<ReturnType<typeof loadWorkspace>>) => {
    setUsers(data.users);
    setHouses(data.houses);
    setPublicPreviews(data.publicPreviews);
    setRentalRequests(data.rentalRequests);
    setBrokerRequests(data.brokerRequests);
    setMessages(data.messages);
    setNotifications(data.notifications);
    setFollowedHouseIds(data.followedHouseIds);
    setDataError(null);
  }, []);

  const refreshData = useCallback(async () => {
    setDataLoading(true);
    try {
      const data = await loadWorkspace(currentUser?.id);
      applyWorkspace(data);
    } catch (error) {
      setDataError(errorMessage(error));
    } finally {
      setDataLoading(false);
    }
  }, [applyWorkspace, currentUser?.id]);

  const refreshDataRef = React.useRef(refreshData);
  useEffect(() => {
    refreshDataRef.current = refreshData;
  }, [refreshData]);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      setAuthLoading(true);
      try {
        const user = await restoreSession();
        if (!active) return;
        setCurrentUser(user);
        const workspace = await loadWorkspace(user?.id);
        if (active) applyWorkspace(workspace);
      } catch (error) {
        if (active) setDataError(errorMessage(error));
      } finally {
        if (active) {
          setAuthLoading(false);
          setDataLoading(false);
        }
      }
    };

    void restore();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
        return;
      }

      // Initial restoration is handled once by the restore() call above.
      // Explicit sign-in/sign-up handlers set the profile themselves. Running
      // restoreSession again on SIGNED_IN can race the security-question
      // finalization in signIn(), causing duplicate auth updates and revoked
      // refresh tokens.
      if (event !== 'SIGNED_OUT') return;

      setCurrentUser(null);
      void loadWorkspace(null).then((workspace) => {
        if (active) applyWorkspace(workspace);
      }).catch((error) => {
        if (active) setDataError(errorMessage(error));
      });
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [applyWorkspace]);

  useEffect(() => {
    if (!currentUser) return;
    const channel = supabase
      .channel('bete-live-' + currentUser.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'houses' }, () => {
        void refreshDataRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        void refreshDataRef.current();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + currentUser.id }, () => {
        void refreshDataRef.current();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [currentUser?.id]);

  useEffect(() => {
    let active = true;
    const loadFollowHistory = async () => {
      if (!currentUser) { setFollowedHouseHistory([]); return; }
      const { data, error } = await supabase.from('house_follow_history')
        .select('id,title,title_am,price_monthly,status,sub_city,neighborhood,removed_at')
        .eq('user_id', currentUser.id).order('removed_at', { ascending: false });
      if (!active) return;
      if (error) { if (!error.message.toLowerCase().includes('does not exist')) setDataError(error.message); return; }
      setFollowedHouseHistory((data || []).map((row: any) => ({
        id: row.id, title: row.title, titleAm: row.title_am, priceMonthly: Number(row.price_monthly),
        status: row.status, subCity: row.sub_city, neighborhood: row.neighborhood, removedAt: row.removed_at,
      })));
    };
    void loadFollowHistory();
    return () => { active = false; };
  }, [currentUser?.id]);

  const dismissFollowedHouseHistory = useCallback(async (historyId: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const { error } = await supabase.from('house_follow_history').delete().eq('id', historyId).eq('user_id', currentUser.id);
    if (error) return { ok: false, error: error.message };
    setFollowedHouseHistory((previous) => previous.filter((item) => item.id !== historyId));
    return { ok: true };
  }, [currentUser]);
  const getUserById = useCallback((id: string) => users.find((user) => user.id === id), [users]);

  const login = useCallback(async (email: string, password: string): Promise<ActionResult<User>> => {
    const result = await signIn(email, password);
    if (!result.ok || !result.data) return { ok: false, error: result.error || 'Login failed.' };
    setCurrentUser(result.data);
    try {
      applyWorkspace(await loadWorkspace(result.data.id));
    } catch (error) {
      setDataError(errorMessage(error));
    }
    return { ok: true, data: result.data };
  }, [applyWorkspace]);

  const register = useCallback(async (payload: RegisterPayload): Promise<ActionResult<User>> => {
    const result = await signUp(payload);
    if (!result.ok) {
      const message = result.error || 'Registration failed.';
      setDataError(message);
      return { ok: false, error: message };
    }
    if (result.data) {
      setCurrentUser(result.data);
      try {
        applyWorkspace(await loadWorkspace(result.data.id));
      } catch (error) {
        setDataError(errorMessage(error));
      }
    }
    return { ok: true, data: result.data };
  }, [applyWorkspace]);

  const logout = useCallback(async () => {
    const result = await signOut();
    if (!result.ok) {
      setDataError(result.error || 'Logout failed.');
      return;
    }
    setCurrentUser(null);
    setRentalRequests([]);
    setBrokerRequests([]);
    setMessages([]);
    setNotifications([]);
    setFollowedHouseIds([]);
    try {
      applyWorkspace(await loadWorkspace(null));
    } catch (error) {
      setDataError(errorMessage(error));
    }
  }, [applyWorkspace]);

  const requestPasswordReset = useCallback(async (email: string): Promise<ActionResult> => {
    const result = await sendResetEmail(email);
    if (!result.ok) return { ok: false, error: result.error || 'Could not send the reset email.' };
    return { ok: true };
  }, []);


  const updatePassword = useCallback(async (password: string): Promise<ActionResult> => {
    const result = await updateAccountPassword(password);
    if (!result.ok) return { ok: false, error: result.error || 'Could not update your password.' };
    setDataError(null);
    return { ok: true };
  }, []);
  const dismissPasswordRecovery = useCallback(() => setPasswordRecovery(false), []);

  const toggleFollowHouse = useCallback(async (houseId: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in to follow a listing.' };
    const alreadyFollowing = followedHouseIds.includes(houseId);
    if (alreadyFollowing) {
      const { error } = await supabase.from('house_followers')
        .delete()
        .eq('house_id', houseId)
        .eq('user_id', currentUser.id);
      if (error) {
        setDataError(error.message);
        return { ok: false, error: error.message };
      }
      setFollowedHouseIds((prev) => prev.filter((id) => id !== houseId));
      return { ok: true };
    }

    // The composite primary key and ignore-duplicate upsert make rapid or
    // repeated Follow clicks idempotent instead of surfacing a duplicate-key error.
    const { error } = await supabase.from('house_followers')
      .upsert({ house_id: houseId, user_id: currentUser.id }, { onConflict: 'user_id,house_id', ignoreDuplicates: true });
    if (error) {
      setDataError(error.message);
      return { ok: false, error: error.message };
    }
    setFollowedHouseIds((prev) => prev.includes(houseId) ? prev : [...prev, houseId]);
    return { ok: true };
  }, [currentUser, followedHouseIds]);

  const uploadListingImages = useCallback(async (images: string[], userId: string): Promise<string[]> => {
    // Storage RLS authorizes uploads against auth.uid(), so use the verified
    // Supabase session identity rather than relying only on the UI profile.
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const authenticatedUserId = authData.user?.id;
    if (authError || !authenticatedUserId) {
      throw new Error('Your sign-in session is no longer valid. Please sign in again before uploading property images.');
    }
    if (authenticatedUserId !== userId) {
      throw new Error('Your account session does not match the active Bete profile. Please sign out and sign in again, then retry the upload.');
    }

    const stored: string[] = [];
    for (const image of images) {
      if (!image.startsWith('data:')) {
        stored.push(image);
        continue;
      }
      const response = await fetch(image);
      const blob = await response.blob();
      if (blob.size > 5 * 1024 * 1024) throw new Error('Each property image must be 5 MB or smaller.');
      const extension = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      // The first folder segment must equal auth.uid() for the
      // "Authenticated users upload their own property images" policy.
      const filePath = authenticatedUserId + '/' + crypto.randomUUID() + '.' + extension;
      const { error } = await supabase.storage.from('property-images').upload(filePath, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: false,
      });
      if (error) throw new Error('Image upload failed: ' + error.message);
      const { data } = supabase.storage.from('property-images').getPublicUrl(filePath);
      stored.push(data.publicUrl);
    }
    return stored;
  }, []);

  const createHouse = useCallback(async (payload: CreateHousePayload): Promise<ActionResult<HouseListing>> => {
    if (!currentUser || (currentUser.role !== 'broker' && currentUser.role !== 'owner')) {
      return { ok: false, error: 'Only brokers and house owners can publish listings.' };
    }
    if (currentUser.role === 'broker' && !currentUser.isLicensedVerified) {
      return { ok: false, error: 'Your broker licence is awaiting verification. You can publish listings after approval.' };
    }
    if (currentUser.role === 'owner' && houses.filter((house) => house.postedById === currentUser.id).length >= 1) {
      return { ok: false, error: 'House owners can publish one direct listing. Contact a broker to manage additional properties.' };
    }

    // Sprint 1 US-04 acceptance criteria: validate listing values before upload or insert.
    const price = Number(payload.priceMonthly);
    const bedrooms = Number(payload.bedrooms);
    const bathrooms = Number(payload.bathrooms);
    const area = Number(payload.areaSqm);
    if (!payload.title.trim() || !payload.subCity.trim() || !payload.neighborhood.trim() || !payload.description.trim()) {
      return { ok: false, error: 'Complete the required title, sub-city, neighborhood, and description fields.' };
    }
    if (!Number.isInteger(price) || price < 500 || price > 10000000) {
      return { ok: false, error: 'Monthly rent must be between 500 and 10,000,000 ETB.' };
    }
    if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 20) {
      return { ok: false, error: 'Bedrooms must be a whole number between 0 and 20.' };
    }
    if (!Number.isInteger(bathrooms) || bathrooms < 1 || bathrooms > 15) {
      return { ok: false, error: 'Bathrooms must be a whole number between 1 and 15.' };
    }
    if (!Number.isInteger(area) || area < 10 || area > 5000) {
      return { ok: false, error: 'Area must be a whole number between 10 and 5,000 m².' };
    }

    try {
      const images = await uploadListingImages(payload.images, currentUser.id);
      const { data, error } = await supabase.from('houses').insert({
        title: payload.title.trim(),
        title_am: payload.titleAm?.trim() || payload.title.trim(),
        description: payload.description.trim(),
        description_am: payload.descriptionAm?.trim() || payload.description.trim(),
        address: payload.address.trim(),
        sub_city: payload.subCity,
        neighborhood: payload.neighborhood.trim() || payload.subCity,
        price_monthly: Number(payload.priceMonthly),
        furnished: payload.furnished,
        is_guest_house: payload.isGuestHouse,
        bedrooms: Number(payload.bedrooms),
        bathrooms: Number(payload.bathrooms),
        area_sqm: Number(payload.areaSqm),
        stay_duration_note: payload.stayDurationNote,
        images,
        map_lat: Number(payload.mapLat),
        map_lng: Number(payload.mapLng),
        google_maps_url: payload.googleMapsUrl.trim() || 'https://www.google.com/maps?q=' + payload.mapLat + ',' + payload.mapLng,
        posted_by: currentUser.id,
        posted_by_role: currentUser.role,
        owner_client_id: payload.ownerClientId || null,
      }).select('*').single();
      if (error) {
        setDataError(error.message);
        return { ok: false, error: error.message };
      }
      const house = mapHouseRow(data);
      setHouses((prev) => [house, ...prev]);
      return { ok: true, data: house };
    } catch (error) {
      const message = errorMessage(error);
      setDataError(message);
      return { ok: false, error: message };
    }
  }, [currentUser, houses, uploadListingImages]);

  const updateHouseStatus = useCallback(async (houseId: string, status: ListingStatus): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in to update this property.' };
    const listing = houses.find((house) => house.id === houseId);
    if (!listing || listing.postedById !== currentUser.id) {
      return { ok: false, error: 'You can only change the status of properties posted by your account.' };
    }
    if (listing.status === status) return { ok: true };
    // "rented" is the persisted equivalent of the Occupied status shown in the UI.
    if (listing.status === 'rented' && status === 'reserved') {
      return { ok: false, error: 'An occupied property cannot be changed directly to Reserved. Set it to Available first.' };
    }

    const { data, error } = await supabase
      .from('houses')
      .update({ status })
      .eq('id', houseId)
      .eq('posted_by', currentUser.id)
      .select('id, status, updated_at')
      .maybeSingle();

    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: 'The property status was not saved. Refresh the page and try again.' };

    setHouses((prev) => prev.map((house) => house.id === houseId
      ? { ...house, status: data.status as ListingStatus, updatedAt: data.updated_at || new Date().toISOString() }
      : house));
    return { ok: true };
  }, [currentUser, houses]);

  const updateHousePrice = useCallback(async (houseId: string, newPrice: number): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in to update this property.' };
    const listing = houses.find((house) => house.id === houseId);
    if (!listing || listing.postedById !== currentUser.id) {
      return { ok: false, error: 'You can only update properties posted by your account.' };
    }
    if (!Number.isInteger(newPrice) || newPrice < 500 || newPrice > 10000000) {
      return { ok: false, error: 'Monthly rent must be a whole amount between 500 and 10,000,000 ETB.' };
    }
    if (listing.priceMonthly === newPrice) return { ok: true };
    const { data, error } = await supabase.from('houses')
      .update({ price_monthly: newPrice })
      .eq('id', houseId)
      .eq('posted_by', currentUser.id)
      .select('id, updated_at')
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: 'The price was not saved. Refresh the page and try again.' };
    setHouses((prev) => prev.map((house) => house.id === houseId ? { ...house, priceMonthly: newPrice, updatedAt: data.updated_at || new Date().toISOString() } : house));
    return { ok: true };
  }, [currentUser, houses]);

  const updateHouse = useCallback(async (
    houseId: string,
    updates: Partial<Pick<HouseListing, 'title' | 'titleAm' | 'description' | 'descriptionAm' | 'address' | 'subCity' | 'neighborhood' | 'priceMonthly' | 'furnished' | 'isGuestHouse' | 'bedrooms' | 'bathrooms' | 'areaSqm' | 'stayDurationNote' | 'googleMapsUrl'>>
  ): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in to edit this property.' };
    const listing = houses.find((house) => house.id === houseId);
    if (!listing || listing.postedById !== currentUser.id) {
      return { ok: false, error: 'You can only edit properties posted by your account.' };
    }
    const payload: Record<string, unknown> = {};
    const columns: [keyof typeof updates, string][] = [
      ['title', 'title'], ['titleAm', 'title_am'], ['description', 'description'], ['descriptionAm', 'description_am'], ['address', 'address'],
      ['subCity', 'sub_city'], ['neighborhood', 'neighborhood'], ['priceMonthly', 'price_monthly'],
      ['furnished', 'furnished'], ['isGuestHouse', 'is_guest_house'], ['bedrooms', 'bedrooms'],
      ['bathrooms', 'bathrooms'], ['areaSqm', 'area_sqm'],
      ['stayDurationNote', 'stay_duration_note'], ['googleMapsUrl', 'google_maps_url'],
    ];
    columns.forEach(([key, column]) => {
      const value = updates[key];
      if (value !== undefined) payload[column] = value;
    });
    if (typeof payload.title === 'string' && !payload.title.trim()) return { ok: false, error: 'A listing title is required.' };
    if (typeof payload.description === 'string' && !payload.description.trim()) return { ok: false, error: 'A listing description is required.' };
    if (typeof payload.price_monthly === 'number' && (!Number.isInteger(payload.price_monthly) || payload.price_monthly < 500 || payload.price_monthly > 10000000)) return { ok: false, error: 'Monthly rent must be between 500 and 10,000,000 ETB.' };
    if (typeof payload.bedrooms === 'number' && (!Number.isInteger(payload.bedrooms) || payload.bedrooms < 0 || payload.bedrooms > 20)) return { ok: false, error: 'Bedrooms must be a whole number between 0 and 20.' };
    if (typeof payload.bathrooms === 'number' && (!Number.isInteger(payload.bathrooms) || payload.bathrooms < 1 || payload.bathrooms > 15)) return { ok: false, error: 'Bathrooms must be a whole number between 1 and 15.' };
    if (typeof payload.area_sqm === 'number' && (!Number.isInteger(payload.area_sqm) || payload.area_sqm < 10 || payload.area_sqm > 5000)) return { ok: false, error: 'Area must be a whole number between 10 and 5,000 m².' };
    const { data, error } = await supabase.from('houses').update(payload).eq('id', houseId).eq('posted_by', currentUser.id).select('*').single();
    if (error) return { ok: false, error: error.message };
    const updated = mapHouseRow(data);
    setHouses((previous) => previous.map((house) => house.id === houseId ? updated : house));
    return { ok: true };
  }, [currentUser, houses]);

  const deleteHouse = useCallback(async (houseId: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in to delete this property.' };
    const house = houses.find((item) => item.id === houseId);
    if (!house || house.postedById !== currentUser.id) {
      return { ok: false, error: 'You can only delete properties posted by your account.' };
    }
    const { data, error } = await supabase.from('houses').delete()
      .eq('id', houseId)
      .eq('posted_by', currentUser.id)
      .select('id')
      .maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: 'The property was not deleted. Refresh the page and try again.' };
    setHouses((prev) => prev.filter((item) => item.id !== houseId));
    if (house?.images?.length) {
      const bucketPrefix = '/storage/v1/object/public/property-images/';
      const paths = house.images.flatMap((url) => {
        const index = url.indexOf(bucketPrefix);
        return index >= 0 ? [url.slice(index + bucketPrefix.length)] : [];
      });
      if (paths.length) await supabase.storage.from('property-images').remove(paths);
    }
    return { ok: true };
  }, [currentUser, houses]);

  const updateProfile = useCallback(async (updates: Parameters<AppContextValue['updateProfile']>[0]): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    if (updates.name !== undefined && !updates.name.trim()) return { ok: false, error: 'Full name is required.' };
    if (updates.phone !== undefined && !updates.phone.trim()) return { ok: false, error: 'Phone number is required.' };
    const payload: Record<string, unknown> = {};
    const fields: [keyof typeof updates, string][] = [
      ['name', 'full_name'], ['phone', 'phone'], ['agencyName', 'agency_name'], ['phonePrivate', 'phone_private'],
      ['preferredSubCity', 'preferred_sub_city'], ['budgetMax', 'budget_max'],
      ['preferredFurnished', 'preferred_furnished'], ['preferredDuration', 'preferred_duration'],
      ['householdSize', 'household_size'], ['ownerSubCity', 'owner_sub_city'],
      ['ownerRentEstimate', 'owner_rent_estimate'], ['operatingSubCities', 'operating_sub_cities'],
      ['specialization', 'specialization'], ['allowDirectText', 'allow_direct_text'],
      ['bio', 'bio'], ['commissionNote', 'commission_note'],
    ];
    fields.forEach(([key, column]) => {
      const value = updates[key];
      if (value !== undefined) payload[column] = value;
    });
    const { data, error } = await supabase.from('profiles').update(payload).eq('id', currentUser.id).select('*').single();
    if (error) return { ok: false, error: error.message };
    const refreshed = await fetchUserProfile(currentUser.id);
    if (refreshed) {
      setCurrentUser(refreshed);
      setUsers((prev) => prev.map((user) => user.id === refreshed.id ? { ...user, ...refreshed } : user));
    }
    void data;
    return { ok: true };
  }, [currentUser]);

  const sendRentalRequest = useCallback(async (
    houseId: string,
    desiredDuration: string,
    moveInDate: string,
    initialMessage: string
  ): Promise<ActionResult<RentalRequest>> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const house = houses.find((item) => item.id === houseId);
    if (!house) return { ok: false, error: 'This listing is no longer available.' };
    if (house.postedById === currentUser.id) return { ok: false, error: 'You cannot request your own listing.' };
    const { data, error } = await supabase.from('rental_requests').insert({
      house_id: houseId,
      client_id: currentUser.id,
      recipient_id: house.postedById,
      desired_duration: desiredDuration || 'Flexible',
      move_in_date: moveInDate || null,
      initial_message: initialMessage.trim() || 'Hello, I am interested in renting this house.',
    }).select('*').single();
    if (error) return { ok: false, error: error.message };
    const request = mapRentalRequestRow(data);
    setRentalRequests((prev) => [request, ...prev]);
    const threadKey = 'rental:' + request.id;
    const { data: firstMessage, error: messageError } = await supabase.from('messages').insert({
      thread_key: threadKey,
      sender_id: currentUser.id,
      receiver_id: house.postedById,
      house_id: houseId,
      body: request.initialMessage,
    }).select('*').single();
    if (messageError) {
      setDataError('Your rental request was saved, but its opening message could not be sent: ' + messageError.message);
    } else if (firstMessage) {
      setMessages((prev) => [...prev, mapMessageRow(firstMessage)]);
    }
    return { ok: true, data: request };
  }, [currentUser, houses]);

  const updateRentalRequestStatus = useCallback(async (requestId: string, status: RentalRequest['status']): Promise<ActionResult> => {
    const { error } = await supabase.from('rental_requests').update({ status }).eq('id', requestId);
    if (error) return { ok: false, error: error.message };
    setRentalRequests((prev) => prev.map((request) => request.id === requestId ? { ...request, status } : request));
    return { ok: true };
  }, []);

  const sendBrokerMatchRequest = useCallback(async (
    brokerId: string,
    houseLocation: string,
    expectedRent: number,
    isFurnished: boolean,
    isGuestHouse: boolean,
    propertyType: string,
    notes: string
  ): Promise<ActionResult> => {
    if (!currentUser || currentUser.role !== 'owner') return { ok: false, error: 'Only house owners can request broker representation.' };
    if (!users.some((user) => user.id === brokerId && user.role === 'broker' && user.isLicensedVerified)) {
      return { ok: false, error: 'This broker is not currently verified.' };
    }
    const { data, error } = await supabase.from('broker_match_requests').insert({
      owner_id: currentUser.id,
      broker_id: brokerId,
      house_location: houseLocation,
      expected_rent: expectedRent,
      is_furnished: isFurnished,
      is_guest_house: isGuestHouse,
      property_type: propertyType,
      notes,
    }).select('*').single();
    if (error) return { ok: false, error: error.message };
    const request = mapBrokerRequestRow(data);
    setBrokerRequests((prev) => [request, ...prev]);
    const openingMessage = 'Broker representation request — Location: ' + houseLocation +
      ', expected rent: ' + expectedRent.toLocaleString() + ' ETB/month. ' +
      (isFurnished ? 'Furnished' : 'Unfurnished') +
      (isGuestHouse ? ', guest house.' : '.') + ' ' + notes;
    const { data: message, error: messageError } = await supabase.from('messages').insert({
      thread_key: 'broker:' + currentUser.id + ':' + brokerId,
      sender_id: currentUser.id,
      receiver_id: brokerId,
      body: openingMessage,
    }).select('*').single();
    if (messageError) {
      setDataError('Your broker request was saved, but its opening message could not be sent: ' + messageError.message);
    } else if (message) {
      setMessages((prev) => [...prev, mapMessageRow(message)]);
    }
    return { ok: true };
  }, [currentUser, users]);

  const respondToBrokerRequest = useCallback(async (requestId: string, accept: boolean): Promise<ActionResult> => {
    const status = accept ? 'accepted' : 'declined';
    const { data, error } = await supabase.from('broker_match_requests').update({ status }).eq('id', requestId).select('*').single();
    if (error) return { ok: false, error: error.message };
    const request = mapBrokerRequestRow(data);
    setBrokerRequests((prev) => prev.map((item) => item.id === requestId ? request : item));
    if (accept) {
      const { error: linkError } = await supabase.from('broker_owner_links').insert({
        broker_id: request.brokerId,
        owner_id: request.ownerId,
        match_request_id: request.id,
      });
      if (linkError && !linkError.message.toLowerCase().includes('duplicate')) {
        const message = 'Request accepted, but the broker relationship could not be saved: ' + linkError.message;
        setDataError(message);
        return { ok: false, error: message };
      }
      setUsers((previous) => previous.map((user) => {
        if (user.id === request.brokerId) {
          return { ...user, clientOwnerIds: Array.from(new Set([...(user.clientOwnerIds || []), request.ownerId])) };
        }
        if (user.id === request.ownerId) {
          return { ...user, connectedBrokerIds: Array.from(new Set([...(user.connectedBrokerIds || []), request.brokerId])) };
        }
        return user;
      }));
    }
    return { ok: true };
  }, []);

  const sendMessage = useCallback(async (threadKey: string, receiverId: string, text: string, houseId?: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    if (!text.trim()) return { ok: false, error: 'Message cannot be empty.' };
    const { data, error } = await supabase.from('messages').insert({
      thread_key: threadKey,
      sender_id: currentUser.id,
      receiver_id: receiverId,
      house_id: houseId || null,
      body: text.trim(),
    }).select('*').single();
    if (error) return { ok: false, error: error.message };
    setMessages((prev) => [...prev, mapMessageRow(data)]);
    return { ok: true };
  }, [currentUser]);

  const markNotificationRead = useCallback(async (notificationId: string): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const notification = notifications.find((item) => item.id === notificationId);
    if (!notification || notification.read) return { ok: true };
    const { error } = await supabase.from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', currentUser.id)
      .eq('is_read', false);
    if (error) return { ok: false, error: error.message };
    setNotifications((prev) => prev.map((item) => item.id === notificationId ? { ...item, read: true } : item));
    return { ok: true };
  }, [currentUser, notifications]);

  const markAllNotificationsRead = useCallback(async (): Promise<ActionResult> => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('user_id', currentUser.id).eq('is_read', false);
    if (error) return { ok: false, error: error.message };
    setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true })));
    return { ok: true };
  }, [currentUser]);

  const value = useMemo<AppContextValue>(() => ({
    language,
    toggleLanguage,
    setLanguage,
    users,
    currentUser,
    houses,
    publicPreviews,
    rentalRequests,
    brokerRequests,
    messages,
    notifications,
    followedHouseIds,
    followedHouseHistory,
    dismissFollowedHouseHistory,
    filters,
    setFilters,
    resetFilters,
    authLoading,
    passwordRecovery,
    requestPasswordReset,
    updatePassword,
    dismissPasswordRecovery,
    dataLoading,
    dataError,
    refreshData,
    login,
    register,
    logout,
    toggleFollowHouse,
    createHouse,
    updateHouseStatus,
    updateHousePrice,
    updateHouse,
    deleteHouse,
    updateProfile,
    getUserById,
    sendRentalRequest,
    updateRentalRequestStatus,
    sendBrokerMatchRequest,
    respondToBrokerRequest,
    sendMessage,
    markNotificationRead,
    markAllNotificationsRead,
  }), [
    language, toggleLanguage, setLanguage, users, currentUser, houses, publicPreviews, rentalRequests,
    brokerRequests, messages, notifications, followedHouseIds, followedHouseHistory, dismissFollowedHouseHistory, filters, resetFilters,
    authLoading, passwordRecovery, requestPasswordReset, updatePassword, dismissPasswordRecovery, dataLoading, dataError, refreshData, login, register, logout,
    toggleFollowHouse, createHouse, updateHouseStatus, updateHousePrice, updateHouse, deleteHouse,
    updateProfile, getUserById, sendRentalRequest, updateRentalRequestStatus,
    sendBrokerMatchRequest, respondToBrokerRequest, sendMessage, markNotificationRead, markAllNotificationsRead,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
