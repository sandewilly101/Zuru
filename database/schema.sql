-- ================================================================
-- ZURU PLATFORM — COMPLETE DATABASE SCHEMA v2.0
-- Run this entire script in Supabase SQL Editor
-- ================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ================================================================
-- USERS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT DEFAULT '',
  avatar_url TEXT,
  country TEXT DEFAULT 'TZ',
  language TEXT DEFAULT 'en',
  currency TEXT DEFAULT 'USD',
  travel_preferences JSONB DEFAULT '{}',
  zuru_points INTEGER DEFAULT 0,
  traveler_level TEXT DEFAULT 'first_footprint',
  lifetime_spend NUMERIC DEFAULT 0,
  birthday DATE,
  phone TEXT,
  role TEXT DEFAULT 'traveler' CHECK (role IN ('traveler','partner','guide','artisan','admin')),
  onboarding_complete BOOLEAN DEFAULT false,
  notification_settings JSONB DEFAULT '{"push": true, "email": true, "sms": false}',
  push_token TEXT,
  timezone TEXT DEFAULT 'Africa/Dar_es_Salaam',
  referral_code TEXT UNIQUE DEFAULT upper(substring(md5(random()::text), 1, 8)),
  referred_by UUID REFERENCES public.users(id),
  total_referrals INTEGER DEFAULT 0,
  countries_visited TEXT[] DEFAULT '{}',
  distance_traveled_km NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- DESTINATIONS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.destinations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  country TEXT NOT NULL,
  country_code TEXT NOT NULL,
  continent TEXT NOT NULL,
  description TEXT,
  tagline TEXT,
  hero_image_url TEXT,
  gallery_urls TEXT[] DEFAULT '{}',
  best_time_to_visit TEXT,
  weather_info JSONB DEFAULT '{}',
  coordinates JSONB DEFAULT '{"lat": 0, "lng": 0}',
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  currency_local TEXT DEFAULT 'USD',
  timezone TEXT DEFAULT 'Africa/Dar_es_Salaam',
  emergency_info JSONB DEFAULT '{}',
  travel_tips TEXT[],
  avg_temperature_c INTEGER,
  languages_spoken TEXT[],
  translations JSONB DEFAULT '{}',
  total_experiences INTEGER DEFAULT 0,
  average_rating NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- PARTNERS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  partner_type TEXT NOT NULL CHECK (partner_type IN ('operator','guide','artisan','hotel','rental')),
  description TEXT,
  logo_url TEXT,
  cover_image_url TEXT,
  photos TEXT[] DEFAULT '{}',
  location_name TEXT,
  destination_id UUID REFERENCES public.destinations(id),
  coordinates JSONB DEFAULT '{"lat": 0, "lng": 0}',
  phone TEXT,
  whatsapp TEXT,
  website TEXT,
  email TEXT,
  certifications TEXT[] DEFAULT '{}',
  sustainability_rating INTEGER DEFAULT 3 CHECK (sustainability_rating BETWEEN 1 AND 5),
  commission_rate NUMERIC DEFAULT 0.20,
  payout_method TEXT DEFAULT 'bank_transfer',
  payout_details JSONB DEFAULT '{}',
  verified BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  average_rating NUMERIC DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_bookings INTEGER DEFAULT 0,
  total_revenue_usd NUMERIC DEFAULT 0,
  response_rate NUMERIC DEFAULT 0,
  response_time_hours INTEGER DEFAULT 24,
  badges TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- EXPERIENCES
