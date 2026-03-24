# ZURU PLATFORM — COMPLETE SETUP GUIDE
## For Non-Technical Founders

---

## 🎯 What You're About to Build

Zuru is a complete travel marketplace platform with:
- ✅ Traveler app (iOS, Android, Web)
- ✅ AI Trip Planner powered by GPT-4o
- ✅ Artisan Marketplace
- ✅ Partner portals (operators, guides, artisans)
- ✅ Admin dashboard
- ✅ Booking system with QR tickets
- ✅ Loyalty points & gamification
- ✅ 15+ currencies, 15+ languages
- ✅ Real-time everything

**Total setup time: ~2-3 hours (coffee recommended ☕)**

---

## STEP 1: Get Your Tools (15 mins)

### Install These (one-time setup)

**1. Node.js** (the engine that runs JavaScript)
- Go to: https://nodejs.org
- Download the "LTS" version
- Install it (just keep clicking Next/Continue)
- To check it worked: Open Terminal/Command Prompt, type `node --version` → should show a number

**2. Expo CLI** (your app builder)
- Open Terminal/Command Prompt
- Type this and press Enter:
```
npm install -g expo-cli eas-cli
```

**3. Git** (file manager)
- Go to: https://git-scm.com/downloads
- Download and install for your system

**4. VS Code** (code editor — makes it easier)
- Go to: https://code.visualstudio.com
- Download and install

---

## STEP 2: Set Up Your Backend (30 mins)

### 2a. Create Supabase Account (Your Database)

1. Go to: **https://supabase.com**
2. Click "Start your project" → Sign up (free)
3. Create a new project:
   - Name: `zuru-platform`
   - Password: Make a strong one (save it somewhere!)
   - Region: Choose closest to your target market (e.g., "Southeast Asia (Singapore)" for Africa coverage)
4. Wait ~2 minutes for it to set up
5. Once ready, go to **Settings → API** and copy:
   - **Project URL** (looks like: `https://abcdefgh.supabase.co`)
   - **anon/public key** (a long string starting with `eyJ...`)

### 2b. Run the Database Schema

1. In Supabase dashboard, click **SQL Editor** (on the left sidebar)
2. Open the file `database/schema.sql` from the Zuru folder
3. Select ALL the text (Ctrl+A / Cmd+A)
4. Paste it into the SQL editor
5. Click the green **Run** button
6. You should see "Database schema created successfully! ✓"

✅ Your database is now set up with all tables, security rules, and sample destinations!

### 2c. Enable Google Sign-In (Optional but Recommended)

1. In Supabase, go to **Authentication → Providers**
2. Find "Google" and toggle it ON
3. Go to https://console.cloud.google.com
4. Create a new project → Enable "Google Identity" API
5. Create OAuth credentials → Copy Client ID and Secret
6. Paste them into Supabase Google provider settings
7. Save

---

## STEP 3: Set Up Payments (20 mins)

### 3a. Create Stripe Account

1. Go to: **https://stripe.com**
2. Create account (free to set up, they take ~2.9% per transaction)
3. In Stripe dashboard, go to **Developers → API keys**
4. Copy your:
   - **Publishable key** (starts with `pk_test_...`)
   - **Secret key** (starts with `sk_test_...`)

⚠️ **Keep Test mode on until you're ready to launch!**

---

## STEP 4: Set Up AI (10 mins)

### 4a. Create OpenAI Account

1. Go to: **https://platform.openai.com**
2. Sign up → Go to API Keys → Create new key
3. Copy the key (starts with `sk-...`)
4. Add a small amount of credit (start with $10 — it goes far)

---

## STEP 5: Configure the App (10 mins)

### 5a. Create your .env.local file

In the ZuruApp folder, create a file called `.env.local` and paste:

```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...YOUR_ANON_KEY...
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...YOUR_STRIPE_KEY...
```

Replace the values with your actual keys from Steps 2 and 3.

---

## STEP 6: Deploy Edge Functions (15 mins)

These are the AI and payment processing functions that run in the cloud.

### 6a. Install Supabase CLI

```bash
npm install -g supabase
```

