import { create } from 'zustand';
import { supabase, UserRow } from '../lib/supabase';

export type AppUser = UserRow;

interface AuthState {
  session: any | null;
  user: AppUser | null;
  isInitialized: boolean;
  isLoading: boolean;
  initialize: () => Promise<(() => void) | undefined>;
  updateUser: (updates: Partial<AppUser>) => Promise<void>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  addPoints: (amount: number, description: string, bookingId?: string) => Promise<void>;
  toggleWishlist: (resourceId: string, resourceType: string, data?: any) => Promise<boolean>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  isInitialized: false,
  isLoading: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (session?.user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        set({ session, user: profile || null, isInitialized: true });
      } else {
        set({ session: null, user: null, isInitialized: true });
      }

      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, newSession) => {
          if (newSession?.user) {
            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', newSession.user.id)
              .single();
            set({ session: newSession, user: profile || null });
          } else {
            set({ session: null, user: null });
          }
        }
      );

      return () => subscription.unsubscribe();
    } catch (error) {
      set({ isInitialized: true });
      return undefined;
    }
  },

  updateUser: async (updates: Partial<AppUser>) => {
    const { user } = get();
    if (!user) return;
    const { data } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select()
      .single();
    if (data) set({ user: { ...user, ...data } });
  },

  refreshUser: async () => {
    const { user } = get();
    if (!user) return;
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();
    if (data) set({ user: data });
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null });
  },

  addPoints: async (amount: number, description: string, bookingId?: string) => {
    const { user } = get();
    if (!user) return;
    
    const newBalance = (user.zuru_points || 0) + amount;
    
    await Promise.all([
      supabase.from('users').update({ zuru_points: newBalance }).eq('id', user.id),
      supabase.from('points_ledger').insert({
        user_id: user.id,
        transaction_type: 'earn',
        amount,
        balance_after: newBalance,
        description,
        booking_id: bookingId || null,
      }),
    ]);
    
    set({ user: { ...user, zuru_points: newBalance } });
  },

  toggleWishlist: async (resourceId: string, resourceType: string, data?: any): Promise<boolean> => {
    const { user } = get();
    if (!user) return false;

    const { data: existing } = await supabase
      .from('wishlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('resource_id', resourceId)
      .eq('resource_type', resourceType)
      .single();

    if (existing) {
      await supabase.from('wishlists').delete().eq('id', existing.id);
      return false;
    } else {
      await supabase.from('wishlists').insert({
        user_id: user.id,
        resource_id: resourceId,
        resource_type: resourceType,
        resource_title: data?.title,
        resource_image: data?.image,
        resource_price_usd: data?.price,
      });
      return true;
    }
  },
}));
