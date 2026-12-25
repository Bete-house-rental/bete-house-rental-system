export type Language = 'en' | 'am';

export type UserRole = 'client' | 'broker' | 'owner';

export type ListingStatus = 'available' | 'reserved' | 'rented';

export type StayDuration = 'flexible' | 'short' | '6_months' | '1_year_plus';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  agencyName?: string;
  /** Passwords are handled by Supabase Auth and are never stored on profile objects. */
  password?: string;
  createdAt: string;
  phonePrivate?: boolean;
  preferredSubCity?: string;
  budgetMax?: number;
  preferredFurnished?: 'any' | 'furnished' | 'unfurnished';
  preferredDuration?: StayDuration;
  householdSize?: string;
  licenseNumber?: string;
  licenseAuthority?: string;
  isLicensedVerified?: boolean;
  operatingSubCities?: string[];
  specialization?: string;
  allowDirectText?: boolean;
  bio?: string;
  commissionNote?: string;
  clientOwnerIds?: string[];
  ownerSubCity?: string;
  ownerRentEstimate?: number;
  connectedBrokerIds?: string[];
}

/** The only house fields returned to unauthenticated visitors by the database preview view. */
export interface PublicHousePreview {
  id: string;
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
  stayDurationNote: StayDuration;
  status: ListingStatus;
  images: string[];
  mapLat: number;
  mapLng: number;
  googleMapsUrl: string;
  ownerName: string;
  ownerRole: 'broker' | 'owner';
  ownerIsLicensedVerified: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface HouseListing {
  id: string;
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
  stayDurationNote: StayDuration;
  status: ListingStatus;
  images: string[];
  mapLat: number;
  mapLng: number;
  googleMapsUrl: string;
  postedById: string;
  postedByRole: 'broker' | 'owner';
  ownerClientId?: string;
  updatedAt: string;
  createdAt: string;
}

export interface RentalRequest {
  id: string;
  houseId: string;
  clientId: string;
  recipientId: string;
  status: 'pending' | 'discussing' | 'accepted' | 'declined';
  desiredDuration: string;
  moveInDate: string;
  initialMessage: string;
  createdAt: string;
}

export interface BrokerMatchRequest {
  id: string;
  ownerId: string;
  brokerId: string;
  houseLocation: string;
  expectedRent: number;
  isFurnished: boolean;
  isGuestHouse: boolean;
  propertyType: string;
  notes: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadKey: string;
  senderId: string;
  receiverId: string;
  houseId?: string;
  text: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type:
    | 'status_change'
    | 'price_change'
    | 'rental_request'
    | 'broker_request'
    | 'broker_accepted'
    | 'message';
  titleEn: string;
  titleAm: string;
  bodyEn: string;
  bodyAm: string;
  houseId?: string;
  read: boolean;
  createdAt: string;
}

export interface SearchFilters {
  query: string;
  subCity: string;
  furnished: 'all' | 'furnished' | 'unfurnished';
  guestHouse: 'all' | 'guest_house' | 'residential';
  minPrice: string;
  maxPrice: string;
  duration: 'all' | StayDuration;
  status: 'all' | ListingStatus;
  neighborhood: string;
  minBedrooms: string;
  maxBedrooms: string;
  minBathrooms: string;
  maxBathrooms: string;
  minArea: string;
  maxArea: string;
  sortBy: 'recent' | 'price_low' | 'price_high';
}
