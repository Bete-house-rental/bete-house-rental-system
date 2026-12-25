import { supabase } from '../lib/supabase';
import {
  AppNotification,
  BrokerMatchRequest,
  ChatMessage,
  HouseListing,
  PublicHousePreview,
  RentalRequest,
  SearchFilters,
  User,
  UserRole,
} from '../types';

export interface WorkspaceData {
  users: User[];
  houses: HouseListing[];
  publicPreviews: PublicHousePreview[];
  rentalRequests: RentalRequest[];
  brokerRequests: BrokerMatchRequest[];
  messages: ChatMessage[];
  notifications: AppNotification[];
  followedHouseIds: string[];
}

type Row = Record<string, any>;

const mapPublicProfile = (row: Row): User => ({
  id: row.id,
  // Aron stores brokers as role='owner' with owner_type='broker'.
  // Keep the existing frontend role contract by normalizing at the data boundary.
  role: (row.role === 'owner' && row.owner_type === 'broker') || row.role === 'broker' ? 'broker' : row.role as UserRole,
  name: row.full_name || 'Bete member',
  email: row.email || '',
  phone: row.phone || '',
  agencyName: row.agency_name || undefined,
  createdAt: row.created_at || new Date().toISOString(),
  phonePrivate: Boolean(row.phone_private),
  licenseNumber: row.license_number || undefined,
  licenseAuthority: row.license_authority || undefined,
  isLicensedVerified: Boolean(row.is_licensed_verified),
  operatingSubCities: row.operating_sub_cities || [],
  specialization: row.specialization || undefined,
  allowDirectText: row.allow_direct_text ?? true,
  bio: row.bio || undefined,
  commissionNote: row.commission_note || undefined,
  ownerSubCity: row.owner_sub_city || undefined,
});

const mapPublicHousePreview = (row: Row): PublicHousePreview => ({
  id: row.id,
  title: row.title,
  titleAm: row.title_am || undefined,
  description: row.description,
  descriptionAm: row.description_am || undefined,
  address: row.address,
  subCity: row.sub_city,
  neighborhood: row.neighborhood || '',
  priceMonthly: Number(row.price_monthly),
  furnished: Boolean(row.furnished),
  isGuestHouse: Boolean(row.is_guest_house),
  bedrooms: Number(row.bedrooms || 0),
  bathrooms: Number(row.bathrooms || 0),
  areaSqm: Number(row.area_sqm || 0),
  stayDurationNote: row.stay_duration_note,
  status: row.status,
  images: row.images || [],
  mapLat: Number(row.map_lat),
  mapLng: Number(row.map_lng),
  googleMapsUrl: row.google_maps_url,
  ownerName: row.owner_name,
  ownerRole: row.owner_role,
  ownerIsLicensedVerified: Boolean(row.owner_is_licensed_verified),
  updatedAt: row.updated_at || row.created_at,
  createdAt: row.created_at,
});

const mapHouse = (row: Row): HouseListing => ({
  id: row.id,
  title: row.title,
  titleAm: row.title_am || undefined,
  description: row.description,
  descriptionAm: row.description_am || undefined,
  address: row.address,
  subCity: row.sub_city,
  neighborhood: row.neighborhood,
  priceMonthly: Number(row.price_monthly),
  furnished: Boolean(row.furnished),
  isGuestHouse: Boolean(row.is_guest_house),
  bedrooms: Number(row.bedrooms),
  bathrooms: Number(row.bathrooms),
  areaSqm: Number(row.area_sqm),
  stayDurationNote: row.stay_duration_note,
  status: row.status,
  images: row.images || [],
  mapLat: Number(row.map_lat),
  mapLng: Number(row.map_lng),
  googleMapsUrl: row.google_maps_url,
  postedById: row.posted_by,
  postedByRole: row.posted_by_role,
  ownerClientId: row.owner_client_id || undefined,
  updatedAt: row.updated_at,
  createdAt: row.created_at,
});

export async function fetchHouseListingById(id: string): Promise<HouseListing | null> {
  const { data, error } = await supabase
    .from('houses')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error('Could not load house details: ' + error.message);
  return data ? mapHouse(data as Row) : null;
}

const mapRentalRequest = (row: Row): RentalRequest => ({
  id: row.id,
  houseId: row.house_id,
  clientId: row.client_id,
  recipientId: row.recipient_id,
  status: row.status,
  desiredDuration: row.desired_duration || '',
  moveInDate: row.move_in_date || '',
  initialMessage: row.initial_message || '',
  createdAt: row.created_at,
});

const mapBrokerRequest = (row: Row): BrokerMatchRequest => ({
  id: row.id,
  ownerId: row.owner_id,
  brokerId: row.broker_id,
  houseLocation: row.house_location,
  expectedRent: Number(row.expected_rent),
  isFurnished: Boolean(row.is_furnished),
  isGuestHouse: Boolean(row.is_guest_house),
  propertyType: row.property_type || '',
  notes: row.notes || '',
  status: row.status,
  createdAt: row.created_at,
});

