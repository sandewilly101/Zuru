import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, FlatList, Platform, StatusBar, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useCartStore } from '../../store/cartStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, MARKETPLACE_CATEGORIES, SAMPLE_IMAGES } from '../../lib/constants';

export default function MarketplaceScreen() {
  const router = useRouter();
  const { format } = useCurrency();
  const { addItem, totalItems } = useCartStore();
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');

  const { data: products } = useQuery({
    queryKey: ['marketplace-products', category, search, sort],
    queryFn: async () => {
      let query = supabase
        .from('marketplace_products')
        .select(`*, marketplace_sellers(seller_name, photo_url, verified, tier)`)
        .eq('is_active', true);
      if (category !== 'all') query = query.eq('category', category);
      if (search) query = query.ilike('title', `%${search}%`);
      if (sort === 'rating') query = query.order('average_rating', { ascending: false });
      else if (sort === 'price_asc') query = query.order('price_usd', { ascending: true });
      else if (sort === 'price_desc') query = query.order('price_usd', { ascending: false });
      else query = query.order('is_featured', { ascending: false });
      const { data } = await query.limit(40);
      return data || [];
    },
  });

  const { data: sellers } = useQuery({
    queryKey: ['featured-sellers'],
    queryFn: async () => {
      const { data } = await supabase
        .from('marketplace_sellers')
        .select('*')
        .eq('is_active', true)
        .eq('verified', true)
        .limit(8);
      return data || [];
    },
  });

  const handleAddToCart = (product: any) => {
    addItem({
      ...product,
      seller_name: product.marketplace_sellers?.seller_name,
    });
    Alert.alert('Added to cart! 🛍️', `${product.title} added. You have ${totalItems() + 1} item(s).`, [
      { text: 'Continue Shopping', style: 'cancel' },
      { text: 'View Cart →', onPress: () => router.push('/checkout') },
    ]);
  };

  const cartCount = totalItems();

  const FALLBACK_PRODUCTS = [
    { id: 'p1', title: 'Maasai Beaded Necklace – Handmade', price_usd: 35, compare_price_usd: 50, category: 'jewelry', is_handmade: true, total_sales: 48, average_rating: 4.9, photos: [SAMPLE_IMAGES.craft], marketplace_sellers: { seller_name: 'Amina Olekina', verified: true, tier: 'master' } },
    { id: 'p2', title: 'Kanga Fabric – Hand Block Printed', price_usd: 28, category: 'textile', is_handmade: true, total_sales: 123, average_rating: 4.8, photos: [SAMPLE_IMAGES.artisan], marketplace_sellers: { seller_name: 'Coastal Prints', verified: true, tier: 'rising' } },
    { id: 'p3', title: 'Carved Ebony Wood Elephant Set', price_usd: 65, category: 'sculpture', is_handmade: true, total_sales: 34, average_rating: 4.7, photos: [SAMPLE_IMAGES.craft], marketplace_sellers: { seller_name: 'Makonde Masters', verified: true, tier: 'master' } },
    { id: 'p4', title: 'Moroccan Argan Oil & Rose Set', price_usd: 42, compare_price_usd: 58, category: 'home-decor', is_handmade: true, total_sales: 89, average_rating: 4.9, photos: [SAMPLE_IMAGES.cooking], marketplace_sellers: { seller_name: 'Atlas Beauty', verified: false, tier: 'standard' } },
    { id: 'p5', title: 'Hand-woven Sisal Basket – Kilifi', price_usd: 22, category: 'basket', is_handmade: true, total_sales: 156, average_rating: 4.6, photos: [SAMPLE_IMAGES.craft], marketplace_sellers: { seller_name: 'Swahili Craft Co.', verified: true, tier: 'rising' } },
    { id: 'p6', title: 'Batik Table Runner – Arusha', price_usd: 19, category: 'textile', is_handmade: true, total_sales: 67, average_rating: 4.5, photos: [SAMPLE_IMAGES.artisan], marketplace_sellers: { seller_name: 'Mama Batik', verified: false, tier: 'standard' } },
  ];

  const FALLBACK_SELLERS = [
    { id: 's1', seller_name: 'Amina Olekina', craft_type: 'Beadwork', photo_url: SAMPLE_IMAGES.avatar, tier: 'master', total_sales: 248, average_rating: 4.9 },
    { id: 's2', seller_name: 'Hassan Leather', craft_type: 'Leatherwork', photo_url: SAMPLE_IMAGES.guide, tier: 'master', total_sales: 189, average_rating: 4.8 },
    { id: 's3', seller_name: 'Coastal Crafts', craft_type: 'Textiles', photo_url: SAMPLE_IMAGES.artisan, tier: 'rising', total_sales: 134, average_rating: 4.7 },
  ];

  const displayProducts = (products && products.length > 0) ? products : FALLBACK_PRODUCTS;
  const displaySellers = (sellers && sellers.length > 0) ? sellers : FALLBACK_SELLERS;

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#FEF3C7', '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Marketplace 🛍️</Text>
            <Text style={styles.headerSubtitle}>Authentic crafts from Africa's artisans</Text>
          </View>
          <TouchableOpacity style={styles.cartBtn} onPress={() => router.push('/checkout')}>
            <Text style={styles.cartEmoji}>🛒</Text>
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search handmade crafts..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {MARKETPLACE_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catChip, category === cat.id && styles.catChipActive]}
              onPress={() => setCategory(cat.id)}
            >
              <Text style={styles.catEmoji}>{cat.icon}</Text>
              <Text style={[styles.catLabel, category === cat.id && styles.catLabelActive]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Featured Artisans */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🏆 Master Artisans</Text>
            <Text style={styles.sectionSub}>Verified creators</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sellersScroll}>
            {displaySellers.map((seller: any) => (
              <TouchableOpacity key={seller.id} style={styles.sellerCard}>
                <Image source={{ uri: seller.photo_url || SAMPLE_IMAGES.avatar }} style={styles.sellerAvatar} contentFit="cover" />
                {seller.tier === 'master' && <View style={styles.masterBadge}><Text style={styles.masterText}>🏆</Text></View>}
                <Text style={styles.sellerName} numberOfLines={1}>{seller.seller_name}</Text>
                <Text style={styles.sellerCraft}>{seller.craft_type}</Text>
                {seller.average_rating > 0 && <Text style={styles.sellerRating}>⭐ {seller.average_rating.toFixed(1)}</Text>}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Why buy from Zuru */}
        <View style={styles.trustRow}>
          <View style={styles.trustItem}>
            <Text style={styles.trustEmoji}>✋</Text>
            <Text style={styles.trustLabel}>Handmade</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Text style={styles.trustEmoji}>📦</Text>
            <Text style={styles.trustLabel}>Ships Worldwide</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Text style={styles.trustEmoji}>💌</Text>
            <Text style={styles.trustLabel}>Artisan's Story</Text>
          </View>
          <View style={styles.trustDivider} />
          <View style={styles.trustItem}>
            <Text style={styles.trustEmoji}>🔒</Text>
            <Text style={styles.trustLabel}>Secure Pay</Text>
          </View>
        </View>

        {/* Products grid */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>All Products</Text>
            <Text style={styles.sectionSub}>{displayProducts.length} items</Text>
          </View>
          <View style={styles.productGrid}>
            {displayProducts.map((product: any) => (
              <TouchableOpacity
                key={product.id}
                style={styles.productCard}
                onPress={() => router.push(`/product/${product.id}`)}
              >
                <View style={styles.productImageContainer}>
                  <Image source={{ uri: product.photos?.[0] || SAMPLE_IMAGES.craft }} style={styles.productImage} contentFit="cover" transition={300} />
                  {product.compare_price_usd && product.compare_price_usd > product.price_usd && (
                    <View style={styles.saleBadge}>
                      <Text style={styles.saleText}>
                        -{Math.round((1 - product.price_usd / product.compare_price_usd) * 100)}%
                      </Text>
                    </View>
                  )}
                  {product.is_handmade && (
                    <View style={styles.handmadeBadge}>
                      <Text style={styles.handmadeText}>✋</Text>
                    </View>
                  )}
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productSeller}>{product.marketplace_sellers?.seller_name || 'Artisan'}</Text>
                  <Text style={styles.productTitle} numberOfLines={2}>{product.title}</Text>
                  {product.average_rating > 0 && (
                    <Text style={styles.productRating}>⭐ {product.average_rating.toFixed(1)} ({product.total_sales})</Text>
                  )}
                  <View style={styles.productPriceRow}>
                    <View>
                      <Text style={styles.productPrice}>{format(product.price_usd)}</Text>
                      {product.compare_price_usd && (
                        <Text style={styles.productCompare}>{format(product.compare_price_usd)}</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      style={styles.addBtn}
                      onPress={() => handleAddToCart(product)}
                    >
                      <LinearGradient colors={[COLORS.accent, '#D97706']} style={styles.addBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                        <Text style={styles.addBtnText}>+</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: COLORS.dark },
  headerSubtitle: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  cartBtn: { position: 'relative', width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
  cartEmoji: { fontSize: 24 },
  cartBadge: { position: 'absolute', top: 4, right: 4, backgroundColor: COLORS.error, borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  cartBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, paddingHorizontal: 14, paddingVertical: 10, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border, gap: 10 },
  searchIcon: { fontSize: 18 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  catScroll: { paddingLeft: SPACING.screen, paddingVertical: 12, maxHeight: 54 },
  catChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.white, marginRight: 8, gap: 4 },
  catChipActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentLight },
  catEmoji: { fontSize: 14 },
  catLabel: { fontSize: 13, color: COLORS.muted, fontWeight: '500' },
  catLabelActive: { color: COLORS.accent, fontWeight: '700' },
  section: { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.screen, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark },
  sectionSub: { fontSize: 13, color: COLORS.muted },
  sellersScroll: { paddingLeft: SPACING.screen },
  sellerCard: { width: 90, alignItems: 'center', marginRight: 16, position: 'relative' },
  sellerAvatar: { width: 64, height: 64, borderRadius: 32, marginBottom: 6, borderWidth: 2, borderColor: COLORS.primary },
  masterBadge: { position: 'absolute', top: 0, right: 6, backgroundColor: COLORS.white, borderRadius: 12, width: 22, height: 22, justifyContent: 'center', alignItems: 'center' },
  masterText: { fontSize: 13 },
  sellerName: { fontSize: 12, fontWeight: '700', color: COLORS.dark, textAlign: 'center' },
  sellerCraft: { fontSize: 11, color: COLORS.muted, textAlign: 'center' },
  sellerRating: { fontSize: 11, color: COLORS.textSecondary, textAlign: 'center' },
  trustRow: { flexDirection: 'row', backgroundColor: COLORS.dark, marginHorizontal: SPACING.screen, borderRadius: RADIUS.xl, padding: 16, marginBottom: 20, justifyContent: 'space-around' },
  trustItem: { alignItems: 'center', gap: 4 },
  trustEmoji: { fontSize: 22 },
  trustLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  trustDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  productGrid: { paddingHorizontal: SPACING.screen, flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  productCard: { width: '47%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  productImageContainer: { position: 'relative' },
  productImage: { width: '100%', height: 160 },
  saleBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: COLORS.error, borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 3 },
  saleText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  handmadeBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.pill, width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  handmadeText: { fontSize: 16 },
  productInfo: { padding: 10 },
  productSeller: { fontSize: 11, color: COLORS.muted, marginBottom: 2 },
  productTitle: { fontSize: 13, fontWeight: '700', color: COLORS.dark, marginBottom: 4, lineHeight: 18 },
  productRating: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 8 },
  productPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
  productCompare: { fontSize: 12, color: COLORS.muted, textDecorationLine: 'line-through' },
  addBtn: { borderRadius: 18, overflow: 'hidden' },
  addBtnGrad: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  addBtnText: { color: '#fff', fontSize: 20, fontWeight: '700' },
});