-- ================================================================
CREATE TABLE IF NOT EXISTS public.experiences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID REFERENCES public.partners(id) ON DELETE CASCADE,
  destination_id UUID REFERENCES public.destinations(id),
  title TEXT NOT NULL,
  description TEXT,
  short_description TEXT,
  category TEXT NOT NULL,
  subcategory TEXT,
  tags TEXT[] DEFAULT '{}',
  photos TEXT[] DEFAULT '{}',
  video_url TEXT,
  price_usd NUMERIC NOT NULL,
  price_per TEXT DEFAULT 'person' CHECK (price_per IN ('person','group','hour')),
  max_group_size INTEGER DEFAULT 10,
  min_group_size INTEGER DEFAULT 1,
  duration_hours NUMERIC,
  inclusions TEXT[] DEFAULT '{}',
  exclusions TEXT[] DEFAULT '{}',
  what_to_bring TEXT[] DEFAULT '{}',
  meeting_point TEXT,
  meeting_coordinates JSONB DEFAULT '{"lat": 0, "lng": 0}',
  difficulty_level TEXT DEFAULT 'easy' CHECK (difficulty_level IN ('easy','moderate','challenging','extreme')),
  age_min INTEGER DEFAULT 0,
  age_max INTEGER DEFAULT 99,
  languages TEXT[] DEFAULT '{en}',
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  is_instant_confirm BOOLEAN DEFAULT true,
  cancellation_policy TEXT DEFAULT 'free_24h',
  average_rating NUMERIC DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_bookings INTEGER DEFAULT 0,
  availability_type TEXT DEFAULT 'always' CHECK (availability_type IN ('always','scheduled','request')),
  available_days TEXT[] DEFAULT '{Mon,Tue,Wed,Thu,Fri,Sat,Sun}',
  start_times TEXT[] DEFAULT '{08:00,10:00,14:00}',
  translations JSONB DEFAULT '{}',
  is_sample_data BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- ACCOMMODATIONS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.accommodations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID REFERENCES public.partners(id) ON DELETE CASCADE,
  destination_id UUID REFERENCES public.destinations(id),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'hotel' CHECK (type IN ('hotel','lodge','camp','guesthouse','villa','resort','hostel','apartment')),
  photos TEXT[] DEFAULT '{}',
  price_per_night_usd NUMERIC NOT NULL,
  total_rooms INTEGER DEFAULT 1,
  available_rooms INTEGER DEFAULT 1,
  amenities TEXT[] DEFAULT '{}',
  coordinates JSONB DEFAULT '{"lat": 0, "lng": 0}',
  address TEXT,
  star_rating INTEGER DEFAULT 3 CHECK (star_rating BETWEEN 1 AND 5),
  check_in_time TEXT DEFAULT '14:00',
  check_out_time TEXT DEFAULT '11:00',
  policies JSONB DEFAULT '{}',
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  average_rating NUMERIC DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  is_sample_data BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- RENTALS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.rentals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID REFERENCES public.partners(id) ON DELETE CASCADE,
  destination_id UUID REFERENCES public.destinations(id),
  vehicle_name TEXT NOT NULL,
  vehicle_type TEXT DEFAULT 'car' CHECK (vehicle_type IN ('car','4x4','minivan','motorcycle','bicycle','boat','helicopter')),
  description TEXT,
  photos TEXT[] DEFAULT '{}',
  price_per_day_usd NUMERIC NOT NULL,
  seats INTEGER DEFAULT 4,
  fuel_type TEXT DEFAULT 'petrol',
  transmission TEXT DEFAULT 'automatic',
  features TEXT[] DEFAULT '{}',
  with_driver BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  is_sample_data BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- MARKETPLACE SELLERS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.marketplace_sellers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  seller_name TEXT NOT NULL,
  photo_url TEXT,
  cover_url TEXT,
  craft_type TEXT NOT NULL,
  bio TEXT,
  story TEXT,
  story_video_url TEXT,
  location_name TEXT,
  destination_id UUID REFERENCES public.destinations(id),
  coordinates JSONB DEFAULT '{"lat": 0, "lng": 0}',
  payout_method TEXT DEFAULT 'mobile_money',
  payout_details JSONB DEFAULT '{}',
  verified BOOLEAN DEFAULT false,
  tier TEXT DEFAULT 'standard' CHECK (tier IN ('standard','rising','master')),
  average_rating NUMERIC DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  total_revenue_usd NUMERIC DEFAULT 0,
  response_time_hours INTEGER DEFAULT 24,
  ship_from_country TEXT DEFAULT 'TZ',
  is_active BOOLEAN DEFAULT true,
  is_sample_data BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- MARKETPLACE PRODUCTS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.marketplace_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID REFERENCES public.marketplace_sellers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  story TEXT,
  category TEXT NOT NULL,
  photos TEXT[] DEFAULT '{}',
  price_usd NUMERIC NOT NULL,
  compare_price_usd NUMERIC,
  stock_quantity INTEGER DEFAULT 10,
  materials TEXT,
  dimensions TEXT,
  weight_grams INTEGER,
  ships_from TEXT DEFAULT 'TZ',
  processing_days INTEGER DEFAULT 3,
  shipping_options JSONB DEFAULT '[]',
  is_handmade BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  average_rating NUMERIC DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  is_sample_data BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- BOOKINGS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  resource_id UUID NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('experience','accommodation','rental')),
  partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL,
  booking_date DATE,
  check_in_date DATE,
  check_out_date DATE,
  start_time TEXT,
  group_size INTEGER DEFAULT 1,
  nights INTEGER DEFAULT 1,
  unit_price_usd NUMERIC NOT NULL,
  subtotal_usd NUMERIC NOT NULL,
  platform_commission_usd NUMERIC NOT NULL,
  partner_payout_usd NUMERIC NOT NULL,
  discount_usd NUMERIC DEFAULT 0,
  total_usd NUMERIC NOT NULL,
  currency TEXT DEFAULT 'USD',
  total_local NUMERIC,
  exchange_rate NUMERIC DEFAULT 1,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled','completed','no_show')),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','refunded','failed','partially_refunded')),
  payment_method TEXT DEFAULT 'card',
  stripe_payment_intent_id TEXT,
  qr_code TEXT DEFAULT upper(substring(md5(random()::text), 1, 12)),
  special_requests TEXT,
  cancellation_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  points_earned INTEGER DEFAULT 0,
  resource_title TEXT,
  resource_image_url TEXT,
  destination_name TEXT,
  is_reviewed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- MARKETPLACE ORDERS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  seller_id UUID REFERENCES public.marketplace_sellers(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.marketplace_products(id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1,
  unit_price_usd NUMERIC NOT NULL,
  subtotal_usd NUMERIC NOT NULL,
  shipping_cost_usd NUMERIC DEFAULT 0,
  total_usd NUMERIC NOT NULL,
  currency TEXT DEFAULT 'USD',
  shipping_method TEXT DEFAULT 'standard',
  shipping_address JSONB DEFAULT '{}',
  tracking_number TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','processing','shipped','delivered','cancelled','refunded')),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','refunded')),
  stripe_payment_intent_id TEXT,
  artisan_note TEXT,
  estimated_delivery_days INTEGER DEFAULT 14,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- REVIEWS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  resource_id UUID NOT NULL,
  resource_type TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  content TEXT,
  photos TEXT[] DEFAULT '{}',
  guide_rating INTEGER CHECK (guide_rating BETWEEN 1 AND 5),
  value_rating INTEGER CHECK (value_rating BETWEEN 1 AND 5),
  authenticity_rating INTEGER CHECK (authenticity_rating BETWEEN 1 AND 5),
  is_verified BOOLEAN DEFAULT false,
  helpful_count INTEGER DEFAULT 0,
  partner_response TEXT,
  partner_responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- PAYMENTS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.marketplace_orders(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  amount_usd NUMERIC NOT NULL,
  currency TEXT DEFAULT 'USD',
  amount_local NUMERIC,
  exchange_rate NUMERIC DEFAULT 1,
  payment_method TEXT DEFAULT 'card',
  stripe_payment_intent_id TEXT UNIQUE,
  stripe_charge_id TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed','refunded')),
  is_test_payment BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- NOTIFICATIONS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  sent_push BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- POINTS LEDGER
-- ================================================================
CREATE TABLE IF NOT EXISTS public.points_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earn','redeem','expire','bonus','referral')),
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  description TEXT,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.marketplace_orders(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- BADGES
-- ================================================================
CREATE TABLE IF NOT EXISTS public.badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon_name TEXT,
  rarity TEXT DEFAULT 'common' CHECK (rarity IN ('common','rare','epic','legendary')),
  category TEXT DEFAULT 'travel',
  criteria JSONB DEFAULT '{}',
  points_reward INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  badge_id UUID REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

-- ================================================================
-- ECHOES (Travel Memory System)
-- ================================================================
CREATE TABLE IF NOT EXISTS public.echoes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  destination_name TEXT,
  memory_prompt TEXT,
  memory_response TEXT,
  memory_type TEXT DEFAULT 'sensory',
  photos TEXT[] DEFAULT '{}',
  mood TEXT,
  weather TEXT,
  trigger_date DATE,
  is_triggered BOOLEAN DEFAULT false,
  triggered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- PLATFORM SETTINGS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'general',
  updated_by UUID REFERENCES public.users(id),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- API VAULT
-- ================================================================
CREATE TABLE IF NOT EXISTS public.api_vault (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_name TEXT NOT NULL,
  key_name TEXT UNIQUE NOT NULL,
  key_value TEXT NOT NULL,
  environment TEXT DEFAULT 'development' CHECK (environment IN ('development','staging','production')),
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  last_tested_at TIMESTAMPTZ,
  last_test_status TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- PROMOTIONS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  headline TEXT NOT NULL,
  subtext TEXT,
  cta_label TEXT DEFAULT 'Explore',
  cta_action TEXT DEFAULT '/explore',
  image_url TEXT,
  logo_url TEXT,
  promo_type TEXT DEFAULT 'banner' CHECK (promo_type IN ('banner','card','popup','strip')),
  placement TEXT NOT NULL,
  target_regions TEXT[] DEFAULT '{}',
  target_traveler_levels TEXT[] DEFAULT '{}',
  target_categories TEXT[] DEFAULT '{}',
  partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL,
  is_paid BOOLEAN DEFAULT false,
  reward_points INTEGER DEFAULT 0,
  priority INTEGER DEFAULT 0,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  total_impressions INTEGER DEFAULT 0,
  total_clicks INTEGER DEFAULT 0,
  total_point_rewards_given INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- CURRENCY RATES
-- ================================================================
CREATE TABLE IF NOT EXISTS public.currency_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  base_currency TEXT DEFAULT 'USD',
  target_currency TEXT NOT NULL,
  rate NUMERIC NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(base_currency, target_currency)
);

-- ================================================================
-- WISHLISTS
-- ================================================================
CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('experience','accommodation','rental','product')),
  resource_title TEXT,
  resource_image TEXT,
  resource_price_usd NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, resource_id, resource_type)
);

