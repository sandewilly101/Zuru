import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../../lib/constants';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) { Alert.alert('Enter your email'); return; }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: Platform.OS === 'web' ? `${window.location.origin}/auth/reset` : 'zuruapp://auth/reset',
    });
    setLoading(false);
    if (error) Alert.alert('Error', error.message);
    else setSent(true);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#E0F6FF', '#F8FAFC']} style={StyleSheet.absoluteFillObject} />

      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <Text style={styles.title}>Reset Password 🔑</Text>
        <Text style={styles.subtitle}>Enter your email and we'll send a reset link</Text>

        {sent ? (
          <View style={styles.successCard}>
            <Text style={styles.successEmoji}>📧</Text>
            <Text style={styles.successTitle}>Check your email</Text>
            <Text style={styles.successText}>We sent a password reset link to {email}</Text>
            <TouchableOpacity style={styles.backToLogin} onPress={() => router.replace('/auth/login')}>
              <Text style={styles.backToLoginText}>Back to Sign In →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputIcon}>✉️</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.muted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <TouchableOpacity style={[styles.btn, loading && { opacity: 0.7 }]} onPress={handleReset} disabled={loading}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.btnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send Reset Link →</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  back: { position: 'absolute', top: 60, left: SPACING.screen, zIndex: 10 },
  backText: { fontSize: 16, color: COLORS.primary, fontWeight: '600' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: SPACING.screen },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.dark, marginBottom: 8 },
  subtitle: { fontSize: 15, color: COLORS.muted, marginBottom: 32 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.xxl, padding: SPACING.lg, ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: 14, minHeight: 52 },
  inputIcon: { fontSize: 18, marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: COLORS.text },
  btn: { borderRadius: RADIUS.xl, overflow: 'hidden', ...SHADOWS.button },
  btnGradient: { paddingVertical: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  successCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xxl, padding: SPACING.xl, alignItems: 'center', ...SHADOWS.card, borderWidth: 1, borderColor: COLORS.border },
  successEmoji: { fontSize: 60, marginBottom: 16 },
  successTitle: { fontSize: 22, fontWeight: '800', color: COLORS.dark, marginBottom: 8 },
  successText: { fontSize: 15, color: COLORS.muted, textAlign: 'center', marginBottom: 24 },
  backToLogin: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, paddingVertical: 12, paddingHorizontal: 24 },
  backToLoginText: { color: COLORS.primary, fontWeight: '700', fontSize: 15 },
});
