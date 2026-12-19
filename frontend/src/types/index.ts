export type Language = 'en' | 'am';

export type UserRole = 'client' | 'owner';

export type OwnerType = 'landlord' | 'broker';

export type ListingStatus = 'available' | 'reserved' | 'rented';

export type StayDuration = 'flexible' | 'short' | '6_months' | '1_year_plus';

export interface User {
  id: string;
  role: UserRole;
  ownerType?: OwnerType;
  name: string;
  email: string;
  phone: string;
  createdAt: string;

  // Client (Tenant) fields
  phonePrivate?: boolean;
  preferredSubCity?: string;
  budgetMax?: number;
  preferredFurnished?: 'any' | 'furnished' | 'unfurnished';
  preferredDuration?: StayDuration;
  householdSize?: string;

  // Broker fields
  licenseNumber?: string;
  licenseAuthority?: string;
  isLicensedVerified?: boolean;
  operatingSubCities?: string[];
  specialization?: string;
  allowDirectText?: boolean;
  bio?: string;
  commissionNote?: string;
  clientOwnerIds?: string[];

  // House Owner fields
  ownerSubCity?: string;
  ownerRentEstimate?: number;
  connectedBrokerIds?: string[];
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
}

export function isBroker(user?: Pick<User, 'role' | 'ownerType'> | null): boolean {
  return Boolean(user && user.role === 'owner' && user.ownerType === 'broker');
}

export function isLandlord(user?: Pick<User, 'role' | 'ownerType'> | null): boolean {
  return Boolean(user && user.role === 'owner' && user.ownerType === 'landlord');
}
