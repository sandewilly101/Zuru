import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { COLORS } from '../lib/constants';

export type Theme = {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  dark: string;
  accent: string;
  bg: string;
  card: string;
  surface: string;
  border: string;
  text: string;
  textSecondary: string;
  muted: string;
  success: string;
  error: string;
  warning: string;
  platformName: string;
  platformTagline: string;
};

const DEFAULT_THEME: Theme = {
  primary: COLORS.primary,
  primaryDark: COLORS.primaryDark,
  primaryLight: COLORS.primaryLight,
  dark: COLORS.dark,
  accent: COLORS.accent,
  bg: COLORS.bg,
  card: COLORS.card,
  surface: COLORS.surface,
  border: COLORS.border,
  text: COLORS.text,
  textSecondary: COLORS.textSecondary,
  muted: COLORS.muted,
  success: COLORS.success,
  error: COLORS.error,
  warning: COLORS.warning,
  platformName: 'Zuru',
  platformTagline: 'Experience Africa Authentically',
};

interface ThemeState {
  theme: Theme;
  isLoaded: boolean;
  fetchTheme: () => Promise<void>;
  subscribeToThemeChanges: () => () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: DEFAULT_THEME,
  isLoaded: false,

  fetchTheme: async () => {
    try {
      const { data } = await supabase
        .from('platform_settings')
        .select('key, value')
        .in('key', [
          'primary_color', 'accent_color', 'background_color', 'secondary_color',
          'platform_name', 'platform_tagline',
        ]);

      if (!data || data.length === 0) {
        set({ isLoaded: true });
        return;
      }

      const map: Record<string, string> = {};
      data.forEach((row: any) => {
        map[row.key] = String(row.value).replace(/"/g, '');
      });

      set((state) => ({
        isLoaded: true,
        theme: {
          ...state.theme,
          ...(map.primary_color ? { primary: map.primary_color } : {}),
          ...(map.accent_color ? { accent: map.accent_color } : {}),
          ...(map.background_color ? { bg: map.background_color } : {}),
          ...(map.secondary_color ? { dark: map.secondary_color } : {}),
          ...(map.platform_name ? { platformName: map.platform_name } : {}),
          ...(map.platform_tagline ? { platformTagline: map.platform_tagline } : {}),
        },
      }));
    } catch {
      set({ isLoaded: true });
    }
  },

  subscribeToThemeChanges: () => {
    const channel = supabase
      .channel('platform_settings_theme')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'platform_settings' },
        () => { useThemeStore.getState().fetchTheme(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  },
}));
