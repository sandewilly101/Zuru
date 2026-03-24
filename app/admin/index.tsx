import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, TextInput, Alert, Switch, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../../lib/constants';

type AdminTab = 'dashboard' | 'users' | 'partners' | 'payments' | 'api' | 'theme' | 'settings';

export default function AdminDashboard() {
  const router = useRouter();
  const { user, signOut } = useAuthStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('dashboard');

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [usersRes, bookingsRes, revenueRes, partnersRes] = await Promise.all([
        supabase.from('users').select('id', { count: 'exact' }),
        supabase.from('bookings').select('id, total_usd, status', { count: 'exact' }),
        supabase.from('payments').select('amount_usd').eq('status', 'succeeded'),
        supabase.from('partners').select('id, verified', { count: 'exact' }),
      ]);

      const revenue = (revenueRes.data || []).reduce((s: number, p: any) => s + (p.amount_usd || 0), 0);
      const confirmedBookings = (bookingsRes.data || []).filter((b: any) => b.status === 'confirmed');

      return {
        totalUsers: usersRes.count || 0,
        totalBookings: bookingsRes.count || 0,
        confirmedBookings: confirmedBookings.length,
        revenue,
        totalPartners: partnersRes.count || 0,
        verifiedPartners: (partnersRes.data || []).filter((p: any) => p.verified).length,
      };
    },
  });

  const { data: recentBookings } = useQuery({
    queryKey: ['admin-recent-bookings'],
    queryFn: async () => {
      const { data } = await supabase
        .from('bookings')
        .select(`*, users(full_name, email)`)
        .order('created_at', { ascending: false })
        .limit(10);
      return data || [];
    },
    enabled: tab === 'dashboard',
  });

  const { data: allUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false }).limit(50);
      return data || [];
    },
    enabled: tab === 'users',
  });

  const { data: allPartners } = useQuery({
    queryKey: ['admin-partners'],
    queryFn: async () => {
      const { data } = await supabase.from('partners').select('*, users(email)').order('created_at', { ascending: false });
      return data || [];
    },
    enabled: tab === 'partners',
  });

  const { data: platformSettings } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('platform_settings').select('*').order('category');
      return data || [];
    },
    enabled: tab === 'settings' || tab === 'theme',
  });

  const { data: apiVault } = useQuery({
    queryKey: ['admin-api-vault'],
    queryFn: async () => {
      const { data } = await supabase.from('api_vault').select('*').order('service_name');
      return data || [];
    },
    enabled: tab === 'api',
  });

  const updateSetting = async (key: string, value: any) => {
    await supabase.from('platform_settings').update({ value: JSON.stringify(value) }).eq('key', key);
    qc.invalidateQueries({ queryKey: ['admin-settings'] });
    Alert.alert('Updated! ✓');
  };

  const verifyPartner = async (partnerId: string) => {
    await supabase.from('partners').update({ verified: true, verified_at: new Date().toISOString() }).eq('id', partnerId);
    qc.invalidateQueries({ queryKey: ['admin-partners'] });
  };

  const TABS: { id: AdminTab; emoji: string; label: string }[] = [
    { id: 'dashboard', emoji: '📊', label: 'Dashboard' },
    { id: 'users', emoji: '👥', label: 'Users' },
    { id: 'partners', emoji: '🤝', label: 'Partners' },
    { id: 'payments', emoji: '💳', label: 'Payments' },
    { id: 'api', emoji: '🔑', label: 'API Vault' },
    { id: 'theme', emoji: '🎨', label: 'Theme' },
    { id: 'settings', emoji: '⚙️', label: 'Settings' },
  ];

  // Guard placed here — AFTER all hooks — to avoid "fewer hooks than expected" error.
  // React requires hooks to always run unconditionally; early returns before hooks violate that rule.
  if (user?.role !== 'admin') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg }}>
        <Text style={{ fontSize: 60, marginBottom: 16 }}>🔒</Text>
        <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.dark }}>Admin Access Only</Text>
        <TouchableOpacity
          onPress={() => router.replace('/tabs/')}
          style={{ marginTop: 20, backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24 }}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Go to App</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[COLORS.dark, '#0F2340']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Admin Panel 🛡️</Text>
            <Text style={styles.headerSub}>Zuru Platform Management</Text>
          </View>
          <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Tab bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
            onPress={() => setTab(t.id)}
          >
            <Text style={styles.tabEmoji}>{t.emoji}</Text>
            <Text style={[styles.tabLabel, tab === t.id && styles.tabLabelActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* DASHBOARD */}
        {tab === 'dashboard' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Platform Overview</Text>

            <View style={styles.kpiGrid}>
              {[
                { label: 'Total Users', value: stats?.totalUsers || 0, emoji: '👥', color: COLORS.primary },
                { label: 'Bookings', value: stats?.totalBookings || 0, emoji: '📋', color: COLORS.green },
                { label: 'Revenue', value: `$${(stats?.revenue || 0).toFixed(0)}`, emoji: '💰', color: COLORS.accent },
                { label: 'Partners', value: stats?.totalPartners || 0, emoji: '🤝', color: COLORS.legendary },
              ].map((kpi) => (
                <View key={kpi.label} style={styles.kpiCard}>
                  <Text style={styles.kpiEmoji}>{kpi.emoji}</Text>
                  <Text style={[styles.kpiValue, { color: kpi.color }]}>{kpi.value}</Text>
                  <Text style={styles.kpiLabel}>{kpi.label}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Recent Bookings</Text>
            {(recentBookings || []).map((booking: any) => (
              <View key={booking.id} style={styles.rowCard}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowTitle}>{booking.resource_title || 'Booking'}</Text>
                  <Text style={styles.rowSub}>{booking.users?.full_name} · {booking.created_at?.split('T')[0]}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.rowAmount}>${booking.total_usd?.toFixed(2)}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: booking.status === 'confirmed' ? COLORS.greenLight : COLORS.accentLight }]}>
                    <Text style={[styles.statusText, { color: booking.status === 'confirmed' ? COLORS.green : COLORS.accent }]}>
                      {booking.status}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>All Users ({allUsers?.length || 0})</Text>
            {(allUsers || []).map((u: any) => (
              <View key={u.id} style={styles.rowCard}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowTitle}>{u.full_name || 'No name'}</Text>
                  <Text style={styles.rowSub}>{u.email}</Text>
                  <Text style={styles.rowMeta}>{u.role} · {u.traveler_level?.replace('_', ' ')} · {u.country}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={styles.rowPoints}>⭐ {u.zuru_points || 0}</Text>
                  <Text style={styles.rowSpend}>${(u.lifetime_spend || 0).toFixed(0)} spent</Text>
                  <View style={[styles.statusBadge, { backgroundColor: u.onboarding_complete ? COLORS.greenLight : COLORS.accentLight }]}>
                    <Text style={[styles.statusText, { color: u.onboarding_complete ? COLORS.green : COLORS.accent }]}>
                      {u.onboarding_complete ? 'Active' : 'Onboarding'}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* PARTNERS */}
        {tab === 'partners' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Partners ({allPartners?.length || 0})</Text>
            {(allPartners || []).map((partner: any) => (
              <View key={partner.id} style={styles.rowCard}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowTitle}>{partner.business_name}</Text>
                  <Text style={styles.rowSub}>{partner.users?.email}</Text>
                  <Text style={styles.rowMeta}>{partner.partner_type} · {partner.location_name || 'No location'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  {partner.verified ? (
                    <View style={[styles.statusBadge, { backgroundColor: COLORS.greenLight }]}>
                      <Text style={[styles.statusText, { color: COLORS.green }]}>✓ Verified</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.verifyBtn}
                      onPress={() => Alert.alert('Verify Partner', `Verify ${partner.business_name}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Verify', onPress: () => verifyPartner(partner.id) },
                      ])}
                    >
                      <Text style={styles.verifyBtnText}>Verify Now</Text>
                    </TouchableOpacity>
                  )}
                  <Text style={styles.rowSub}>⭐ {(partner.average_rating || 0).toFixed(1)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* PAYMENTS */}
        {tab === 'payments' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Configuration</Text>

            <View style={styles.settingCard}>
              <Text style={styles.settingTitle}>Payment Mode</Text>
              <Text style={styles.settingDesc}>Toggle between test (Stripe test keys) and live payments</Text>
              <View style={styles.modeRow}>
                {['test', 'live'].map((mode) => (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.modeBtn, styles[mode === 'test' ? 'modeTest' : 'modeLive']]}
                    onPress={() => updateSetting('payment_mode', mode)}
                  >
                    <Text style={styles.modeBtnText}>{mode === 'test' ? '🧪 Test Mode' : '🚀 Live Mode'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.settingHint}>
                Current: {(platformSettings?.find((s: any) => s.key === 'payment_mode')?.value || '"test"').replace(/"/g, '')} mode
              </Text>
            </View>

            <View style={styles.settingCard}>
              <Text style={styles.settingTitle}>Commission Rates</Text>
              {[
                { key: 'commission_rate_experiences', label: 'Experiences', emoji: '🧭' },
                { key: 'commission_rate_accommodations', label: 'Accommodations', emoji: '🏨' },
                { key: 'commission_rate_marketplace', label: 'Marketplace', emoji: '🛍️' },
              ].map((rate) => {
                const s = platformSettings?.find((s: any) => s.key === rate.key);
                return (
                  <View key={rate.key} style={styles.commRow}>
                    <Text style={styles.commLabel}>{rate.emoji} {rate.label}</Text>
                    <Text style={styles.commValue}>{((s?.value || 0.20) * 100).toFixed(0)}%</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* API VAULT */}
        {tab === 'api' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>API Vault 🔑</Text>
            <View style={styles.warningCard}>
              <Text style={styles.warningText}>⚠️ These are sensitive credentials. Keep them secure and never share publicly.</Text>
            </View>
            {(apiVault || EXAMPLE_APIS).map((entry: any) => (
              <View key={entry.id || entry.key_name} style={styles.apiCard}>
                <View style={styles.apiHeader}>
                  <Text style={styles.apiService}>{entry.service_name}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: entry.is_active ? COLORS.greenLight : COLORS.errorLight }]}>
                    <Text style={[styles.statusText, { color: entry.is_active ? COLORS.green : COLORS.error }]}>
                      {entry.is_active ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.apiKeyName}>{entry.key_name}</Text>
                <Text style={styles.apiKeyValue}>
                  {entry.key_value ? `${entry.key_value.substring(0, 8)}${'•'.repeat(20)}` : 'Not set'}
                </Text>
                {entry.notes && <Text style={styles.apiNotes}>{entry.notes}</Text>}
              </View>
            ))}
            <TouchableOpacity
              style={styles.addApiBtn}
              onPress={() => Alert.alert('Coming soon', 'API key management will be available in the next update')}
            >
              <Text style={styles.addApiBtnText}>+ Add New API Key</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* THEME */}
        {tab === 'theme' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Platform Theme 🎨</Text>
            <Text style={styles.settingDesc}>Changes apply instantly across the entire platform</Text>

            {[
              { key: 'primary_color', label: 'Primary Color', emoji: '🎨', current: '#00ADEE' },
              { key: 'accent_color', label: 'Accent Color', emoji: '✨', current: '#F59E0B' },
              { key: 'platform_name', label: 'Platform Name', emoji: '🏷️', current: 'Zuru' },
              { key: 'platform_tagline', label: 'Tagline', emoji: '💬', current: 'Experience Africa Authentically' },
            ].map((setting) => {
              const s = platformSettings?.find((ps: any) => ps.key === setting.key);
              const currentVal = s?.value ? String(s.value).replace(/"/g, '') : setting.current;
              return (
                <View key={setting.key} style={styles.themeRow}>
                  <Text style={styles.themeEmoji}>{setting.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.themeLabel}>{setting.label}</Text>
                    <Text style={styles.themeValue}>{currentVal}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => Alert.alert('Edit Setting', `Update ${setting.label}`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Update', onPress: () => Alert.alert('Use Supabase SQL Editor to update platform_settings table directly for production.') },
                    ])}
                  >
                    <Text style={styles.editBtnText}>Edit</Text>
                  </TouchableOpacity>
                </View>
              );
            })}

            <View style={styles.settingCard}>
              <Text style={styles.settingTitle}>Cloud Animations</Text>
              <View style={styles.switchRow}>
                <Text style={styles.settingDesc}>Enable sky theme cloud effects</Text>
                <Switch
                  value={true}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor="#fff"
                />
              </View>
            </View>
          </View>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Platform Settings ⚙️</Text>

            {(platformSettings || []).map((setting: any) => (
              <View key={setting.id || setting.key} style={styles.rowCard}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowTitle}>{setting.key}</Text>
                  <Text style={styles.rowSub}>{setting.description || 'No description'}</Text>
                </View>
                <Text style={styles.settingValDisplay}>
                  {String(setting.value || '').replace(/"/g, '')}
                </Text>
              </View>
            ))}

            <View style={styles.dangerZone}>
              <Text style={styles.dangerTitle}>⚠️ Danger Zone</Text>
              <TouchableOpacity
                style={styles.dangerBtn}
                onPress={() => Alert.alert('Maintenance Mode', 'This will show a maintenance message to all users.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Enable', style: 'destructive', onPress: () => updateSetting('maintenance_mode', true) },
                ])}
              >
                <Text style={styles.dangerBtnText}>Enable Maintenance Mode</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const EXAMPLE_APIS = [
  { id: '1', service_name: 'OpenAI', key_name: 'OPENAI_API_KEY', key_value: 'sk-proj-...', is_active: false, notes: 'Used for AI trip planner and chat' },
  { id: '2', service_name: 'Stripe', key_name: 'STRIPE_SECRET_KEY_TEST', key_value: 'sk_test_...', is_active: true, notes: 'Test payment processing' },
  { id: '3', service_name: 'Stripe', key_name: 'STRIPE_SECRET_KEY_LIVE', key_value: '', is_active: false, notes: 'Live payment processing' },
  { id: '4', service_name: 'Resend', key_name: 'RESEND_API_KEY', key_value: '', is_active: false, notes: 'Transactional emails' },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  signOutBtn: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: RADIUS.lg, paddingVertical: 8, paddingHorizontal: 14 },
  signOutText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  tabBar: { backgroundColor: COLORS.dark, maxHeight: 56, paddingLeft: SPACING.screen },
  tabBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 16, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: COLORS.primary },
  tabEmoji: { fontSize: 16 },
  tabLabel: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
  tabLabelActive: { color: '#fff', fontWeight: '700' },
  body: { flex: 1 },
  section: { padding: SPACING.screen, gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 4 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '47%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  kpiEmoji: { fontSize: 28, marginBottom: 4 },
  kpiValue: { fontSize: 28, fontWeight: '900', marginBottom: 2 },
  kpiLabel: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  rowCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  rowLeft: { flex: 1, marginRight: 10 },
  rowTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  rowSub: { fontSize: 12, color: COLORS.muted, marginBottom: 2 },
  rowMeta: { fontSize: 11, color: COLORS.muted },
  rowAmount: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  rowPoints: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  rowSpend: { fontSize: 12, color: COLORS.muted },
  statusBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },
  verifyBtn: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, paddingVertical: 6, paddingHorizontal: 12 },
  verifyBtnText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  settingCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border, gap: 10 },
  settingTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  settingDesc: { fontSize: 13, color: COLORS.muted },
  settingHint: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic' },
  modeRow: { flexDirection: 'row', gap: 10 },
  modeBtn: { flex: 1, borderRadius: RADIUS.xl, padding: 12, alignItems: 'center' },
  modeTest: { backgroundColor: COLORS.accentLight, borderWidth: 1, borderColor: COLORS.accent },
  modeLive: { backgroundColor: COLORS.greenLight, borderWidth: 1, borderColor: COLORS.green },
  modeBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.dark },
  commRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  commLabel: { fontSize: 14, color: COLORS.textSecondary },
  commValue: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  warningCard: { backgroundColor: COLORS.accentLight, borderRadius: RADIUS.lg, padding: 12, borderWidth: 1, borderColor: COLORS.accent },
  warningText: { fontSize: 13, color: COLORS.accent, fontWeight: '600' },
  apiCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border, gap: 6 },
  apiHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  apiService: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  apiKeyName: { fontSize: 12, color: COLORS.muted, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  apiKeyValue: { fontSize: 13, color: COLORS.textSecondary, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  apiNotes: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic' },
  addApiBtn: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: 14, alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.primary, borderStyle: 'dashed' },
  addApiBtnText: { fontSize: 14, color: COLORS.primary, fontWeight: '700' },
  themeRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, gap: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  themeEmoji: { fontSize: 28 },
  themeLabel: { fontSize: 13, color: COLORS.muted, marginBottom: 2 },
  themeValue: { fontSize: 15, fontWeight: '700', color: COLORS.dark },
  editBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: COLORS.border },
  editBtnText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingValDisplay: { fontSize: 13, color: COLORS.primary, fontWeight: '600', maxWidth: 100, textAlign: 'right' },
  dangerZone: { backgroundColor: COLORS.errorLight, borderRadius: RADIUS.xl, padding: 16, borderWidth: 1, borderColor: COLORS.error, gap: 10 },
  dangerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.error },
  dangerBtn: { backgroundColor: COLORS.error, borderRadius: RADIUS.lg, padding: 12, alignItems: 'center' },
  dangerBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});