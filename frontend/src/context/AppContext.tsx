import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppNotification,
  BrokerMatchRequest,
  ChatMessage,
  HouseListing,
  Language,
  ListingStatus,
  OwnerType,
  RentalRequest,
  SearchFilters,
  User,
  UserRole,
  isBroker,
  isLandlord,
} from '../types';
import {
  SEED_BROKER_REQUESTS,
  SEED_HOUSES,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_RENTAL_REQUESTS,
  SEED_USERS,
} from '../data/seedData';
import {
  loginWithSupabase,
  logoutFromSupabase,
  registerWithSupabase,
  restoreSessionUser,
  subscribeToAuthChanges,
} from '../services/auth';

const STORAGE_KEY = 'bete_rental_store_v1';

interface PersistedState {
  users: User[];
  houses: HouseListing[];
  rentalRequests: RentalRequest[];
  brokerRequests: BrokerMatchRequest[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  followedHouseIds: Record<string, string[]>;
  language: Language;
}

function sanitizeCachedUser(raw: Record<string, unknown> | User): User {
  const rawRecord = raw as unknown as Record<string, unknown>;
  const { password: _removedPassword, ...rest } = rawRecord;
  void _removedPassword;
  const rawRole = rest.role;
  const rawOwnerType = rest.ownerType;
  let role: UserRole = 'client';
  let ownerType: OwnerType | undefined;

  if (rawRole === 'broker') {
    role = 'owner';
    ownerType = 'broker';
  } else if (rawRole === 'owner') {
    role = 'owner';
    ownerType = rawOwnerType === 'broker' ? 'broker' : 'landlord';
  }

  return {
    ...(rest as unknown as User),
    role,
    ownerType,
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState> & {
        users?: Record<string, unknown>[];
        currentUserId?: unknown;
      };
      const sanitizedUsers = Array.isArray(parsed.users)
        ? parsed.users.map((u) => sanitizeCachedUser(u))
        : SEED_USERS;
      return {
        users: sanitizedUsers,
        houses: parsed.houses || SEED_HOUSES,
        rentalRequests: parsed.rentalRequests || SEED_RENTAL_REQUESTS,
        brokerRequests: parsed.brokerRequests || SEED_BROKER_REQUESTS,
        messages: parsed.messages || SEED_MESSAGES,
        notifications: parsed.notifications || SEED_NOTIFICATIONS,
        followedHouseIds: parsed.followedHouseIds || {
          'client-1': ['house-1', 'house-4'],
        },
        language: parsed.language === 'am' ? 'am' : 'en',
      };
    }
  } catch {
    // Fallback to seed data
  }
  return {
    users: SEED_USERS,
    houses: SEED_HOUSES,
    rentalRequests: SEED_RENTAL_REQUESTS,
    brokerRequests: SEED_BROKER_REQUESTS,
    messages: SEED_MESSAGES,
    notifications: SEED_NOTIFICATIONS,
    followedHouseIds: {
      'client-1': ['house-1', 'house-4'],
    },
    language: 'en',
  };
}

export interface RegisterPayload {
  role: UserRole;
  ownerType?: OwnerType;
  name: string;
  email: string;
  phone: string;
  password: string;
  // Client
  phonePrivate?: boolean;
  preferredSubCity?: string;
  budgetMax?: number;
  preferredFurnished?: 'any' | 'furnished' | 'unfurnished';
  preferredDuration?: 'flexible' | 'short' | '6_months' | '1_year_plus';
  householdSize?: string;
  // Broker
  licenseNumber?: string;
  licenseAuthority?: string;
  operatingSubCities?: string[];
  specialization?: string;
  allowDirectText?: boolean;
  bio?: string;
  // Landlord
  ownerSubCity?: string;
  ownerRentEstimate?: number;
  // Security questions (3 distinct questions required)
  securityQuestions: { questionId: string; answer: string }[];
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

interface AppContextValue {
  language: Language;
  toggleLanguage: () => void;
  setLanguage: (lang: Language) => void;
  users: User[];
  currentUser: User | null;
  houses: HouseListing[];
  rentalRequests: RentalRequest[];
  brokerRequests: BrokerMatchRequest[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  followedHouseIds: string[];
  filters: SearchFilters;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilters>>;
  resetFilters: () => void;

  // Auth (backed by Supabase Auth)
  authLoading: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; user?: User; error?: string }>;
  register: (
    payload: RegisterPayload
  ) => Promise<{ ok: boolean; user?: User; error?: string; warning?: string }>;
  logout: () => Promise<{ ok: boolean; error?: string }>;

