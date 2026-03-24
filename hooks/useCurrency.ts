import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { CURRENCIES } from '../lib/constants';

export function useCurrency() {
  const { user } = useAuthStore();
  const currencyCode = user?.currency || 'USD';

  const { data: rates } = useQuery({
    queryKey: ['currency-rates'],
    queryFn: async () => {
      const { data } = await supabase
        .from('currency_rates')
        .select('*')
        .eq('base_currency', 'USD');
      const map: Record<string, number> = {};
      (data || []).forEach((r: any) => {
        map[r.target_currency] = Number(r.rate);
      });
      return map;
    },
    staleTime: 15 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  });

  const currency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];

  const format = (amountUsd: number, showCode = false): string => {
    if (amountUsd === undefined || amountUsd === null) return '';
    const rate = rates?.[currencyCode] ?? 1;
    const converted = amountUsd * rate;
    
    // For large numbers, abbreviate
    let formatted: string;
    if (converted >= 1000000) {
      formatted = `${(converted / 1000000).toFixed(1)}M`;
    } else if (converted >= 1000 && ['TZS', 'KES', 'UGX', 'RWF', 'IDR', 'VND', 'JPY', 'KRW'].includes(currencyCode)) {
      formatted = Math.round(converted).toLocaleString('en');
    } else {
      formatted = converted.toLocaleString('en', {
        minimumFractionDigits: 0,
        maximumFractionDigits: converted < 10 ? 2 : 0,
      });
    }
    
    return showCode
      ? `${currency.symbol}${formatted} ${currencyCode}`
      : `${currency.symbol}${formatted}`;
  };

  const convert = (amountUsd: number): number => {
    const rate = rates?.[currencyCode] ?? 1;
    return amountUsd * rate;
  };

  const toUsd = (amountLocal: number): number => {
    const rate = rates?.[currencyCode] ?? 1;
    return amountLocal / rate;
  };

  return { format, convert, toUsd, currency, rates, currencyCode };
}
