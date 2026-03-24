import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const oxrAppId = Deno.env.get("OXR_APP_ID");
    let rates: Record<string, number> = {};

    if (oxrAppId) {
      // Use OpenExchangeRates
      const response = await fetch(
        `https://openexchangerates.org/api/latest.json?app_id=${oxrAppId}&base=USD`
      );
      const data = await response.json();
      rates = data.rates || {};
    } else {
      // Fallback static rates (update periodically)
      rates = {
        USD: 1.00, EUR: 0.92, GBP: 0.79, JPY: 149.50, CHF: 0.90,
        CAD: 1.36, AUD: 1.53, CNY: 7.24, INR: 83.12, KRW: 1325.00,
        BRL: 4.97, MXN: 17.15, ZAR: 18.63, TRY: 30.50, SGD: 1.34,
        HKD: 7.82, NZD: 1.63, SEK: 10.42, NOK: 10.55, DKK: 6.89,
        PLN: 4.01, AED: 3.67, SAR: 3.75, THB: 35.15, MYR: 4.72,
        IDR: 15650.00, PHP: 56.20, VND: 24350.00, EGP: 30.90,
        NGN: 1580.00, KES: 129.50, TZS: 2520.00, GHS: 12.10,
        UGX: 3780.00, RWF: 1285.00, MAD: 10.05, TND: 3.12,
        DZD: 134.50, BWP: 13.45, MUR: 44.20,
      };
    }

    // Upsert all rates
    const upserts = Object.entries(rates).map(([currency, rate]) => ({
      base_currency: "USD",
      target_currency: currency,
      rate: Number(rate),
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("currency_rates")
      .upsert(upserts, { onConflict: "base_currency,target_currency" });

    if (error) throw error;

    return new Response(
      JSON.stringify({ success: true, updated: upserts.length, timestamp: new Date().toISOString() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