  // Houses
  toggleFollowHouse: (houseId: string) => void;
  createHouse: (payload: CreateHousePayload) => { ok: boolean; house?: HouseListing; error?: string };
  updateHouseStatus: (houseId: string, status: ListingStatus) => void;
  updateHousePrice: (houseId: string, newPrice: number) => void;
  getUserById: (id: string) => User | undefined;

  // Requests & Messaging
  sendRentalRequest: (
    houseId: string,
    desiredDuration: string,
    moveInDate: string,
    initialMessage: string
  ) => { ok: boolean; request?: RentalRequest; error?: string };
  updateRentalRequestStatus: (
    requestId: string,
    status: RentalRequest['status']
  ) => void;
  sendBrokerMatchRequest: (
    brokerId: string,
    houseLocation: string,
    expectedRent: number,
    isFurnished: boolean,
    isGuestHouse: boolean,
    propertyType: string,
    notes: string
  ) => { ok: boolean; error?: string };
  respondToBrokerRequest: (requestId: string, accept: boolean) => void;
  sendMessage: (
    threadKey: string,
    receiverId: string,
    text: string,
    houseId?: string
  ) => void;
  markAllNotificationsRead: () => void;
}

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  subCity: 'all',
  furnished: 'all',
  guestHouse: 'all',
  minPrice: '',
  maxPrice: '',
  duration: 'all',
  status: 'all',
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const upsertUser = (user: User) => {
    setState((prev) => {
      const exists = prev.users.some((u) => u.id === user.id);
      const nextUsers = exists
        ? prev.users.map((u) => (u.id === user.id ? { ...u, ...user } : u))
        : [...prev.users, user];
      return { ...prev, users: nextUsers };
    });
  };

  useEffect(() => {
    let active = true;

    restoreSessionUser()
      .then((user) => {
        if (!active) return;
        setCurrentUser(user);
        if (user) upsertUser(user);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const unsubscribe = subscribeToAuthChanges((user) => {
      if (!active) return;
      setCurrentUser(user);
      if (user) upsertUser(user);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const toggleLanguage = () => {
    setState((prev) => ({
      ...prev,
      language: prev.language === 'en' ? 'am' : 'en',
    }));
  };

  const setLanguage = (language: Language) => {
    setState((prev) => ({ ...prev, language }));
  };

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  const getUserById = (id: string) => {
    if (currentUser?.id === id) return currentUser;
    return state.users.find((u) => u.id === id);
  };

  const login = async (email: string, password: string) => {
    const res = await loginWithSupabase(email, password);
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error || 'Invalid email or password.' };
    }
    setCurrentUser(res.data);
    upsertUser(res.data);
    return { ok: true, user: res.data };
  };

  const register = async (payload: RegisterPayload) => {
    const res = await registerWithSupabase(payload);
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error || 'Registration failed.' };
    }
    setCurrentUser(res.data);
    upsertUser(res.data);
    return { ok: true, user: res.data, warning: res.warning };
  };

  const logout = async () => {
    const res = await logoutFromSupabase();
    if (!res.ok) return res;
    setCurrentUser(null);
    return { ok: true };
  };

  const toggleFollowHouse = (houseId: string) => {
    if (!currentUser) return;
    setState((prev) => {
      const currentList = prev.followedHouseIds[currentUser.id] || [];
      const exists = currentList.includes(houseId);
      const nextList = exists
        ? currentList.filter((id) => id !== houseId)
        : [...currentList, houseId];
      return {
        ...prev,
        followedHouseIds: {
          ...prev.followedHouseIds,
          [currentUser.id]: nextList,
        },
      };
    });
  };

  const createHouse = (payload: CreateHousePayload) => {
    if (!currentUser || (!isBroker(currentUser) && !isLandlord(currentUser))) {
      return { ok: false, error: 'Only brokers or landlords can post houses.' };
    }

    if (isLandlord(currentUser)) {
      const existingCount = state.houses.filter((h) => h.postedById === currentUser.id).length;
      if (existingCount >= 1) {
        return {
          ok: false,
          error:
            'House owners can only post 1 house directly. Update your existing listing status or connect with a broker.',
        };
      }
    }

    const newHouse: HouseListing = {
      id: `house-${Date.now()}`,
      title: payload.title.trim(),
      titleAm: payload.titleAm?.trim() || payload.title.trim(),
      description: payload.description.trim(),
      descriptionAm: payload.descriptionAm?.trim() || payload.description.trim(),
      address: payload.address.trim(),
      subCity: payload.subCity,
      neighborhood: payload.neighborhood.trim() || payload.subCity,
      priceMonthly: Number(payload.priceMonthly),
      furnished: payload.furnished,
      isGuestHouse: payload.isGuestHouse,
      bedrooms: Number(payload.bedrooms) || 1,
      bathrooms: Number(payload.bathrooms) || 1,
      areaSqm: Number(payload.areaSqm) || 75,
      stayDurationNote: payload.stayDurationNote,
      status: 'available',
      images:
        payload.images.length > 0
          ? payload.images
          : [
              'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
            ],
      mapLat: payload.mapLat,
      mapLng: payload.mapLng,
      googleMapsUrl:
        payload.googleMapsUrl.trim() ||
        `https://www.google.com/maps?q=${payload.mapLat},${payload.mapLng}`,
      postedById: currentUser.id,
      postedByRole: isBroker(currentUser) ? 'broker' : 'owner',
      ownerClientId: payload.ownerClientId,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      houses: [newHouse, ...prev.houses],
    }));

    return { ok: true, house: newHouse };
  };

