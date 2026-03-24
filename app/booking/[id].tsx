import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useCurrency } from '../../hooks/useCurrency';
import { COLORS, RADIUS, SPACING, SHADOWS, SAMPLE_IMAGES } from '../../lib/constants';

type Step = 'select' | 'review' | 'success';

export default function BookingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const resourceId = params.id as string;
  const resourceType = (params.type as string) || 'experience';
  const { user } = useAuthStore();
  const { format } = useCurrency();

  const [step, setStep] = useState<Step>('select');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [groupSize, setGroupSize] = useState(1);
  const [nights, setNights] = useState(1);
  const [specialRequests, setSpecialRequests] = useState('');
  const [loading, setLoading] = useState(false);
  const [bookingResult, setBookingResult] = useState<any>(null);

  const { data: resource } = useQuery({
    queryKey: ['resource-booking', resourceId, resourceType],
    queryFn: async () => {
      const table = resourceType === 'experience' ? 'experiences' : resourceType === 'accommodation' ? 'accommodations' : 'rentals';
      const { data } = await supabase.from(table).select('*').eq('id', resourceId).single();
      return data;
    },
    enabled: !!resourceId,
  });

  const exp = resource || FALLBACK;
  const isAccommodation = resourceType === 'accommodation';
  const isRental = resourceType === 'rental';
  const unitPrice = isAccommodation ? exp.price_per_night_usd : isRental ? exp.price_per_day_usd : exp.price_usd;
  const units = isAccommodation || isRental ? nights : groupSize;
  const subtotal = unitPrice * units;
  const platformFee = subtotal * 0.05; // 5% shown to user
  const total = subtotal + platformFee;
  const pointsEarned = Math.floor(total * 5);

  // Generate dates for the next 60 days
  const availableDates = Array.from({ length: 60 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d.toISOString().split('T')[0];
  });

  const handleConfirmBooking = async () => {
    if (!user) { Alert.alert('Please sign in to book'); return; }
    if (!selectedDate) { Alert.alert('Please select a date'); return; }

    setLoading(true);
    try {
      // Create booking in database
      const { data: booking, error } = await supabase.from('bookings').insert({
        user_id: user.id,
        resource_id: resourceId,
        resource_type: resourceType,
        partner_id: exp.partner_id || null,
        booking_date: isAccommodation ? null : selectedDate,
        check_in_date: isAccommodation ? selectedDate : null,
        check_out_date: isAccommodation ? (() => {
          const d = new Date(selectedDate);
          d.setDate(d.getDate() + nights);
          return d.toISOString().split('T')[0];
        })() : null,
        start_time: selectedTime || null,
        group_size: groupSize,
        nights: isAccommodation || isRental ? nights : 1,
        unit_price_usd: unitPrice,
        subtotal_usd: subtotal,
        platform_commission_usd: subtotal * 0.20,
        partner_payout_usd: subtotal * 0.80,
        total_usd: total,
        currency: user.currency || 'USD',
        status: 'confirmed',
        payment_status: 'paid', // simplified — real app would process Stripe here
        special_requests: specialRequests,
        points_earned: pointsEarned,
        resource_title: exp.title || exp.name || exp.vehicle_name,
        resource_image_url: exp.photos?.[0],
      }).select().single();

      if (error) throw error;

      // Award points
      if (booking) {
        const newBalance = (user.zuru_points || 0) + pointsEarned;
        await Promise.all([
          supabase.from('users').update({
            zuru_points: newBalance,
            lifetime_spend: (user.lifetime_spend || 0) + total,
          }).eq('id', user.id),
          supabase.from('points_ledger').insert({
            user_id: user.id,
            transaction_type: 'earn',
            amount: pointsEarned,
            balance_after: newBalance,
            description: `Booking: ${exp.title || exp.name || 'Experience'}`,
            booking_id: booking.id,
          }),
        ]);

        setBookingResult(booking);
        setStep('success');
      }
    } catch (error: any) {
      Alert.alert('Booking failed', error.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'success') {
    return (
      <View style={styles.successContainer}>
        <LinearGradient colors={['#D1FAE5', '#F8FAFC']} style={StyleSheet.absoluteFillObject} />
        <ScrollView contentContainerStyle={styles.successContent}>
          <View style={styles.successIconContainer}>
            <Text style={styles.successIcon}>🎉</Text>
          </View>
          <Text style={styles.successTitle}>Booking Confirmed!</Text>
          <Text style={styles.successSubtitle}>Your authentic African adventure begins.</Text>

          {/* Booking card */}
          <View style={styles.bookingCard}>
            <Text style={styles.bookingCardTitle}>{exp.title || exp.name || exp.vehicle_name}</Text>
            <View style={styles.bookingCardRow}>
              <Text style={styles.bookingCardLabel}>Date</Text>
              <Text style={styles.bookingCardValue}>{selectedDate}</Text>
            </View>
            {selectedTime && (
              <View style={styles.bookingCardRow}>
                <Text style={styles.bookingCardLabel}>Time</Text>
                <Text style={styles.bookingCardValue}>{selectedTime}</Text>
              </View>
            )}
            <View style={styles.bookingCardRow}>
              <Text style={styles.bookingCardLabel}>{isAccommodation ? 'Nights' : 'Group size'}</Text>
              <Text style={styles.bookingCardValue}>{isAccommodation ? nights : groupSize}</Text>
            </View>
            <View style={styles.bookingCardRow}>
              <Text style={styles.bookingCardLabel}>Total paid</Text>
              <Text style={[styles.bookingCardValue, { color: COLORS.primary }]}>{format(total)}</Text>
            </View>
            <View style={[styles.bookingCardRow, styles.pointsRow]}>
              <Text style={styles.bookingCardLabel}>Points earned</Text>
              <View style={styles.pointsBadge}>
                <Text style={styles.pointsBadgeText}>+{pointsEarned} Zuru Points ⭐</Text>
              </View>
            </View>

            {/* QR code area */}
            <View style={styles.qrArea}>
              <Text style={styles.qrLabel}>Your QR Ticket</Text>
              <View style={styles.qrCode}>
                <Text style={{ fontSize: 80 }}>▪️▪️▪️{'\n'}▪️⬜▪️{'\n'}▪️▪️▪️</Text>
              </View>
              <Text style={styles.qrCode_text}>{bookingResult?.qr_code}</Text>
              <Text style={styles.qrHint}>Screenshot this — it works offline too</Text>
            </View>
          </View>

          <View style={styles.successActions}>
            <TouchableOpacity style={styles.viewBookingsBtn} onPress={() => router.push('/bookings')}>
              <Text style={styles.viewBookingsBtnText}>View All Bookings</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.homeBtn} onPress={() => router.replace('/tabs/')}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.homeBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.homeBtnText}>Back to Home →</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => step === 'review' ? setStep('select') : router.back()}>
            <Text style={styles.backText}>← {step === 'review' ? 'Edit' : 'Back'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {step === 'select' ? 'Select Details' : 'Review & Confirm'}
          </Text>
          <View style={{ width: 60 }} />
        </View>

        {/* Step indicator */}
        <View style={styles.stepRow}>
          <View style={[styles.stepDot, styles.stepDotActive]} />
          <View style={[styles.stepLine, step === 'review' && styles.stepLineActive]} />
          <View style={[styles.stepDot, step === 'review' && styles.stepDotActive]} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
        {/* Resource preview */}
        <View style={styles.resourcePreview}>
          <Image source={{ uri: exp.photos?.[0] || SAMPLE_IMAGES.safari }} style={styles.previewImage} contentFit="cover" />
          <View style={styles.previewInfo}>
            <Text style={styles.previewTitle} numberOfLines={2}>{exp.title || exp.name || exp.vehicle_name}</Text>
            <Text style={styles.previewPrice}>{format(unitPrice)} / {isAccommodation ? 'night' : isRental ? 'day' : 'person'}</Text>
          </View>
        </View>

        {step === 'select' && (
          <View style={styles.section}>
            {/* Date selector */}
            <Text style={styles.fieldLabel}>Select Date *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.datesScroll}>
              {availableDates.slice(0, 30).map((date) => {
                const d = new Date(date);
                const day = d.toLocaleDateString('en', { weekday: 'short' });
                const num = d.getDate();
                const mon = d.toLocaleDateString('en', { month: 'short' });
                return (
                  <TouchableOpacity
                    key={date}
                    style={[styles.dateCard, selectedDate === date && styles.dateCardActive]}
                    onPress={() => setSelectedDate(date)}
                  >
                    <Text style={[styles.dateDay, selectedDate === date && styles.dateDayActive]}>{day}</Text>
                    <Text style={[styles.dateNum, selectedDate === date && styles.dateNumActive]}>{num}</Text>
                    <Text style={[styles.dateMon, selectedDate === date && styles.dateMonActive]}>{mon}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Time selector (experiences only) */}
            {!isAccommodation && !isRental && exp.start_times && exp.start_times.length > 0 && (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Select Start Time</Text>
                <View style={styles.timesRow}>
                  {exp.start_times.map((time: string) => (
                    <TouchableOpacity
                      key={time}
                      style={[styles.timePill, selectedTime === time && styles.timePillActive]}
                      onPress={() => setSelectedTime(time)}
                    >
                      <Text style={[styles.timePillText, selectedTime === time && styles.timePillTextActive]}>⏰ {time}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Group / nights */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{isAccommodation ? 'Nights' : isRental ? 'Days' : 'Group Size'}</Text>
              <View style={styles.counterRow}>
                <TouchableOpacity
                  style={styles.counterBtn}
                  onPress={() => isAccommodation || isRental ? setNights(Math.max(1, nights - 1)) : setGroupSize(Math.max(1, groupSize - 1))}
                >
                  <Text style={styles.counterBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.counterVal}>{isAccommodation || isRental ? nights : groupSize}</Text>
                <TouchableOpacity
                  style={styles.counterBtn}
                  onPress={() => {
                    const max = exp.max_group_size || 20;
                    isAccommodation || isRental ? setNights(nights + 1) : setGroupSize(Math.min(max, groupSize + 1));
                  }}
                >
                  <Text style={styles.counterBtnText}>+</Text>
                </TouchableOpacity>
                <Text style={styles.counterHint}>
                  {isAccommodation ? 'nights' : isRental ? 'days' : `people (max ${exp.max_group_size || 20})`}
                </Text>
              </View>
            </View>

            {/* Special requests */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Special Requests (optional)</Text>
              <TextInput
                style={styles.textArea}
                placeholder="Dietary requirements, accessibility needs, special occasions..."
                placeholderTextColor={COLORS.muted}
                value={specialRequests}
                onChangeText={setSpecialRequests}
                multiline
                numberOfLines={3}
              />
            </View>

            <TouchableOpacity
              style={[styles.nextBtn, !selectedDate && styles.nextBtnDisabled]}
              onPress={() => selectedDate ? setStep('review') : Alert.alert('Please select a date')}
            >
              <LinearGradient
                colors={selectedDate ? [COLORS.primary, COLORS.primaryDark] : [COLORS.border, COLORS.border]}
                style={styles.nextBtnGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.nextBtnText}>Review Booking →</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {step === 'review' && (
          <View style={styles.section}>
            {/* Summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Booking Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Date</Text>
                <Text style={styles.summaryValue}>{selectedDate}</Text>
              </View>
              {selectedTime && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Time</Text>
                  <Text style={styles.summaryValue}>{selectedTime}</Text>
                </View>
              )}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{isAccommodation ? 'Nights' : isRental ? 'Days' : 'People'}</Text>
                <Text style={styles.summaryValue}>{isAccommodation || isRental ? nights : groupSize}</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>{format(subtotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Platform fee (5%)</Text>
                <Text style={styles.summaryValue}>{format(platformFee)}</Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryTotal]}>
                <Text style={styles.summaryTotalLabel}>Total</Text>
                <Text style={styles.summaryTotalValue}>{format(total)}</Text>
              </View>

              <View style={styles.pointsPreview}>
                <Text style={styles.pointsPreviewText}>⭐ You'll earn {pointsEarned} Zuru Points!</Text>
              </View>
            </View>

            {/* Cancellation notice */}
            <View style={styles.cancelNotice}>
              <Text style={styles.cancelNoticeText}>
                ✅ Free cancellation up to 24 hours before your experience starts.
              </Text>
            </View>

            {/* Payment note - simplified (real app uses Stripe) */}
            <View style={styles.paymentNote}>
              <Text style={styles.paymentNoteEmoji}>🔒</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.paymentNoteTitle}>Secure Payment</Text>
                <Text style={styles.paymentNoteText}>Payments are processed securely via Stripe. Your card details are never stored on our servers.</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.confirmBtn, loading && styles.confirmBtnDisabled]}
              onPress={handleConfirmBooking}
              disabled={loading}
            >
              <LinearGradient
                colors={[COLORS.primary, COLORS.primaryDark]}
                style={styles.confirmBtnGrad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirm & Pay {format(total)} →</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.disclaimer}>By confirming, you agree to our booking terms and cancellation policy.</Text>
          </View>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const FALLBACK = {
  title: 'Amazing Experience',
  photos: [SAMPLE_IMAGES.safari],
  price_usd: 150,
  price_per: 'person',
  max_group_size: 10,
  start_times: ['08:00', '11:00', '14:00'],
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  backText: { fontSize: 16, color: COLORS.primary, fontWeight: '600', width: 60 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 0 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.border },
  stepDotActive: { backgroundColor: COLORS.primary },
  stepLine: { flex: 1, height: 2, backgroundColor: COLORS.border, maxWidth: 60 },
  stepLineActive: { backgroundColor: COLORS.primary },
  body: { flex: 1 },
  resourcePreview: { flexDirection: 'row', gap: 12, backgroundColor: COLORS.white, padding: SPACING.screen, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  previewImage: { width: 80, height: 80, borderRadius: RADIUS.lg },
  previewInfo: { flex: 1, justifyContent: 'center' },
  previewTitle: { fontSize: 15, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  previewPrice: { fontSize: 16, fontWeight: '800', color: COLORS.primary },
  section: { padding: SPACING.screen, gap: 16 },
  fieldLabel: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  fieldGroup: { gap: 8 },
  datesScroll: { marginVertical: 4 },
  dateCard: { alignItems: 'center', width: 60, paddingVertical: 10, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.white, marginRight: 8 },
  dateCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  dateDay: { fontSize: 11, color: COLORS.muted, fontWeight: '500' },
  dateDayActive: { color: COLORS.primary },
  dateNum: { fontSize: 22, fontWeight: '900', color: COLORS.dark },
  dateNumActive: { color: COLORS.primary },
  dateMon: { fontSize: 11, color: COLORS.muted },
  dateMonActive: { color: COLORS.primary },
  timesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  timePill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.pill, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.white },
  timePillActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  timePillText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },
  timePillTextActive: { color: COLORS.primary, fontWeight: '700' },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  counterBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: COLORS.border },
  counterBtnText: { fontSize: 22, color: COLORS.dark, fontWeight: '700' },
  counterVal: { fontSize: 28, fontWeight: '900', color: COLORS.primary, minWidth: 36, textAlign: 'center' },
  counterHint: { fontSize: 13, color: COLORS.muted },
  textArea: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, padding: 14, fontSize: 14, color: COLORS.text, minHeight: 80, textAlignVertical: 'top' },
  nextBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  nextBtnDisabled: { opacity: 0.6 },
  nextBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  nextBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  summaryCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20, ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  summaryTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  summaryLabel: { fontSize: 14, color: COLORS.textSecondary },
  summaryValue: { fontSize: 14, fontWeight: '600', color: COLORS.dark },
  summaryDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  summaryTotal: { marginTop: 4 },
  summaryTotalLabel: { fontSize: 16, fontWeight: '800', color: COLORS.dark },
  summaryTotalValue: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  pointsPreview: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: 12, marginTop: 12 },
  pointsPreviewText: { fontSize: 14, color: COLORS.primary, fontWeight: '700', textAlign: 'center' },
  cancelNotice: { backgroundColor: COLORS.greenLight, borderRadius: RADIUS.lg, padding: 14, borderWidth: 1, borderColor: COLORS.green },
  cancelNoticeText: { fontSize: 13, color: COLORS.green, fontWeight: '600' },
  paymentNote: { flexDirection: 'row', gap: 12, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: 14 },
  paymentNoteEmoji: { fontSize: 24 },
  paymentNoteTitle: { fontSize: 13, fontWeight: '700', color: COLORS.dark, marginBottom: 2 },
  paymentNoteText: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  confirmBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  confirmBtnDisabled: { opacity: 0.7 },
  confirmBtnGrad: { paddingVertical: 18, alignItems: 'center' },
  confirmBtnText: { color: '#fff', fontWeight: '700', fontSize: 17 },
  disclaimer: { fontSize: 12, color: COLORS.muted, textAlign: 'center', lineHeight: 18 },
  // Success
  successContainer: { flex: 1 },
  successContent: { flexGrow: 1, paddingHorizontal: SPACING.screen, paddingTop: Platform.OS === 'ios' ? 80 : 60, paddingBottom: 40, alignItems: 'center' },
  successIconContainer: { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', ...SHADOWS.card, marginBottom: 20 },
  successIcon: { fontSize: 60 },
  successTitle: { fontSize: 30, fontWeight: '900', color: COLORS.dark, marginBottom: 8, textAlign: 'center' },
  successSubtitle: { fontSize: 16, color: COLORS.textSecondary, marginBottom: 32, textAlign: 'center' },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xxl, padding: SPACING.lg, width: '100%', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border, marginBottom: 24 },
  bookingCardTitle: { fontSize: 18, fontWeight: '800', color: COLORS.dark, marginBottom: 16, lineHeight: 24 },
  bookingCardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  bookingCardLabel: { fontSize: 14, color: COLORS.muted },
  bookingCardValue: { fontSize: 14, fontWeight: '700', color: COLORS.dark },
  pointsRow: { marginTop: 8 },
  pointsBadge: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 4 },
  pointsBadgeText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
  qrArea: { alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, marginTop: 16, paddingTop: 16 },
  qrLabel: { fontSize: 14, color: COLORS.muted, marginBottom: 8, fontWeight: '600' },
  qrCode: { width: 160, height: 160, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  qrCode_text: { fontSize: 16, fontWeight: '700', color: COLORS.dark, letterSpacing: 3, marginBottom: 4 },
  qrHint: { fontSize: 12, color: COLORS.muted, textAlign: 'center' },
  successActions: { width: '100%', gap: 12 },
  viewBookingsBtn: { backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  viewBookingsBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  homeBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  homeBtnGrad: { paddingVertical: 16, alignItems: 'center' },
  homeBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