-- ================================================================
-- GUIDE PROFILES
-- ================================================================
CREATE TABLE IF NOT EXISTS public.guide_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID UNIQUE REFERENCES public.partners(id) ON DELETE CASCADE,
  specialties TEXT[] DEFAULT '{}',
  languages_spoken TEXT[] DEFAULT '{en}',
  years_experience INTEGER DEFAULT 1,
  about TEXT,
  fun_facts TEXT[] DEFAULT '{}',
  price_per_day_usd NUMERIC DEFAULT 100,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ================================================================
-- ROW LEVEL SECURITY
-- ================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accommodations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.echoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.currency_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

-- USERS POLICIES
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
DROP POLICY IF EXISTS "Service role full access to users" ON public.users;
CREATE POLICY "Users can view own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Service role full access to users" ON public.users FOR ALL USING (auth.role() = 'service_role');

-- PUBLIC READ POLICIES
CREATE POLICY "Public read destinations" ON public.destinations FOR SELECT USING (is_active = true);
CREATE POLICY "Public read experiences" ON public.experiences FOR SELECT USING (is_active = true);
CREATE POLICY "Public read accommodations" ON public.accommodations FOR SELECT USING (is_active = true);
CREATE POLICY "Public read rentals" ON public.rentals FOR SELECT USING (is_active = true);
CREATE POLICY "Public read products" ON public.marketplace_products FOR SELECT USING (is_active = true);
CREATE POLICY "Public read sellers" ON public.marketplace_sellers FOR SELECT USING (is_active = true);
CREATE POLICY "Public read partners" ON public.partners FOR SELECT USING (is_active = true);
CREATE POLICY "Public read reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Public read badges" ON public.badges FOR SELECT USING (true);
CREATE POLICY "Public read currency_rates" ON public.currency_rates FOR SELECT USING (true);
CREATE POLICY "Public read promotions" ON public.promotions FOR SELECT USING (is_active = true);
CREATE POLICY "Public read platform_settings" ON public.platform_settings FOR SELECT USING (true);

