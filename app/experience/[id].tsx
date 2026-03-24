import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Share, Platform, StatusBar,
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

export default function ExperienceDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { user, toggleWishlist } = useAuthStore();
  const { format } = useCurrency();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [inWishlist, setInWishlist] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);

  const { data: experience, isLoading } = useQuery({
    queryKey: ['experience', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('experiences')
        .select(`*, partners(*, guide_profiles(*))`)
        .eq('id', id)
        .single();
      return data;
    },
    enabled: !!id,
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('reviews')
        .select(`*, users(full_name, avatar_url)`)
        .eq('resource_id', id)
        .order('helpful_count', { ascending: false })
        .limit(5);
      return data || [];
    },
    enabled: !!id,
  });

  // Fallback data for display when not yet loaded
  const exp = experience || FALLBACK_EXP;
  const photos = exp.photos?.length > 0 ? exp.photos : [SAMPLE_IMAGES.safari, SAMPLE_IMAGES.serengeti];

  const handleWishlist = async () => {
    const nowIn = await toggleWishlist(id as string, 'experience', {
      title: exp.title,
      image: photos[0],
      price: exp.price_usd,
    });
    setInWishlist(nowIn);
  };

  const handleShare = async () => {
    Share.share({ message: `Check out this amazing experience on Zuru: ${exp.title}` });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ fontSize: 40 }}>🌍</Text>
        <Text style={{ color: COLORS.muted, marginTop: 12 }}>Loading experience...</Text>
      </View>
    );
  }

  const desc = exp.description || 'An incredible experience awaits you.';
  const truncated = desc.length > 200 && !showFullDesc;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Photo gallery */}
        <View style={styles.photoContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
          >
            {photos.map((photo: string, i: number) => (
              <Image key={i} source={{ uri: photo }} style={styles.photo} contentFit="cover" />
            ))}
          </ScrollView>

          {/* Photo dots */}
          {photos.length > 1 && (
            <View style={styles.photoDots}>
              {photos.map((_: any, i: number) => (
                <View key={i} style={[styles.photoDot, i === photoIndex && styles.photoDotActive]} />
              ))}
            </View>
          )}

          {/* Back & actions bar */}
          <View style={[styles.topBar, { marginTop: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }]}>
            <TouchableOpacity style={styles.topBtn} onPress={() => router.back()}>
              <Text style={styles.topBtnText}>←</Text>
            </TouchableOpacity>
            <View style={styles.topActions}>
              <TouchableOpacity style={styles.topBtn} onPress={handleWishlist}>
                <Text style={styles.topBtnText}>{inWishlist ? '❤️' : '🤍'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.topBtn} onPress={handleShare}>
                <Text style={styles.topBtnText}>↗</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          {/* Category & badges */}
          <View style={styles.badges}>
            <View style={styles.catBadge}>
              <Text style={styles.catText}>{exp.category?.toUpperCase() || 'EXPERIENCE'}</Text>
            </View>
            {exp.is_instant_confirm && (
              <View style={styles.instantBadge}><Text style={styles.instantText}>⚡ Instant Confirm</Text></View>
            )}
            {exp.cancellation_policy === 'free_24h' && (
              <View style={styles.freeBadge}><Text style={styles.freeText}>✓ Free Cancel</Text></View>
            )}
          </View>

          {/* Title */}
          <Text style={styles.title}>{exp.title}</Text>

          {/* Rating & meta */}
          <View style={styles.metaRow}>
            {exp.average_rating > 0 && (
              <View style={styles.ratingPill}>
                <Text style={styles.ratingText}>⭐ {exp.average_rating.toFixed(1)}</Text>
                <Text style={styles.ratingCount}> ({exp.total_reviews} reviews)</Text>
              </View>
            )}
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>⏱ {exp.duration_hours || '?'}h</Text>
            </View>
            <View style={styles.metaPill}>
              <Text style={styles.metaPillText}>👥 Up to {exp.max_group_size} people</Text>
            </View>
          </View>

          {/* Partner info */}
          {exp.partners && (
            <TouchableOpacity style={styles.partnerCard}>
              <View style={styles.partnerAvatar}>
                <Text style={{ fontSize: 28 }}>🏢</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.partnerName}>{exp.partners.business_name}</Text>
                <View style={styles.partnerMeta}>
                  {exp.partners.verified && <Text style={styles.verifiedText}>✓ Verified</Text>}
                  <Text style={styles.partnerRating}>⭐ {(exp.partners.average_rating || 0).toFixed(1)}</Text>
                  {exp.partners.sustainability_rating > 0 && (
                    <Text style={styles.ecoText}>🌿 Eco {exp.partners.sustainability_rating}/5</Text>
                  )}
                </View>
              </View>
              <Text style={styles.partnerArrow}>›</Text>
            </TouchableOpacity>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this experience</Text>
            <Text style={styles.description}>
              {truncated ? `${desc.substring(0, 200)}...` : desc}
            </Text>
            {desc.length > 200 && (
              <TouchableOpacity onPress={() => setShowFullDesc(!showFullDesc)}>
                <Text style={styles.readMore}>{showFullDesc ? 'Read less ↑' : 'Read more ↓'}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* What's included */}
          {exp.inclusions && exp.inclusions.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>What's included</Text>
              {exp.inclusions.map((inc: string, i: number) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.listIcon}>✓</Text>
                  <Text style={styles.listText}>{inc}</Text>
                </View>
              ))}
            </View>
          )}

          {/* What to bring */}
          {exp.what_to_bring && exp.what_to_bring.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>What to bring</Text>
              {exp.what_to_bring.map((item: string, i: number) => (
                <View key={i} style={styles.listItem}>
                  <Text style={styles.listIcon}>•</Text>
                  <Text style={styles.listText}>{item}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Not included */}
          {exp.exclusions && exp.exclusions.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Not included</Text>
              {exp.exclusions.map((exc: string, i: number) => (
                <View key={i} style={styles.listItem}>
                  <Text style={[styles.listIcon, { color: COLORS.error }]}>✗</Text>
                  <Text style={styles.listText}>{exc}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Meeting point */}
          {exp.meeting_point && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Meeting point</Text>
              <View style={styles.meetingCard}>
                <Text style={{ fontSize: 24 }}>📍</Text>
                <Text style={styles.meetingText}>{exp.meeting_point}</Text>
              </View>
            </View>
          )}

          {/* Available times */}
          {exp.start_times && exp.start_times.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Available start times</Text>
              <View style={styles.timesRow}>
                {exp.start_times.map((time: string, i: number) => (
                  <View key={i} style={styles.timePill}>
                    <Text style={styles.timeText}>{time}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Cancellation policy */}
          <View style={styles.cancelCard}>
            <Text style={styles.cancelTitle}>
              {exp.cancellation_policy === 'free_24h' ? '✅ Free cancellation' : '📋 Cancellation policy'}
            </Text>
            <Text style={styles.cancelText}>
              {exp.cancellation_policy === 'free_24h'
                ? 'Cancel up to 24 hours before the start time for a full refund.'
                : 'Review the cancellation policy before booking.'}
            </Text>
          </View>

          {/* Reviews */}
          {reviews && reviews.length > 0 && (
            <View style={styles.section}>
              <View style={styles.reviewsHeader}>
                <Text style={styles.sectionTitle}>
                  ⭐ {exp.average_rating?.toFixed(1)} · {exp.total_reviews} reviews
                </Text>
              </View>
              {reviews.map((review: any) => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <View style={styles.reviewAvatar}>
                      <Text style={{ fontSize: 20 }}>👤</Text>
                    </View>
                    <View>
                      <Text style={styles.reviewName}>{review.users?.full_name || 'Traveler'}</Text>
                      <Text style={styles.reviewDate}>{review.created_at?.split('T')[0]}</Text>
                    </View>
                    <View style={styles.reviewStars}>
                      {'★★★★★'.slice(0, review.rating)}
                    </View>
                  </View>
                  {review.title && <Text style={styles.reviewTitle}>{review.title}</Text>}
                  <Text style={styles.reviewContent}>{review.content}</Text>
                  {review.helpful_count > 0 && (
                    <Text style={styles.reviewHelpful}>👍 {review.helpful_count} found this helpful</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Bottom booking bar */}
      <View style={styles.bookingBar}>
        <View style={styles.bookingPrice}>
          <Text style={styles.bookingFrom}>from</Text>
          <Text style={styles.bookingAmount}>{format(exp.price_usd)}</Text>
          <Text style={styles.bookingPer}>/{exp.price_per || 'person'}</Text>
        </View>
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() => router.push(`/booking/${id}?type=experience`)}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.bookBtnGrad}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.bookBtnText}>Book Now →</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const FALLBACK_EXP = {
  id: 'fallback',
  title: 'Amazing African Experience',
  description: 'This is a wonderful experience that will leave you with memories for a lifetime. Explore the authentic culture and natural beauty of Africa with expert local guides.',
  category: 'adventure',
  photos: [SAMPLE_IMAGES.safari],
  price_usd: 150,
  price_per: 'person',
  duration_hours: 4,
  max_group_size: 10,
  min_group_size: 1,
  inclusions: ['Professional guide', 'Transport', 'Snacks and water'],
  exclusions: ['Personal expenses', 'Tips'],
  what_to_bring: ['Comfortable shoes', 'Sunscreen', 'Camera'],
  meeting_point: 'Hotel lobby pickup available',
  average_rating: 4.8,
  total_reviews: 42,
  is_instant_confirm: true,
  cancellation_policy: 'free_24h',
  start_times: ['07:00', '10:00', '14:00'],
  partners: { business_name: 'Zuru Partner', verified: true, average_rating: 4.9, sustainability_rating: 4 },
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  photoContainer: { position: 'relative' },
  photo: { width, height: 320 },
  photoDots: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  photoDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  photoDotActive: { width: 18, backgroundColor: '#fff' },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.screen },
  topBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.92)', justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
  topBtnText: { fontSize: 20, color: COLORS.dark, fontWeight: '600' },
  topActions: { flexDirection: 'row', gap: 10 },
  content: { padding: SPACING.screen },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  catBadge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  catText: { fontSize: 11, color: COLORS.primary, fontWeight: '700', letterSpacing: 0.8 },
  instantBadge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  instantText: { fontSize: 11, color: COLORS.primary, fontWeight: '600' },
  freeBadge: { backgroundColor: COLORS.greenLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  freeText: { fontSize: 11, color: COLORS.green, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '900', color: COLORS.dark, marginBottom: 12, lineHeight: 32 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.accentLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 5 },
  ratingText: { fontSize: 13, fontWeight: '700', color: COLORS.accent },
  ratingCount: { fontSize: 12, color: COLORS.textSecondary },
  metaPill: { backgroundColor: COLORS.surface, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 5, borderWidth: 1, borderColor: COLORS.border },
  metaPillText: { fontSize: 12, color: COLORS.textSecondary },
  partnerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, marginBottom: 20, gap: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  partnerAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  partnerName: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  partnerMeta: { flexDirection: 'row', gap: 10 },
  verifiedText: { fontSize: 12, color: COLORS.green, fontWeight: '600' },
  partnerRating: { fontSize: 12, color: COLORS.textSecondary },
  ecoText: { fontSize: 12, color: COLORS.green },
  partnerArrow: { fontSize: 22, color: COLORS.muted },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  description: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24 },
  readMore: { fontSize: 14, color: COLORS.primary, fontWeight: '600', marginTop: 6 },
  listItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  listIcon: { fontSize: 16, color: COLORS.green, fontWeight: '700', width: 20 },
  listText: { fontSize: 14, color: COLORS.textSecondary, flex: 1, lineHeight: 20 },
  meetingCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: 14, gap: 12, borderWidth: 1, borderColor: COLORS.border },
  meetingText: { flex: 1, fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  timesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timePill: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8 },
  timeText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  cancelCard: { backgroundColor: COLORS.greenLight, borderRadius: RADIUS.xl, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: COLORS.green },
  cancelTitle: { fontSize: 15, fontWeight: '700', color: COLORS.green, marginBottom: 4 },
  cancelText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  reviewsHeader: { marginBottom: 12 },
  reviewCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  reviewAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  reviewName: { fontSize: 14, fontWeight: '700', color: COLORS.dark },
  reviewDate: { fontSize: 12, color: COLORS.muted },
  reviewStars: { marginLeft: 'auto', fontSize: 14, color: COLORS.accent },
  reviewTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  reviewContent: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },
  reviewHelpful: { fontSize: 12, color: COLORS.muted, marginTop: 8 },
  bookingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.screen,
    paddingVertical: 14,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...SHADOWS.lg,
  },
  bookingPrice: { flex: 1 },
  bookingFrom: { fontSize: 12, color: COLORS.muted },
  bookingAmount: { fontSize: 26, fontWeight: '900', color: COLORS.primary },
  bookingPer: { fontSize: 13, color: COLORS.muted },
  bookBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  bookBtnGrad: { paddingVertical: 16, paddingHorizontal: 28 },
  bookBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
