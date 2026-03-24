import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Platform, StatusBar, Alert, Switch,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { COLORS, RADIUS, SPACING, SHADOWS, TRAVELER_LEVELS, CURRENCIES, LANGUAGES } from '../../lib/constants';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, updateUser, signOut } = useAuthStore();
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  const level = TRAVELER_LEVELS[user?.traveler_level as keyof typeof TRAVELER_LEVELS] || TRAVELER_LEVELS.first_footprint;
  const currency = CURRENCIES.find(c => c.code === (user?.currency || 'USD'));
  const language = LANGUAGES.find(l => l.code === (user?.language || 'en'));

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const handleSelectCurrency = async (code: string) => {
    await updateUser({ currency: code });
    setShowCurrencyPicker(false);
  };

  const handleSelectLanguage = async (code: string) => {
    await updateUser({ language: code });
    setShowLanguagePicker(false);
  };

  const menuItems = [
    { section: 'My Activity', items: [
      { emoji: '📋', label: 'My Bookings', onPress: () => router.push('/bookings') },
      { emoji: '📦', label: 'My Orders', onPress: () => router.push('/orders') },
      { emoji: '❤️', label: 'Wishlist', onPress: () => router.push('/wishlist') },
      { emoji: '⭐', label: 'My Reviews', onPress: () => {} },
    ]},
    { section: 'Preferences', items: [
      { emoji: '💱', label: 'Currency', value: `${currency?.flag} ${currency?.code}`, onPress: () => setShowCurrencyPicker(true) },
      { emoji: '🌐', label: 'Language', value: `${language?.flag} ${language?.name}`, onPress: () => setShowLanguagePicker(true) },
      { emoji: '🔔', label: 'Notifications', value: '', isSwitch: true, switchKey: 'push', switchVal: user?.notification_settings?.push ?? true },
    ]},
    { section: 'Rewards & Sharing', items: [
      { emoji: '🎁', label: 'Refer a Friend', value: `Code: ${user?.referral_code || '—'}`, onPress: () => Alert.alert('Your Code', `Share this code with friends: ${user?.referral_code}\n\nEarn 500 points for every friend who books!`) },
      { emoji: '🌿', label: 'Conservation Fund', onPress: () => {} },
      { emoji: '🤝', label: 'Become a Partner', onPress: () => {} },
    ]},
    { section: 'Account', items: [
      { emoji: '✏️', label: 'Edit Profile', onPress: () => router.push('/edit-profile') },
      { emoji: '🔒', label: 'Change Password', onPress: () => router.push('/auth/forgot-password') },
      { emoji: '📞', label: 'Contact Support', onPress: () => {} },
      { emoji: '📜', label: 'Terms & Privacy', onPress: () => {} },
    ]},
  ];

  if (showCurrencyPicker) {
    return (
      <View style={styles.pickerModal}>
        <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={StyleSheet.absoluteFillObject} />
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Select Currency</Text>
          <TouchableOpacity onPress={() => setShowCurrencyPicker(false)}>
            <Text style={styles.pickerClose}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView>
          {CURRENCIES.map((c) => (
            <TouchableOpacity
              key={c.code}
              style={[styles.pickerItem, user?.currency === c.code && styles.pickerItemActive]}
              onPress={() => handleSelectCurrency(c.code)}
            >
              <Text style={styles.pickerFlag}>{c.flag}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerItemLabel}>{c.name}</Text>
                <Text style={styles.pickerItemSub}>{c.symbol} · {c.code}</Text>
              </View>
              {user?.currency === c.code && <Text style={styles.pickerCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  if (showLanguagePicker) {
    return (
      <View style={styles.pickerModal}>
        <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={StyleSheet.absoluteFillObject} />
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>Select Language</Text>
          <TouchableOpacity onPress={() => setShowLanguagePicker(false)}>
            <Text style={styles.pickerClose}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={[styles.pickerItem, user?.language === l.code && styles.pickerItemActive]}
              onPress={() => handleSelectLanguage(l.code)}
            >
              <Text style={styles.pickerFlag}>{l.flag}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerItemLabel}>{l.name}</Text>
                <Text style={styles.pickerItemSub}>{l.nativeName}</Text>
              </View>
              {user?.language === l.code && <Text style={styles.pickerCheck}>✓</Text>}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient colors={[level.gradient[0], level.gradient[1], '#F8FAFC']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight || 24 }} />
        <View style={styles.profileRow}>
          <View style={styles.avatarContainer}>
            <Image
              source={{ uri: user?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.full_name || 'U')}&background=00ADEE&color=fff&size=200` }}
              style={styles.avatar}
              contentFit="cover"
            />
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>{level.emoji}</Text>
            </View>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.full_name || 'Explorer'}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.levelTag}>
              <Text style={styles.levelTagText}>{level.label}</Text>
            </View>
          </View>
        </View>

        {/* Quick stats */}
        <View style={styles.quickStats}>
          <View style={styles.qStat}>
            <Text style={styles.qStatNum}>{(user?.zuru_points || 0).toLocaleString()}</Text>
            <Text style={styles.qStatLabel}>Points</Text>
          </View>
          <View style={styles.qStatDivider} />
          <View style={styles.qStat}>
            <Text style={styles.qStatNum}>${(user?.lifetime_spend || 0).toFixed(0)}</Text>
            <Text style={styles.qStatLabel}>Invested</Text>
          </View>
          <View style={styles.qStatDivider} />
          <View style={styles.qStat}>
            <Text style={styles.qStatNum}>{(user?.countries_visited || []).length}</Text>
            <Text style={styles.qStatLabel}>Countries</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Menu sections */}
      <View style={styles.menuContainer}>
        {menuItems.map((section) => (
          <View key={section.section} style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>{section.section}</Text>
            <View style={styles.menuCard}>
              {section.items.map((item: any, idx) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.menuItem, idx < section.items.length - 1 && styles.menuItemBorder]}
                  onPress={item.isSwitch ? undefined : item.onPress}
                >
                  <Text style={styles.menuEmoji}>{item.emoji}</Text>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  <View style={styles.menuRight}>
                    {item.value && <Text style={styles.menuValue}>{item.value}</Text>}
                    {item.isSwitch ? (
                      <Switch
                        value={item.switchVal}
                        onValueChange={(val) => updateUser({ notification_settings: { ...user?.notification_settings, [item.switchKey]: val } })}
                        trackColor={{ false: COLORS.border, true: COLORS.primary }}
                        thumbColor="#fff"
                      />
                    ) : (
                      <Text style={styles.menuArrow}>›</Text>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Sign out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Text style={styles.signOutEmoji}>🚪</Text>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Zuru v1.0.0 · Made with ❤️ in Africa</Text>
        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 20 },
  profileRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, marginBottom: 16 },
  avatarContainer: { position: 'relative' },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: COLORS.white },
  levelBadge: { position: 'absolute', bottom: -4, right: -4, backgroundColor: COLORS.white, borderRadius: 16, width: 28, height: 28, justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
  levelBadgeText: { fontSize: 16 },
  profileInfo: { flex: 1, paddingTop: 4 },
  profileName: { fontSize: 22, fontWeight: '900', color: COLORS.dark, marginBottom: 4 },
  profileEmail: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 8 },
  levelTag: { backgroundColor: 'rgba(255,255,255,0.8)', alignSelf: 'flex-start', borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 4 },
  levelTagText: { fontSize: 12, fontWeight: '700', color: COLORS.dark },
  quickStats: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: RADIUS.xl, padding: 16, justifyContent: 'space-around', alignItems: 'center' },
  qStat: { alignItems: 'center' },
  qStatNum: { fontSize: 20, fontWeight: '900', color: COLORS.primary },
  qStatLabel: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  qStatDivider: { width: 1, height: 36, backgroundColor: COLORS.border },
  menuContainer: { paddingHorizontal: SPACING.screen, paddingTop: 8 },
  menuSection: { marginBottom: 16 },
  menuSectionTitle: { fontSize: 12, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  menuCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, ...SHADOWS.sm, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  menuEmoji: { fontSize: 22, width: 28 },
  menuLabel: { flex: 1, fontSize: 15, color: COLORS.text, fontWeight: '500' },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuValue: { fontSize: 13, color: COLORS.muted },
  menuArrow: { fontSize: 22, color: COLORS.muted, fontWeight: '300' },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.errorLight, borderRadius: RADIUS.xl, padding: 16, marginBottom: 16, gap: 10, borderWidth: 1, borderColor: COLORS.error },
  signOutEmoji: { fontSize: 22 },
  signOutText: { fontSize: 16, color: COLORS.error, fontWeight: '700' },
  version: { textAlign: 'center', fontSize: 12, color: COLORS.muted, marginBottom: 8 },
  // Picker
  pickerModal: { flex: 1, backgroundColor: COLORS.bg },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.screen, paddingVertical: 16 },
  pickerTitle: { fontSize: 22, fontWeight: '900', color: COLORS.dark },
  pickerClose: { fontSize: 20, color: COLORS.muted, padding: 8 },
  pickerItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.screen, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 14 },
  pickerItemActive: { backgroundColor: COLORS.primaryLight },
  pickerFlag: { fontSize: 28 },
  pickerItemLabel: { fontSize: 16, fontWeight: '600', color: COLORS.dark },
  pickerItemSub: { fontSize: 13, color: COLORS.muted },
  pickerCheck: { fontSize: 18, color: COLORS.primary, fontWeight: '700' },
});