-- USER OWN DATA POLICIES
CREATE POLICY "Users own bookings" ON public.bookings FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own orders" ON public.marketplace_orders FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own points" ON public.points_ledger FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users own echoes" ON public.echoes FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own badges" ON public.user_badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users own wishlists" ON public.wishlists FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own reviews" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

-- SERVICE ROLE POLICIES
CREATE POLICY "Service role all destinations" ON public.destinations FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all experiences" ON public.experiences FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all bookings" ON public.bookings FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all payments" ON public.payments FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all partners" ON public.partners FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all products" ON public.marketplace_products FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all sellers" ON public.marketplace_sellers FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all accommodations" ON public.accommodations FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all rentals" ON public.rentals FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all reviews" ON public.reviews FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all notifications" ON public.notifications FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all points" ON public.points_ledger FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all echoes" ON public.echoes FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all badges" ON public.badges FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all user_badges" ON public.user_badges FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all promotions" ON public.promotions FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all platform_settings" ON public.platform_settings FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all api_vault" ON public.api_vault FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all currency_rates" ON public.currency_rates FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all wishlists" ON public.wishlists FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all orders" ON public.marketplace_orders FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role all guide_profiles" ON public.guide_profiles FOR ALL USING (auth.role() = 'service_role');

-- ================================================================
-- FUNCTIONS & TRIGGERS
-- ================================================================

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_timestamp BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_bookings_timestamp BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_experiences_timestamp BEFORE UPDATE ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_partners_timestamp BEFORE UPDATE ON public.partners FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_products_timestamp BEFORE UPDATE ON public.marketplace_products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Update traveler level based on lifetime spend
CREATE OR REPLACE FUNCTION public.update_traveler_level()
RETURNS TRIGGER AS $$
BEGIN
  NEW.traveler_level = CASE
    WHEN NEW.lifetime_spend >= 15000 THEN 'zuru_legend'
    WHEN NEW.lifetime_spend >= 5000 THEN 'discoverer'
    WHEN NEW.lifetime_spend >= 2000 THEN 'explorer'
    WHEN NEW.lifetime_spend >= 500 THEN 'wanderer'
    ELSE 'first_footprint'
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_traveler_level_trigger
  BEFORE UPDATE OF lifetime_spend ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_traveler_level();

