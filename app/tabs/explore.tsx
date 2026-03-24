import { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, FlatList, Dimensions, Platform, StatusBar,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, EXPERIENCE_CATEGORIES, SAMPLE_IMAGES } from '../../lib/constants';

const { width } = Dimensions.get('window');

const TABS = ['Experiences', 'Destinations', 'Stays', 'Guides'];
const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'rating', label: 'Top Rated' },
  { id: 'price_asc', label: 'Price: Low→High' },
  { id: 'price_desc', label: 'Price: High→Low' },
];

export default function ExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { format } = useCurrency();
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState((params.q as string) || '');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [priceMax, setPriceMax] = useState(1000);

  const { data: experiences, isLoading: expLoading } = useQuery({
    queryKey: ['explore-experiences', search, category, sort],
    queryFn: async () => {
      let query = supabase
        .from('experiences')
        .select('*')
        .eq('is_active', true);

      if (search) query = query.ilike('title', `%${search}%`);
      if (category !== 'all') query = query.eq('category', category);
      if (sort === 'rating') query = query.order('average_rating', { ascending: false });
      else if (sort === 'price_asc') query = query.order('price_usd', { ascending: true });
      else if (sort === 'price_desc') query = query.order('price_usd', { ascending: false });
      else query = query.order('is_featured', { ascending: false });

      const { data } = await query.limit(30);
      return data || [];
    },
  });

  const { data: destinations } = useQuery({
    queryKey: ['explore-destinations', search],
    queryFn: async () => {
      let query = supabase.from('destinations').select('*').eq('is_active', true);
      if (search) query = query.ilike('name', `%${search}%`);
      const { data } = await query.limit(20);
      return data || [];
    },
  });

  const { data: accommodations } = useQuery({
    queryKey: ['explore-stays', search],
    queryFn: async () => {
      let query = supabase.from('accommodations').select('*').eq('is_active', true);
      if (search) query = query.ilike('name', `%${search}%`);
      const { data } = await query.limit(20);
      return data || [];
    },
  });

  const { data: guides } = useQuery({
    queryKey: ['explore-guides', search],
    queryFn: async () => {
      const { data } = await supabase
        .from('partners')
        .select('*')
        .eq('partner_type', 'guide')
        .eq('is_active', true)
        .limit(20);
      return data || [];
    },
  });

  const renderExperience = ({ item }: any) => (
    <TouchableOpacity
      style={styles.expCard}
      onPress={() => router.push(`/experience/${item.id}`)}
    >
      <Image
        source={{ uri: item.photos?.[0] || SAMPLE_IMAGES.safari }}
        style={styles.expImage}
        contentFit="cover"
        transition={300}
      />
      <View style={styles.expBadges}>
        {item.is_instant_confirm && (
          <View style={styles.instantBadge}><Text style={styles.instantText}>⚡ Instant</Text></View>
        )}
        {item.cancellation_policy === 'free_24h' && (
          <View style={styles.freeBadge}><Text style={styles.freeText}>Free Cancel</Text></View>
        )}
      </View>
      <View style={styles.expWishBtn}>
        <Text style={{ fontSize: 20 }}>🤍</Text>
      </View>
      <View style={styles.expInfo}>
        <Text style={styles.expCat}>{item.category?.toUpperCase()}</Text>
        <Text style={styles.expTitle} numberOfLines={2}>{item.title}</Text>
        <View style={styles.expMeta}>
          {item.average_rating > 0 && <Text style={styles.metaText}>⭐ {item.average_rating.toFixed(1)} ({item.total_reviews})</Text>}
          {item.duration_hours && <Text style={styles.metaText}>⏱ {item.duration_hours}h</Text>}
          {item.difficulty_level && <Text style={styles.metaText}>{'🟢 '.concat(item.difficulty_level)}</Text>}
        </View>
        <View style={styles.expBottom}>
          <View>
            <Text style={styles.expFrom}>from</Text>
            <Text style={styles.expPrice}>{format(item.price_usd)}<Text style={styles.expPer}>/{item.price_per || 'person'}</Text></Text>
          </View>
          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => router.push(`/booking/${item.id}?type=experience`)}
          >
            <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.bookBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.bookBtnText}>Book Now</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderDestination = ({ item }: any) => (
    <TouchableOpacity
      style={styles.destCard}
      onPress={() => router.push(`/destination/${item.slug}`)}
    >
      <Image source={{ uri: item.hero_image_url || SAMPLE_IMAGES.serengeti }} style={styles.destImage} contentFit="cover" transition={300} />
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.75)']} style={styles.destOverlay} />
      <View style={styles.destInfo}>
        <Text style={styles.destName}>{item.name}</Text>
        <Text style={styles.destSub}>{item.country} · {item.continent}</Text>
        {item.tagline && <Text style={styles.destTagline} numberOfLines={1}>{item.tagline}</Text>}
        <View style={styles.destStats}>
          {item.total_experiences > 0 && <Text style={styles.destStat}>{item.total_experiences} experiences</Text>}
          {item.avg_temperature_c && <Text style={styles.destStat}>🌡 {item.avg_temperature_c}°C avg</Text>}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderStay = ({ item }: any) => (
    <TouchableOpacity style={styles.stayCard} onPress={() => router.push(`/accommodation/${item.id}`)}>
      <Image source={{ uri: item.photos?.[0] || SAMPLE_IMAGES.hotel }} style={styles.stayImage} contentFit="cover" transition={300} />
      <View style={styles.stayInfo}>
        <View style={styles.stayHeader}>
          <View>
            <Text style={styles.stayType}>{item.type?.toUpperCase()}</Text>
            <Text style={styles.stayName} numberOfLines={1}>{item.name}</Text>
          </View>
          <View>
            {'★★★★★'.slice(0, item.star_rating || 3).split('').map((_, i) => (
              <Text key={i} style={styles.star}>★</Text>
            ))}
          </View>
        </View>
        {item.average_rating > 0 && <Text style={styles.stayRating}>⭐ {item.average_rating.toFixed(1)} ({item.total_reviews} reviews)</Text>}
        <Text style={styles.stayAmenities} numberOfLines={1}>{(item.amenities || []).slice(0, 4).join(' · ')}</Text>
        <View style={styles.expBottom}>
          <Text style={styles.stayPrice}>{format(item.price_per_night_usd)}<Text style={styles.stayNight}>/night</Text></Text>
          <View style={styles.bookBtn}>
            <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.bookBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.bookBtnText}>View</Text>
            </LinearGradient>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const currentData = tab === 0 ? (experiences || []) : tab === 1 ? (destinations || []) : tab === 2 ? (accommodations || []) : (guides || []);
  const renderItem = tab === 0 ? renderExperience : tab === 1 ? renderDestination : tab === 2 ? renderStay : renderExperience;

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <Text style={styles.headerTitle}>Explore</Text>

        {/* Search */}
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search destinations, experiences..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={() => setShowFilters(!showFilters)}>
            <View style={[styles.filterBtn, showFilters && styles.filterBtnActive]}>
              <Text style={styles.filterEmoji}>⚙️</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.tabs}>
            {TABS.map((t, i) => (
              <TouchableOpacity
                key={t}
                style={[styles.tabBtn, tab === i && styles.tabBtnActive]}
                onPress={() => setTab(i)}
              >
                <Text style={[styles.tabText, tab === i && styles.tabTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </LinearGradient>

      {/* Category filter (experiences only) */}
      {tab === 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {EXPERIENCE_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catChip, category === cat.id && styles.catChipActive]}
              onPress={() => setCategory(cat.id)}
            >
              <Text style={styles.catEmoji}>{cat.icon}</Text>
              <Text style={[styles.catLabel, category === cat.id && styles.catLabelActive]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Sort row */}
      {tab === 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sortScroll}>
          {SORT_OPTIONS.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[styles.sortChip, sort === s.id && styles.sortChipActive]}
              onPress={() => setSort(s.id)}
            >
              <Text style={[styles.sortText, sort === s.id && styles.sortTextActive]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Results */}
      <FlatList
        data={currentData}
        renderItem={renderItem}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyTitle}>No results found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your search or filters</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 12 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: COLORS.dark, marginBottom: 12 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    marginBottom: 12,
  },
  searchIcon: { fontSize: 18 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: COLORS.primaryLight },
  filterEmoji: { fontSize: 18 },
  tabs: { flexDirection: 'row', gap: 6, paddingBottom: 4 },
  tabBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: COLORS.surface },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 14, color: COLORS.muted, fontWeight: '500' },
  tabTextActive: { color: '#fff', fontWeight: '700' },
  catScroll: { paddingLeft: SPACING.screen, paddingVertical: 10, maxHeight: 52 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    marginRight: 8,
    gap: 4,
  },
  catChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  catEmoji: { fontSize: 14 },
  catLabel: { fontSize: 13, color: COLORS.muted, fontWeight: '500' },
  catLabelActive: { color: COLORS.primary, fontWeight: '700' },
  sortScroll: { paddingLeft: SPACING.screen, maxHeight: 44, marginBottom: 4 },
  sortChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, backgroundColor: COLORS.surface, marginRight: 8 },
  sortChipActive: { backgroundColor: COLORS.accentLight },
  sortText: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  sortTextActive: { color: COLORS.accent, fontWeight: '700' },
  list: { paddingHorizontal: SPACING.screen, paddingTop: 8, paddingBottom: 40, gap: 16 },
  // Experience card
  expCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  expImage: { width: '100%', height: 200 },
  expBadges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  instantBadge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  instantText: { fontSize: 11, color: COLORS.primary, fontWeight: '700' },
  freeBadge: { backgroundColor: COLORS.greenLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  freeText: { fontSize: 11, color: COLORS.green, fontWeight: '700' },
  expWishBtn: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20, width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  expInfo: { padding: 14 },
  expCat: { fontSize: 11, color: COLORS.primary, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  expTitle: { fontSize: 17, fontWeight: '800', color: COLORS.dark, marginBottom: 8, lineHeight: 23 },
  expMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  metaText: { fontSize: 13, color: COLORS.textSecondary },
  expBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expFrom: { fontSize: 11, color: COLORS.muted },
  expPrice: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  expPer: { fontSize: 13, fontWeight: '400', color: COLORS.muted },
  bookBtn: { borderRadius: RADIUS.lg, overflow: 'hidden' },
  bookBtnGrad: { paddingVertical: 10, paddingHorizontal: 18 },
  bookBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  // Destination card
  destCard: { height: 200, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.card },
  destImage: { width: '100%', height: '100%' },
  destOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 120 },
  destInfo: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  destName: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 2 },
  destSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  destTagline: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 6 },
  destStats: { flexDirection: 'row', gap: 12 },
  destStat: { fontSize: 12, color: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(0,0,0,0.3)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill },
  // Stay card
  stayCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  stayImage: { width: '100%', height: 180 },
  stayInfo: { padding: 14 },
  stayHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  stayType: { fontSize: 10, color: COLORS.primary, fontWeight: '700', letterSpacing: 1, marginBottom: 2 },
  stayName: { fontSize: 17, fontWeight: '800', color: COLORS.dark },
  star: { color: COLORS.accent, fontSize: 14 },
  stayRating: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 4 },
  stayAmenities: { fontSize: 12, color: COLORS.muted, marginBottom: 12 },
  stayPrice: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  stayNight: { fontSize: 13, fontWeight: '400', color: COLORS.muted },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 60, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  emptySubtitle: { fontSize: 15, color: COLORS.muted },
});
