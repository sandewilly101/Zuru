import { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  ActivityIndicator, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../lib/constants';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
};

const STARTER_PROMPTS = [
  { emoji: '🦁', text: 'Plan a 7-day Tanzania safari under $3,000' },
  { emoji: '🏖️', text: 'Best beach destinations in Africa for families' },
  { emoji: '🎒', text: 'Budget backpacking route through East Africa' },
  { emoji: '💑', text: 'Romantic honeymoon in Zanzibar — full itinerary' },
  { emoji: '🧭', text: 'What experiences should I do in Marrakech?' },
  { emoji: '🏔️', text: 'Kilimanjaro climb — which route and how to prepare?' },
];

export default function AiPlannerScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const scrollViewRef = useRef<ScrollView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const sendMessage = async (text?: string) => {
    const messageText = (text || input).trim();
    if (!messageText || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setStreamingContent('');

    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const apiMessages = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const { data: { session } } = await supabase.auth.getSession();
      const functionUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/ai-chat`;

      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'apikey': process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
        },
        body: JSON.stringify({
          user_id: user?.id,
          messages: apiMessages,
          user_context: {
            currency: user?.currency,
            language: user?.language,
            level: user?.traveler_level,
            preferences: user?.travel_preferences,
          },
        }),
      });

      if (!response.ok) throw new Error('AI service unavailable');

      if (Platform.OS === 'web') {
        // Web: use streaming
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = '';

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value);
            const lines = chunk.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') break;
                try {
                  const parsed = JSON.parse(data);
                  accumulated += parsed.text || '';
                  setStreamingContent(accumulated);
                  setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: false }), 50);
                } catch {}
              }
            }
          }
        }

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: accumulated || 'I had trouble processing that. Please try again.',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
        setStreamingContent('');
      } else {
        // Mobile: read full response
        const data = await response.json();
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data.text || data.error || 'I had trouble processing that. Please try again.',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
      }
    } catch (error) {
      // Fallback AI response
      const fallbackMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `I'm having trouble connecting right now. Here's what I can tell you about your query: "${messageText}"\n\nPlease check your internet connection and try again. In the meantime, you can browse our curated experiences in the Explore tab!`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, fallbackMessage]);
    } finally {
      setLoading(false);
      setStreamingContent('');
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 200);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <LinearGradient colors={[COLORS.dark, '#0F2340']} style={styles.header}>
        <View style={{ height: Platform.OS === 'ios' ? 50 : 24 }} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Animated.View style={[styles.aiIndicator, { transform: [{ scale: pulseAnim }] }]}>
              <Text style={{ fontSize: 24 }}>🤖</Text>
            </Animated.View>
            <View>
              <Text style={styles.headerTitle}>Zuru AI Planner</Text>
              <Text style={styles.headerSubtitle}>Your personal Africa travel expert</Text>
            </View>
          </View>
          <View style={{ width: 60 }} />
        </View>
      </LinearGradient>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome state */}
        {messages.length === 0 && (
          <View style={styles.welcome}>
            <Text style={styles.welcomeEmoji}>🌍</Text>
            <Text style={styles.welcomeTitle}>What's your dream trip?</Text>
            <Text style={styles.welcomeSubtitle}>
              Ask me anything about Africa travel — safaris, beaches, culture, budgets, packing lists, visa requirements, or let me plan your perfect itinerary.
            </Text>

            <View style={styles.starters}>
              {STARTER_PROMPTS.map((prompt, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.starterChip}
                  onPress={() => sendMessage(prompt.text)}
                >
                  <Text style={styles.starterEmoji}>{prompt.emoji}</Text>
                  <Text style={styles.starterText}>{prompt.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Chat messages */}
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[styles.messageBubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble]}
          >
            {msg.role === 'assistant' && (
              <View style={styles.aiAvatar}>
                <Text style={{ fontSize: 16 }}>🤖</Text>
              </View>
            )}
            <View style={[styles.bubbleContent, msg.role === 'user' ? styles.userContent : styles.aiContent]}>
              <Text style={[styles.bubbleText, msg.role === 'user' && styles.userText]}>
                {msg.content}
              </Text>
              <Text style={[styles.bubbleTime, msg.role === 'user' && styles.userTime]}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>
        ))}

        {/* Streaming message */}
        {(loading || streamingContent) && (
          <View style={[styles.messageBubble, styles.aiBubble]}>
            <View style={styles.aiAvatar}>
              <Text style={{ fontSize: 16 }}>🤖</Text>
            </View>
            <View style={[styles.bubbleContent, styles.aiContent]}>
              {streamingContent ? (
                <Text style={styles.bubbleText}>{streamingContent}</Text>
              ) : (
                <View style={styles.typingIndicator}>
                  <View style={[styles.typingDot, styles.typingDot1]} />
                  <View style={[styles.typingDot, styles.typingDot2]} />
                  <View style={[styles.typingDot, styles.typingDot3]} />
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input */}
      <View style={styles.inputContainer}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            placeholder="Ask about Africa travel..."
            placeholderTextColor={COLORS.muted}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={() => sendMessage()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <LinearGradient
              colors={input.trim() && !loading ? [COLORS.primary, COLORS.primaryDark] : [COLORS.border, COLORS.border]}
              style={styles.sendBtnGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.sendIcon}>→</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
        <Text style={styles.disclaimer}>Zuru AI may make mistakes. Always verify important travel information.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: SPACING.screen, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 60 },
  backText: { fontSize: 15, color: 'rgba(255,255,255,0.8)', fontWeight: '600' },
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, justifyContent: 'center' },
  aiIndicator: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,173,238,0.2)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#fff', textAlign: 'center' },
  headerSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
  messages: { flex: 1 },
  messagesContent: { paddingHorizontal: SPACING.screen, paddingVertical: 16, gap: 16 },
  welcome: { alignItems: 'center', paddingTop: 20 },
  welcomeEmoji: { fontSize: 64, marginBottom: 16 },
  welcomeTitle: { fontSize: 24, fontWeight: '900', color: COLORS.dark, marginBottom: 8, textAlign: 'center' },
  welcomeSubtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, paddingHorizontal: 10, marginBottom: 28 },
  starters: { gap: 10, width: '100%' },
  starterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  starterEmoji: { fontSize: 24 },
  starterText: { flex: 1, fontSize: 14, color: COLORS.text, fontWeight: '500' },
  messageBubble: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  aiBubble: { justifyContent: 'flex-start' },
  userBubble: { justifyContent: 'flex-end' },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
    flexShrink: 0,
  },
  bubbleContent: { maxWidth: '80%', borderRadius: RADIUS.xl, padding: 14 },
  aiContent: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4, ...SHADOWS.sm },
  userContent: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  bubbleText: { fontSize: 15, color: COLORS.text, lineHeight: 22 },
  userText: { color: '#fff' },
  bubbleTime: { fontSize: 11, color: COLORS.muted, marginTop: 4, textAlign: 'right' },
  userTime: { color: 'rgba(255,255,255,0.7)' },
  typingIndicator: { flexDirection: 'row', gap: 4, paddingVertical: 4 },
  typingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary, opacity: 0.4 },
  typingDot1: { opacity: 1 },
  typingDot2: { opacity: 0.7 },
  typingDot3: { opacity: 0.4 },
  inputContainer: {
    paddingHorizontal: SPACING.screen,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: COLORS.border,
    lineHeight: 20,
  },
  sendBtn: { borderRadius: 24, overflow: 'hidden' },
  sendBtnDisabled: { opacity: 0.6 },
  sendBtnGrad: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  sendIcon: { fontSize: 20, color: '#fff', fontWeight: '700' },
  disclaimer: { fontSize: 11, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
});
