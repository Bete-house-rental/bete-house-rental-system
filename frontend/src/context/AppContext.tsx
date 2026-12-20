import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppNotification,
  BrokerMatchRequest,
  ChatMessage,
  HouseListing,
  Language,
  ListingStatus,
  RentalRequest,
  SearchFilters,
  User,
  UserRole,
} from '../types';
import {
  SEED_BROKER_REQUESTS,
  SEED_HOUSES,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_RENTAL_REQUESTS,
  SEED_USERS,
} from '../data/seedData';

const STORAGE_KEY = 'bete_rental_store_v1';

interface PersistedState {
  users: User[];
  houses: HouseListing[];
  rentalRequests: RentalRequest[];
  brokerRequests: BrokerMatchRequest[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  followedHouseIds: Record<string, string[]>;
  currentUserId: string | null;
  language: Language;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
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
    currentUserId: null,
    language: 'en',
  };
}

export interface RegisterPayload {
  role: UserRole;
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
  // Owner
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

interface AppContextValue {
  language: Language;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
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

  // Auth
  login: (email: string, password: string) => { ok: boolean; error?: string };
  demoLogin: (role: UserRole) => void;
  register: (payload: RegisterPayload) => { ok: boolean; user?: User; error?: string };
  logout: () => void;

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
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('bete_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('bete_theme', theme);
    } catch {
      // Keep the selected theme for this session if storage is unavailable.
    }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => (current === 'light' ? 'dark' : 'light'));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;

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

  const getUserById = (id: string) => state.users.find((u) => u.id === id);

  const login = (email: string, password: string) => {
    const found = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    setState((prev) => ({ ...prev, currentUserId: found.id }));
    return { ok: true };
  };

  const demoLogin = (role: UserRole) => {
    const demoUser = state.users.find((u) => u.role === role);
    if (demoUser) {
      setState((prev) => ({ ...prev, currentUserId: demoUser.id }));
    }
  };

  const register = (payload: RegisterPayload) => {
    const exists = state.users.some(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    if (payload.role === 'broker') {
      const lic = (payload.licenseNumber || '').trim().toUpperCase();
      if (!(lic.startsWith('AA-BRK') || lic.startsWith('BRK-')) || lic.length < 6) {
        return {
          ok: false,
          error:
            'Broker license check failed. Enter an authorized license (e.g. AA-BRK-2026-1042 or BRK-XXXX).',
        };
      }
    }

    const newUser: User = {
      id: `${payload.role}-${Date.now()}`,
      role: payload.role,
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      password: payload.password,
      createdAt: new Date().toISOString(),
      ...(payload.role === 'client'
        ? {
            phonePrivate: Boolean(payload.phonePrivate),
            preferredSubCity: payload.preferredSubCity || 'Bole',
            budgetMax: payload.budgetMax || 50000,
            preferredFurnished: payload.preferredFurnished || 'any',
            preferredDuration: payload.preferredDuration || 'flexible',
            householdSize: payload.householdSize || '1-2 people',
          }
        : {}),
      ...(payload.role === 'broker'
        ? {
            licenseNumber: (payload.licenseNumber || '').trim().toUpperCase(),
            licenseAuthority: payload.licenseAuthority || 'Addis Ababa Trade & Industry Bureau',
            isLicensedVerified: true,
            operatingSubCities:
              payload.operatingSubCities && payload.operatingSubCities.length > 0
                ? payload.operatingSubCities
                : ['Bole', 'Yeka'],
            specialization: payload.specialization || 'Residential & Apartments',
            allowDirectText: payload.allowDirectText ?? true,
            bio: payload.bio || 'Licensed Addis Ababa real estate broker on Bete.',
            clientOwnerIds: [],
          }
        : {}),
      ...(payload.role === 'owner'
        ? {
            ownerSubCity: payload.ownerSubCity || 'Bole',
            ownerRentEstimate: payload.ownerRentEstimate || 35000,
            connectedBrokerIds: [],
          }
        : {}),
    };

    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.id,
    }));

    return { ok: true, user: newUser };
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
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
    if (!currentUser || (currentUser.role !== 'broker' && currentUser.role !== 'owner')) {
      return { ok: false, error: 'Only verified brokers or house owners can post houses.' };
    }

    if (currentUser.role === 'owner') {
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
      postedByRole: currentUser.role,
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
    if (!currentUser || currentUser.role !== 'owner') {
      return { ok: false, error: 'Only house owners can request broker representation.' };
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
        theme,
        toggleTheme,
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
        login,
        demoLogin,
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
