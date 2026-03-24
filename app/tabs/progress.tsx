import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS, TRAVELER_LEVELS, POINTS_REDEMPTION } from '../../lib/constants';

export default function ProgressScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [tab, setTab] = useState<'overview' | 'badges' | 'echoes' | 'redeem'>('overview');

  const level = TRAVELER_LEVELS[user?.traveler_level as keyof typeof TRAVELER_LEVELS] || TRAVELER_LEVELS.first_footprint;
  const nextLevelKey = Object.keys(TRAVELER_LEVELS)[Object.keys(TRAVELER_LEVELS).indexOf(user?.traveler_level || 'first_footprint') + 1];
  const nextLevel = nextLevelKey ? TRAVELER_LEVELS[nextLevelKey as keyof typeof TRAVELER_LEVELS] : null;
  const progressPct = nextLevel
    ? Math.min(((user?.lifetime_spend || 0) - level.minSpend) / (nextLevel.minSpend - level.minSpend) * 100, 100)
    : 100;

  const { data: userBadges } = useQuery({
    queryKey: ['user-badges', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('user_badges')
        .select(`*, badges(*)`)
        .eq('user_id', user.id);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: allBadges } = useQuery({
    queryKey: ['all-badges'],
    queryFn: async () => {
      const { data } = await supabase.from('badges').select('*').order('rarity');
      return data || [];
    },
  });

  const { data: echoes } = useQuery({
    queryKey: ['echoes', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('echoes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user?.id,
  });

  const { data: bookings } = useQuery({
    queryKey: ['user-bookings-progress', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['confirmed', 'completed'])
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user?.id,
  });

  const earnedBadgeIds = new Set((userBadges || []).map((ub: any) => ub.badge_id));

  const handleRedeem = (redemption: any) => {
    if ((user?.zuru_points || 0) < redemption.points) {
      Alert.alert('Not enough points', `You need ${redemption.points} points. You have ${user?.zuru_points || 0}.`);
      return;
    }
    Alert.alert(
      'Redeem Points',
      `Redeem ${redemption.points} points for ${redemption.value}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Redeem', onPress: () => Alert.alert('Redeemed! 🎉', 'Your reward will be applied to your next booking.') },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[level.gradient[0], level.gradient[1], '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <Text style={styles.headerTitle}>My Journey ✨</Text>

        {/* Level card */}
        <View style={styles.levelCard}>
          <View style={styles.levelLeft}>
            <Text style={styles.levelEmoji}>{level.emoji}</Text>
            <View>
              <Text style={styles.levelLabel}>Your Level</Text>
              <Text style={styles.levelName}>{level.label}</Text>
            </View>
          </View>
          <View style={styles.levelRight}>
            <Text style={styles.pointsNum}>{(user?.zuru_points || 0).toLocaleString()}</Text>
            <Text style={styles.pointsLabel}>Zuru Points</Text>
          </View>
        </View>

        {/* Progress bar */}
        {nextLevel && (
          <View style={styles.progressSection}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressFrom}>${(user?.lifetime_spend || 0).toFixed(0)} spent</Text>
              <Text style={styles.progressTo}>Next: {nextLevel.label} at ${nextLevel.minSpend.toLocaleString()}</Text>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progressPct}%` as any }]} />
            </View>
            <Text style={styles.progressPct}>{progressPct.toFixed(0)}% to {nextLevel.label}</Text>
          </View>
        )}
        {!nextLevel && (
          <View style={styles.legendStatus}>
            <Text style={styles.legendText}>👑 You've reached the highest tier! Thank you for being a Zuru Legend.</Text>
          </View>
        )}
      </LinearGradient>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
        {(['overview', 'badges', 'echoes', 'redeem'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'overview' ? '📊 Overview' : t === 'badges' ? '🏅 Badges' : t === 'echoes' ? '💭 Echoes' : '🎁 Redeem'}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <View style={styles.tabContent}>
            {/* Stats grid */}
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statNum}>{bookings?.length || 0}</Text>
                <Text style={styles.statLabel}>Bookings</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNum}>{(user?.countries_visited || []).length}</Text>
                <Text style={styles.statLabel}>Countries</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNum}>{earnedBadgeIds.size}</Text>
                <Text style={styles.statLabel}>Badges</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNum}>${(user?.lifetime_spend || 0).toFixed(0)}</Text>
                <Text style={styles.statLabel}>Invested</Text>
              </View>
            </View>

            {/* Perks */}
            <View style={styles.perksCard}>
              <Text style={styles.perksTitle}>Your {level.label} Perks 🎁</Text>
              {level.perks.map((perk, i) => (
                <View key={i} style={styles.perkItem}>
                  <Text style={styles.perkCheck}>✓</Text>
                  <Text style={styles.perkText}>{perk}</Text>
                </View>
              ))}
            </View>

            {/* Recent bookings */}
            {bookings && bookings.length > 0 && (
              <View style={styles.recentSection}>
                <Text style={styles.sectionTitle}>Recent Trips</Text>
                {bookings.slice(0, 4).map((booking: any) => (
                  <View key={booking.id} style={styles.bookingItem}>
                    <View style={styles.bookingIcon}>
                      <Text style={{ fontSize: 24 }}>
                        {booking.resource_type === 'experience' ? '🧭' : booking.resource_type === 'accommodation' ? '🏨' : '🚗'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bookingTitle} numberOfLines={1}>{booking.resource_title || 'Experience'}</Text>
                      <Text style={styles.bookingDate}>{booking.booking_date || booking.check_in_date || booking.created_at?.split('T')[0]}</Text>
                    </View>
                    <View style={styles.bookingPoints}>
                      <Text style={styles.bookingPointsText}>+{booking.points_earned} pts</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {!bookings || bookings.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>🌍</Text>
                <Text style={styles.emptyTitle}>Your journey starts now</Text>
                <Text style={styles.emptySub}>Book your first experience to start earning points and badges</Text>
                <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/tabs/explore')}>
                  <Text style={styles.emptyBtnText}>Explore Experiences →</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* BADGES */}
        {tab === 'badges' && (
          <View style={styles.tabContent}>
            <Text style={styles.badgesCount}>{earnedBadgeIds.size} of {allBadges?.length || 12} badges earned</Text>
            <View style={styles.badgesGrid}>
              {(allBadges && allBadges.length > 0 ? allBadges : FALLBACK_BADGES).map((badge: any) => {
                const earned = earnedBadgeIds.has(badge.id);
                return (
                  <View key={badge.id} style={[styles.badgeCard, !earned && styles.badgeCardLocked]}>
                    <Text style={[styles.badgeIcon, !earned && styles.badgeLocked]}>
                      {earned ? '🏅' : '🔒'}
                    </Text>
                    <Text style={[styles.badgeName, !earned && styles.badgeNameLocked]} numberOfLines={2}>
                      {badge.name}
                    </Text>
                    <View style={[styles.rarityBadge, { backgroundColor: RARITY_COLORS[badge.rarity] }]}>
                      <Text style={styles.rarityText}>{badge.rarity}</Text>
                    </View>
                    {earned && badge.points_reward > 0 && (
                      <Text style={styles.badgeReward}>+{badge.points_reward} pts</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ECHOES */}
        {tab === 'echoes' && (
          <View style={styles.tabContent}>
            <Text style={styles.echoesInfo}>
              💭 Echoes are travel memories that resurface unexpectedly — a prompt, a photo, a moment you captured during a trip.
            </Text>
            {echoes && echoes.length > 0 ? (
              echoes.map((echo: any) => (
                <View key={echo.id} style={styles.echoCard}>
                  <View style={styles.echoHeader}>
                    <Text style={styles.echoDestination}>{echo.destination_name || 'A beautiful place'}</Text>
                    <Text style={styles.echoDate}>{echo.created_at?.split('T')[0]}</Text>
                  </View>
                  <Text style={styles.echoPrompt}>{echo.memory_prompt}</Text>
                  {echo.memory_response && (
                    <Text style={styles.echoResponse}>"{echo.memory_response}"</Text>
                  )}
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>💭</Text>
                <Text style={styles.emptyTitle}>No echoes yet</Text>
                <Text style={styles.emptySub}>Book an experience and Zuru will capture beautiful memory prompts during your trip</Text>
              </View>
            )}
          </View>
        )}

        {/* REDEEM */}
        {tab === 'redeem' && (
          <View style={styles.tabContent}>
            <View style={styles.pointsBalance}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.pointsBalanceGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.balanceLabel}>Your balance</Text>
                <Text style={styles.balanceNum}>{(user?.zuru_points || 0).toLocaleString()} points</Text>
                <Text style={styles.balanceHint}>1000 points = $10 value</Text>
              </LinearGradient>
            </View>

            {POINTS_REDEMPTION.map((r) => {
              const canRedeem = (user?.zuru_points || 0) >= r.points;
              return (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.redeemCard, !canRedeem && styles.redeemCardDisabled]}
                  onPress={() => handleRedeem(r)}
                >
                  <Text style={styles.redeemEmoji}>{r.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.redeemValue}>{r.value}</Text>
                    <Text style={styles.redeemPoints}>{r.points.toLocaleString()} points required</Text>
                  </View>
                  <View style={[styles.redeemBtn, !canRedeem && styles.redeemBtnDisabled]}>
                    <Text style={styles.redeemBtnText}>{canRedeem ? 'Redeem' : 'Locked'}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const RARITY_COLORS: Record<string, string> = {
  common: COLORS.muted,
  rare: COLORS.primary,
  epic: COLORS.legendary,
  legendary: COLORS.accent,
};

const FALLBACK_BADGES = [
  { id: 'b1', name: 'First Journey', rarity: 'common', points_reward: 100 },
  { id: 'b2', name: 'Cultural Explorer', rarity: 'rare', points_reward: 250 },
  { id: 'b3', name: 'Safari Seeker', rarity: 'rare', points_reward: 200 },
  { id: 'b4', name: 'Artisan Supporter', rarity: 'epic', points_reward: 500 },
  { id: 'b5', name: 'Continent Hopper', rarity: 'epic', points_reward: 750 },
  { id: 'b6', name: 'Zuru Legend', rarity: 'legendary', points_reward: 2000 },
  { id: 'b7', name: 'Early Bird', rarity: 'common', points_reward: 50 },
  { id: 'b8', name: 'Group Leader', rarity: 'rare', points_reward: 200 },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 20 },
  headerTitle: { fontSize: 26, fontWeight: '900', color: COLORS.dark, marginBottom: 16 },
  levelCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: RADIUS.xl, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', ...SHADOWS.card, marginBottom: 12 },
  levelLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  levelEmoji: { fontSize: 36 },
  levelLabel: { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  levelName: { fontSize: 18, fontWeight: '900', color: COLORS.dark },
  levelRight: { alignItems: 'flex-end' },
  pointsNum: { fontSize: 24, fontWeight: '900', color: COLORS.primary },
  pointsLabel: { fontSize: 12, color: COLORS.muted },
  progressSection: { backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: RADIUS.lg, padding: 14 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressFrom: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  progressTo: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  progressBar: { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },
  progressPct: { fontSize: 12, color: COLORS.muted, textAlign: 'right' },
  legendStatus: { backgroundColor: 'rgba(124,58,237,0.1)', borderRadius: RADIUS.lg, padding: 14, borderWidth: 1, borderColor: COLORS.legendary },
  legendText: { fontSize: 14, color: COLORS.legendary, fontWeight: '600', lineHeight: 20 },
  tabsScroll: { maxHeight: 52, paddingLeft: SPACING.screen, paddingVertical: 8 },
  tabBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: COLORS.surface, marginRight: 8 },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, color: COLORS.muted, fontWeight: '500' },
  tabTextActive: { color: '#fff', fontWeight: '700' },
  content: { flex: 1 },
  tabContent: { paddingHorizontal: SPACING.screen, paddingTop: 16 },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: 14, alignItems: 'center', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  statNum: { fontSize: 20, fontWeight: '900', color: COLORS.primary, marginBottom: 2 },
  statLabel: { fontSize: 11, color: COLORS.muted, textAlign: 'center' },
  perksCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 16, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  perksTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  perkItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
  perkCheck: { fontSize: 16, color: COLORS.green, fontWeight: '700', marginTop: 1 },
  perkText: { fontSize: 14, color: COLORS.textSecondary, flex: 1, lineHeight: 20 },
  recentSection: { marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  bookingItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: 12, marginBottom: 10, gap: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  bookingIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  bookingTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  bookingDate: { fontSize: 12, color: COLORS.muted },
  bookingPoints: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  bookingPointsText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: 48 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  emptySub: { fontSize: 14, color: COLORS.muted, textAlign: 'center', lineHeight: 20, paddingHorizontal: 20, marginBottom: 20 },
  emptyBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24 },
  emptyBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  badgesCount: { fontSize: 14, color: COLORS.muted, marginBottom: 16, fontWeight: '500' },
  badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badgeCard: { width: '30%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 12, alignItems: 'center', ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  badgeCardLocked: { opacity: 0.5 },
  badgeIcon: { fontSize: 36, marginBottom: 6 },
  badgeLocked: { opacity: 0.4 },
  badgeName: { fontSize: 12, fontWeight: '700', color: COLORS.dark, textAlign: 'center', marginBottom: 6 },
  badgeNameLocked: { color: COLORS.muted },
  rarityBadge: { borderRadius: RADIUS.pill, paddingHorizontal: 8, paddingVertical: 2, marginBottom: 4 },
  rarityText: { fontSize: 10, color: '#fff', fontWeight: '700', textTransform: 'capitalize' },
  badgeReward: { fontSize: 11, color: COLORS.accent, fontWeight: '700' },
  echoesInfo: { fontSize: 14, color: COLORS.textSecondary, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: 14, marginBottom: 16, lineHeight: 20 },
  echoCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 12, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  echoHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  echoDestination: { fontSize: 15, fontWeight: '800', color: COLORS.dark },
  echoDate: { fontSize: 12, color: COLORS.muted },
  echoPrompt: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 },
  echoResponse: { fontSize: 15, color: COLORS.dark, fontStyle: 'italic', lineHeight: 22 },
  pointsBalance: { borderRadius: RADIUS.xl, overflow: 'hidden', marginBottom: 16, ...SHADOWS.button },
  pointsBalanceGrad: { padding: 20, alignItems: 'center' },
  balanceLabel: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  balanceNum: { fontSize: 36, fontWeight: '900', color: '#fff', marginBottom: 4 },
  balanceHint: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  redeemCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 10, gap: 14, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border },
  redeemCardDisabled: { opacity: 0.6 },
  redeemEmoji: { fontSize: 32 },
  redeemValue: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  redeemPoints: { fontSize: 12, color: COLORS.muted },
  redeemBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, paddingHorizontal: 14, paddingVertical: 8 },
  redeemBtnDisabled: { backgroundColor: COLORS.surface },
  redeemBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