-- Update average rating on reviews
CREATE OR REPLACE FUNCTION public.update_resource_rating()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.resource_type = 'experience' THEN
    UPDATE public.experiences
    SET average_rating = (SELECT AVG(rating) FROM public.reviews WHERE resource_id = NEW.resource_id),
        total_reviews = (SELECT COUNT(*) FROM public.reviews WHERE resource_id = NEW.resource_id)
    WHERE id = NEW.resource_id;
  ELSIF NEW.resource_type = 'accommodation' THEN
    UPDATE public.accommodations
    SET average_rating = (SELECT AVG(rating) FROM public.reviews WHERE resource_id = NEW.resource_id),
        total_reviews = (SELECT COUNT(*) FROM public.reviews WHERE resource_id = NEW.resource_id)
    WHERE id = NEW.resource_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_rating_on_review
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_resource_rating();

-- ================================================================
-- GRANTS
-- ================================================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON public.destinations TO anon;
GRANT SELECT ON public.experiences TO anon;
GRANT SELECT ON public.accommodations TO anon;
GRANT SELECT ON public.rentals TO anon;
GRANT SELECT ON public.marketplace_products TO anon;
GRANT SELECT ON public.marketplace_sellers TO anon;
GRANT SELECT ON public.partners TO anon;
GRANT SELECT ON public.currency_rates TO anon;
GRANT SELECT ON public.platform_settings TO anon;
GRANT SELECT ON public.promotions TO anon;
GRANT SELECT ON public.badges TO anon;
GRANT SELECT ON public.reviews TO anon;

