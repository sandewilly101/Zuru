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
  name: 'Luxury Safari Lodge',
  description: 'Experience the ultimate African safari in our world-class lodge nestled in the heart of the savanna. Wake up to breathtaking views and fall asleep to the sounds of the wild.',
  type: 'lodge',
  photos: [SAMPLE_IMAGES.hotel, SAMPLE_IMAGES.safari, SAMPLE_IMAGES.serengeti],
  price_per_night_usd: 350,
  star_rating: 5,
  average_rating: 4.9,
  total_reviews: 124,
  amenities: ['🏊 Pool', '🍽️ Restaurant', '🦁 Game Drives', '💆 Spa', '📶 WiFi', '🅰️ Air Conditioning', '🧖 Gym', '🚗 Airport Transfer'],
  check_in_time: '14:00',
  check_out_time: '11:00',
  address: 'Serengeti National Park, Tanzania',
};

export default function AccommodationScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user } = useAuthStore();
  const [currentPhoto, setCurrentPhoto] = useState(0);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);

  const { data: accommodation, isLoading } = useQuery({
    queryKey: ['accommodation', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('accommodations')
        .select('*, partner:partners(*)')
        .eq('id', id)
        .single();
      return data;
    },
    enabled: !!id,
  });

  const item = accommodation || FALLBACK;
  const photos = item.photos?.length ? item.photos : FALLBACK.photos;

  const handleWishlist = async () => {
    if (!user) { Alert.alert('Sign in to save'); return; }
    const result = await useAuthStore.getState().toggleWishlist(
      id as string, 'accommodation',
      { title: item.name, image: photos[0], price: item.price_per_night_usd }
    );
    setIsWishlisted(result);
  };

  const handleBook = () => {
    router.push({ pathname: '/booking/[id]', params: { id: id as string, type: 'accommodation' } });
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

          {/* Dots */}
          <View style={styles.photoDots}>
            {photos.map((_: any, i: number) => (
              <View key={i} style={[styles.dot, i === currentPhoto && styles.dotActive]} />
            ))}
          </View>

          {/* Top bar */}
          <View style={styles.photoTopBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Text style={styles.backBtnText}>←</Text>
            </TouchableOpacity>
            <View style={styles.photoTopRight}>
              <TouchableOpacity style={styles.iconBtn} onPress={handleWishlist}>
                <Text style={styles.iconBtnText}>{isWishlisted ? '❤️' : '🤍'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtn}>
                <Text style={styles.iconBtnText}>↗️</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Stars badge */}
          <View style={styles.starsBadge}>
            {'⭐'.repeat(item.star_rating || 5).split('').map((_, i) => (
              <Text key={i} style={styles.starChar}>⭐</Text>
            ))}
          </View>
        </View>

        <View style={styles.body}>
          {/* Header */}
          <View style={styles.headerSection}>
            <View style={styles.typePill}>
              <Text style={styles.typeText}>{(item.type || 'lodge').toUpperCase()}</Text>
            </View>
            <Text style={styles.name}>{item.name}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>📍 {item.address || 'Africa'}</Text>
              <View style={styles.ratingPill}>
                <Text style={styles.ratingText}>★ {item.average_rating || 4.9}</Text>
                <Text style={styles.reviewCount}>({item.total_reviews || 0} reviews)</Text>
              </View>
            </View>
          </View>

          {/* Price card */}
          <View style={styles.priceCard}>
            <View>
              <Text style={styles.priceLabel}>Per night</Text>
              <Text style={styles.price}>${item.price_per_night_usd}</Text>
            </View>
            <View style={styles.checkTimes}>
              <View style={styles.checkTime}>
                <Text style={styles.checkLabel}>Check-in</Text>
                <Text style={styles.checkValue}>{item.check_in_time || '14:00'}</Text>
              </View>
              <View style={styles.checkDivider} />
              <View style={styles.checkTime}>
                <Text style={styles.checkLabel}>Check-out</Text>
                <Text style={styles.checkValue}>{item.check_out_time || '11:00'}</Text>
              </View>
            </View>
          </View>

          {/* About */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>

          {/* Amenities */}
          {item.amenities?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Amenities</Text>
              <View style={styles.amenitiesGrid}>
                {item.amenities.map((a: string, i: number) => (
                  <View key={i} style={styles.amenityPill}>
                    <Text style={styles.amenityText}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Policies */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Policies</Text>
            <View style={styles.policyCard}>
              <View style={styles.policyRow}>
                <Text style={styles.policyIcon}>✅</Text>
                <Text style={styles.policyText}>Free cancellation up to 48 hours before check-in</Text>
              </View>
              <View style={styles.policyRow}>
                <Text style={styles.policyIcon}>🚭</Text>
                <Text style={styles.policyText}>Non-smoking property</Text>
              </View>
              <View style={styles.policyRow}>
                <Text style={styles.policyIcon}>🐾</Text>
                <Text style={styles.policyText}>Pets not allowed</Text>
              </View>
            </View>
          </View>

          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      {/* Book CTA */}
      <View style={styles.footer}>
        <View style={styles.footerPrice}>
          <Text style={styles.footerPriceValue}>${item.price_per_night_usd}</Text>
          <Text style={styles.footerPriceLabel}> / night</Text>
        </View>
        <TouchableOpacity style={styles.bookBtn} onPress={handleBook} disabled={bookingLoading}>
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.bookBtnGrad}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          >
            {bookingLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.bookBtnText}>Reserve Now →</Text>
            }
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  gallery: { position: 'relative', height: 320 },
  photo: { width, height: 320 },
  photoDots: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  photoTopBar: { position: 'absolute', top: Platform.OS === 'ios' ? 56 : 40, left: 0, right: 0, paddingHorizontal: SPACING.screen, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  backBtnText: { color: '#fff', fontSize: 20 },
  photoTopRight: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  iconBtnText: { fontSize: 18 },
  starsBadge: { position: 'absolute', bottom: 40, right: SPACING.screen, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  starChar: { fontSize: 12 },
  body: { paddingHorizontal: SPACING.screen, paddingTop: 20 },
  headerSection: { marginBottom: 20 },
  typePill: { alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 10 },
  typeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary, letterSpacing: 1 },
  name: { fontSize: 26, fontWeight: '900', color: COLORS.dark, marginBottom: 10, lineHeight: 32 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  metaText: { fontSize: 14, color: COLORS.textSecondary, flex: 1 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.accentLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  ratingText: { fontSize: 14, fontWeight: '800', color: COLORS.accent },
  reviewCount: { fontSize: 12, color: COLORS.textSecondary },
  priceCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border, marginBottom: 24 },
  priceLabel: { fontSize: 12, color: COLORS.muted, marginBottom: 2 },
  price: { fontSize: 32, fontWeight: '900', color: COLORS.primary },
  checkTimes: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkTime: { alignItems: 'center' },
  checkLabel: { fontSize: 11, color: COLORS.muted, marginBottom: 2 },
  checkValue: { fontSize: 16, fontWeight: '700', color: COLORS.dark },
  checkDivider: { width: 1, height: 32, backgroundColor: COLORS.border },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  description: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24 },
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  amenityPill: { backgroundColor: COLORS.surface, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: COLORS.border },
  amenityText: { fontSize: 13, color: COLORS.text, fontWeight: '500' },
  policyCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 12 },
  policyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  policyIcon: { fontSize: 16, marginTop: 1 },
  policyText: { fontSize: 14, color: COLORS.textSecondary, flex: 1, lineHeight: 20 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border, paddingHorizontal: SPACING.screen, paddingVertical: 16, paddingBottom: Platform.OS === 'ios' ? 32 : 16, flexDirection: 'row', alignItems: 'center', gap: 16, ...SHADOWS.lg },
  footerPrice: { flexDirection: 'row', alignItems: 'baseline' },
  footerPriceValue: { fontSize: 24, fontWeight: '900', color: COLORS.dark },
  footerPriceLabel: { fontSize: 14, color: COLORS.muted },
  bookBtn: { flex: 1, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  bookBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  bookBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});