  const notifyHouseFollowers = (
    prev: PersistedState,
    house: HouseListing,
    type: 'status_change' | 'price_change',
    titleEn: string,
    titleAm: string,
    bodyEn: string,
    bodyAm: string
  ): AppNotification[] => {
    const followerUserIds = new Set<string>();
    Object.entries(prev.followedHouseIds).forEach(([userId, ids]) => {
      if (ids.includes(house.id)) followerUserIds.add(userId);
    });
    prev.rentalRequests
      .filter((r) => r.houseId === house.id)
      .forEach((r) => followerUserIds.add(r.clientId));

    const created: AppNotification[] = [];
    followerUserIds.forEach((uid) => {
      if (uid === currentUser?.id) return;
      created.push({
        id: `notif-${Date.now()}-${uid}`,
        userId: uid,
        type,
        titleEn,
        titleAm,
        bodyEn,
        bodyAm,
        houseId: house.id,
        read: false,
        createdAt: new Date().toISOString(),
      });
    });
    return created;
  };

  const updateHouseStatus = (houseId: string, status: ListingStatus) => {
    setState((prev) => {
      const target = prev.houses.find((h) => h.id === houseId);
      if (!target || target.status === status) return prev;

      const updatedHouses = prev.houses.map((h) =>
        h.id === houseId ? { ...h, status, updatedAt: new Date().toISOString() } : h
      );

      const statusEn =
        status === 'available' ? 'Available' : status === 'reserved' ? 'Reserved' : 'Not Available';
      const statusAm =
        status === 'available'
          ? 'ክፍት (Available)'
          : status === 'reserved'
          ? 'ተይዟል (Reserved)'
          : 'አይገኝም / ተከራይቷል';

      const newNotifs = notifyHouseFollowers(
        prev,
        target,
        'status_change',
        `House status updated: ${statusEn}`,
        `የቤት ሁኔታ ተቀይሯል: ${statusAm}`,
        `${target.title} is now marked as ${statusEn}.`,
        `${target.titleAm || target.title} አሁን "${statusAm}" ተብሏል።`
      );

      return {
        ...prev,
        houses: updatedHouses,
        notifications: [...newNotifs, ...prev.notifications],
      };
    });
  };

