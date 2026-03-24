// MUST be the very first import — polyfills URL for React Native
import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// SecureStore has a 2048-byte limit per key.
// Supabase session tokens exceed this, so we use AsyncStorage as fallback
// for large values, while keeping small sensitive values in SecureStore.
const SECURE_STORE_LIMIT = 2048;

const HybridStorageAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      try { return localStorage.getItem(key); }
      catch { return null; }
    }
    // Check AsyncStorage first (where large items are stored)
    const asyncValue = await AsyncStorage.getItem(key);
    if (asyncValue !== null) return asyncValue;
    // Fall back to SecureStore for small/legacy items
    return SecureStore.getItemAsync(key);
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try { localStorage.setItem(key, value); } catch {}
      return;
    }
    if (value.length > SECURE_STORE_LIMIT) {
      // Too large for SecureStore — use AsyncStorage instead
      await AsyncStorage.setItem(key, value);
    } else {
      // Small enough — store securely and clear any AsyncStorage fallback
      await AsyncStorage.removeItem(key);
      await SecureStore.setItemAsync(key, value);
    }
  },

  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      try { localStorage.removeItem(key); } catch {}
      return;
    }
    // Remove from both storages to avoid stale data
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(key).catch(() => {});
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: HybridStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
  global: {
    fetch: fetch.bind(global),
  },
});

// ================================================================
// TYPE DEFINITIONS
// ================================================================

export type UserRow = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  country: string;
  language: string;
  currency: string;
  travel_preferences: Record<string, any>;
  zuru_points: number;
  traveler_level: string;
  lifetime_spend: number;
  birthday: string | null;
  phone: string | null;
  role: 'traveler' | 'partner' | 'guide' | 'artisan' | 'admin';
  onboarding_complete: boolean;
  notification_settings: Record<string, boolean>;
  push_token: string | null;
  timezone: string;
  referral_code: string;
  countries_visited: string[];
  distance_traveled_km: number;
  created_at: string;
  updated_at: string;
};

export type DestinationRow = {
  id: string;
  name: string;
  slug: string;
  country: string;
  country_code: string;
  continent: string;
  description: string | null;
  tagline: string | null;
  hero_image_url: string | null;
  gallery_urls: string[];
  best_time_to_visit: string | null;
  coordinates: { lat: number; lng: number };
  is_featured: boolean;
  is_active: boolean;
  currency_local: string;
  timezone: string;
  travel_tips: string[] | null;
  avg_temperature_c: number | null;
  languages_spoken: string[] | null;
  total_experiences: number;
  average_rating: number;
  created_at: string;
};

export type ExperienceRow = {
  id: string;
  partner_id: string;
  destination_id: string | null;
  title: string;
  description: string | null;
  short_description: string | null;
  category: string;
  tags: string[];
  photos: string[];
  price_usd: number;
  price_per: string;
  max_group_size: number;
  min_group_size: number;
  duration_hours: number | null;
  inclusions: string[];
  exclusions: string[];
  what_to_bring: string[];
  meeting_point: string | null;
  difficulty_level: string;
  age_min: number;
  age_max: number;
  languages: string[];
  is_featured: boolean;
  is_active: boolean;
  is_instant_confirm: boolean;
  cancellation_policy: string;
  average_rating: number;
  total_reviews: number;
  total_bookings: number;
  available_days: string[];
  start_times: string[];
  created_at: string;
};

export type AccommodationRow = {
  id: string;
  partner_id: string;
  destination_id: string | null;
  name: string;
  description: string | null;
  type: string;
  photos: string[];
  price_per_night_usd: number;
  total_rooms: number;
  available_rooms: number;
  amenities: string[];
  coordinates: { lat: number; lng: number };
  address: string | null;
  star_rating: number;
  check_in_time: string;
  check_out_time: string;
  is_featured: boolean;
  average_rating: number;
  total_reviews: number;
  created_at: string;
};

export type ProductRow = {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  story: string | null;
  category: string;
  photos: string[];
  price_usd: number;
  compare_price_usd: number | null;
  stock_quantity: number;
  materials: string | null;
  dimensions: string | null;
  weight_grams: number | null;
  ships_from: string | null;
  processing_days: number;
  shipping_options: Array<{ method: string; days: number; price_usd: number }>;
  is_handmade: boolean;
  is_featured: boolean;
  average_rating: number;
  total_reviews: number;
  total_sales: number;
  tags: string[];
  created_at: string;
};

export type SellerRow = {
  id: string;
  user_id: string;
  seller_name: string;
  photo_url: string | null;
  cover_url: string | null;
  craft_type: string;
  bio: string | null;
  story: string | null;
  location_name: string | null;
  destination_id: string | null;
  verified: boolean;
  tier: string;
  average_rating: number;
  total_sales: number;
  is_active: boolean;
  created_at: string;
};

export type PartnerRow = {
  id: string;
  user_id: string;
  business_name: string;
  partner_type: string;
  description: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  photos: string[];
  location_name: string | null;
  destination_id: string | null;
  coordinates: { lat: number; lng: number };
  phone: string | null;
  whatsapp: string | null;
  website: string | null;
  certifications: string[];
  sustainability_rating: number;
  commission_rate: number;
  verified: boolean;
  average_rating: number;
  total_reviews: number;
  total_bookings: number;
  total_revenue_usd: number;
  is_active: boolean;
  created_at: string;
};

export type BookingRow = {
  id: string;
  user_id: string;
  resource_id: string;
  resource_type: 'experience' | 'accommodation' | 'rental';
  partner_id: string | null;
  booking_date: string | null;
  check_in_date: string | null;
  check_out_date: string | null;
  start_time: string | null;
  group_size: number;
  nights: number;
  unit_price_usd: number;
  subtotal_usd: number;
  platform_commission_usd: number;
  partner_payout_usd: number;
  discount_usd: number;
  total_usd: number;
  currency: string;
  total_local: number | null;
  exchange_rate: number;
  status: string;
  payment_status: string;
  qr_code: string;
  special_requests: string | null;
  points_earned: number;
  resource_title: string | null;
  resource_image_url: string | null;
  destination_name: string | null;
  is_reviewed: boolean;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, any>;
  is_read: boolean;
  created_at: string;
};

export type ReviewRow = {
  id: string;
  user_id: string;
  booking_id: string | null;
  resource_id: string;
  resource_type: string;
  rating: number;
  title: string | null;
  content: string | null;
  photos: string[];
  is_verified: boolean;
  helpful_count: number;
  partner_response: string | null;
  created_at: string;
};

export type WishlistRow = {
  id: string;
  user_id: string;
  resource_id: string;
  resource_type: string;
  resource_title: string | null;
  resource_image: string | null;
  resource_price_usd: number | null;
  created_at: string;
};

export type CurrencyRateRow = {
  base_currency: string;
  target_currency: string;
  rate: number;
  updated_at: string;
};

// Helper to get auth headers
export const getAuthHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return {
    'Authorization': `Bearer ${session?.access_token}`,
    'Content-Type': 'application/json',
  };
};