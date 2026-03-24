import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Platform, FlatList,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../../lib/constants';

const { width } = Dimensions.get('window');
type DestTab = 'experiences' | 'stays' | 'rentals' | 'guides' | 'artisans';

export default function DestinationScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams();
  const { format } = useCurrency();
  const { toggleWishlist } = useAuthStore();
  const [tab, setTab] = useState<DestTab>('experiences');
  const [inWishlist, setInWishlist] = useState(false);

  const { data: destination } = useQuery({
    queryKey: ['destination', slug],
    queryFn: async () => {
      const { data } = await supabase
        .from('destinations')
        .select('*')
        .eq('slug', slug)
        .single();
      return data;
    },
    enabled: !!slug,
  });

  const { data: experiences } = useQuery({
    queryKey: ['dest-experiences', slug],
    queryFn: async () => {
      const dest = destination;
      if (!dest) return [];
      const { data } = await supabase
        .from('experiences')
        .select(`*, partners(business_name, verified)`)
        .eq('destination_id', dest.id)
        .eq('is_active', true)
        .order('is_featured', { ascending: false });
      return data || [];
    },
    enabled: !!destination,
  });

  const { data: stays } = useQuery({
    queryKey: ['dest-stays', slug],
    queryFn: async () => {
      const dest = destination;
      if (!dest) return [];
      const { data } = await supabase
        .from('accommodations')
        .select(`*, partners(business_name, verified)`)
        .eq('destination_id', dest.id)
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!destination && tab === 'stays',
  });

  const { data: guides } = useQuery({
    queryKey: ['dest-guides', slug],
    queryFn: async () => {
      const dest = destination;
      if (!dest) return [];
      const { data } = await supabase
        .from('guide_profiles')
        .select(`*, partners(business_name, verified, average_rating)`)
        .eq('destination_id', dest.id)
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!destination && tab === 'guides',
  });

  const dest = destination || FALLBACK_DEST;
  const photos = dest.hero_image_url ? [dest.hero_image_url, SAMPLE_IMAGES.safari] : [SAMPLE_IMAGES.safari, SAMPLE_IMAGES.serengeti];

  const TABS: { id: DestTab; emoji: string; label: string }[] = [
    { id: 'experiences', emoji: '🧭', label: 'Experiences' },
    { id: 'stays', emoji: '🏨', label: 'Stays' },
    { id: 'rentals', emoji: '🚗', label: 'Rentals' },
    { id: 'guides', emoji: '👤', label: 'Guides' },
    { id: 'artisans', emoji: '✋', label: 'Artisans' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[2]}>
        {/* Hero */}
        <View style={styles.hero}>
          <Image source={{ uri: photos[0] }} style={styles.heroImage} contentFit="cover" />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.75)']} style={styles.heroOverlay} />
          <View style={[styles.topBar, { marginTop: Platform.OS === 'ios' ? 50 : 24 }]}>
            <TouchableOpacity style={styles.topBtn} onPress={() => router.back()}>
              <Text style={styles.topBtnText}>←</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.topBtn} onPress={async () => {
              const nowIn = await toggleWishlist(dest.id, 'destination', { title: dest.name });
              setInWishlist(nowIn);
            }}>
              <Text style={styles.topBtnText}>{inWishlist ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.heroContent}>
            <Text style={styles.heroCountry}>{dest.country} • {dest.region}</Text>
            <Text style={styles.heroName}>{dest.name}</Text>
            <View style={styles.heroMeta}>
              {dest.average_rating > 0 && (
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>⭐ {dest.average_rating?.toFixed(1)}</Text>
                </View>
              )}
              {dest.climate && (
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>🌤 {dest.climate}</Text>
                </View>
              )}
              {dest.best_time_to_visit && (
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>📅 {dest.best_time_to_visit}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Description */}
        <View style={styles.descSection}>
          <Text style={styles.descText}>{dest.description || 'Explore this incredible destination.'}</Text>

          {/* Highlights */}
          {dest.highlights && dest.highlights.length > 0 && (
            <View style={styles.highlightsRow}>
              {dest.highlights.slice(0, 4).map((h: string, i: number) => (
                <View key={i} style={styles.highlightChip}>
                  <Text style={styles.highlightText}>✓ {h}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Sticky Tab bar */}
        <View style={styles.tabBarWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
            {TABS.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
                onPress={() => setTab(t.id)}
              >
                <Text style={styles.tabEmoji}>{t.emoji}</Text>
                <Text style={[styles.tabLabel, tab === t.id && styles.tabLabelActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* EXPERIENCES */}
        {tab === 'experiences' && (
          <View style={styles.listSection}>
            {(experiences && experiences.length > 0 ? experiences : FALLBACK_EXPERIENCES).map((exp: any) => (
              <TouchableOpacity
                key={exp.id}
                style={styles.expCard}
                onPress={() => router.push(`/experience/${exp.id}`)}
              >
                <Image source={{ uri: exp.photos?.[0] || SAMPLE_IMAGES.safari }} style={styles.expImage} contentFit="cover" />
                {exp.is_instant_confirm && (
                  <View style={styles.instantBadge}><Text style={styles.instantText}>⚡</Text></View>
                )}
                <View style={styles.expInfo}>
                  <Text style={styles.expCategory}>{exp.category}</Text>
                  <Text style={styles.expTitle} numberOfLines={2}>{exp.title}</Text>
                  <View style={styles.expMeta}>
                    {exp.average_rating > 0 && <Text style={styles.expRating}>⭐ {exp.average_rating.toFixed(1)}</Text>}
                    <Text style={styles.expDuration}>⏱ {exp.duration_hours}h</Text>
                    <Text style={styles.expGroup}>👥 Max {exp.max_group_size}</Text>
                  </View>
                  <View style={styles.expFooter}>
                    <View>
                      <Text style={styles.expPriceLabel}>from</Text>
                      <Text style={styles.expPrice}>{format(exp.price_usd)}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.bookExpBtn}
                      onPress={() => router.push(`/booking/${exp.id}?type=experience`)}
                    >
                      <Text style={styles.bookExpBtnText}>Book →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* STAYS */}
        {tab === 'stays' && (
          <View style={styles.listSection}>
            {(stays && stays.length > 0 ? stays : FALLBACK_STAYS).map((stay: any) => (
              <TouchableOpacity
                key={stay.id}
                style={styles.expCard}
                onPress={() => router.push(`/accommodation/${stay.id}`)}
              >
                <Image source={{ uri: stay.photos?.[0] || SAMPLE_IMAGES.lodge }} style={styles.expImage} contentFit="cover" />
                <View style={styles.expInfo}>
                  <Text style={styles.expCategory}>{stay.accommodation_type?.toUpperCase()}</Text>
                  <Text style={styles.expTitle} numberOfLines={1}>{stay.name}</Text>
                  {stay.amenities && (
                    <Text style={styles.expMeta2} numberOfLines={1}>
                      {stay.amenities.slice(0, 3).join(' · ')}
                    </Text>
                  )}
                  <View style={styles.expFooter}>
                    <View>
                      <Text style={styles.expPriceLabel}>from</Text>
                      <Text style={styles.expPrice}>{format(stay.price_per_night_usd)}/night</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.bookExpBtn}
                      onPress={() => router.push(`/booking/${stay.id}?type=accommodation`)}
                    >
                      <Text style={styles.bookExpBtnText}>Book →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* GUIDES */}
        {tab === 'guides' && (
          <View style={styles.listSection}>
            {(guides && guides.length > 0 ? guides : FALLBACK_GUIDES).map((guide: any) => (
              <View key={guide.id} style={styles.guideCard}>
                <Image
                  source={{ uri: guide.profile_image_url || SAMPLE_IMAGES.guide }}
                  style={styles.guideAvatar}
                  contentFit="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.guideName}>{guide.display_name}</Text>
                  <Text style={styles.guideSpec}>{(guide.specializations || []).slice(0, 2).join(' · ')}</Text>
                  <View style={styles.guideMeta}>
                    {guide.partners?.average_rating > 0 && (
                      <Text style={styles.guideRating}>⭐ {guide.partners.average_rating.toFixed(1)}</Text>
                    )}
                    <Text style={styles.guideLang}>🗣 {(guide.languages || ['English']).slice(0, 2).join(', ')}</Text>
                    <Text style={styles.guideExp}>{guide.years_experience}y exp</Text>
                  </View>
                </View>
                <View>
                  <Text style={styles.guideRate}>{format(guide.day_rate_usd)}</Text>
                  <Text style={styles.guideRatePer}>/day</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* RENTALS & ARTISANS - simple placeholders */}
        {(tab === 'rentals' || tab === 'artisans') && (
          <View style={styles.emptyTab}>
            <Text style={styles.emptyTabEmoji}>{tab === 'rentals' ? '🚗' : '✋'}</Text>
            <Text style={styles.emptyTabTitle}>
              {tab === 'rentals' ? 'Vehicle Rentals' : 'Local Artisans'}
            </Text>
            <Text style={styles.emptyTabSub}>
              {tab === 'rentals'
                ? 'Car, motorbike, and bicycle rentals are being added by partners'
                : 'Browse the full marketplace for handmade crafts from this region'}
            </Text>
            {tab === 'artisans' && (
              <TouchableOpacity style={styles.marketplaceBtn} onPress={() => router.push('/tabs/marketplace')}>
                <Text style={styles.marketplaceBtnText}>Go to Marketplace →</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const FALLBACK_DEST = {
  id: 'zanzibar',
  name: 'Zanzibar',
  slug: 'zanzibar',
  country: 'Tanzania',
  region: 'East Africa',
  description: "Zanzibar is a semi-autonomous archipelago off the coast of Tanzania. Known for its stunning white-sand beaches, historic Stone Town, and vibrant spice markets, it's one of Africa's most magical destinations.",
  hero_image_url: SAMPLE_IMAGES.zanzibar,
  average_rating: 4.9,
  climate: 'Tropical',
  best_time_to_visit: 'Jun–Oct',
  highlights: ['White sand beaches', 'UNESCO Stone Town', 'Spice tours', 'Diving & snorkeling'],
};

const FALLBACK_EXPERIENCES = [
  { id: 'e1', title: 'Spice Farm Tour & Zanzibar Cooking Class', category: 'culinary', photos: [SAMPLE_IMAGES.cooking], price_usd: 65, duration_hours: 4, max_group_size: 12, average_rating: 4.9, is_instant_confirm: true },
  { id: 'e2', title: 'Sunrise Dhow Sailing & Dolphin Watch', category: 'adventure', photos: [SAMPLE_IMAGES.safari], price_usd: 80, duration_hours: 3, max_group_size: 8, average_rating: 4.8, is_instant_confirm: false },
  { id: 'e3', title: 'Stone Town Walking History Tour', category: 'cultural', photos: [SAMPLE_IMAGES.safari], price_usd: 40, duration_hours: 2.5, max_group_size: 15, average_rating: 4.7, is_instant_confirm: true },
];

const FALLBACK_STAYS = [
  { id: 's1', name: 'Mnarani Beach Lodge', accommodation_type: 'lodge', photos: [SAMPLE_IMAGES.lodge], price_per_night_usd: 185, amenities: ['Pool', 'Beachfront', 'Breakfast included', 'AC'] },
  { id: 's2', name: 'Stone Town Heritage Hotel', accommodation_type: 'hotel', photos: [SAMPLE_IMAGES.lodge], price_per_night_usd: 120, amenities: ['Rooftop bar', 'WiFi', 'Heritage rooms'] },
];

const FALLBACK_GUIDES = [
  { id: 'g1', display_name: 'Hassan Juma', profile_image_url: SAMPLE_IMAGES.guide, specializations: ['Culture', 'Spices', 'History'], languages: ['English', 'Swahili', 'Italian'], years_experience: 12, day_rate_usd: 150, partners: { average_rating: 5.0 } },
  { id: 'g2', display_name: 'Fatima Ally', profile_image_url: SAMPLE_IMAGES.avatar, specializations: ['Beaches', 'Diving', 'Nature'], languages: ['English', 'Swahili', 'French'], years_experience: 8, day_rate_usd: 120, partners: { average_rating: 4.9 } },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  hero: { height: 340, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.screen },
  topBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
  topBtnText: { fontSize: 20, color: COLORS.dark, fontWeight: '600' },
  heroContent: { position: 'absolute', bottom: 20, left: SPACING.screen, right: SPACING.screen },
  heroCountry: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginBottom: 4 },
  heroName: { fontSize: 34, fontWeight: '900', color: '#fff', marginBottom: 10 },
  heroMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  heroPill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 5 },
  heroPillText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  descSection: { padding: SPACING.screen, backgroundColor: COLORS.white },
  descText: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24, marginBottom: 14 },
  highlightsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  highlightChip: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 6 },
  highlightText: { fontSize: 13, color: COLORS.primary, fontWeight: '600' },
  tabBarWrapper: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tabBar: { paddingLeft: SPACING.screen, paddingVertical: 2 },
  tabBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent', marginRight: 4 },
  tabBtnActive: { borderBottomColor: COLORS.primary },
  tabEmoji: { fontSize: 16 },
  tabLabel: { fontSize: 13, color: COLORS.muted, fontWeight: '500' },
  tabLabelActive: { color: COLORS.primary, fontWeight: '700' },
  listSection: { padding: SPACING.screen, gap: 14 },
  expCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  expImage: { width: '100%', height: 180 },
  instantBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: COLORS.primary, borderRadius: RADIUS.pill, width: 30, height: 30, justifyContent: 'center', alignItems: 'center' },
  instantText: { fontSize: 16 },
  expInfo: { padding: 14 },
  expCategory: { fontSize: 11, color: COLORS.primary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  expTitle: { fontSize: 17, fontWeight: '800', color: COLORS.dark, marginBottom: 8, lineHeight: 24 },
  expMeta: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  expMeta2: { fontSize: 12, color: COLORS.muted, marginBottom: 10 },
  expRating: { fontSize: 13, color: COLORS.accent, fontWeight: '700' },
  expDuration: { fontSize: 13, color: COLORS.textSecondary },
  expGroup: { fontSize: 13, color: COLORS.textSecondary },
  expFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expPriceLabel: { fontSize: 11, color: COLORS.muted },
  expPrice: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  bookExpBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingHorizontal: 18, paddingVertical: 10 },
  bookExpBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  guideCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, gap: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  guideAvatar: { width: 70, height: 70, borderRadius: 35, borderWidth: 2, borderColor: COLORS.primaryLight },
  guideName: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 2 },
  guideSpec: { fontSize: 13, color: COLORS.primary, fontWeight: '600', marginBottom: 6 },
  guideMeta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  guideRating: { fontSize: 12, color: COLORS.accent },
  guideLang: { fontSize: 12, color: COLORS.textSecondary },
  guideExp: { fontSize: 12, color: COLORS.muted },
  guideRate: { fontSize: 18, fontWeight: '900', color: COLORS.primary, textAlign: 'right' },
  guideRatePer: { fontSize: 12, color: COLORS.muted, textAlign: 'right' },
  emptyTab: { alignItems: 'center', padding: 48, gap: 12 },
  emptyTabEmoji: { fontSize: 64 },
  emptyTabTitle: { fontSize: 22, fontWeight: '800', color: COLORS.dark },
  emptyTabSub: { fontSize: 14, color: COLORS.muted, textAlign: 'center', lineHeight: 22 },
  marketplaceBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  marketplaceBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