  const updateHousePrice = (houseId: string, newPrice: number) => {
    if (!newPrice || newPrice <= 0) return;
    setState((prev) => {
      const target = prev.houses.find((h) => h.id === houseId);
      if (!target || target.priceMonthly === newPrice) return prev;

      const updatedHouses = prev.houses.map((h) =>
        h.id === houseId
          ? { ...h, priceMonthly: newPrice, updatedAt: new Date().toISOString() }
          : h
      );

      const newNotifs = notifyHouseFollowers(
        prev,
        target,
        'price_change',
        `Price updated: ${newPrice.toLocaleString()} ETB/mo`,
        `ዋጋ ተቀይሯል: ${newPrice.toLocaleString()} ብር/ወር`,
        `${target.title} rent changed from ${target.priceMonthly.toLocaleString()} to ${newPrice.toLocaleString()} ETB.`,
        `${target.titleAm || target.title} ኪራይ ወደ ${newPrice.toLocaleString()} ብር ተቀይሯል።`
      );

      return {
        ...prev,
        houses: updatedHouses,
        notifications: [...newNotifs, ...prev.notifications],
      };
    });
  };

  const sendRentalRequest = (
    houseId: string,
    desiredDuration: string,
    moveInDate: string,
    initialMessage: string
  ) => {
    if (!currentUser) {
      return { ok: false, error: 'Please log in first.' };
    }
    const house = state.houses.find((h) => h.id === houseId);
    if (!house) return { ok: false, error: 'House not found.' };

    const reqId = `req-${Date.now()}`;
    const newReq: RentalRequest = {
      id: reqId,
      houseId,
      clientId: currentUser.id,
      recipientId: house.postedById,
      status: 'pending',
      desiredDuration: desiredDuration || 'Flexible (to discuss)',
      moveInDate: moveInDate || new Date().toISOString().slice(0, 10),
      initialMessage: initialMessage.trim() || 'Hello, I am interested in renting this house.',
      createdAt: new Date().toISOString(),
    };

    const threadKey = `rental:${reqId}`;
    const firstMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      threadKey,
      senderId: currentUser.id,
      receiverId: house.postedById,
      houseId,
      text: newReq.initialMessage,
      createdAt: new Date().toISOString(),
    };

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      userId: house.postedById,
      type: 'rental_request',
      titleEn: `New rental request from ${currentUser.name}`,
      titleAm: `አዲስ የኪራይ ጥያቄ ከ ${currentUser.name}`,
      bodyEn: `${currentUser.name} requested "${house.title}" (${newReq.desiredDuration}).`,
      bodyAm: `${currentUser.name} ለ"${house.titleAm || house.title}" የኪራይ ጥያቄ ልከዋል።`,
      houseId,
      read: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      rentalRequests: [newReq, ...prev.rentalRequests],
      messages: [...prev.messages, firstMsg],
      notifications: [notif, ...prev.notifications],
    }));

    return { ok: true, request: newReq };
  };

  const updateRentalRequestStatus = (requestId: string, status: RentalRequest['status']) => {
    setState((prev) => ({
      ...prev,
      rentalRequests: prev.rentalRequests.map((r) =>
        r.id === requestId ? { ...r, status } : r
      ),
    }));
  };

  const sendBrokerMatchRequest = (
    brokerId: string,
    houseLocation: string,
    expectedRent: number,
    isFurnished: boolean,
    isGuestHouse: boolean,
    propertyType: string,
    notes: string
  ) => {
    if (!currentUser || !isLandlord(currentUser)) {
      return { ok: false, error: 'Only landlords can request broker representation.' };
    }
    const req: BrokerMatchRequest = {
      id: `breq-${Date.now()}`,
      ownerId: currentUser.id,
      brokerId,
      houseLocation,
      expectedRent,
      isFurnished,
      isGuestHouse,
      propertyType,
      notes,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const threadKey = `broker:${currentUser.id}:${brokerId}`;
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      threadKey,
      senderId: currentUser.id,
      receiverId: brokerId,
      text: `Broker Representation Request — Location: ${houseLocation}, Expected Rent: ${expectedRent.toLocaleString()} ETB/mo (${
        isFurnished ? 'Furnished' : 'Unfurnished'
      }${isGuestHouse ? ', Guest House' : ''}). ${notes}`,
      createdAt: new Date().toISOString(),
    };

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      userId: brokerId,
      type: 'broker_request',
      titleEn: `New House Owner Request: ${currentUser.name}`,
      titleAm: `አዲስ የቤት ባለቤት ጥያቄ: ${currentUser.name}`,
      bodyEn: `${currentUser.name} wants you to manage a property in ${houseLocation} (~${expectedRent.toLocaleString()} ETB/mo).`,
      bodyAm: `${currentUser.name} በ${houseLocation} የሚገኝ ቤት እንዲያከራዩላቸው ጠይቀዋል።`,
      read: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      brokerRequests: [req, ...prev.brokerRequests],
      messages: [...prev.messages, msg],
      notifications: [notif, ...prev.notifications],
    }));

    return { ok: true };
  };

  const respondToBrokerRequest = (requestId: string, accept: boolean) => {
    setState((prev) => {
      const target = prev.brokerRequests.find((r) => r.id === requestId);
      if (!target) return prev;

      const updatedReqs = prev.brokerRequests.map((r) =>
        r.id === requestId ? { ...r, status: accept ? ('accepted' as const) : ('declined' as const) } : r
      );

      let updatedUsers = prev.users;
      const newNotifs: AppNotification[] = [];

      if (accept) {
        updatedUsers = prev.users.map((u) => {
          if (u.id === target.brokerId) {
            const existing = u.clientOwnerIds || [];
            return {
              ...u,
              clientOwnerIds: existing.includes(target.ownerId)
                ? existing
                : [...existing, target.ownerId],
            };
          }
          if (u.id === target.ownerId) {
            const existing = u.connectedBrokerIds || [];
            return {
              ...u,
              connectedBrokerIds: existing.includes(target.brokerId)
                ? existing
                : [...existing, target.brokerId],
            };
          }
          return u;
        });

        const brokerUser = prev.users.find((u) => u.id === target.brokerId);
        newNotifs.push({
          id: `notif-${Date.now()}`,
          userId: target.ownerId,
          type: 'broker_accepted',
          titleEn: `${brokerUser?.name || 'Broker'} accepted your request!`,
          titleAm: `${brokerUser?.name || 'ደላላው'} ጥያቄዎን ተቀብለዋል!`,
          bodyEn: 'You are now registered as their owner client. Chat with them in Messages.',
          bodyAm: 'አሁን የደላላው ደንበኛ ሆነዋል። በመልእክቶች ገጽ ማውራት ይችላሉ።',
          read: false,
          createdAt: new Date().toISOString(),
        });
      }

      return {
        ...prev,
        brokerRequests: updatedReqs,
        users: updatedUsers,
        notifications: [...newNotifs, ...prev.notifications],
      };
    });
  };

  const sendMessage = (
    threadKey: string,
    receiverId: string,
    text: string,
    houseId?: string
  ) => {
    if (!currentUser || !text.trim()) return;
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      threadKey,
      senderId: currentUser.id,
      receiverId,
      houseId,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    const notif: AppNotification = {
      id: `notif-${Date.now()}-msg`,
      userId: receiverId,
      type: 'message',
      titleEn: `New message from ${currentUser.name}`,
      titleAm: `አዲስ መልእክት ከ ${currentUser.name}`,
      bodyEn: text.trim().slice(0, 90),
      bodyAm: text.trim().slice(0, 90),
      houseId,
      read: false,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, msg],
      notifications: [notif, ...prev.notifications],
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
  };

  const currentFollowed = currentUser ? state.followedHouseIds[currentUser.id] || [] : [];
  const currentNotifications = currentUser
    ? state.notifications.filter((n) => n.userId === currentUser.id)
    : [];

  return (
    <AppContext.Provider
      value={{
        language: state.language,
        toggleLanguage,
        setLanguage,
        users: state.users,
        currentUser,
        houses: state.houses,
        rentalRequests: state.rentalRequests,
        brokerRequests: state.brokerRequests,
        messages: state.messages,
        notifications: currentNotifications,
        followedHouseIds: currentFollowed,
        filters,
        setFilters,
        resetFilters,
        authLoading,
        login,
        register,
        logout,
        toggleFollowHouse,
        createHouse,
        updateHouseStatus,
        updateHousePrice,
        getUserById,
        sendRentalRequest,
        updateRentalRequestStatus,
        sendBrokerMatchRequest,
        respondToBrokerRequest,
        sendMessage,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
