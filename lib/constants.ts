// ================================================================
// ZURU — DESIGN SYSTEM CONSTANTS
// ================================================================

export const COLORS = {
  primary: '#00ADEE',
  primaryDark: '#0090C8',
  primaryLight: '#E0F6FF',
  dark: '#1A365D',
  accent: '#F59E0B',
  accentLight: '#FEF3C7',
  green: '#10B981',
  greenLight: '#D1FAE5',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  surface: '#F1F5F9',
  border: '#E2E8F0',
  text: '#1E293B',
  textSecondary: '#475569',
  muted: '#94A3B8',
  success: '#10B981',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  gold: '#F59E0B',
  legendary: '#7C3AED',
  legendaryLight: '#EDE9FE',
  overlay: 'rgba(0, 173, 238, 0.08)',
  overlayDark: 'rgba(0, 0, 0, 0.5)',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  // Level colors
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  goldMetal: '#FFD700',
  platinum: '#E5E4E2',
  // Sky theme
  skyLight: '#E0F6FF',
  skyMid: '#87CEEB',
  skyDark: '#00ADEE',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  screen: 20,
} as const;

export const RADIUS = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  card: {
    shadowColor: '#00ADEE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 6,
  },
  lg: {
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 10,
  },
  button: {
    shadowColor: '#00ADEE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  }),
} as const;

export const FONTS = {
  display: 'System',
  body: 'System',
  mono: 'Courier',
} as const;

export const TRAVELER_LEVELS = {
  first_footprint: {
    label: 'First Footprint',
    emoji: '👣',
    minSpend: 0,
    maxSpend: 500,
    color: '#CD7F32',
    gradient: ['#CD7F32', '#A0522D'] as [string, string],
    icon: 'footprint',
    perks: ['Access to standard experiences', 'Earn 5 points per $1', 'Basic support'],
  },
  wanderer: {
    label: 'Wanderer',
    emoji: '🧭',
    minSpend: 500,
    maxSpend: 2000,
    color: '#94A3B8',
    gradient: ['#94A3B8', '#64748B'] as [string, string],
    icon: 'compass',
    perks: ['5% discount on experiences', 'Priority customer support', 'Earn 6 points per $1'],
  },
  explorer: {
    label: 'Explorer',
    emoji: '🗺️',
    minSpend: 2000,
    maxSpend: 5000,
    color: '#F59E0B',
    gradient: ['#F59E0B', '#D97706'] as [string, string],
    icon: 'map',
    perks: ['10% discount on all bookings', 'Early access to new experiences', 'Earn 7 points per $1'],
  },
  discoverer: {
    label: 'Discoverer',
    emoji: '🔭',
    minSpend: 5000,
    maxSpend: 15000,
    color: '#E5E4E2',
    gradient: ['#BCC6CC', '#94A3B8'] as [string, string],
    icon: 'telescope',
    perks: ['15% discount on all bookings', 'Dedicated travel concierge', 'Earn 8 points per $1'],
  },
  zuru_legend: {
    label: 'Zuru Legend',
    emoji: '👑',
    minSpend: 15000,
    maxSpend: Infinity,
    color: '#7C3AED',
    gradient: ['#7C3AED', '#5B21B6'] as [string, string],
    icon: 'crown',
    perks: ['20% discount on everything', '24/7 VIP concierge', 'Earn 10 points per $1', 'Exclusive hidden experiences'],
  },
} as const;

export const EXPERIENCE_CATEGORIES = [
  { id: 'all', label: 'All', icon: '✨' },
  { id: 'safari', label: 'Safari', icon: '🦁' },
  { id: 'beach', label: 'Beach', icon: '🏖️' },
  { id: 'mountain', label: 'Mountain', icon: '🏔️' },
  { id: 'culture', label: 'Culture', icon: '🏛️' },
  { id: 'adventure', label: 'Adventure', icon: '🧗' },
  { id: 'food', label: 'Food', icon: '🍽️' },
  { id: 'wildlife', label: 'Wildlife', icon: '🦒' },
  { id: 'wellness', label: 'Wellness', icon: '🧘' },
  { id: 'water', label: 'Water', icon: '🤿' },
  { id: 'art', label: 'Art', icon: '🎨' },
  { id: 'photography', label: 'Photo', icon: '📸' },
] as const;

