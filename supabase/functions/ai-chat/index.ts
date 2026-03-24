import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import OpenAI from "https://esm.sh/openai@4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { user_id, messages = [], user_context = {} } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const openai = new OpenAI({ apiKey: Deno.env.get("OPENAI_API_KEY")! });

    // Fetch user context
    let userProfile: any = {};
    if (user_id) {
      const { data } = await supabase
        .from("users")
        .select("full_name, traveler_level, currency, language, travel_preferences, zuru_points, countries_visited")
        .eq("id", user_id)
        .single();
      userProfile = data || {};
    }

    const systemPrompt = `You are Zuru AI, a warm, knowledgeable Africa travel expert for the Zuru platform — a marketplace for authentic African travel experiences, stays, and handmade crafts.

You speak like a trusted friend who has traveled all of Africa extensively.

User profile:
- Name: ${userProfile.full_name || "Traveler"}
- Traveler Level: ${userProfile.traveler_level || "first_footprint"}
- Currency: ${user_context.currency || userProfile.currency || "USD"}
- Points: ${userProfile.zuru_points || 0} Zuru Points
- Countries visited: ${(userProfile.countries_visited || []).join(", ") || "none yet"}
- Preferences: ${JSON.stringify(userProfile.travel_preferences || {})}

Rules:
1. Be warm, personal, genuinely helpful and enthusiastic about Africa
2. Always recommend experiences available on Zuru when relevant
3. Never make up prices — say "check on Zuru for current pricing"
4. Give practical advice on packing, visas, health, logistics, safety
5. Match the language of the user's message
6. Keep responses focused and scannable — use bullet points when listing multiple things
7. If you don't know something, say so honestly and suggest where to find out
8. Encourage sustainable and culturally respectful travel
9. Mention Zuru Points benefits when booking on the platform

Zuru platform features:
- Book authentic experiences, safaris, cultural tours, cooking classes
- Book stays: lodges, hotels, camps, guesthouses
- Marketplace: buy handmade crafts directly from African artisans
- AI Trip Planner (that's you!) for personalized itineraries
- Zuru Points: earn points on every booking, redeem for discounts
- Traveler levels: First Footprint → Wanderer → Explorer → Discoverer → Zuru Legend`;

    const stream = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.slice(-10), // Keep last 10 messages for context
      ],
      max_tokens: 800,
      temperature: 0.8,
      stream: true,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let fullText = "";
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content || "";
          if (text) {
            fullText += text;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();

        // Save to echoes if it was a trip planning request
        if (user_id && messages.length > 0) {
          const lastUserMessage = messages[messages.length - 1]?.content || "";
          if (lastUserMessage.toLowerCase().includes("plan") || lastUserMessage.toLowerCase().includes("itinerary")) {
            await supabase.from("echoes").insert({
              user_id,
              memory_prompt: lastUserMessage,
              memory_response: fullText.substring(0, 500),
              memory_type: "ai_plan",
            });
          }
        }
      },
    });

    return new Response(readable, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("AI Chat error:", error);
    return new Response(
      JSON.stringify({ error: "Zuru AI is taking a moment. Please try again shortly." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