### 6b. Login and link project

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

(Find your project ref in Supabase dashboard → Settings → General)

### 6c. Set secrets

```bash
supabase secrets set OPENAI_API_KEY=sk-...your-key...
supabase secrets set STRIPE_SECRET_KEY_TEST=sk_test_...your-key...
supabase secrets set STRIPE_SECRET_KEY_LIVE=sk_live_...your-key...
```

### 6d. Deploy functions

```bash
supabase functions deploy ai-chat
supabase functions deploy refresh-rates
```

---

## STEP 7: Install and Run the App (10 mins)

```bash
# Navigate to ZuruApp folder
cd ZuruApp

# Install all dependencies
npm install

# Start the app
npm start
```

You'll see a QR code. Scan it with:
- **iPhone**: Use the Camera app
- **Android**: Download "Expo Go" from Play Store first

---

## STEP 8: Create Your Admin Account

1. Open the app → Sign up with your email
2. In Supabase SQL Editor, run:
```sql
UPDATE public.users 
SET role = 'admin' 
WHERE email = 'YOUR_EMAIL@gmail.com';
```
3. Sign out and sign back in → You'll be taken to the Admin Panel!

---

## STEP 9: Add Your First Partner and Experiences

### Option A: Add sample data via Admin Panel
1. Log in as admin
2. Go to **Partners** tab
3. Create partner accounts for your tour operators

### Option B: Let partners register themselves
1. Share the app with your partners
2. They register → you verify them in Admin → Partners tab

### Option C: Add sample data directly in Supabase
1. Go to Supabase → Table Editor → experiences
2. Click "Insert row"
3. Fill in the fields

---

## STEP 10: Launch to the Web

To deploy the web version:

```bash
npm run deploy:web
```

Then follow prompts to deploy to a free hosting service.

---

## 🚀 Go Live Checklist

Before turning on real payments:

- [ ] All your test bookings work correctly
- [ ] At least 5 partners verified with real experiences
- [ ] Privacy Policy page created
- [ ] Terms of Service page created  
- [ ] Test a complete booking with Stripe test card: `4242 4242 4242 4242`
- [ ] Switch Stripe to Live mode in Admin → Payments
- [ ] Update `.env.local` to use live Stripe keys

---

## 💰 Cost Breakdown

**Monthly costs at launch:**
- Supabase (database): FREE (up to 500MB)
- Expo (hosting): FREE
- Stripe: 2.9% + 30¢ per transaction (only pay when you earn!)
- OpenAI (AI): ~$0.01 per chat message (very cheap)
- Domain name: ~$12/year

**Total fixed monthly cost: ~$0 to start!**

---

## 📱 Building App Store Versions

### Android (Google Play Store)
```bash
eas build --platform android
```
- Cost: $25 one-time Google Play developer fee

### iOS (Apple App Store)
```bash
eas build --platform ios
```
- Cost: $99/year Apple Developer Program fee

---

## 🆘 Troubleshooting

### "Cannot connect to Supabase"
→ Check your `.env.local` file — make sure there are no spaces around the `=` sign

### "npm install fails"
→ Make sure Node.js is installed. Try: `node --version`

### "App won't load"
→ Try: `npm start --clear`

### "AI chat doesn't work"
→ Make sure you set the OpenAI secret: `supabase secrets set OPENAI_API_KEY=sk-...`

---

## 📞 Getting Help

1. **Supabase Docs**: https://supabase.com/docs
2. **Expo Docs**: https://docs.expo.dev
3. **Stripe Docs**: https://stripe.com/docs
4. **Community**: https://discord.gg/supabase

---

## 🎉 What You've Built

Congratulations! You now have a complete travel marketplace platform that:

1. **Travelers** can download on iOS and Android (or use on web)
2. **Partners** can register and manage their experiences
3. **Artisans** can list handmade products
4. **You** (admin) can manage everything from the admin panel
5. **AI** helps travelers plan their perfect Africa trip
6. **Payments** process securely through Stripe
7. **Points** reward loyal travelers automatically

This is the same stack used by billion-dollar startups. You own 100% of it. 🚀
