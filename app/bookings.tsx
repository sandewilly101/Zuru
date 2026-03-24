import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform, StatusBar } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useCurrency } from '../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, BOOKING_STATUSES, SAMPLE_IMAGES } from '../lib/constants';

export default function BookingsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { format } = useCurrency();

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['my-bookings', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user?.id,
  });

  const renderBooking = ({ item }: any) => {
    const status = BOOKING_STATUSES[item.status as keyof typeof BOOKING_STATUSES] || BOOKING_STATUSES.pending;
    return (
      <View style={styles.card}>
        <Image source={{ uri: item.resource_image_url || SAMPLE_IMAGES.safari }} style={styles.cardImage} contentFit="cover" />
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardType}>{item.resource_type?.toUpperCase()}</Text>
            <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
              <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
            </View>
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.resource_title || 'Experience'}</Text>
          <View style={styles.cardMeta}>
            <Text style={styles.metaText}>📅 {item.booking_date || item.check_in_date || item.created_at?.split('T')[0]}</Text>
            <Text style={styles.metaText}>👥 {item.group_size} {item.group_size > 1 ? 'people' : 'person'}</Text>
          </View>
          <View style={styles.cardFooter}>
            <Text style={styles.cardAmount}>{format(item.total_usd)}</Text>
            <View style={styles.cardActions}>
              {item.status === 'confirmed' && !item.is_reviewed && (
                <TouchableOpacity style={styles.reviewBtn}>
                  <Text style={styles.reviewBtnText}>Review</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.detailBtn} onPress={() => {}}>
                <Text style={styles.detailBtnText}>QR →</Text>
              </TouchableOpacity>
            </View>
          </View>
          {item.points_earned > 0 && (
            <Text style={styles.pointsText}>+{item.points_earned} Zuru Points earned ⭐</Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Bookings</Text>
          <View style={{ width: 60 }} />
        </View>
      </LinearGradient>

      <FlatList
        data={bookings || []}
        renderItem={renderBooking}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🌍</Text>
            <Text style={styles.emptyTitle}>No bookings yet</Text>
            <Text style={styles.emptySub}>Your upcoming adventures will appear here</Text>
            <TouchableOpacity style={styles.exploreBtn} onPress={() => router.replace('/tabs/explore')}>
              <Text style={styles.exploreBtnText}>Explore Experiences →</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backText: { fontSize: 16, color: COLORS.primary, fontWeight: '600', width: 60 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.dark },
  list: { padding: SPACING.screen, gap: 14, paddingBottom: 40 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  cardImage: { width: '100%', height: 140 },
  cardBody: { padding: 14 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  cardType: { fontSize: 10, color: COLORS.primary, fontWeight: '700', letterSpacing: 1 },
  statusBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  cardMeta: { flexDirection: 'row', gap: 16, marginBottom: 10 },
  metaText: { fontSize: 13, color: COLORS.textSecondary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardAmount: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  cardActions: { flexDirection: 'row', gap: 8 },
  reviewBtn: { backgroundColor: COLORS.accentLight, borderRadius: RADIUS.lg, paddingHorizontal: 12, paddingVertical: 6 },
  reviewBtnText: { fontSize: 13, color: COLORS.accent, fontWeight: '700' },
  detailBtn: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, paddingHorizontal: 12, paddingVertical: 6 },
  detailBtnText: { fontSize: 13, color: COLORS.primary, fontWeight: '700' },
  pointsText: { fontSize: 12, color: COLORS.accent, fontWeight: '600', marginTop: 8 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  emptySub: { fontSize: 15, color: COLORS.muted, marginBottom: 24, textAlign: 'center' },
  exploreBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 14, paddingHorizontal: 28 },
  exploreBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
