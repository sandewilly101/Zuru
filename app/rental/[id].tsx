import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, Alert, ActivityIndicator, Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../../lib/constants';

const { width } = Dimensions.get('window');

const FALLBACK = {
  vehicle_name: 'Toyota Land Cruiser 4x4',
  description: 'The ultimate safari vehicle. Built for Africa\'s most challenging terrain, this fully equipped Land Cruiser comes with a professional driver and all the gear you need for an unforgettable journey.',
  vehicle_type: '4x4 SUV',
  photos: [SAMPLE_IMAGES.safari, SAMPLE_IMAGES.serengeti, SAMPLE_IMAGES.mountain],
  price_per_day_usd: 120,
  seats: 7,
  average_rating: 4.8,
  total_reviews: 89,
  features: ['🛞 4WD', '❄️ AC', '📡 GPS', '🧰 Recovery Kit', '⛽ Full Tank', '👨‍✈️ Driver Included', '📷 Camera Mount', '🗺️ Safari Maps'],
  with_driver: true,
  location_name: 'Nairobi, Kenya',
};

export default function RentalScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useAuthStore();
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const { data: rental, isLoading } = useQuery({
    queryKey: ['rental', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('rentals')
        .select('*, partner:partners(*)')
        .eq('id', id)
        .single();
      return data;
    },
    enabled: !!id,
  });

  const item = rental || FALLBACK;
  const photos = item.photos?.length ? item.photos : FALLBACK.photos;
  const title = item.vehicle_name || item.name || FALLBACK.vehicle_name;

  const handleWishlist = async () => {
    if (!user) { Alert.alert('Sign in to save'); return; }
    const result = await useAuthStore.getState().toggleWishlist(
      id as string, 'rental',
      { title, image: photos[0], price: item.price_per_day_usd }
    );
    setIsWishlisted(result);
  };

  const handleBook = () => {
    router.push({ pathname: '/booking/[id]', params: { id: id as string, type: 'rental' } });
  };

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Photo Gallery */}
        <View style={styles.gallery}>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={e => setCurrentPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {photos.map((photo: string, i: number) => (
              <Image key={i} source={{ uri: photo }} style={styles.photo} contentFit="cover" />
            ))}
          </ScrollView>

          <View style={styles.photoDots}>
            {photos.map((_: any, i: number) => (
              <View key={i} style={[styles.dot, i === currentPhoto && styles.dotActive]} />
            ))}
          </View>

          <View style={styles.photoTopBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
            <View style={styles.photoTopRight}>
              <TouchableOpacity style={styles.iconBtn} onPress={handleWishlist}>
                <Text style={styles.iconBtnText}>{isWishlisted ? '❤️' : '🤍'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Vehicle type badge */}
          <View style={styles.vehicleTypeBadge}>
            <Text style={styles.vehicleTypeText}>🚙 {item.vehicle_type || FALLBACK.vehicle_type}</Text>
          </View>
        </View>

        <View style={styles.body}>
          {/* Header */}
          <View style={styles.headerSection}>
            {item.with_driver && (
              <View style={styles.driverBadge}>
                <Text style={styles.driverBadgeText}>👨‍✈️ Driver Included</Text>
              </View>
            )}
            <Text style={styles.name}>{title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>📍 {item.location_name || FALLBACK.location_name}</Text>
              <View style={styles.ratingPill}>
                <Text style={styles.ratingText}>★ {item.average_rating || 4.8}</Text>
                <Text style={styles.reviewCount}>({item.total_reviews || 0})</Text>
              </View>
            </View>
          </View>

          {/* Quick stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>💺</Text>
              <Text style={styles.statValue}>{item.seats || 7}</Text>
              <Text style={styles.statLabel}>Seats</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>⭐</Text>
              <Text style={styles.statValue}>{item.average_rating || 4.8}</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📋</Text>
              <Text style={styles.statValue}>{item.total_reviews || 0}</Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>✅</Text>
              <Text style={styles.statValue}>{'Verified'}</Text>
              <Text style={styles.statLabel}>Status</Text>
            </View>
          </View>

          {/* Price */}
          <View style={styles.priceCard}>
            <View>
              <Text style={styles.priceLabel}>Per day</Text>
              <Text style={styles.price}>${item.price_per_day_usd || FALLBACK.price_per_day_usd}</Text>
            </View>
            <TouchableOpacity style={styles.bookBtnInline} onPress={handleBook}>
              <LinearGradient
                colors={[COLORS.primary, COLORS.primaryDark]}
                style={styles.bookBtnInlineGrad}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              >
                <Text style={styles.bookBtnInlineText}>Book Now →</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* About */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this vehicle</Text>
            <Text style={styles.description}>{item.description || FALLBACK.description}</Text>
          </View>

          {/* Features */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Features & Inclusions</Text>
            <View style={styles.featuresGrid}>
              {(item.features || FALLBACK.features).map((f: string, i: number) => (
                <View key={i} style={styles.featurePill}>
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Rules */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Rental Terms</Text>
            <View style={styles.rulesCard}>
              <View style={styles.ruleRow}>
                <Text style={styles.ruleIcon}>📋</Text>
                <Text style={styles.ruleText}>Valid driver's license required</Text>
              </View>
              <View style={styles.ruleRow}>
                <Text style={styles.ruleIcon}>🔒</Text>
                <Text style={styles.ruleText}>Security deposit required at pickup</Text>
              </View>
              <View style={styles.ruleRow}>
                <Text style={styles.ruleIcon}>✅</Text>
                <Text style={styles.ruleText}>Free cancellation 24 hours before pickup</Text>
              </View>
              <View style={styles.ruleRow}>
                <Text style={styles.ruleIcon}>⛽</Text>
                <Text style={styles.ruleText}>Return with full tank of fuel</Text>
              </View>
            </View>
          </View>

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  gallery: { position: 'relative', height: 300 },
  photo: { width, height: 300 },
  photoDots: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  photoTopBar: { position: 'absolute', top: Platform.OS === 'ios' ? 56 : 40, left: 0, right: 0, paddingHorizontal: SPACING.screen, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  backBtnText: { color: '#fff', fontSize: 20 },
  photoTopRight: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  iconBtnText: { fontSize: 18 },
  vehicleTypeBadge: { position: 'absolute', bottom: 40, right: SPACING.screen, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 5 },
  vehicleTypeText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  body: { paddingHorizontal: SPACING.screen, paddingTop: 20 },
  headerSection: { marginBottom: 20 },
  driverBadge: { alignSelf: 'flex-start', backgroundColor: COLORS.greenLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 10, borderWidth: 1, borderColor: COLORS.green },
  driverBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.green },
  name: { fontSize: 24, fontWeight: '900', color: COLORS.dark, marginBottom: 10, lineHeight: 30 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  metaText: { fontSize: 14, color: COLORS.textSecondary, flex: 1 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.accentLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  ratingText: { fontSize: 14, fontWeight: '800', color: COLORS.accent },
  reviewCount: { fontSize: 12, color: COLORS.textSecondary },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statValue: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  statLabel: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  priceCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border, marginBottom: 24 },
  priceLabel: { fontSize: 12, color: COLORS.muted, marginBottom: 2 },
  price: { fontSize: 30, fontWeight: '900', color: COLORS.primary },
  bookBtnInline: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  bookBtnInlineGrad: { paddingVertical: 14, paddingHorizontal: 24, alignItems: 'center' },
  bookBtnInlineText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  description: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24 },
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  featurePill: { backgroundColor: COLORS.surface, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: COLORS.border },
  featureText: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  rulesCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  ruleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ruleIcon: { fontSize: 16, marginTop: 1 },
  ruleText: { fontSize: 14, color: COLORS.textSecondary, flex: 1, lineHeight: 20 },
});