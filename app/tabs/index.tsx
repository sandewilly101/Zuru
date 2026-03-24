import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, RefreshControl, Platform, StatusBar, Dimensions,
  FlatList,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, EXPERIENCE_CATEGORIES, SAMPLE_IMAGES } from '../../lib/constants';

const { width } = Dimensions.get('window');

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { theme } = useThemeStore();
  const { format } = useCurrency();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const { data: destinations, refetch: refetchDest } = useQuery({
    queryKey: ['featured-destinations'],
    queryFn: async () => {
      const { data } = await supabase
        .from('destinations')
        .select('*')
        .eq('is_featured', true)
        .eq('is_active', true)
        .limit(6);
      return data || [];
    },
  });

  const { data: experiences, refetch: refetchExp } = useQuery({
    queryKey: ['featured-experiences', selectedCategory],
    queryFn: async () => {
      let query = supabase
        .from('experiences')
        .select(`*, partners(business_name, logo_url)`)
        .eq('is_active', true)
        .eq('is_featured', true)
        .order('average_rating', { ascending: false })
        .limit(10);

      if (selectedCategory !== 'all') query = query.eq('category', selectedCategory);
      const { data } = await query;
      return data || [];
    },
  });

  const { data: featuredProducts } = useQuery({
    queryKey: ['featured-products'],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_products')
        .select(`*, marketplace_sellers(seller_name, photo_url)`)
        .eq('is_featured', true)
        .eq('is_active', true)
        .limit(6);
      return data || [];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['user-stats', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('bookings')
        .select('id, status')
        .eq('user_id', user.id)
        .in('status', ['confirmed', 'completed']);
      return { bookings: data?.length || 0 };
    },
    enabled: !!user?.id,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchDest(), refetchExp()]);
    setRefreshing(false);
  }, []);

  const handleSearch = () => {
    if (searchQuery.trim()) router.push(`/tabs/explore?q=${searchQuery.trim()}`);
    else router.push('/tabs/explore');
  };

  const firstName = user?.full_name?.split(' ')[0] || 'Explorer';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
    >
      {/* ── HERO HEADER ── */}
      <LinearGradient
        colors={['#E0F6FF', '#F8FAFC']}
        style={styles.hero}
      >
        {/* Status bar space */}
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />

        {/* Top row */}
        <View style={styles.topRow}>
          <View style={styles.greetingSection}>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.name}>{firstName} 👋</Text>
          </View>
          <View style={styles.topActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/notifications')}>
              <Text style={styles.iconBtnEmoji}>🔔</Text>
              <View style={styles.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/wishlist')}>
              <Text style={styles.iconBtnEmoji}>❤️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Points strip */}
        <TouchableOpacity
          style={styles.pointsStrip}
          onPress={() => router.push('/tabs/progress')}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.pointsGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.pointsText}>⭐ {(user?.zuru_points || 0).toLocaleString()} Zuru Points</Text>
            <Text style={styles.pointsLevel}>
              {user?.traveler_level?.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()) || 'First Footprint'}
            </Text>
            <Text style={styles.pointsArrow}>›</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Search bar */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Where to? Search experiences, stays..."
            placeholderTextColor={COLORS.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={{ color: COLORS.muted, fontSize: 18 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {/* ── AI PLANNER CTA ── */}
      <TouchableOpacity
        style={styles.aiCta}
        onPress={() => router.push('/ai-planner')}
      >
        <LinearGradient
          colors={[COLORS.dark, '#0F2340']}
          style={styles.aiCtaGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.aiCtaLeft}>
            <View style={styles.aiPulse}>
              <Text style={{ fontSize: 28 }}>🤖</Text>
            </View>
            <View>
              <Text style={styles.aiCtaTitle}>Zuru AI Planner</Text>
              <Text style={styles.aiCtaSubtitle}>Let AI craft your perfect African journey</Text>
            </View>
          </View>
          <View style={styles.aiCtaBtn}>
            <Text style={styles.aiCtaBtnText}>Try →</Text>
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {/* ── FEATURED DESTINATIONS ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>🌍 Top Destinations</Text>
          <TouchableOpacity onPress={() => router.push('/tabs/explore')}>
            <Text style={styles.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {(destinations && destinations.length > 0 ? destinations : FALLBACK_DESTINATIONS).map((dest: any) => (
            <TouchableOpacity
              key={dest.id || dest.slug}
              style={styles.destCard}
              onPress={() => router.push(`/destination/${dest.slug}`)}
            >
              <Image
                source={{ uri: dest.hero_image_url || SAMPLE_IMAGES.zanzibar }}
                style={styles.destImage}
                contentFit="cover"
                transition={300}
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.7)']}
                style={styles.destOverlay}
              />
              <View style={styles.destInfo}>
                <Text style={styles.destName}>{dest.name}</Text>
                <Text style={styles.destCountry}>{dest.country}</Text>
                {dest.total_experiences > 0 && (
                  <Text style={styles.destCount}>{dest.total_experiences} experiences</Text>
                )}
              </View>
              <View style={styles.destBadge}>
                <Text style={styles.destBadgeText}>✈ Book Now</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── CATEGORY FILTER ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>✨ Experiences</Text>
          <TouchableOpacity onPress={() => router.push('/tabs/explore')}>
            <Text style={styles.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {EXPERIENCE_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catChip, selectedCategory === cat.id && styles.catChipActive]}
              onPress={() => setSelectedCategory(cat.id)}
            >
              <Text style={styles.catEmoji}>{cat.icon}</Text>
              <Text style={[styles.catLabel, selectedCategory === cat.id && styles.catLabelActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Experience cards */}
        <View style={styles.experienceList}>
          {(experiences && experiences.length > 0 ? experiences : FALLBACK_EXPERIENCES).slice(0, 6).map((exp: any) => (
            <TouchableOpacity
              key={exp.id}
              style={styles.expCard}
              onPress={() => router.push(`/experience/${exp.id}`)}
            >
              <Image
                source={{ uri: exp.photos?.[0] || SAMPLE_IMAGES.safari }}
                style={styles.expImage}
                contentFit="cover"
                transition={300}
              />
              <View style={styles.expInfo}>
                <View style={styles.expCategory}>
                  <Text style={styles.expCategoryText}>{exp.category || 'Experience'}</Text>
                  {exp.is_instant_confirm && (
                    <View style={styles.instantBadge}>
                      <Text style={styles.instantText}>⚡ Instant</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.expTitle} numberOfLines={2}>{exp.title}</Text>
                <View style={styles.expMeta}>
                  {exp.average_rating > 0 && (
                    <Text style={styles.expRating}>⭐ {exp.average_rating.toFixed(1)} ({exp.total_reviews})</Text>
                  )}
                  {exp.duration_hours && (
                    <Text style={styles.expDuration}>⏱ {exp.duration_hours}h</Text>
                  )}
                </View>
                <View style={styles.expBottom}>
                  <Text style={styles.expPrice}>
                    <Text style={styles.expFrom}>from </Text>
                    {format(exp.price_usd)}
                    <Text style={styles.expPer}> /{exp.price_per || 'person'}</Text>
                  </Text>
                  <View style={styles.bookBtn}>
                    <Text style={styles.bookBtnText}>Book →</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── MARKETPLACE PREVIEW ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>🛍️ Artisan Marketplace</Text>
          <TouchableOpacity onPress={() => router.push('/tabs/marketplace')}>
            <Text style={styles.seeAll}>Browse all →</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {(featuredProducts && featuredProducts.length > 0 ? featuredProducts : FALLBACK_PRODUCTS).map((product: any) => (
            <TouchableOpacity
              key={product.id}
              style={styles.productCard}
              onPress={() => router.push(`/product/${product.id}`)}
            >
              <Image
                source={{ uri: product.photos?.[0] || SAMPLE_IMAGES.craft }}
                style={styles.productImage}
                contentFit="cover"
                transition={300}
              />
              {product.is_handmade && (
                <View style={styles.handmadeBadge}>
                  <Text style={styles.handmadeText}>Handmade</Text>
                </View>
              )}
              <View style={styles.productInfo}>
                <Text style={styles.productTitle} numberOfLines={2}>{product.title}</Text>
                <Text style={styles.productSeller}>
                  by {product.marketplace_sellers?.seller_name || 'Artisan'}
                </Text>
                <Text style={styles.productPrice}>{format(product.price_usd)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* ── STATS ROW ── */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>50+</Text>
          <Text style={styles.statLabel}>Destinations</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCard}>
          <Text style={styles.statNum}>200+</Text>
          <Text style={styles.statLabel}>Experiences</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCard}>
          <Text style={styles.statNum}>100%</Text>
          <Text style={styles.statLabel}>Authentic</Text>
        </View>
      </View>

      {/* Bottom padding */}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// Fallback data if no Supabase data yet
const FALLBACK_DESTINATIONS = [
  { id: '1', slug: 'zanzibar', name: 'Zanzibar', country: 'Tanzania', hero_image_url: SAMPLE_IMAGES.zanzibar, total_experiences: 0 },
  { id: '2', slug: 'serengeti', name: 'Serengeti', country: 'Tanzania', hero_image_url: SAMPLE_IMAGES.serengeti, total_experiences: 0 },
  { id: '3', slug: 'marrakech', name: 'Marrakech', country: 'Morocco', hero_image_url: SAMPLE_IMAGES.marrakech, total_experiences: 0 },
  { id: '4', slug: 'cape-town', name: 'Cape Town', country: 'South Africa', hero_image_url: SAMPLE_IMAGES.capeTown, total_experiences: 0 },
];

const FALLBACK_EXPERIENCES = [
  { id: '1', title: 'Sunrise Hot Air Balloon over Serengeti', category: 'Adventure', price_usd: 450, duration_hours: 3, average_rating: 4.9, total_reviews: 127, is_instant_confirm: true, photos: [SAMPLE_IMAGES.safari], price_per: 'person' },
  { id: '2', title: 'Zanzibar Spice Island Tour & Cooking Class', category: 'Culture', price_usd: 65, duration_hours: 5, average_rating: 4.8, total_reviews: 89, is_instant_confirm: true, photos: [SAMPLE_IMAGES.cooking], price_per: 'person' },
  { id: '3', title: 'Marrakech Souk & Street Food Night Tour', category: 'Food', price_usd: 45, duration_hours: 3, average_rating: 4.7, total_reviews: 203, is_instant_confirm: false, photos: [SAMPLE_IMAGES.marrakech], price_per: 'person' },
];

const FALLBACK_PRODUCTS = [
  { id: '1', title: 'Handwoven Maasai Beaded Necklace', price_usd: 35, is_handmade: true, photos: [SAMPLE_IMAGES.craft], marketplace_sellers: { seller_name: 'Amina Crafts' } },
  { id: '2', title: 'Moroccan Leather Babouche Slippers', price_usd: 55, is_handmade: true, photos: [SAMPLE_IMAGES.artisan], marketplace_sellers: { seller_name: 'Hassan Leather' } },
  { id: '3', title: 'Kikoy Sarong — Hand-Block Printed', price_usd: 28, is_handmade: true, photos: [SAMPLE_IMAGES.craft], marketplace_sellers: { seller_name: 'Coastal Crafts TZ' } },
];

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    paddingHorizontal: SPACING.screen,
    paddingBottom: 24,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  greetingSection: { flex: 1 },
  greeting: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '500' },
  name: { fontSize: 24, fontWeight: '900', color: COLORS.dark },
  topActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.sm,
    position: 'relative',
  },
  iconBtnEmoji: { fontSize: 22 },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.error,
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  pointsStrip: { borderRadius: RADIUS.xl, overflow: 'hidden', marginBottom: 16, ...SHADOWS.button },
  pointsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  pointsText: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '700' },
  pointsLevel: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  pointsArrow: { color: '#fff', fontSize: 20, fontWeight: '300' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...SHADOWS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  searchIcon: { fontSize: 20 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  aiCta: {
    marginHorizontal: SPACING.screen,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginBottom: 24,
    ...SHADOWS.lg,
  },
  aiCtaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  aiCtaLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiPulse: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,173,238,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiCtaTitle: { fontSize: 16, fontWeight: '800', color: '#fff', marginBottom: 2 },
  aiCtaSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  aiCtaBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  aiCtaBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.screen,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark },
  seeAll: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  horizontalScroll: { paddingLeft: SPACING.screen },
  destCard: {
    width: 200,
    height: 140,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginRight: 14,
    ...SHADOWS.card,
  },
  destImage: { width: '100%', height: '100%' },
  destOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80 },
  destInfo: { position: 'absolute', bottom: 10, left: 12 },
  destName: { fontSize: 16, fontWeight: '800', color: '#fff' },
  destCountry: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  destCount: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  destBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,173,238,0.9)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  destBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  catScroll: { paddingLeft: SPACING.screen, marginBottom: 16 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginRight: 10,
    gap: 6,
  },
  catChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  catEmoji: { fontSize: 16 },
  catLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  catLabelActive: { color: COLORS.primary, fontWeight: '700' },
  experienceList: { paddingHorizontal: SPACING.screen, gap: 14 },
  expCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    ...SHADOWS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  expImage: { width: '100%', height: 180 },
  expInfo: { padding: 14 },
  expCategory: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  expCategoryText: { fontSize: 12, color: COLORS.primary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  instantBadge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 2 },
  instantText: { fontSize: 11, color: COLORS.primary, fontWeight: '600' },
  expTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 8, lineHeight: 22 },
  expMeta: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  expRating: { fontSize: 13, color: COLORS.textSecondary },
  expDuration: { fontSize: 13, color: COLORS.textSecondary },
  expBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expPrice: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
  expFrom: { fontSize: 12, fontWeight: '400', color: COLORS.muted },
  expPer: { fontSize: 12, fontWeight: '400', color: COLORS.muted },
  bookBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingVertical: 8, paddingHorizontal: 16 },
  bookBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  productCard: {
    width: 160,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginRight: 14,
    ...SHADOWS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  productImage: { width: '100%', height: 140 },
  handmadeBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.accentLight,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  handmadeText: { fontSize: 10, color: COLORS.accent, fontWeight: '700' },
  productInfo: { padding: 10 },
  productTitle: { fontSize: 13, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  productSeller: { fontSize: 11, color: COLORS.muted, marginBottom: 6 },
  productPrice: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.dark,
    marginHorizontal: SPACING.screen,
    borderRadius: RADIUS.xl,
    padding: 20,
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 8,
  },
  statCard: { alignItems: 'center' },
  statNum: { fontSize: 28, fontWeight: '900', color: COLORS.primary },
  statLabel: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  statDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.1)' },
});