-- ================================================================
-- INITIAL PLATFORM SETTINGS
-- ================================================================
INSERT INTO public.platform_settings (key, value, description, category) VALUES
  ('primary_color', '"#00ADEE"', 'Primary brand color', 'theme'),
  ('accent_color', '"#F59E0B"', 'Accent color', 'theme'),
  ('background_color', '"#F8FAFC"', 'Background color', 'theme'),
  ('secondary_color', '"#1A365D"', 'Secondary color', 'theme'),
  ('platform_name', '"Zuru"', 'Platform name', 'general'),
  ('platform_tagline', '"Experience Africa Authentically"', 'Platform tagline', 'general'),
  ('commission_rate_experiences', '0.20', 'Default commission for experiences', 'business'),
  ('commission_rate_accommodations', '0.15', 'Default commission for accommodations', 'business'),
  ('commission_rate_marketplace', '0.12', 'Default commission for marketplace', 'business'),
  ('points_per_dollar', '5', 'Zuru points earned per USD spent', 'loyalty'),
  ('payment_mode', '"test"', 'Payment mode: test or live', 'payments'),
  ('cloud_animations_enabled', 'true', 'Enable cloud animations', 'theme'),
  ('maintenance_mode', 'false', 'Platform maintenance mode', 'general'),
  ('max_group_size', '20', 'Maximum group booking size', 'business'),
  ('free_cancellation_hours', '24', 'Hours before for free cancellation', 'business')
ON CONFLICT (key) DO NOTHING;

-- ================================================================
-- INITIAL BADGES
-- ================================================================
INSERT INTO public.badges (name, description, icon_name, rarity, category, criteria, points_reward) VALUES
  ('First Journey', 'Completed your first booking on Zuru', 'footprint', 'common', 'travel', '{"bookings": 1}', 100),
  ('Cultural Explorer', 'Booked 3 cultural experiences', 'landmark', 'rare', 'culture', '{"category": "culture", "count": 3}', 250),
  ('Safari Seeker', 'Booked a safari experience', 'binoculars', 'rare', 'wildlife', '{"category": "safari", "count": 1}', 200),
  ('Artisan Supporter', 'Purchased 5 handmade items from artisans', 'shopping-bag', 'epic', 'marketplace', '{"orders": 5}', 500),
  ('Continent Hopper', 'Visited 3 different countries', 'globe', 'epic', 'travel', '{"countries": 3}', 750),
  ('Zuru Legend', 'Reached the highest traveler tier', 'crown', 'legendary', 'loyalty', '{"level": "zuru_legend"}', 2000),
  ('Early Bird', 'Booked an experience starting before 7am', 'sunrise', 'common', 'travel', '{"early_booking": true}', 50),
  ('Night Owl', 'Completed a nighttime experience', 'moon', 'common', 'travel', '{"night_experience": true}', 50),
  ('Solo Adventurer', 'Completed a solo booking', 'user', 'common', 'travel', '{"solo": true}', 100),
  ('Group Leader', 'Booked for a group of 5 or more', 'users', 'rare', 'travel', '{"group_size": 5}', 200),
  ('Review Star', 'Left 10 reviews', 'star', 'rare', 'community', '{"reviews": 10}', 300),
  ('Marketplace Master', 'Spent over $500 in the marketplace', 'shopping-bag', 'epic', 'marketplace', '{"marketplace_spend": 500}', 750)
