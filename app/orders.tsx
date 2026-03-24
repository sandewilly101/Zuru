import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useCurrency } from '../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, ORDER_STATUSES, SAMPLE_IMAGES } from '../lib/constants';

export default function OrdersScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { format } = useCurrency();

  const { data: orders } = useQuery({
    queryKey: ['my-orders', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('marketplace_orders')
        .select(`*, marketplace_products(title, photos, marketplace_sellers(seller_name))`)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user?.id,
  });

  const renderOrder = ({ item }: any) => {
    const status = ORDER_STATUSES[item.status as keyof typeof ORDER_STATUSES] || ORDER_STATUSES.pending;
    const product = item.marketplace_products;
    return (
      <View style={styles.card}>
        <Image
          source={{ uri: product?.photos?.[0] || SAMPLE_IMAGES.craft }}
          style={styles.image}
          contentFit="cover"
        />
        <View style={styles.info}>
          <View style={styles.header}>
            <Text style={styles.seller}>{product?.marketplace_sellers?.seller_name || 'Artisan'}</Text>
            <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
              <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
            </View>
          </View>
          <Text style={styles.title} numberOfLines={2}>{product?.title || 'Product'}</Text>
          <View style={styles.meta}>
            <Text style={styles.metaText}>📦 Qty: {item.quantity}</Text>
            {item.tracking_number && <Text style={styles.metaText}>🚚 {item.tracking_number}</Text>}
          </View>
          <View style={styles.footer}>
            <Text style={styles.total}>{format(item.total_usd)}</Text>
            {item.estimated_delivery_days && (
              <Text style={styles.delivery}>~{item.estimated_delivery_days} days delivery</Text>
            )}
          </View>
          <Text style={styles.date}>{item.created_at?.split('T')[0]}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#FEF3C7', '#F8FAFC']} style={styles.headerGrad}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Orders 📦</Text>
          <View style={{ width: 60 }} />
        </View>
      </LinearGradient>

      <FlatList
        data={orders || []}
        renderItem={renderOrder}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={styles.emptyTitle}>No orders yet</Text>
            <Text style={styles.emptySub}>Your marketplace orders will appear here</Text>
            <TouchableOpacity style={styles.shopBtn} onPress={() => router.push('/tabs/marketplace')}>
              <Text style={styles.shopBtnText}>Shop Marketplace →</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  headerGrad: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backText: { fontSize: 16, color: COLORS.primary, fontWeight: '600', width: 60 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.dark },
  list: { padding: SPACING.screen, gap: 12, paddingBottom: 40 },
  card: { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border, gap: 0 },
  image: { width: 100, height: '100%', minHeight: 120 },
  info: { flex: 1, padding: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  seller: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  statusBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 10, fontWeight: '700' },
  title: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 6, lineHeight: 18 },
  meta: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  metaText: { fontSize: 12, color: COLORS.textSecondary },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  total: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  delivery: { fontSize: 11, color: COLORS.muted },
  date: { fontSize: 11, color: COLORS.muted },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.dark },
  emptySub: { fontSize: 14, color: COLORS.muted, textAlign: 'center' },
  shopBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  shopBtnText: { color: '#fff', fontWeight: '700' },
});
