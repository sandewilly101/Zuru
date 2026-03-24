import { create } from 'zustand';

export type CartItem = {
  id: string;
  title: string;
  price_usd: number;
  photos: string[];
  seller_name?: string;
  seller_id: string;
  quantity: number;
  shipping_cost_usd?: number;
  processing_days?: number;
  stock_quantity?: number;
};

interface CartState {
  items: CartItem[];
  addItem: (product: any, quantity?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: () => number;
  subtotal: () => number;
  shippingTotal: () => number;
  grandTotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],

  addItem: (product: any, quantity = 1) => {
    set((state) => {
      const existing = state.items.find((i) => i.id === product.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.id === product.id
              ? { ...i, quantity: Math.min(i.quantity + quantity, i.stock_quantity || 99) }
              : i
          ),
        };
      }
      return {
        items: [
          ...state.items,
          {
            id: product.id,
            title: product.title,
            price_usd: product.price_usd,
            photos: product.photos || [],
            seller_name: product.seller_name,
            seller_id: product.seller_id,
            quantity,
            shipping_cost_usd: product.shipping_options?.[0]?.price_usd || 15,
            processing_days: product.processing_days || 3,
            stock_quantity: product.stock_quantity,
          },
        ],
      };
    });
  },

  removeItem: (id: string) => {
    set((state) => ({ items: state.items.filter((i) => i.id !== id) }));
  },

  updateQuantity: (id: string, quantity: number) => {
    if (quantity <= 0) {
      get().removeItem(id);
      return;
    }
    set((state) => ({
      items: state.items.map((i) =>
        i.id === id ? { ...i, quantity: Math.min(quantity, i.stock_quantity || 99) } : i
      ),
    }));
  },

  clearCart: () => set({ items: [] }),

  totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),

  subtotal: () =>
    get().items.reduce((sum, i) => sum + i.price_usd * i.quantity, 0),

  shippingTotal: () => {
    const sellers = new Set(get().items.map((i) => i.seller_id));
    return sellers.size * 15; // $15 per seller for shipping
  },

  grandTotal: () => get().subtotal() + get().shippingTotal(),
}));
