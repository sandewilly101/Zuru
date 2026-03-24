import { View, Text, StyleSheet, FlatList, TouchableOpacity, Platform } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useCurrency } from '../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../lib/constants';

export default function WishlistScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { format } = useCurrency();

  const { data: wishlist, refetch } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('wishlists')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user?.id,
  });

  const removeFromWishlist = async (id: string) => {
    await supabase.from('wishlists').delete().eq('id', id);
    refetch();
  };

  const getNavigationPath = (item: any) => {
    if (item.resource_type === 'experience') return `/experience/${item.resource_id}`;
    if (item.resource_type === 'destination') return `/destination/${item.resource_id}`;
    if (item.resource_type === 'product') return `/product/${item.resource_id}`;
    return '/tabs/explore';
  };

  const renderItem = ({ item }: any) => (
    <TouchableOpacity style={styles.card} onPress={() => router.push(getNavigationPath(item) as any)}>
      <Image source={{ uri: item.resource_data?.image || SAMPLE_IMAGES.safari }} style={styles.image} contentFit="cover" />
      <View style={styles.info}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{item.resource_type?.toUpperCase()}</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>{item.resource_data?.title || 'Saved item'}</Text>
        {item.resource_data?.price && (
          <Text style={styles.price}>{format(item.resource_data.price)}</Text>
        )}
        <Text style={styles.date}>Saved {item.created_at?.split('T')[0]}</Text>
      </View>
      <TouchableOpacity style={styles.removeBtn} onPress={() => removeFromWishlist(item.id)}>
        <Text style={styles.removeBtnText}>❤️</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#FFE4E6', '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Wishlist ❤️</Text>
          <View style={{ width: 60 }} />
        </View>
      </LinearGradient>

      <FlatList
        data={wishlist || []}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🤍</Text>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.emptySub}>Tap the heart on any experience, destination, or product to save it here</Text>
            <TouchableOpacity style={styles.exploreBtn} onPress={() => router.push('/tabs/explore')}>
              <Text style={styles.exploreBtnText}>Start Exploring →</Text>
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
  list: { padding: SPACING.screen, gap: 12, paddingBottom: 40 },
  card: { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  image: { width: 100, height: 120 },
  info: { flex: 1, padding: 12, gap: 4 },
  typeBadge: { alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 2 },
  typeText: { fontSize: 10, color: COLORS.primary, fontWeight: '700' },
  title: { fontSize: 14, fontWeight: '700', color: COLORS.dark, lineHeight: 18 },
  price: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  date: { fontSize: 11, color: COLORS.muted },
  removeBtn: { padding: 12, justifyContent: 'center' },
  removeBtnText: { fontSize: 24 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.dark },
  emptySub: { fontSize: 14, color: COLORS.muted, textAlign: 'center', paddingHorizontal: 20 },
  exploreBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  exploreBtnText: { color: '#fff', fontWeight: '700' },
});