ON CONFLICT (name) DO NOTHING;

-- ================================================================
-- INITIAL CURRENCY RATES (approximate - refresh via Edge Function)
-- ================================================================
INSERT INTO public.currency_rates (base_currency, target_currency, rate) VALUES
  ('USD', 'USD', 1.00), ('USD', 'EUR', 0.92), ('USD', 'GBP', 0.79),
  ('USD', 'JPY', 149.50), ('USD', 'CHF', 0.90), ('USD', 'CAD', 1.36),
  ('USD', 'AUD', 1.53), ('USD', 'CNY', 7.24), ('USD', 'INR', 83.12),
  ('USD', 'KRW', 1325.00), ('USD', 'BRL', 4.97), ('USD', 'MXN', 17.15),
  ('USD', 'ZAR', 18.63), ('USD', 'TRY', 30.50), ('USD', 'SGD', 1.34),
  ('USD', 'HKD', 7.82), ('USD', 'NZD', 1.63), ('USD', 'SEK', 10.42),
  ('USD', 'NOK', 10.55), ('USD', 'DKK', 6.89), ('USD', 'PLN', 4.01),
  ('USD', 'AED', 3.67), ('USD', 'SAR', 3.75), ('USD', 'THB', 35.15),
  ('USD', 'MYR', 4.72), ('USD', 'IDR', 15650.00), ('USD', 'PHP', 56.20),
  ('USD', 'VND', 24350.00), ('USD', 'EGP', 30.90), ('USD', 'NGN', 1580.00),
  ('USD', 'KES', 129.50), ('USD', 'TZS', 2520.00), ('USD', 'GHS', 12.10),
  ('USD', 'UGX', 3780.00), ('USD', 'RWF', 1285.00), ('USD', 'MAD', 10.05)
ON CONFLICT (base_currency, target_currency) DO UPDATE SET rate = EXCLUDED.rate, updated_at = now();