const mapMessage = (row: Row): ChatMessage => ({
  id: row.id,
  threadKey: row.thread_key,
  senderId: row.sender_id,
  receiverId: row.receiver_id,
  houseId: row.house_id || undefined,
  text: row.body,
  createdAt: row.created_at,
});

const mapNotification = (row: Row): AppNotification => ({
  id: row.id,
  userId: row.user_id,
  type: row.type,
  titleEn: row.title_en,
  titleAm: row.title_am,
  bodyEn: row.body_en,
  bodyAm: row.body_am,
  houseId: row.house_id || undefined,
  read: Boolean(row.is_read),
  createdAt: row.created_at,
});

function applyPreviewFilters(query: any, filters: SearchFilters): any {
  if (filters.query.trim()) {
    const term = filters.query.trim().replace(/[,%()]/g, ' ').replace(/\s+/g, ' ');
    query = query.or('sub_city.ilike.%' + term + '%,neighborhood.ilike.%' + term + '%');
  }
  if (filters.subCity !== 'all') query = query.eq('sub_city', filters.subCity);
  if (filters.neighborhood.trim()) query = query.ilike('neighborhood', '%' + filters.neighborhood.trim() + '%');
  if (filters.furnished !== 'all') query = query.eq('furnished', filters.furnished === 'furnished');
  if (filters.guestHouse !== 'all') query = query.eq('is_guest_house', filters.guestHouse === 'guest_house');
  if (filters.minPrice && Number.isFinite(Number(filters.minPrice))) query = query.gte('price_monthly', Number(filters.minPrice));
  if (filters.maxPrice && Number.isFinite(Number(filters.maxPrice))) query = query.lte('price_monthly', Number(filters.maxPrice));
  if (filters.minBedrooms) query = query.gte('bedrooms', Number(filters.minBedrooms));
  if (filters.maxBedrooms) query = query.lte('bedrooms', Number(filters.maxBedrooms));
  if (filters.minBathrooms) query = query.gte('bathrooms', Number(filters.minBathrooms));
  if (filters.maxBathrooms) query = query.lte('bathrooms', Number(filters.maxBathrooms));
  if (filters.minArea) query = query.gte('area_sqm', Number(filters.minArea));
  if (filters.maxArea) query = query.lte('area_sqm', Number(filters.maxArea));
  if (filters.duration !== 'all') query = query.eq('stay_duration_note', filters.duration);
  query = filters.status === 'all' ? query.in('status', ['available', 'reserved']) : query.eq('status', filters.status);
  return query;
}

/** Searches only the safe preview view for guests; authenticated users query full listings. */
export async function searchHouseListings(
  filters: SearchFilters,
  authenticated: boolean
): Promise<Array<HouseListing | PublicHousePreview>> {
  if (!authenticated) {
    let query = supabase
      .from('public_house_previews')
      .select('id, title, description, address, images, sub_city, neighborhood, price_monthly, is_guest_house, furnished, bedrooms, bathrooms, area_sqm, stay_duration_note, status, map_lat, map_lng, google_maps_url, posted_by_role, owner_name, owner_role, owner_is_licensed_verified, updated_at, created_at');
    query = applyPreviewFilters(query, filters);
    query = filters.sortBy === 'price_low' ? query.order('price_monthly', { ascending: true }) : filters.sortBy === 'price_high' ? query.order('price_monthly', { ascending: false }) : query.order('updated_at', { ascending: false });
    query = query.limit(1000);
    const { data, error } = await query;
    if (error) throw new Error('Could not search public house previews: ' + error.message);
    return ((data || []) as Row[]).map(mapPublicHousePreview);
  }

  let query = supabase.from('houses').select('*');
  const term = filters.query.trim().replace(/[,%()]/g, ' ').replace(/\s+/g, ' ');
  if (term) {
    query = query.or(
      'title.ilike.%' + term + '%,title_am.ilike.%' + term +
      '%,sub_city.ilike.%' + term + '%,address.ilike.%' + term +
      '%,neighborhood.ilike.%' + term + '%,description.ilike.%' + term + '%'
    );
  }
  if (filters.subCity !== 'all') query = query.eq('sub_city', filters.subCity);
  if (filters.neighborhood.trim()) query = query.ilike('neighborhood', '%' + filters.neighborhood.trim() + '%');
  if (filters.furnished !== 'all') query = query.eq('furnished', filters.furnished === 'furnished');
  if (filters.guestHouse !== 'all') query = query.eq('is_guest_house', filters.guestHouse === 'guest_house');
  if (filters.minPrice && Number.isFinite(Number(filters.minPrice))) query = query.gte('price_monthly', Number(filters.minPrice));
  if (filters.maxPrice && Number.isFinite(Number(filters.maxPrice))) query = query.lte('price_monthly', Number(filters.maxPrice));
  if (filters.minBedrooms) query = query.gte('bedrooms', Number(filters.minBedrooms));
  if (filters.maxBedrooms) query = query.lte('bedrooms', Number(filters.maxBedrooms));
  if (filters.minBathrooms) query = query.gte('bathrooms', Number(filters.minBathrooms));
  if (filters.maxBathrooms) query = query.lte('bathrooms', Number(filters.maxBathrooms));
  if (filters.minArea) query = query.gte('area_sqm', Number(filters.minArea));
  if (filters.maxArea) query = query.lte('area_sqm', Number(filters.maxArea));
  if (filters.duration !== 'all') query = query.eq('stay_duration_note', filters.duration);
  query = filters.status === 'all' ? query.in('status', ['available', 'reserved']) : query.eq('status', filters.status);
  const ordered = filters.sortBy === 'price_low' ? query.order('price_monthly', { ascending: true }) : filters.sortBy === 'price_high' ? query.order('price_monthly', { ascending: false }) : query.order('updated_at', { ascending: false });
  const { data, error } = await ordered.limit(1000);
  if (error) throw new Error('Could not search house listings: ' + error.message);
  return ((data || []) as Row[]).map(mapHouse);
}

