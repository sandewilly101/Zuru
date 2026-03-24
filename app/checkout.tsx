import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCartStore } from '../store/cartStore';
import { useCurrency } from '../hooks/useCurrency';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../lib/constants';
import { useState } from 'react';

export default function CheckoutScreen() {
  const router = useRouter();
  const { items, removeItem, updateQuantity, clearCart, subtotal, shippingTotal, grandTotal } = useCartStore();
  const { format } = useCurrency();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (!user) { Alert.alert('Please sign in'); return; }
    if (items.length === 0) { Alert.alert('Your cart is empty'); return; }

    setLoading(true);
    try {
      // Create orders for each unique seller
      const orderPromises = items.map((item) =>
        supabase.from('marketplace_orders').insert({
          user_id: user.id,
          seller_id: item.seller_id,
          product_id: item.id,
          quantity: item.quantity,
          unit_price_usd: item.price_usd,
          subtotal_usd: item.price_usd * item.quantity,
          shipping_cost_usd: item.shipping_cost_usd || 15,
          total_usd: item.price_usd * item.quantity + (item.shipping_cost_usd || 15),
          status: 'confirmed',
          payment_status: 'paid',
          estimated_delivery_days: (item.processing_days || 3) + 14,
        })
      );

      await Promise.all(orderPromises);

      // Award points (1 point per $1 spent on marketplace)
      const pointsEarned = Math.floor(grandTotal());
      const newBalance = (user.zuru_points || 0) + pointsEarned;
      await supabase.from('users').update({ zuru_points: newBalance }).eq('id', user.id);

      clearCart();

      Alert.alert(
        'Order Confirmed! 🎉',
        `Your ${items.length} item(s) have been ordered from the artisans. You earned ${pointsEarned} Zuru Points!\n\nYou'll receive a shipping notification soon.`,
        [
          { text: 'View Orders', onPress: () => router.push('/orders') },
          { text: 'Keep Shopping', onPress: () => router.replace('/tabs/marketplace') },
        ]
      );
    } catch (error: any) {
      Alert.alert('Order failed', error.message || 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#FEF3C7', '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Shopping Cart 🛒</Text>
          <View style={{ width: 60 }} />
        </View>
      </LinearGradient>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySub}>Discover unique handmade crafts from Africa's artisans</Text>
          <TouchableOpacity style={styles.shopBtn} onPress={() => router.replace('/tabs/marketplace')}>
            <LinearGradient colors={[COLORS.accent, '#D97706']} style={styles.shopBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.shopBtnText}>Browse Marketplace →</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Items */}
            {items.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                <Image source={{ uri: item.photos?.[0] || SAMPLE_IMAGES.craft }} style={styles.itemImage} contentFit="cover" />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemSeller}>{item.seller_name || 'Artisan'}</Text>
                  <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.itemPrice}>{format(item.price_usd)} each</Text>
                  <View style={styles.itemActions}>
                    <View style={styles.qtyRow}>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, item.quantity - 1)}>
                        <Text style={styles.qtyBtnText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyNum}>{item.quantity}</Text>
                      <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, item.quantity + 1)}>
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity onPress={() => removeItem(item.id)}>
                      <Text style={styles.removeText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={styles.itemTotal}>{format(item.price_usd * item.quantity)}</Text>
              </View>
            ))}

            {/* Shipping note */}
            <View style={styles.shippingNote}>
              <Text style={styles.shippingNoteText}>📦 Each artisan ships directly to you. Estimated delivery: 14-21 days worldwide.</Text>
            </View>

            {/* Order summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Order Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal ({items.length} items)</Text>
                <Text style={styles.summaryValue}>{format(subtotal())}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>International Shipping</Text>
                <Text style={styles.summaryValue}>{format(shippingTotal())}</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryTotalLabel}>Total</Text>
                <Text style={styles.summaryTotalValue}>{format(grandTotal())}</Text>
              </View>
              <View style={styles.pointsHint}>
                <Text style={styles.pointsHintText}>
                  ⭐ You'll earn ~{Math.floor(grandTotal())} Zuru Points with this order
                </Text>
              </View>
            </View>

            <View style={{ height: 120 }} />
          </ScrollView>

          {/* Checkout button */}
          <View style={styles.checkoutBar}>
            <View>
              <Text style={styles.checkoutTotal}>{format(grandTotal())}</Text>
              <Text style={styles.checkoutSub}>{items.reduce((s, i) => s + i.quantity, 0)} items</Text>
            </View>
            <TouchableOpacity
              style={[styles.checkoutBtn, loading && { opacity: 0.7 }]}
              onPress={handleCheckout}
              disabled={loading}
            >
              <LinearGradient
                colors={[COLORS.accent, '#D97706']}
                style={styles.checkoutBtnGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.checkoutBtnText}>
                  {loading ? 'Processing...' : 'Place Order →'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backText: { fontSize: 16, color: COLORS.primary, fontWeight: '600', width: 60 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.dark },
  body: { flex: 1 },
  itemCard: { flexDirection: 'row', backgroundColor: COLORS.white, padding: 14, marginHorizontal: SPACING.screen, marginTop: 12, borderRadius: RADIUS.xl, gap: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  itemImage: { width: 80, height: 80, borderRadius: RADIUS.lg },
  itemInfo: { flex: 1 },
  itemSeller: { fontSize: 11, color: COLORS.muted, marginBottom: 2 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  itemPrice: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  itemActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  qtyBtnText: { fontSize: 18, color: COLORS.dark, fontWeight: '700' },
  qtyNum: { fontSize: 16, fontWeight: '700', color: COLORS.dark, minWidth: 20, textAlign: 'center' },
  removeText: { fontSize: 12, color: COLORS.error, fontWeight: '600' },
  itemTotal: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  shippingNote: { backgroundColor: COLORS.primaryLight, margin: SPACING.screen, borderRadius: RADIUS.lg, padding: 12 },
  shippingNoteText: { fontSize: 13, color: COLORS.primary, lineHeight: 18 },
  summaryCard: { backgroundColor: COLORS.white, margin: SPACING.screen, borderRadius: RADIUS.xl, padding: 16, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  summaryTitle: { fontSize: 17, fontWeight: '800', color: COLORS.dark, marginBottom: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  summaryLabel: { fontSize: 14, color: COLORS.textSecondary },
  summaryValue: { fontSize: 14, fontWeight: '600', color: COLORS.dark },
  summaryDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 8 },
  summaryTotalLabel: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  summaryTotalValue: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  pointsHint: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: 10, marginTop: 10 },
  pointsHintText: { fontSize: 13, color: COLORS.primary, fontWeight: '600', textAlign: 'center' },
  checkoutBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, paddingHorizontal: SPACING.screen, paddingVertical: 14, paddingBottom: Platform.OS === 'ios' ? 28 : 14, borderTopWidth: 1, borderTopColor: COLORS.border, ...SHADOWS.lg },
  checkoutTotal: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  checkoutSub: { fontSize: 12, color: COLORS.muted },
  checkoutBtn: { flex: 1, marginLeft: 16, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  checkoutBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  checkoutBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.screen },
  emptyEmoji: { fontSize: 80, marginBottom: 20 },
  emptyTitle: { fontSize: 24, fontWeight: '900', color: COLORS.dark, marginBottom: 8 },
  emptySub: { fontSize: 15, color: COLORS.muted, textAlign: 'center', marginBottom: 28, lineHeight: 22 },
  shopBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  shopBtnGrad: { paddingVertical: 16, paddingHorizontal: 28 },
  shopBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
