import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Platform, Share, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useCartStore } from '../../store/cartStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../../lib/constants';

const { width } = Dimensions.get('window');

export default function ProductDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { format } = useCurrency();
  const { addItem, totalItems } = useCartStore();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<string>('');

  const { data: product } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_products')
        .select(`*, marketplace_sellers(*, users(full_name, avatar_url))`)
        .eq('id', id)
        .single();
      return data;
    },
    enabled: !!id,
  });

  const { data: otherProducts } = useQuery({
    queryKey: ['seller-products', product?.seller_id],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_products')
        .select('id, title, price_usd, photos')
        .eq('seller_id', product!.seller_id)
        .neq('id', id)
        .limit(4);
      return data || [];
    },
    enabled: !!product?.seller_id,
  });

  const prod = product || FALLBACK_PRODUCT;
  const photos = prod.photos?.length > 0 ? prod.photos : [SAMPLE_IMAGES.craft];
  const seller = prod.marketplace_sellers;
  const salePercent = prod.compare_price_usd && prod.compare_price_usd > prod.price_usd
    ? Math.round((1 - prod.price_usd / prod.compare_price_usd) * 100)
    : 0;

  const handleAddToCart = () => {
    addItem({ ...prod, seller_name: seller?.seller_name, quantity: qty });
    Alert.alert(
      'Added to cart! 🛍️',
      `${qty}x ${prod.title} added.`,
      [
        { text: 'Keep Shopping', style: 'cancel' },
        { text: 'View Cart', onPress: () => router.push('/checkout') },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Photos */}
        <View style={styles.photoContainer}>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onScroll={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
          >
            {photos.map((p: string, i: number) => (
              <Image key={i} source={{ uri: p }} style={styles.photo} contentFit="cover" />
            ))}
          </ScrollView>
          {photos.length > 1 && (
            <View style={styles.dots}>
              {photos.map((_: any, i: number) => (
                <View key={i} style={[styles.dot, i === photoIndex && styles.dotActive]} />
              ))}
            </View>
          )}
          {salePercent > 0 && (
            <View style={styles.saleBadge}>
              <Text style={styles.saleText}>-{salePercent}%</Text>
            </View>
          )}
          <View style={[styles.topBar, { marginTop: Platform.OS === 'ios' ? 50 : 24 }]}>
            <TouchableOpacity style={styles.topBtn} onPress={() => router.back()}>
              <Text style={styles.topBtnText}>←</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.topBtn} onPress={() => Share.share({ message: `Check out ${prod.title} on Zuru` })}>
              <Text style={styles.topBtnText}>↗</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.content}>
          {/* Badges */}
          <View style={styles.badges}>
            {prod.is_handmade && <View style={styles.handmadeBadge}><Text style={styles.handmadeText}>✋ Handmade</Text></View>}
            {prod.is_certified_fair_trade && <View style={styles.fairTradeBadge}><Text style={styles.fairTradeText}>✓ Fair Trade</Text></View>}
            {prod.is_eco_friendly && <View style={styles.ecoBadge}><Text style={styles.ecoText}>🌿 Eco</Text></View>}
          </View>

          <Text style={styles.productTitle}>{prod.title}</Text>

          {/* Price */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>{format(prod.price_usd)}</Text>
            {prod.compare_price_usd && (
              <Text style={styles.comparePrice}>{format(prod.compare_price_usd)}</Text>
            )}
          </View>

          {/* Rating */}
          {prod.average_rating > 0 && (
            <View style={styles.ratingRow}>
              <Text style={styles.ratingStars}>{'⭐'.repeat(Math.round(prod.average_rating))}</Text>
              <Text style={styles.ratingNum}>{prod.average_rating.toFixed(1)}</Text>
              <Text style={styles.ratingCount}>({prod.total_reviews} reviews)</Text>
              <Text style={styles.salesCount}>• {prod.total_sales} sold</Text>
            </View>
          )}

          {/* Variants */}
          {prod.variants && prod.variants.length > 0 && (
            <View style={styles.variantsSection}>
              <Text style={styles.variantsLabel}>Select Option</Text>
              <View style={styles.variantsRow}>
                {prod.variants.map((v: string) => (
                  <TouchableOpacity
                    key={v}
                    style={[styles.variantChip, selectedVariant === v && styles.variantChipActive]}
                    onPress={() => setSelectedVariant(v)}
                  >
                    <Text style={[styles.variantText, selectedVariant === v && styles.variantTextActive]}>{v}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Artisan card */}
          {seller && (
            <View style={styles.artisanCard}>
              <Image
                source={{ uri: seller.photo_url || SAMPLE_IMAGES.avatar }}
                style={styles.artisanAvatar}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <View style={styles.artisanHeader}>
                  <Text style={styles.artisanName}>{seller.seller_name}</Text>
                  {seller.verified && <Text style={styles.verifiedBadge}>✓</Text>}
                  {seller.tier === 'master' && <Text style={styles.masterBadge}>🏆 Master</Text>}
                </View>
                <Text style={styles.artisanCraft}>{seller.craft_type}</Text>
                <Text style={styles.artisanLocation}>📍 {seller.location}</Text>
                {seller.artisan_story && (
                  <Text style={styles.artisanStory} numberOfLines={3}>{seller.artisan_story}</Text>
                )}
                <Text style={styles.artisanSales}>
                  {seller.total_sales || 0} items sold · {seller.average_rating?.toFixed(1)} ⭐
                </Text>
              </View>
            </View>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this product</Text>
            <Text style={styles.description}>{prod.description || 'A beautiful handmade item crafted with care and tradition.'}</Text>
          </View>

          {/* Materials */}
          {prod.materials && prod.materials.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Materials</Text>
              <View style={styles.tagsRow}>
                {prod.materials.map((m: string, i: number) => (
                  <View key={i} style={styles.tag}><Text style={styles.tagText}>{m}</Text></View>
                ))}
              </View>
            </View>
          )}

          {/* Shipping */}
          <View style={styles.shippingCard}>
            <Text style={styles.shippingTitle}>📦 Shipping & Delivery</Text>
            <View style={styles.shippingRow}>
              <Text style={styles.shippingLabel}>Processing time</Text>
              <Text style={styles.shippingValue}>{prod.processing_days || 3}–{(prod.processing_days || 3) + 2} days</Text>
            </View>
            <View style={styles.shippingRow}>
              <Text style={styles.shippingLabel}>International shipping</Text>
              <Text style={styles.shippingValue}>14–21 days</Text>
            </View>
            <View style={styles.shippingRow}>
              <Text style={styles.shippingLabel}>Ships from</Text>
              <Text style={styles.shippingValue}>{seller?.location || 'Africa'}</Text>
            </View>
          </View>

          {/* More from seller */}
          {otherProducts && otherProducts.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>More from {seller?.seller_name}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
                {otherProducts.map((p: any) => (
                  <TouchableOpacity key={p.id} style={styles.miniCard} onPress={() => router.push(`/product/${p.id}`)}>
                    <Image source={{ uri: p.photos?.[0] || SAMPLE_IMAGES.craft }} style={styles.miniImage} contentFit="cover" />
                    <Text style={styles.miniTitle} numberOfLines={2}>{p.title}</Text>
                    <Text style={styles.miniPrice}>{format(p.price_usd)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Bottom bar */}
      <View style={styles.bottomBar}>
        <View style={styles.qtyRow}>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(Math.max(1, qty - 1))}>
            <Text style={styles.qtyBtnText}>−</Text>
          </TouchableOpacity>
          <Text style={styles.qtyNum}>{qty}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(qty + 1)}>
            <Text style={styles.qtyBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.addToCartBtn} onPress={handleAddToCart}>
          <LinearGradient colors={[COLORS.accent, '#D97706']} style={styles.addToCartGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Text style={styles.addToCartText}>Add to Cart — {format(prod.price_usd * qty)}</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const FALLBACK_PRODUCT = {
  id: 'fp',
  title: 'Hand-Beaded Maasai Bracelet',
  description: 'A stunning bracelet handcrafted by Maasai artisans using traditional beading techniques passed down through generations. Each piece is unique.',
  price_usd: 28,
  compare_price_usd: 38,
  photos: [SAMPLE_IMAGES.craft, SAMPLE_IMAGES.artisan],
  category: 'jewelry',
  is_handmade: true,
  is_certified_fair_trade: true,
  is_eco_friendly: false,
  average_rating: 4.9,
  total_reviews: 47,
  total_sales: 312,
  processing_days: 3,
  materials: ['Glass beads', 'Leather', 'Natural dyes'],
  variants: ['Red/Blue', 'Green/Yellow', 'Black/White', 'Multi-color'],
  marketplace_sellers: {
    seller_name: 'Amina Olekina',
    photo_url: SAMPLE_IMAGES.avatar,
    verified: true,
    tier: 'master',
    craft_type: 'Traditional Beadwork',
    location: 'Kajiado, Kenya',
    artisan_story: "I learned beading from my mother when I was 6 years old. Every bracelet I make carries the stories of our people — the colors tell a story, the patterns speak of our land.",
    total_sales: 849,
    average_rating: 5.0,
  },
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  photoContainer: { position: 'relative' },
  photo: { width, height: 380 },
  dots: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { width: 18, backgroundColor: '#fff' },
  saleBadge: { position: 'absolute', top: Platform.OS === 'ios' ? 90 : 70, left: SPACING.screen, backgroundColor: COLORS.error, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  saleText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SPACING.screen },
  topBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.92)', justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
  topBtnText: { fontSize: 20, color: COLORS.dark, fontWeight: '600' },
  content: { padding: SPACING.screen },
  badges: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  handmadeBadge: { backgroundColor: COLORS.accentLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  handmadeText: { fontSize: 12, color: COLORS.accent, fontWeight: '700' },
  fairTradeBadge: { backgroundColor: COLORS.greenLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  fairTradeText: { fontSize: 12, color: COLORS.green, fontWeight: '700' },
  ecoBadge: { backgroundColor: COLORS.greenLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  ecoText: { fontSize: 12, color: COLORS.green, fontWeight: '700' },
  productTitle: { fontSize: 24, fontWeight: '900', color: COLORS.dark, marginBottom: 10, lineHeight: 32 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 10 },
  price: { fontSize: 28, fontWeight: '900', color: COLORS.primary },
  comparePrice: { fontSize: 16, color: COLORS.muted, textDecorationLine: 'line-through' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  ratingStars: { fontSize: 14 },
  ratingNum: { fontSize: 14, fontWeight: '700', color: COLORS.accent },
  ratingCount: { fontSize: 13, color: COLORS.textSecondary },
  salesCount: { fontSize: 13, color: COLORS.muted },
  variantsSection: { marginBottom: 16 },
  variantsLabel: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 8 },
  variantsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  variantChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.white },
  variantChipActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  variantText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
  variantTextActive: { color: COLORS.primary, fontWeight: '700' },
  artisanCard: { flexDirection: 'row', gap: 14, backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 20, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  artisanAvatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: COLORS.primary },
  artisanHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  artisanName: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  verifiedBadge: { fontSize: 14, color: COLORS.green },
  masterBadge: { fontSize: 12, color: COLORS.accent, fontWeight: '700' },
  artisanCraft: { fontSize: 13, color: COLORS.primary, fontWeight: '600', marginBottom: 4 },
  artisanLocation: { fontSize: 12, color: COLORS.muted, marginBottom: 8 },
  artisanStory: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 8, fontStyle: 'italic' },
  artisanSales: { fontSize: 12, color: COLORS.muted },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 10 },
  description: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: COLORS.surface, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: COLORS.border },
  tagText: { fontSize: 13, color: COLORS.textSecondary },
  shippingCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: COLORS.border },
  shippingTitle: { fontSize: 15, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  shippingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  shippingLabel: { fontSize: 13, color: COLORS.textSecondary },
  shippingValue: { fontSize: 13, fontWeight: '600', color: COLORS.dark },
  miniCard: { width: 130, marginRight: 12 },
  miniImage: { width: 130, height: 130, borderRadius: RADIUS.lg, marginBottom: 8 },
  miniTitle: { fontSize: 12, fontWeight: '600', color: COLORS.dark, marginBottom: 4, lineHeight: 16 },
  miniPrice: { fontSize: 14, fontWeight: '800', color: COLORS.primary },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, paddingHorizontal: SPACING.screen, paddingVertical: 12, paddingBottom: Platform.OS === 'ios' ? 28 : 12, borderTopWidth: 1, borderTopColor: COLORS.border, gap: 12, ...SHADOWS.lg },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: 6, borderWidth: 1, borderColor: COLORS.border },
  qtyBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
  qtyBtnText: { fontSize: 20, color: COLORS.dark, fontWeight: '700' },
  qtyNum: { fontSize: 18, fontWeight: '900', color: COLORS.dark, minWidth: 28, textAlign: 'center' },
  addToCartBtn: { flex: 1, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  addToCartGrad: { paddingVertical: 14, alignItems: 'center' },
  addToCartText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
