import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../lib/constants';

const NOTIFICATION_ICONS: Record<string, string> = {
  booking_confirmed: '✅',
  booking_cancelled: '❌',
  booking_reminder: '⏰',
  points_earned: '⭐',
  level_up: '🏆',
  order_shipped: '📦',
  order_delivered: '🎁',
  new_experience: '🌟',
  promotion: '🎉',
  review_request: '⭐',
  payment_received: '💰',
  system: '🔔',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!user,
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user!.id)
        .eq('is_read', false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const displayed = filter === 'unread'
    ? (notifications || []).filter(n => !n.is_read)
    : (notifications || []);

  const unreadCount = (notifications || []).filter(n => !n.is_read).length;

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    return date.toLocaleDateString('en', { month: 'short', day: 'numeric' });
  };

  const groupByDate = (items: any[]) => {
    const groups: Record<string, any[]> = {};
    items.forEach(item => {
      const date = new Date(item.created_at);
      const now = new Date();
      const diff = now.getTime() - date.getTime();
      const days = Math.floor(diff / 86400000);
      const key = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date.toLocaleDateString('en', { month: 'long', day: 'numeric' });
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  };

  const grouped = groupByDate(displayed);

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={() => markAllRead.mutate()} style={styles.markAllBtn}>
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
      </LinearGradient>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterTabText, filter === 'all' && styles.filterTabTextActive]}>
            All ({notifications?.length || 0})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'unread' && styles.filterTabActive]}
          onPress={() => setFilter('unread')}
        >
          <Text style={[styles.filterTabText, filter === 'unread' && styles.filterTabTextActive]}>
            Unread ({unreadCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      {isLoading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 60 }} />
      ) : displayed.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🔔</Text>
          <Text style={styles.emptyTitle}>
            {filter === 'unread' ? 'All caught up!' : 'No notifications yet'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {filter === 'unread'
              ? 'You have no unread notifications'
              : "We'll notify you about bookings, offers & more"}
          </Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
          {Object.entries(grouped).map(([dateLabel, items]) => (
            <View key={dateLabel}>
              <Text style={styles.dateLabel}>{dateLabel}</Text>
              {items.map((notif: any) => (
                <TouchableOpacity
                  key={notif.id}
                  style={[styles.notifCard, !notif.is_read && styles.notifCardUnread]}
                  onPress={() => {
                    if (!notif.is_read) markRead.mutate(notif.id);
                    // Could navigate based on notif.data.route here
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.notifIconBox, !notif.is_read && styles.notifIconBoxUnread]}>
                    <Text style={styles.notifIcon}>
                      {NOTIFICATION_ICONS[notif.type] || '🔔'}
                    </Text>
                  </View>
                  <View style={styles.notifContent}>
                    <View style={styles.notifTitleRow}>
                      <Text style={[styles.notifTitle, !notif.is_read && styles.notifTitleUnread]} numberOfLines={1}>
                        {notif.title}
                      </Text>
                      <Text style={styles.notifTime}>{formatTime(notif.created_at)}</Text>
                    </View>
                    <Text style={styles.notifBody} numberOfLines={2}>{notif.body}</Text>
                  </View>
                  {!notif.is_read && <View style={styles.unreadDot} />}
                </TouchableOpacity>
              ))}
            </View>
          ))}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingBottom: 24, paddingHorizontal: SPACING.screen },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  backText: { color: 'rgba(255,255,255,0.85)', fontSize: 16, fontWeight: '600' },
  markAllBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 6 },
  markAllText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff' },
  unreadBadge: { backgroundColor: COLORS.accent, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  unreadBadgeText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  filterRow: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  filterTab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  filterTabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  filterTabText: { fontSize: 14, color: COLORS.muted, fontWeight: '500' },
  filterTabTextActive: { color: COLORS.primary, fontWeight: '700' },
  list: { flex: 1 },
  dateLabel: { fontSize: 12, fontWeight: '700', color: COLORS.muted, letterSpacing: 0.5, paddingHorizontal: SPACING.screen, paddingVertical: 10, backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  notifCard: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: SPACING.screen, paddingVertical: 14, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  notifCardUnread: { backgroundColor: COLORS.primaryLight + '60' },
  notifIconBox: { width: 44, height: 44, borderRadius: RADIUS.lg, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', marginRight: 14, marginTop: 2 },
  notifIconBoxUnread: { backgroundColor: COLORS.primaryLight },
  notifIcon: { fontSize: 22 },
  notifContent: { flex: 1 },
  notifTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  notifTitle: { fontSize: 14, fontWeight: '600', color: COLORS.dark, flex: 1, marginRight: 8 },
  notifTitleUnread: { fontWeight: '800' },
  notifTime: { fontSize: 11, color: COLORS.muted, flexShrink: 0 },
  notifBody: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, marginTop: 6, marginLeft: 8 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', paddingHorizontal: 40, lineHeight: 20 },
});