export async function loadWorkspace(userId?: string | null): Promise<WorkspaceData> {
  if (!userId) {
    const { data, error } = await supabase
      .from('public_house_previews')
      .select('id, title, description, address, images, sub_city, neighborhood, price_monthly, is_guest_house, furnished, bedrooms, bathrooms, area_sqm, stay_duration_note, status, map_lat, map_lng, google_maps_url, posted_by_role, owner_name, owner_role, owner_is_licensed_verified, updated_at, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error('Could not load public house previews: ' + error.message);
    return {
      users: [],
      houses: [],
      publicPreviews: ((data || []) as Row[]).map(mapPublicHousePreview),
      rentalRequests: [],
      brokerRequests: [],
      messages: [],
      notifications: [],
      followedHouseIds: [],
    };
  }

  const [housesResult, profilesResult] = await Promise.all([
    supabase.from('houses').select('*').order('created_at', { ascending: false }),
    supabase.from('public_profiles').select('*'),
  ]);
  if (housesResult.error) throw new Error('Could not load house listings: ' + housesResult.error.message);
  if (profilesResult.error) throw new Error('Could not load public profiles: ' + profilesResult.error.message);

  const users = ((profilesResult.data || []) as Row[]).map(mapPublicProfile);
  const houses = ((housesResult.data || []) as Row[]).map(mapHouse);

  const [
    ownProfileResult,
    rentalResult,
    brokerResult,
    messageResult,
    notificationResult,
    followResult,
    linksResult,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('rental_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('broker_match_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('messages').select('*').order('created_at', { ascending: true }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }),
    supabase.from('house_followers').select('house_id').eq('user_id', userId),
    supabase.from('broker_owner_links').select('broker_id, owner_id'),
  ]);

  const optionalResults = [ownProfileResult, rentalResult, brokerResult, messageResult, notificationResult, followResult, linksResult];
  const failed = optionalResults.find((result) => result.error);
  if (failed?.error) throw new Error('Could not load your account data: ' + failed.error.message);

  if (ownProfileResult.data) {
    const own = mapPublicProfile(ownProfileResult.data as Row);
    own.email = (ownProfileResult.data as Row).email || '';
    own.phone = (ownProfileResult.data as Row).phone || '';
    own.budgetMax = (ownProfileResult.data as Row).budget_max ?? undefined;
    own.preferredSubCity = (ownProfileResult.data as Row).preferred_sub_city || undefined;
    own.preferredFurnished = (ownProfileResult.data as Row).preferred_furnished || undefined;
    own.preferredDuration = (ownProfileResult.data as Row).preferred_duration || undefined;
    own.householdSize = (ownProfileResult.data as Row).household_size || undefined;
    own.ownerRentEstimate = (ownProfileResult.data as Row).owner_rent_estimate ?? undefined;
    const index = users.findIndex((user) => user.id === own.id);
    if (index >= 0) users[index] = own;
    else users.unshift(own);
  }

  (linksResult.data || []).forEach((link: Row) => {
    const broker = users.find((user) => user.id === link.broker_id);
    let owner = users.find((user) => user.id === link.owner_id);
    if (!owner) {
      owner = {
        id: link.owner_id,
        role: 'owner',
        name: 'Connected owner',
        email: '',
        phone: '',
        createdAt: new Date().toISOString(),
      };
      users.push(owner);
    }
    if (broker) broker.clientOwnerIds = [...(broker.clientOwnerIds || []), link.owner_id];
    owner.connectedBrokerIds = [...(owner.connectedBrokerIds || []), link.broker_id];
  });

  return {
    users,
    houses,
    publicPreviews: [],
    rentalRequests: ((rentalResult.data || []) as Row[]).map(mapRentalRequest),
    brokerRequests: ((brokerResult.data || []) as Row[]).map(mapBrokerRequest),
    messages: ((messageResult.data || []) as Row[]).map(mapMessage),
    notifications: ((notificationResult.data || []) as Row[]).map(mapNotification),
    followedHouseIds: ((followResult.data || []) as Row[]).map((row) => row.house_id),
  };
}

export const mapHouseRow = mapHouse;
export const mapRentalRequestRow = mapRentalRequest;
export const mapBrokerRequestRow = mapBrokerRequest;
export const mapMessageRow = mapMessage;
export const mapNotificationRow = mapNotification;
