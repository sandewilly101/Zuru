// Stripe React Native web mock
// This prevents the native Stripe module from crashing on web

export const useStripe = () => ({
  createPaymentMethod: async () => ({ error: { message: 'Use web payment flow' } }),
  confirmPayment: async () => ({ error: { message: 'Use web payment flow' } }),
});

export const StripeProvider = ({ children }: { children: any }) => children;

export const CardField = () => null;
export const CardForm = () => null;

export default {
  useStripe,
  StripeProvider,
  CardField,
  CardForm,
};
