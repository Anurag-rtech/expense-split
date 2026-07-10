# Expense Split App

React Native (Expo) app with Supabase backend. Personal expense tracking + group
expense splitting with equal/exact/percentage splits, debt simplification, and
settle-up tracking.

## 1. Install dependencies

```
cd expense-split-app
npm install
```

## 2. Set up Supabase

1. Create a new project at supabase.com (or reuse an existing org).
2. Open the SQL Editor and run the contents of `supabase/schema.sql`. This creates:
   - `profiles` (auto-created on signup via trigger)
   - `personal_expenses`
   - `groups`, `group_members` (with invite codes)
   - `group_expenses`, `expense_shares` (per-member split amounts)
   - `settlements` (manual "paid you back" records)
   - Row Level Security policies so users only see their own data / their groups' data
3. Go to Project Settings → API and copy your Project URL and anon public key.

## 3. Configure environment

```
cp .env.example .env
```

Fill in:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 4. Run locally

```
npx expo start --android
```

## 5. Build for Android (EAS)

Same flow as your other apps:

```
eas build --platform android --profile production
```

Update `app.json` → `android.package` if you want a different package name
than `com.expensesplit.app`, and set your real EAS `projectId` under `extra.eas`.

## How the split logic works

`src/utils/splitCalculator.js` has three pure functions:
- `splitEqual(amount, memberIds)` — divides evenly, distributing rounding paise
  to the first members so totals always reconcile exactly.
- `splitExact(amount, exactShares)` — validates manually-entered amounts sum to total.
- `splitByPercentage(amount, percentShares)` — validates percentages sum to 100.

`computeGroupBalances()` nets out who paid vs who owes, factoring in recorded
settlements. `simplifyDebts()` turns the raw balance map into the minimum
number of "A pays B ₹X" transactions (standard debt-simplification/greedy
matching, same approach Splitwise uses).

## New: MPIN, Fingerprint, Forgot Password, Profile, Phone Login

**MPIN + Fingerprint lock** — fully local, nothing synced to Supabase. Set up from
Profile → Security. Uses `expo-secure-store` (encrypted on-device) for the PIN hash
and `expo-local-authentication` for biometrics. After `npm install`, run:
```
npx expo install expo-local-authentication expo-secure-store expo-crypto
npx expo start -c
```
Since this app now uses `expo-local-authentication`, if you build a **dev client or
EAS build**, you must rebuild (`eas build`) after this change — Expo Go itself
already includes the module, but a previously-built standalone APK won't.

**Forgot password** — uses an emailed 6-digit OTP instead of a reset link, since
handling deep links back into an Expo Go / unpublished app is unreliable. This
requires Supabase's email template to send a numeric code. Check:
Supabase Dashboard → **Authentication → Email Templates → Magic Link** — the
template must include `{{ .Token }}` (the 6-digit code), not just `{{ .ConfirmationURL }}`.
The default template usually already includes both.

**Phone login** — the UI toggle and `signInWithPassword({ phone, password })` call
are wired up, but actually sending/verifying phone numbers requires an SMS
provider configured in Supabase → **Authentication → Providers → Phone**. Free
tier has no built-in SMS sending; you'd need to connect Twilio/MSG91 there. Until
that's configured, phone signup/login will fail with a provider error — email
login works immediately with no extra setup.

**Profile update** — Profile → Edit Profile updates `full_name` and `phone` in the
`profiles` table. Email changes aren't wired up yet (needs re-verification flow).

## Header/status bar fix

The Personal Expenses, Dashboard, and Group Detail screens had dark status bar
icons sitting on dark navy headers, making the clock/battery icons invisible.
Fixed by setting `<StatusBar style="light" />` locally on those screens. Also
removed the duplicate native header bar that was stacking on top of the custom
navy header on Personal Expenses and Group Detail.

## What's left to wire up (matches your earlier notes)

- Push notifications for new group expenses (expo-notifications — you already
  hit native crash issues with this on WealthSplit, so test carefully on a dev build)
- Razorpay integration if you want in-app settle-up payments instead of just
  recording that cash changed hands offline
- Edit/delete for group expenses (currently only personal expenses support edit/delete —
  group expenses need share recalculation on edit, kept out for v1 simplicity)
- Group member removal / leave-group flow