export const MARKETPLACE_CATEGORIES = [
  { id: 'all', label: 'All', icon: '🛍️' },
  { id: 'jewelry', label: 'Jewelry', icon: '💎' },
  { id: 'textile', label: 'Textiles', icon: '🧵' },
  { id: 'painting', label: 'Paintings', icon: '🖼️' },
  { id: 'sculpture', label: 'Sculpture', icon: '🗿' },
  { id: 'ceramic', label: 'Ceramics', icon: '🏺' },
  { id: 'basket', label: 'Baskets', icon: '🧺' },
  { id: 'instrument', label: 'Instruments', icon: '🥁' },
  { id: 'spice', label: 'Spices', icon: '🌶️' },
  { id: 'fashion', label: 'Fashion', icon: '👗' },
  { id: 'home-decor', label: 'Home Decor', icon: '🏠' },
] as const;

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧' },
  { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling', flag: '🇹🇿' },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', flag: '🇰🇪' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', flag: '🇿🇦' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', flag: '🇳🇬' },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi', flag: '🇬🇭' },
  { code: 'MAD', symbol: 'د.م.', name: 'Moroccan Dirham', flag: '🇲🇦' },
  { code: 'EGP', symbol: '£', name: 'Egyptian Pound', flag: '🇪🇬' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', flag: '🇨🇦' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', flag: '🇦🇺' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', flag: '🇨🇳' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', flag: '🇧🇷' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', flag: '🇦🇪' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬' },
  { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc', flag: '🇨🇭' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', flag: '🇸🇪' },
] as const;

export const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸', nativeName: 'English' },
  { code: 'sw', name: 'Swahili', flag: '🇹🇿', nativeName: 'Kiswahili' },
  { code: 'fr', name: 'French', flag: '🇫🇷', nativeName: 'Français' },
  { code: 'de', name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸', nativeName: 'Español' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦', nativeName: 'العربية' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳', nativeName: '中文' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹', nativeName: 'Português' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳', nativeName: 'हिन्दी' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷', nativeName: '한국어' },
  { code: 'ru', name: 'Russian', flag: '🇷🇺', nativeName: 'Русский' },
  { code: 'it', name: 'Italian', flag: '🇮🇹', nativeName: 'Italiano' },
  { code: 'tr', name: 'Turkish', flag: '🇹🇷', nativeName: 'Türkçe' },
  { code: 'nl', name: 'Dutch', flag: '🇳🇱', nativeName: 'Nederlands' },
] as const;

export const POINTS_REDEMPTION = [
  { id: 'booking_discount', points: 1000, value: '$10 booking discount', icon: '💰' },
  { id: 'marketplace_credit', points: 1000, value: '$10 marketplace credit', icon: '🛍️' },
  { id: 'conservation', points: 500, value: '$5 to conservation fund', icon: '🌿' },
  { id: 'hidden_gem', points: 5000, value: 'Unlock a hidden gem experience', icon: '💎' },
  { id: 'premium_support', points: 2000, value: '30-day premium support', icon: '⭐' },
  { id: 'upgrade', points: 3000, value: 'Free accommodation upgrade', icon: '🏨' },
] as const;

export const DIFFICULTY_LEVELS = {
  easy: { label: 'Easy', color: COLORS.green, icon: '🟢' },
  moderate: { label: 'Moderate', color: COLORS.accent, icon: '🟡' },
  challenging: { label: 'Challenging', color: '#F97316', icon: '🟠' },
  extreme: { label: 'Extreme', color: COLORS.error, icon: '🔴' },
} as const;

export const BOOKING_STATUSES = {
  pending: { label: 'Pending', color: COLORS.accent, bg: COLORS.accentLight },
  confirmed: { label: 'Confirmed', color: COLORS.green, bg: COLORS.greenLight },
  cancelled: { label: 'Cancelled', color: COLORS.error, bg: COLORS.errorLight },
  completed: { label: 'Completed', color: COLORS.primary, bg: COLORS.primaryLight },
  no_show: { label: 'No Show', color: COLORS.muted, bg: COLORS.surface },
} as const;

export const ORDER_STATUSES = {
  pending: { label: 'Pending', color: COLORS.accent, bg: COLORS.accentLight },
  processing: { label: 'Processing', color: COLORS.primary, bg: COLORS.primaryLight },
  shipped: { label: 'Shipped', color: '#7C3AED', bg: COLORS.legendaryLight },
  delivered: { label: 'Delivered', color: COLORS.green, bg: COLORS.greenLight },
  cancelled: { label: 'Cancelled', color: COLORS.error, bg: COLORS.errorLight },
  refunded: { label: 'Refunded', color: COLORS.muted, bg: COLORS.surface },
} as const;

export const SAMPLE_IMAGES = {
  zanzibar: 'https://images.unsplash.com/photo-1540821924489-7690c70c4eac?w=800',
  serengeti: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=800',
  marrakech: 'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=800',
  capeTown: 'https://images.unsplash.com/photo-1562991538-7b9f48f5d02e?w=800',
  safari: 'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=800',
  beach: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
  mountain: 'https://images.unsplash.com/photo-1621414050941-b6f3f8bc6095?w=800',
  cooking: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800',
  craft: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800',
  hotel: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800',
  guide: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800',
  artisan: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
} as const;