-- ================================================================
-- SAMPLE DATA — DESTINATIONS
-- ================================================================
INSERT INTO public.destinations (name, slug, country, country_code, continent, description, tagline, hero_image_url, is_featured, currency_local, timezone, travel_tips, avg_temperature_c, languages_spoken) VALUES
  ('Zanzibar', 'zanzibar', 'Tanzania', 'TZ', 'Africa', 
   'An archipelago off the coast of Tanzania, Zanzibar is a world apart — ancient spice routes, coral reefs teeming with life, and centuries of Swahili culture woven into every alley of Stone Town.', 
   'Where spice meets the sea', 
   'https://images.unsplash.com/photo-1540821924489-7690c70c4eac?w=1200', 
   true, 'TZS', 'Africa/Dar_es_Salaam',
   ARRAY['Visit Stone Town in the early morning before the heat', 'Negotiate prices at Darajani market', 'Try the night food market at Forodhani Gardens', 'Book spice tours in advance during peak season'],
   28, ARRAY['Swahili', 'English', 'Arabic']),
   
  ('Serengeti', 'serengeti', 'Tanzania', 'TZ', 'Africa',
   'The Serengeti is one of the oldest ecosystems on Earth. Witness the Great Migration — 1.5 million wildebeest moving across golden plains in the greatest wildlife spectacle on the planet.',
   'The greatest show on Earth',
   'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=1200',
   true, 'TZS', 'Africa/Dar_es_Salaam',
   ARRAY['Best time for migration is July-October', 'Book lodges 6-12 months in advance', 'Pack neutral clothing colors', 'Bring binoculars'],
   24, ARRAY['Swahili', 'English']),
   
  ('Marrakech', 'marrakech', 'Morocco', 'MA', 'Africa',
   'A sensory overload in the best possible way — the red city pulses with the energy of souks, the sound of muezzins at dawn, and the aromatic clouds of spice stalls in the medina.',
   'The city that never stops surprising',
   'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=1200',
   true, 'MAD', 'Africa/Casablanca',
   ARRAY['Haggling is expected and part of the culture', 'Dress modestly in the medina', 'Visit the Majorelle Garden early morning', 'Use local guides for medina navigation'],
   22, ARRAY['Arabic', 'Darija', 'French', 'Tamazight']),
   
  ('Cape Town', 'cape-town', 'South Africa', 'ZA', 'Africa',
   'Where the Atlantic and Indian Oceans meet beneath Table Mountain''s famous tablecloth. Cape Town is South Africa''s most cosmopolitan city — vibrant, diverse, and jaw-droppingly beautiful.',
   'At the tip of the world',
   'https://images.unsplash.com/photo-1562991538-7b9f48f5d02e?w=1200',
   true, 'ZAR', 'Africa/Johannesburg',
   ARRAY['Summer (Dec-Feb) is best weather', 'Book Table Mountain cable car early', 'Take a township food tour', 'Wine tours in Stellenbosch are unmissable'],
   18, ARRAY['Afrikaans', 'English', 'Xhosa']),
   
  ('Nairobi', 'nairobi', 'Kenya', 'KE', 'Africa',
   'The gateway to East Africa''s safari heartland — Nairobi surprises visitors with its thriving food scene, contemporary art galleries, and a national park where lions roam against a city skyline.',
   'Safari and skyline in one city',
   'https://images.unsplash.com/photo-1611348586804-61bf6c080437?w=1200',
   false, 'KES', 'Africa/Nairobi',
   ARRAY['Nairobi National Park opens at 6am', 'Visit Kazuri Beads factory', 'Try nyama choma in Carnivore restaurant', 'Use Bolt or Uber for safe transport'],
   20, ARRAY['Swahili', 'English']),
   
  ('Victoria Falls', 'victoria-falls', 'Zambia', 'ZM', 'Africa',
   'Mosi-oa-Tunya — The Smoke that Thunders. The world''s largest waterfall creates a permanent rainbow and a roar you feel before you hear. Adventure capital of southern Africa.',
   'The smoke that thunders',
   'https://images.unsplash.com/photo-1568377209421-f39a289b45f5?w=1200',
   true, 'ZMW', 'Africa/Lusaka',
   ARRAY['Visit in March-May for maximum water flow', 'Do the Devil''s Pool swim in low water season', 'Sunset cruises on the Zambezi are magical', 'Bungee jump from the bridge at least once'],
   26, ARRAY['English', 'Tonga', 'Lozi']),
   
  ('Kilimanjaro', 'kilimanjaro', 'Tanzania', 'TZ', 'Africa',
   'Africa''s highest peak at 5,895 meters. The "Roof of Africa" is the world''s largest free-standing mountain and one of the Seven Summits — accessible to determined trekkers without technical climbing.',
   'Touch the roof of Africa',
   'https://images.unsplash.com/photo-1621414050941-b6f3f8bc6095?w=1200',
   false, 'TZS', 'Africa/Dar_es_Salaam',
   ARRAY['Book at least 6 months in advance', 'Acclimatization is key — go slow', 'The Machame Route is most scenic', 'Summit attempt begins at midnight'],
   5, ARRAY['Swahili', 'English'])
ON CONFLICT (slug) DO NOTHING;

-- ================================================================
-- SAMPLE DATA — GUIDE_PROFILES will be added after partners
-- ================================================================

SELECT 'Database schema created successfully! ✓' as status;
