import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, Alert, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../lib/constants';

const EMERGENCY_CONTACTS = [
  { label: 'Police', number: '999', icon: '👮', color: COLORS.primary },
  { label: 'Ambulance', number: '112', icon: '🚑', color: COLORS.error },
  { label: 'Zuru Support', number: '+1-800-ZURU', icon: '🎯', color: COLORS.green },
  { label: 'Embassy', number: 'Locate', icon: '🏛️', color: COLORS.accent },
];

const QUICK_PHRASES = [
  { lang: 'Swahili', phrases: [{ en: 'Hello', local: 'Jambo' }, { en: 'Thank you', local: 'Asante' }, { en: 'How much?', local: 'Bei gani?' }, { en: 'Help!', local: 'Msaada!' }] },
  { lang: 'Arabic', phrases: [{ en: 'Hello', local: 'Marhaba' }, { en: 'Thank you', local: 'Shukran' }, { en: 'How much?', local: 'Bikam?' }, { en: 'Help!', local: 'Musaaada!' }] },
];

export default function InTripScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'today' | 'emergency' | 'phrases'>('today');

  const { data: activeBookings, isLoading } = useQuery({
    queryKey: ['active-bookings', user?.id],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', user!.id)
        .eq('status', 'confirmed')
        .gte('booking_date', today)
        .order('booking_date', { ascending: true })
        .limit(5);
      return data || [];
    },
    enabled: !!user,
  });

  const todayBookings = activeBookings?.filter(b => {
    const today = new Date().toISOString().split('T')[0];
    return b.booking_date === today || b.check_in_date === today;
  }) || [];

  const upcomingBookings = activeBookings?.filter(b => {
    const today = new Date().toISOString().split('T')[0];
    return (b.booking_date || b.check_in_date) > today;
  }) || [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>IN TRIP</Text>
          </View>
        </View>
        <Text style={styles.headerTitle}>Trip Companion 🌍</Text>
        <Text style={styles.headerSubtitle}>
          {user?.full_name ? `Welcome, ${user.full_name.split(' ')[0]}!` : 'Your Africa adventure awaits'}
        </Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['today', 'emergency', 'phrases'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'today' ? '📅 Today' : tab === 'emergency' ? '🚨 SOS' : '💬 Phrases'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* TODAY TAB */}
        {activeTab === 'today' && (
          <View style={styles.tabContent}>
            {isLoading ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
            ) : todayBookings.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Today's Schedule</Text>
                {todayBookings.map(booking => (
                  <View key={booking.id} style={styles.bookingCard}>
                    <View style={styles.bookingCardLeft}>
                      <Text style={styles.bookingTime}>{booking.start_time || 'All Day'}</Text>
                      <View style={styles.bookingTimeLine} />
                    </View>
                    <View style={styles.bookingCardRight}>
                      <Text style={styles.bookingTitle}>{booking.resource_title || 'Experience'}</Text>
                      <Text style={styles.bookingMeta}>
                        👥 {booking.group_size} people · 🎫 {booking.qr_code?.slice(0, 8)}
                      </Text>
                      <TouchableOpacity
                        style={styles.viewQrBtn}
                        onPress={() => router.push({ pathname: '/bookings', params: {} })}
                      >
                        <Text style={styles.viewQrBtnText}>View QR Ticket →</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyEmoji}>📅</Text>
                <Text style={styles.emptyTitle}>No bookings today</Text>
                <Text style={styles.emptySubtitle}>Your upcoming adventures will appear here</Text>
              </View>
            )}

            {upcomingBookings.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Coming Up</Text>
                {upcomingBookings.map(booking => (
                  <View key={booking.id} style={styles.upcomingCard}>
                    <View style={styles.upcomingDate}>
                      <Text style={styles.upcomingDateDay}>
                        {new Date(booking.booking_date || booking.check_in_date).getDate()}
                      </Text>
                      <Text style={styles.upcomingDateMon}>
                        {new Date(booking.booking_date || booking.check_in_date).toLocaleString('default', { month: 'short' })}
                      </Text>
                    </View>
                    <View style={styles.upcomingInfo}>
                      <Text style={styles.upcomingTitle}>{booking.resource_title || 'Experience'}</Text>
                      <Text style={styles.upcomingMeta}>👥 {booking.group_size} · ${booking.total_usd}</Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: COLORS.greenLight }]}>
                      <Text style={[styles.statusText, { color: COLORS.green }]}>Confirmed</Text>
                    </View>
                  </View>
                ))}
              </>
            )}

            {/* Tips */}
            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>🌟 Traveler Tips</Text>
              <Text style={styles.tipText}>• Always carry a copy of your booking QR code offline</Text>
              <Text style={styles.tipText}>• Keep emergency contacts saved locally</Text>
              <Text style={styles.tipText}>• Share your itinerary with someone back home</Text>
              <Text style={styles.tipText}>• Stay hydrated — Africa's sun is intense!</Text>
            </View>
          </View>
        )}

        {/* EMERGENCY TAB */}
        {activeTab === 'emergency' && (
          <View style={styles.tabContent}>
            <View style={styles.sosCard}>
              <Text style={styles.sosEmoji}>🚨</Text>
              <Text style={styles.sosTitle}>Emergency Contacts</Text>
              <Text style={styles.sosSubtitle}>Tap to call — these numbers work across most African countries</Text>
            </View>

            {EMERGENCY_CONTACTS.map((contact, i) => (
              <TouchableOpacity
                key={i}
                style={styles.contactCard}
                onPress={() => Alert.alert(contact.label, `Call ${contact.number}?`, [
                  { text: 'Cancel' },
                  { text: 'Call', onPress: () => {} },
                ])}
              >
                <View style={[styles.contactIcon, { backgroundColor: contact.color + '20' }]}>
                  <Text style={styles.contactIconText}>{contact.icon}</Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>{contact.label}</Text>
                  <Text style={[styles.contactNumber, { color: contact.color }]}>{contact.number}</Text>
                </View>
                <Text style={styles.contactArrow}>→</Text>
              </TouchableOpacity>
            ))}

            <View style={styles.zuruSupportCard}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.zuruSupportGrad}>
                <Text style={styles.zuruSupportIcon}>🎯</Text>
                <Text style={styles.zuruSupportTitle}>24/7 Zuru Support</Text>
                <Text style={styles.zuruSupportText}>Our team is always here for you. Available in English, Swahili, French & Arabic.</Text>
                <TouchableOpacity style={styles.zuruSupportBtn}>
                  <Text style={styles.zuruSupportBtnText}>Contact Support →</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          </View>
        )}

        {/* PHRASES TAB */}
        {activeTab === 'phrases' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Essential Phrases</Text>
            <Text style={styles.phrasesSubtitle}>Connect with locals using these handy phrases</Text>

            {QUICK_PHRASES.map((section, si) => (
              <View key={si} style={styles.phrasesSection}>
                <Text style={styles.phrasesSectionTitle}>{section.lang}</Text>
                {section.phrases.map((phrase, pi) => (
                  <View key={pi} style={styles.phraseCard}>
                    <View style={styles.phraseRow}>
                      <Text style={styles.phraseEn}>{phrase.en}</Text>
                      <Text style={styles.phraseLocal}>{phrase.local}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ))}

            <View style={styles.translatorCard}>
              <Text style={styles.translatorIcon}>🌐</Text>
              <Text style={styles.translatorTitle}>Need more translation?</Text>
              <Text style={styles.translatorText}>Open your phone's camera and point it at text for instant translation</Text>
            </View>
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingBottom: 24, paddingHorizontal: SPACING.screen },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  backText: { color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '600' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 5 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ADE80' },
  liveText: { color: '#fff', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginBottom: 4 },
  headerSubtitle: { fontSize: 15, color: 'rgba(255,255,255,0.8)' },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 13, color: COLORS.muted, fontWeight: '500' },
  tabTextActive: { color: COLORS.primary, fontWeight: '700' },
  body: { flex: 1 },
  tabContent: { padding: SPACING.screen },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 12 },
  bookingCard: { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 12, ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  bookingCardLeft: { alignItems: 'center', marginRight: 16, width: 50 },
  bookingTime: { fontSize: 13, fontWeight: '700', color: COLORS.primary, marginBottom: 8 },
  bookingTimeLine: { flex: 1, width: 2, backgroundColor: COLORS.primaryLight },
  bookingCardRight: { flex: 1 },
  bookingTitle: { fontSize: 16, fontWeight: '700', color: COLORS.dark, marginBottom: 6 },
  bookingMeta: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 10 },
  viewQrBtn: { alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 6 },
  viewQrBtnText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  upcomingCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  upcomingDate: { width: 48, height: 48, borderRadius: RADIUS.lg, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  upcomingDateDay: { fontSize: 18, fontWeight: '900', color: COLORS.primary },
  upcomingDateMon: { fontSize: 10, color: COLORS.primary, fontWeight: '600' },
  upcomingInfo: { flex: 1 },
  upcomingTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  upcomingMeta: { fontSize: 12, color: COLORS.textSecondary },
  statusPill: { borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: 48 },
  emptyEmoji: { fontSize: 60, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center' },
  tipCard: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: 16, marginTop: 8, borderWidth: 1, borderColor: COLORS.primary + '30' },
  tipTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primary, marginBottom: 10 },
  tipText: { fontSize: 13, color: COLORS.primaryDark, marginBottom: 4, lineHeight: 20 },
  sosCard: { backgroundColor: COLORS.errorLight, borderRadius: RADIUS.xl, padding: 20, alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: COLORS.error + '40' },
  sosEmoji: { fontSize: 40, marginBottom: 8 },
  sosTitle: { fontSize: 20, fontWeight: '900', color: COLORS.error, marginBottom: 6 },
  sosSubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },
  contactCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  contactIcon: { width: 48, height: 48, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  contactIconText: { fontSize: 24 },
  contactInfo: { flex: 1 },
  contactLabel: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  contactNumber: { fontSize: 18, fontWeight: '800' },
  contactArrow: { fontSize: 18, color: COLORS.muted },
  zuruSupportCard: { borderRadius: RADIUS.xxl, overflow: 'hidden', marginTop: 8, ...SHADOWS.card },
  zuruSupportGrad: { padding: 24, alignItems: 'center' },
  zuruSupportIcon: { fontSize: 48, marginBottom: 12 },
  zuruSupportTitle: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 8 },
  zuruSupportText: { fontSize: 14, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  zuruSupportBtn: { backgroundColor: '#fff', borderRadius: RADIUS.xl, paddingVertical: 14, paddingHorizontal: 28 },
  zuruSupportBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 15 },
  phrasesSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20 },
  phrasesSection: { marginBottom: 24 },
  phrasesSectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 10, paddingLeft: 4 },
  phraseCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  phraseRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  phraseEn: { fontSize: 14, color: COLORS.textSecondary },
  phraseLocal: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  translatorCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  translatorIcon: { fontSize: 40, marginBottom: 10 },
  translatorTitle: { fontSize: 16, fontWeight: '800', color: COLORS.dark, marginBottom: 6 },
  translatorText: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 18 },
});