import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  FlatList, Dimensions, Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../../lib/constants';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    emoji: '🌍',
    title: 'Africa is calling.',
    subtitle: 'Discover extraordinary destinations guided by people who call them home. Every experience, certified authentic.',
    bg: ['#E0F6FF', '#F8FAFC'] as [string, string],
  },
  {
    id: '2',
    emoji: '🔒',
    title: 'Book with confidence.',
    subtitle: 'Every experience, stay, and guide is verified by Zuru. Secure Stripe payments. Instant QR ticket confirmation.',
    bg: ['#FEF3C7', '#F8FAFC'] as [string, string],
  },
  {
    id: '3',
    emoji: '🛍️',
    title: 'Bring Africa home.',
    subtitle: 'Shop handmade crafts directly from artisans. Every purchase comes with the maker\'s story.',
    bg: ['#D1FAE5', '#F8FAFC'] as [string, string],
  },
];

const PREFERENCES = [
  { id: 'safari', label: 'Safari & Wildlife', emoji: '🦁' },
  { id: 'beach', label: 'Beach & Ocean', emoji: '🏖️' },
  { id: 'culture', label: 'Culture & History', emoji: '🏛️' },
  { id: 'adventure', label: 'Adventure Sports', emoji: '🧗' },
  { id: 'food', label: 'Food & Cuisine', emoji: '🍽️' },
  { id: 'wellness', label: 'Wellness & Yoga', emoji: '🧘' },
  { id: 'photography', label: 'Photography', emoji: '📸' },
  { id: 'art', label: 'Art & Music', emoji: '🎨' },
  { id: 'mountain', label: 'Mountains & Hiking', emoji: '🏔️' },
  { id: 'water', label: 'Water Sports', emoji: '🤿' },
  { id: 'wildlife', label: 'Bird Watching', emoji: '🦒' },
  { id: 'luxury', label: 'Luxury Experiences', emoji: '✨' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { updateUser } = useAuthStore();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const goToSlide = (index: number) => {
    flatListRef.current?.scrollToIndex({ index, animated: true });
    setCurrentSlide(index);
  };

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      goToSlide(currentSlide + 1);
    } else {
      setShowPrefs(true);
    }
  };

  const togglePref = (id: string) => {
    setSelectedPrefs((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleFinish = async () => {
    setLoading(true);
    await updateUser({
      onboarding_complete: true,
      travel_preferences: { categories: selectedPrefs },
    });
    router.replace('/tabs/');
  };

  if (showPrefs) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={StyleSheet.absoluteFillObject} />
        <View style={styles.prefsContainer}>
          <Text style={styles.prefsTitle}>What excites you? ✨</Text>
          <Text style={styles.prefsSubtitle}>We'll personalize your Zuru experience</Text>
          <Text style={styles.prefsHint}>Select all that apply</Text>

          <View style={styles.prefsGrid}>
            {PREFERENCES.map((pref) => {
              const selected = selectedPrefs.includes(pref.id);
              return (
                <TouchableOpacity
                  key={pref.id}
                  style={[styles.prefItem, selected && styles.prefItemSelected]}
                  onPress={() => togglePref(pref.id)}
                >
                  <Text style={styles.prefEmoji}>{pref.emoji}</Text>
                  <Text style={[styles.prefLabel, selected && styles.prefLabelSelected]}>
                    {pref.label}
                  </Text>
                  {selected && <Text style={styles.prefCheck}>✓</Text>}
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.finishBtn, loading && { opacity: 0.7 }]}
            onPress={handleFinish}
            disabled={loading}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.finishBtnGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.finishBtnText}>
                {loading ? 'Setting up...' : 'Start Exploring →'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleFinish} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ width }}>
            <LinearGradient
              colors={item.bg}
              style={StyleSheet.absoluteFillObject}
            />
            <View style={styles.slide}>
              <View style={styles.emojiContainer}>
                <Text style={styles.slideEmoji}>{item.emoji}</Text>
              </View>
              <Text style={styles.slideTitle}>{item.title}</Text>
              <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
            </View>
          </View>
        )}
      />

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i === currentSlide && styles.dotActive]}
          />
        ))}
      </View>

      {/* Navigation */}
      <View style={styles.nav}>
        {currentSlide > 0 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => goToSlide(currentSlide - 1)}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.nextBtn, { marginLeft: 'auto' }]} onPress={handleNext}>
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.nextBtnGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.nextBtnText}>
              {currentSlide === SLIDES.length - 1 ? 'Get Started →' : 'Next →'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.alreadyBtn} onPress={() => router.replace('/auth/login')}>
        <Text style={styles.alreadyText}>Already a member? Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingTop: 100,
  },
  emojiContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    ...SHADOWS.card,
  },
  slideEmoji: { fontSize: 60 },
  slideTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.dark,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  slideSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.border },
  dotActive: { width: 24, backgroundColor: COLORS.primary },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.screen,
    marginBottom: 16,
  },
  backBtn: { paddingVertical: 12, paddingHorizontal: 20 },
  backBtnText: { fontSize: 16, color: COLORS.muted, fontWeight: '600' },
  nextBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  nextBtnGradient: { paddingVertical: 14, paddingHorizontal: 28, alignItems: 'center' },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  alreadyBtn: { alignItems: 'center', paddingBottom: 40 },
  alreadyText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  prefsContainer: { flex: 1, paddingHorizontal: SPACING.screen, paddingTop: 80 },
  prefsTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.dark,
    marginBottom: 8,
  },
  prefsSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  prefsHint: { fontSize: 13, color: COLORS.muted, marginBottom: 24 },
  prefsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 32 },
  prefItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    gap: 6,
  },
  prefItemSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  prefEmoji: { fontSize: 18 },
  prefLabel: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  prefLabelSelected: { color: COLORS.primary, fontWeight: '700' },
  prefCheck: { fontSize: 14, color: COLORS.primary, fontWeight: '700' },
  finishBtn: { borderRadius: RADIUS.xl, overflow: 'hidden', marginBottom: 12, ...SHADOWS.button },
  finishBtnGradient: { paddingVertical: 16, alignItems: 'center' },
  finishBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  skipBtn: { alignItems: 'center', padding: 12 },
  skipText: { color: COLORS.muted, fontSize: 14 },
});
