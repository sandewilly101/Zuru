import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../../lib/constants';

type PartnerTab = 'overview' | 'bookings' | 'listings' | 'payouts' | 'profile';

export default function PartnerDashboard() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();
  const { format } = useCurrency();
  const [tab, setTab] = useState<PartnerTab>('overview');

  const { data: partner } = useQuery({
    queryKey: ['my-partner', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('partners')
        .select('*')
        .eq('user_id', user!.id)
        .single();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: stats } = useQuery({
    queryKey: ['partner-stats', partner?.id],
    queryFn: async () => {
      const [bookingsRes, earningsRes, listingsRes] = await Promise.all([
        supabase.from('bookings').select('id, status', { count: 'exact' }).eq('partner_id', partner!.id),
        supabase.from('bookings').select('partner_payout_usd').eq('partner_id', partner!.id).eq('status', 'confirmed'),
        supabase.from('experiences').select('id', { count: 'exact' }).eq('partner_id', partner!.id).eq('is_active', true),
      ]);
      const earnings = (earningsRes.data || []).reduce((s: number, b: any) => s + (b.partner_payout_usd || 0), 0);
      return {
        totalBookings: bookingsRes.count || 0,
        earnings,
        activeListings: listingsRes.count || 0,
        rating: partner?.average_rating || 0,
      };
    },
    enabled: !!partner?.id,
  });

  const { data: recentBookings } = useQuery({
    queryKey: ['partner-bookings', partner?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('bookings')
        .select(`*, users(full_name, email, avatar_url)`)
        .eq('partner_id', partner!.id)
        .order('created_at', { ascending: false })
        .limit(10);
      return data || [];
    },
    enabled: !!partner?.id && tab === 'bookings',
  });

  const { data: myListings } = useQuery({
    queryKey: ['partner-listings', partner?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('experiences')
        .select('*')
        .eq('partner_id', partner!.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!partner?.id && tab === 'listings',
  });

  const TABS: { id: PartnerTab; emoji: string; label: string }[] = [
    { id: 'overview', emoji: '📊', label: 'Overview' },
    { id: 'bookings', emoji: '📋', label: 'Bookings' },
    { id: 'listings', emoji: '🧭', label: 'Listings' },
    { id: 'payouts', emoji: '💰', label: 'Payouts' },
    { id: 'profile', emoji: '⚙️', label: 'Settings' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[COLORS.dark, '#0F2340']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Partner Portal 🤝</Text>
            <Text style={styles.headerSub}>{partner?.business_name || user?.full_name}</Text>
          </View>
          <View style={styles.headerRight}>
            {partner?.verified ? (
              <View style={styles.verifiedBadge}><Text style={styles.verifiedText}>✓ Verified</Text></View>
            ) : (
              <View style={styles.pendingBadge}><Text style={styles.pendingText}>⏳ Pending</Text></View>
            )}
          </View>
        </View>
      </LinearGradient>

      {/* Tab bar */}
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
            {!partner?.verified && (
              <View style={styles.warningCard}>
                <Text style={styles.warningTitle}>⏳ Pending Verification</Text>
                <Text style={styles.warningText}>
                  Your account is being reviewed by our team. This usually takes 1-2 business days.
                  You can set up your listings now and they'll go live once verified.
                </Text>
              </View>
            )}

            <View style={styles.statsGrid}>
              {[
                { label: 'Total Bookings', value: stats?.totalBookings || 0, emoji: '📋' },
                { label: 'Total Earned', value: format(stats?.earnings || 0), emoji: '💰' },
                { label: 'Active Listings', value: stats?.activeListings || 0, emoji: '🧭' },
                { label: 'Your Rating', value: `⭐ ${(stats?.rating || 0).toFixed(1)}`, emoji: '⭐' },
              ].map((s) => (
                <View key={s.label} style={styles.statCard}>
                  <Text style={styles.statEmoji}>{s.emoji}</Text>
                  <Text style={styles.statValue}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>

            {/* Quick actions */}
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionsGrid}>
              {[
                { emoji: '➕', label: 'Add Experience', onPress: () => Alert.alert('Coming Soon', 'Experience creation form coming in next update') },
                { emoji: '📸', label: 'Upload Photos', onPress: () => Alert.alert('Coming Soon', 'Photo upload coming in next update') },
                { emoji: '💳', label: 'Payout Info', onPress: () => setTab('payouts') },
                { emoji: '📊', label: 'View Stats', onPress: () => setTab('bookings') },
              ].map((a) => (
                <TouchableOpacity key={a.label} style={styles.actionCard} onPress={a.onPress}>
                  <Text style={styles.actionEmoji}>{a.emoji}</Text>
                  <Text style={styles.actionLabel}>{a.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Commission info */}
            <View style={styles.commCard}>
              <Text style={styles.commTitle}>💰 Your Earnings Split</Text>
              <View style={styles.commRow}>
                <Text style={styles.commLabel}>You receive</Text>
                <Text style={styles.commYou}>80% of booking value</Text>
              </View>
              <View style={styles.commRow}>
                <Text style={styles.commLabel}>Zuru platform fee</Text>
                <Text style={styles.commPlatform}>20%</Text>
              </View>
              <Text style={styles.commNote}>Payouts processed every Friday to your registered bank account.</Text>
            </View>
          </View>
        )}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Bookings</Text>
            {(recentBookings || []).length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>📋</Text>
                <Text style={styles.emptyTitle}>No bookings yet</Text>
                <Text style={styles.emptySub}>Bookings from travelers will appear here</Text>
              </View>
            ) : (
              (recentBookings || []).map((booking: any) => (
                <View key={booking.id} style={styles.bookingCard}>
                  <View style={styles.bookingHeader}>
                    <Text style={styles.bookingGuest}>{booking.users?.full_name}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: booking.status === 'confirmed' ? COLORS.greenLight : COLORS.accentLight }]}>
                      <Text style={[styles.statusText, { color: booking.status === 'confirmed' ? COLORS.green : COLORS.accent }]}>
                        {booking.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.bookingExp} numberOfLines={1}>{booking.resource_title || 'Experience'}</Text>
                  <View style={styles.bookingMeta}>
                    <Text style={styles.bookingDate}>📅 {booking.booking_date || booking.check_in_date}</Text>
                    <Text style={styles.bookingGroup}>👥 {booking.group_size}</Text>
                    <Text style={styles.bookingEarning}>💰 {format(booking.partner_payout_usd || 0)}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* LISTINGS */}
        {tab === 'listings' && (
          <View style={styles.section}>
            <View style={styles.listingsHeader}>
              <Text style={styles.sectionTitle}>My Listings</Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => Alert.alert('Add Listing', 'Experience creation form coming soon!')}
              >
                <Text style={styles.addBtnText}>+ Add New</Text>
              </TouchableOpacity>
            </View>
            {(myListings || []).length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>🧭</Text>
                <Text style={styles.emptyTitle}>No listings yet</Text>
                <Text style={styles.emptySub}>Add your first experience to start getting bookings</Text>
                <TouchableOpacity style={styles.addFirstBtn} onPress={() => Alert.alert('Add Experience', 'Coming soon!')}>
                  <Text style={styles.addFirstBtnText}>+ Add Your First Experience</Text>
                </TouchableOpacity>
              </View>
            ) : (
              (myListings || []).map((listing: any) => (
                <View key={listing.id} style={styles.listingCard}>
                  <View style={styles.listingInfo}>
                    <Text style={styles.listingTitle}>{listing.title}</Text>
                    <Text style={styles.listingCategory}>{listing.category}</Text>
                    <View style={styles.listingMeta}>
                      <Text style={styles.listingPrice}>{format(listing.price_usd)}/person</Text>
                      <Text style={styles.listingRating}>⭐ {(listing.average_rating || 0).toFixed(1)}</Text>
                      <Text style={styles.listingBookings}>{listing.total_bookings || 0} bookings</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 8 }}>
                    <View style={[styles.activeBadge, { backgroundColor: listing.is_active ? COLORS.greenLight : COLORS.errorLight }]}>
                      <Text style={[styles.activeText, { color: listing.is_active ? COLORS.green : COLORS.error }]}>
                        {listing.is_active ? 'Live' : 'Draft'}
                      </Text>
                    </View>
                    <TouchableOpacity style={styles.editBtn}>
                      <Text style={styles.editBtnText}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* PAYOUTS */}
        {tab === 'payouts' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payout Summary</Text>
            <View style={styles.payoutCard}>
              <Text style={styles.payoutTitle}>Total Earnings</Text>
              <Text style={styles.payoutAmount}>{format(stats?.earnings || 0)}</Text>
              <Text style={styles.payoutSub}>80% of all confirmed bookings</Text>
            </View>

            <View style={styles.payoutInfoCard}>
              <Text style={styles.payoutInfoTitle}>📅 Payout Schedule</Text>
              <Text style={styles.payoutInfoText}>Payouts are processed every Friday. Funds typically arrive within 2-3 business days depending on your bank.</Text>
            </View>

            <View style={styles.bankCard}>
              <Text style={styles.bankTitle}>🏦 Bank Details</Text>
              {partner?.payout_details ? (
                <Text style={styles.bankText}>
                  Account ending in •••• {String(partner.payout_details).slice(-4)}
                </Text>
              ) : (
                <View style={styles.noBankCard}>
                  <Text style={styles.noBankText}>No bank account added yet</Text>
                  <TouchableOpacity
                    style={styles.addBankBtn}
                    onPress={() => Alert.alert('Add Bank Account', 'Bank account management coming soon. Contact support@zuru.com to set up your payout account.')}
                  >
                    <Text style={styles.addBankBtnText}>+ Add Bank Account</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        )}

        {/* SETTINGS */}
        {tab === 'profile' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Partner Settings</Text>

            {[
              { label: 'Business Name', value: partner?.business_name },
              { label: 'Partner Type', value: partner?.partner_type },
              { label: 'Location', value: partner?.location_name },
              { label: 'Contact Email', value: user?.email },
              { label: 'Phone', value: partner?.contact_phone || 'Not set' },
              { label: 'Commission Rate', value: '80% to you (20% platform fee)' },
            ].map((item) => (
              <View key={item.label} style={styles.settingRow}>
                <Text style={styles.settingLabel}>{item.label}</Text>
                <Text style={styles.settingValue}>{item.value || 'Not set'}</Text>
              </View>
            ))}

            <TouchableOpacity
              style={styles.contactBtn}
              onPress={() => Alert.alert('Contact Support', 'Email: partners@zuru.com\nWe typically respond within 24 hours.')}
            >
              <Text style={styles.contactBtnText}>📧 Contact Partner Support</Text>
            </TouchableOpacity>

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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  headerRight: {},
  verifiedBadge: { backgroundColor: COLORS.green, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  verifiedText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  pendingBadge: { backgroundColor: COLORS.accent, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  pendingText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  tabBar: { backgroundColor: COLORS.dark, maxHeight: 56, paddingLeft: SPACING.screen },
  tabBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 16, borderBottomWidth: 2, borderBottomColor: 'transparent', marginRight: 4 },
  tabBtnActive: { borderBottomColor: COLORS.primary },
  tabEmoji: { fontSize: 15 },
  tabLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  tabLabelActive: { color: '#fff', fontWeight: '700' },
  body: { flex: 1 },
  section: { padding: SPACING.screen, gap: 14 },
  warningCard: { backgroundColor: COLORS.accentLight, borderRadius: RADIUS.xl, padding: 14, borderWidth: 1, borderColor: COLORS.accent },
  warningTitle: { fontSize: 15, fontWeight: '700', color: COLORS.accent, marginBottom: 4 },
  warningText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '47%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  statEmoji: { fontSize: 28, marginBottom: 4 },
  statValue: { fontSize: 22, fontWeight: '900', color: COLORS.primary, marginBottom: 2 },
  statLabel: { fontSize: 11, color: COLORS.muted, textAlign: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.dark },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionCard: { width: '47%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  actionEmoji: { fontSize: 32, marginBottom: 6 },
  actionLabel: { fontSize: 13, fontWeight: '600', color: COLORS.dark, textAlign: 'center' },
  commCard: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: 16, borderWidth: 1, borderColor: COLORS.primary, gap: 8 },
  commTitle: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  commRow: { flexDirection: 'row', justifyContent: 'space-between' },
  commLabel: { fontSize: 14, color: COLORS.textSecondary },
  commYou: { fontSize: 15, fontWeight: '800', color: COLORS.green },
  commPlatform: { fontSize: 15, fontWeight: '700', color: COLORS.muted },
  commNote: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic' },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  bookingGuest: { fontSize: 15, fontWeight: '700', color: COLORS.dark },
  statusBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  bookingExp: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  bookingMeta: { flexDirection: 'row', gap: 16 },
  bookingDate: { fontSize: 12, color: COLORS.textSecondary },
  bookingGroup: { fontSize: 12, color: COLORS.textSecondary },
  bookingEarning: { fontSize: 13, fontWeight: '700', color: COLORS.green },
  listingsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingHorizontal: 14, paddingVertical: 7 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  listingCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  listingInfo: { flex: 1 },
  listingTitle: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  listingCategory: { fontSize: 12, color: COLORS.primary, fontWeight: '600', marginBottom: 8 },
  listingMeta: { flexDirection: 'row', gap: 12 },
  listingPrice: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  listingRating: { fontSize: 12, color: COLORS.accent },
  listingBookings: { fontSize: 12, color: COLORS.muted },
  activeBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  activeText: { fontSize: 12, fontWeight: '700' },
  editBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: COLORS.border },
  editBtnText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  payoutCard: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, padding: 24, alignItems: 'center' },
  payoutTitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 8 },
  payoutAmount: { fontSize: 44, fontWeight: '900', color: '#fff', marginBottom: 4 },
  payoutSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  payoutInfoCard: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: 14 },
  payoutInfoTitle: { fontSize: 15, fontWeight: '700', color: COLORS.primary, marginBottom: 4 },
  payoutInfoText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  bankCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  bankTitle: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 10 },
  bankText: { fontSize: 14, color: COLORS.textSecondary },
  noBankCard: { alignItems: 'center', gap: 12, paddingVertical: 8 },
  noBankText: { fontSize: 13, color: COLORS.muted },
  addBankBtn: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, paddingVertical: 10, paddingHorizontal: 20 },
  addBankBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  settingLabel: { fontSize: 14, color: COLORS.textSecondary },
  settingValue: { fontSize: 14, fontWeight: '600', color: COLORS.dark, maxWidth: '60%', textAlign: 'right' },
  contactBtn: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.primary },
  contactBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  signOutBtn: { backgroundColor: COLORS.errorLight, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.error },
  signOutBtnText: { color: COLORS.error, fontWeight: '700', fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: COLORS.dark },
  emptySub: { fontSize: 14, color: COLORS.muted, textAlign: 'center' },
  addFirstBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  addFirstBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
