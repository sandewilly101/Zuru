import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../../lib/constants';

export default function ArtisanPortal() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();
  const { format } = useCurrency();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'story'>('overview');

  const { data: seller } = useQuery({
    queryKey: ['my-seller', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_sellers')
        .select('*')
        .eq('user_id', user!.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: myProducts } = useQuery({
    queryKey: ['my-products', seller?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_products')
        .select('*')
        .eq('seller_id', seller!.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!seller?.id && tab === 'products',
  });

  const { data: myOrders } = useQuery({
    queryKey: ['my-seller-orders', seller?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_orders')
        .select(`*, marketplace_products(title, photos), users(full_name, email)`)
        .eq('seller_id', seller!.id)
        .order('created_at', { ascending: false })
        .limit(20);
      return data || [];
    },
    enabled: !!seller?.id && tab === 'orders',
  });

  const totalRevenue = (myOrders || []).reduce((s: number, o: any) => s + (o.total_usd || 0), 0) * 0.9; // 90% to artisan

  const TABS = [
    { id: 'overview', emoji: '🏠', label: 'Home' },
    { id: 'products', emoji: '🛍️', label: 'Products' },
    { id: 'orders', emoji: '📦', label: 'Orders' },
    { id: 'story', emoji: '✍️', label: 'My Story' },
  ] as const;

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#7C3AED', '#4F46E5']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Image
              source={{ uri: seller?.photo_url || SAMPLE_IMAGES.avatar }}
              style={styles.headerAvatar}
              contentFit="cover"
            />
            <View>
              <Text style={styles.headerTitle}>{seller?.seller_name || user?.full_name}</Text>
              <Text style={styles.headerCraft}>{seller?.craft_type || 'Artisan'}</Text>
            </View>
          </View>
          <View style={styles.headerBadge}>
            {seller?.tier === 'master' ? (
              <Text style={styles.tierText}>🏆 Master</Text>
            ) : seller?.verified ? (
              <Text style={styles.tierText}>✓ Verified</Text>
            ) : (
              <Text style={styles.tierText}>⏳ Review</Text>
            )}
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
        {TABS.map((t) => (
          <TouchableOpacity key={t.id} style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]} onPress={() => setTab(t.id)}>
            <Text style={styles.tabEmoji}>{t.emoji}</Text>
            <Text style={[styles.tabLabel, tab === t.id && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <View style={styles.section}>
            <View style={styles.statsRow}>
              {[
                { label: 'Total Sales', value: seller?.total_sales || 0, emoji: '🛍️' },
                { label: 'Revenue (90%)', value: format(totalRevenue), emoji: '💰' },
                { label: 'Rating', value: `⭐ ${(seller?.average_rating || 0).toFixed(1)}`, emoji: '⭐' },
                { label: 'Products', value: myProducts?.length || seller?.total_products || 0, emoji: '✋' },
              ].map((s) => (
                <View key={s.label} style={styles.statCard}>
                  <Text style={styles.statEmoji}>{s.emoji}</Text>
                  <Text style={styles.statValue}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>

            <View style={styles.commCard}>
              <Text style={styles.commTitle}>💰 Your Revenue Split</Text>
              <View style={styles.commRow}>
                <Text style={styles.commLabel}>You receive</Text>
                <Text style={styles.commYou}>90% of each sale</Text>
              </View>
              <View style={styles.commRow}>
                <Text style={styles.commLabel}>Zuru marketplace fee</Text>
                <Text style={styles.commPlatform}>10%</Text>
              </View>
            </View>

            <View style={styles.tipsCard}>
              <Text style={styles.tipsTitle}>💡 Tips to sell more</Text>
              {[
                'Add high-quality photos from multiple angles',
                'Write your artisan story — buyers love knowing who made their item',
                'Include the materials, dimensions, and care instructions',
                'Respond quickly to buyer questions',
                'Keep your processing time accurate',
              ].map((tip, i) => (
                <View key={i} style={styles.tipRow}>
                  <Text style={styles.tipNum}>{i + 1}</Text>
                  <Text style={styles.tipText}>{tip}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <View style={styles.section}>
            <View style={styles.listingsHeader}>
              <Text style={styles.sectionTitle}>My Products</Text>
              <TouchableOpacity style={styles.addBtn} onPress={() => Alert.alert('Add Product', 'Product creation form coming soon!')}>
                <Text style={styles.addBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>
            {(myProducts || []).map((prod: any) => (
              <View key={prod.id} style={styles.productRow}>
                <Image source={{ uri: prod.photos?.[0] || SAMPLE_IMAGES.craft }} style={styles.prodThumb} contentFit="cover" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.prodTitle} numberOfLines={2}>{prod.title}</Text>
                  <Text style={styles.prodPrice}>{format(prod.price_usd)}</Text>
                  <Text style={styles.prodSales}>{prod.total_sales || 0} sold</Text>
                </View>
                <View style={[styles.activeBadge, { backgroundColor: prod.is_active ? COLORS.greenLight : COLORS.errorLight }]}>
                  <Text style={[styles.activeText, { color: prod.is_active ? COLORS.green : COLORS.error }]}>
                    {prod.is_active ? 'Live' : 'Draft'}
                  </Text>
                </View>
              </View>
            ))}
            {(myProducts || []).length === 0 && (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>🛍️</Text>
                <Text style={styles.emptyTitle}>No products yet</Text>
                <Text style={styles.emptySub}>Add your first handmade product</Text>
                <TouchableOpacity style={styles.addFirstBtn} onPress={() => Alert.alert('Add Product', 'Coming soon!')}>
                  <Text style={styles.addFirstBtnText}>+ Add First Product</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>My Orders</Text>
            {(myOrders || []).map((order: any) => (
              <View key={order.id} style={styles.orderCard}>
                <Text style={styles.orderBuyer}>{order.users?.full_name}</Text>
                <Text style={styles.orderProduct}>{order.marketplace_products?.title}</Text>
                <View style={styles.orderMeta}>
                  <Text style={styles.orderQty}>Qty: {order.quantity}</Text>
                  <Text style={styles.orderAmount}>{format(order.total_usd * 0.9)}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: order.status === 'delivered' ? COLORS.greenLight : COLORS.accentLight }]}>
                    <Text style={[styles.statusText, { color: order.status === 'delivered' ? COLORS.green : COLORS.accent }]}>
                      {order.status}
                    </Text>
                  </View>
                </View>
                <Text style={styles.orderDate}>{order.created_at?.split('T')[0]}</Text>
              </View>
            ))}
            {(myOrders || []).length === 0 && (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>📦</Text>
                <Text style={styles.emptyTitle}>No orders yet</Text>
                <Text style={styles.emptySub}>When customers buy your products, orders appear here</Text>
              </View>
            )}
          </View>
        )}

        {/* STORY */}
        {tab === 'story' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Artisan Story</Text>
            <Text style={styles.storySub}>Your story helps buyers connect with you and your craft. This appears on your seller profile and product pages.</Text>

            <View style={styles.storyCard}>
              <Text style={styles.storyText}>
                {seller?.artisan_story || 'You haven\'t written your story yet. Share how you learned your craft, what inspires you, and what makes your work special.'}
              </Text>
              <TouchableOpacity
                style={styles.editStoryBtn}
                onPress={() => Alert.alert('Edit Story', 'Story editing coming soon! Contact support@zuru.com to update your story.')}
              >
                <Text style={styles.editStoryBtnText}>✏️ Edit My Story</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
              <Text style={styles.signOutBtnText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerAvatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#fff' },
  headerCraft: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  headerBadge: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 5 },
  tierText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  tabBar: { backgroundColor: COLORS.dark, maxHeight: 56, paddingLeft: SPACING.screen },
  tabBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 16, borderBottomWidth: 2, borderBottomColor: 'transparent', marginRight: 4 },
  tabBtnActive: { borderBottomColor: '#A78BFA' },
  tabEmoji: { fontSize: 15 },
  tabLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  tabLabelActive: { color: '#fff', fontWeight: '700' },
  body: { flex: 1 },
  section: { padding: SPACING.screen, gap: 14 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '47%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, alignItems: 'center', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  statEmoji: { fontSize: 26, marginBottom: 4 },
  statValue: { fontSize: 20, fontWeight: '900', color: COLORS.legendary, marginBottom: 2 },
  statLabel: { fontSize: 11, color: COLORS.muted, textAlign: 'center' },
  commCard: { backgroundColor: '#F5F3FF', borderRadius: RADIUS.xl, padding: 16, borderWidth: 1, borderColor: COLORS.legendary, gap: 8 },
  commTitle: { fontSize: 15, fontWeight: '800', color: COLORS.legendary },
  commRow: { flexDirection: 'row', justifyContent: 'space-between' },
  commLabel: { fontSize: 14, color: COLORS.textSecondary },
  commYou: { fontSize: 15, fontWeight: '800', color: COLORS.green },
  commPlatform: { fontSize: 15, fontWeight: '700', color: COLORS.muted },
  tipsCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  tipsTitle: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 12 },
  tipRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  tipNum: { width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.legendary, color: '#fff', textAlign: 'center', lineHeight: 22, fontSize: 13, fontWeight: '700', flexShrink: 0 },
  tipText: { fontSize: 13, color: COLORS.textSecondary, flex: 1, lineHeight: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.dark },
  listingsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addBtn: { backgroundColor: COLORS.legendary, borderRadius: RADIUS.lg, paddingHorizontal: 14, paddingVertical: 7 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  productRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 12, gap: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  prodThumb: { width: 70, height: 70, borderRadius: RADIUS.lg },
  prodTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  prodPrice: { fontSize: 15, fontWeight: '800', color: COLORS.primary, marginBottom: 2 },
  prodSales: { fontSize: 12, color: COLORS.muted },
  activeBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  activeText: { fontSize: 11, fontWeight: '700' },
  orderCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  orderBuyer: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  orderProduct: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  orderMeta: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  orderQty: { fontSize: 13, color: COLORS.textSecondary },
  orderAmount: { fontSize: 14, fontWeight: '700', color: COLORS.green },
  statusBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  orderDate: { fontSize: 12, color: COLORS.muted },
  storySub: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  storyCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  storyText: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24, marginBottom: 16, fontStyle: 'italic' },
  editStoryBtn: { backgroundColor: COLORS.legendaryLight, borderRadius: RADIUS.lg, padding: 12, alignItems: 'center' },
  editStoryBtnText: { color: COLORS.legendary, fontWeight: '700', fontSize: 14 },
  signOutBtn: { backgroundColor: COLORS.errorLight, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.error },
  signOutBtnText: { color: COLORS.error, fontWeight: '700', fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: COLORS.dark },
  emptySub: { fontSize: 14, color: COLORS.muted, textAlign: 'center' },
  addFirstBtn: { backgroundColor: COLORS.legendary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  addFirstBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
