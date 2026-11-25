# CalNet auth: setup, build and test

Everything here is done once. Follow the steps in order.

## 1. Supabase settings

Open your project at supabase.com.

**Authentication → Sign In / Providers → Email**

| Setting | Value |
| --- | --- |
| Enable Email provider | On |
| Confirm email | **On** |
| Secure email change | On |
| Minimum password length | **8** |
| Email OTP Expiration | **900** seconds (15 minutes, FR-02 / FR-08) |
| Email OTP Length | **6** |

Leave Google off for now (the button shows "coming soon").

**Authentication → Emails → Templates**

| Template | Subject | Body |
| --- | --- | --- |
| Confirm signup | `Your CalNet code: {{ .Token }}` | paste `supabase/templates/confirm-signup.html` |
| Reset Password | `Your CalNet reset code: {{ .Token }}` | paste `supabase/templates/reset-password.html` |

The app uses **codes, not links**, so the templates must contain `{{ .Token }}`.

**Authentication → Emails → SMTP Settings (strongly recommended)**

Supabase's built-in email server sends only a few emails per hour and is meant for testing. With several testers you will hit "Too many attempts" quickly. Connect a free SMTP provider (Resend, Brevo or similar), then raise **Authentication → Rate Limits → emails per hour**.

## 2. Run the SQL

**SQL Editor → New query**, paste and **Run**, in this order:

1. `supabase/migrations/0001_auth_and_profiles.sql`: profiles, preferences, security rules, sign-up trigger, login lockout.
2. `supabase/migrations/0002_cleanup_unverified_accounts.sql`: first enable **Database → Extensions → pg_cron**, then run this. It deletes accounts never verified after 7 days (FR-03).

3. `supabase/migrations/0003_align_existing_profiles.sql`: upgrades a `profiles` table that existed before 0001 (keeps its data) and fixes the sign-up trigger. Fixes **"Database error saving new user"**.

4. `supabase/migrations/0004_profile_setup_history_and_account.sql`: profile setup and edit functions, weight/height history, profile photos (storage bucket), preferences sync and account deletion. **Required for profile setup to save.**

All four are safe to run again.

## 3. Run on your phone (Expo Go)

```powershell
cd apps/mobile
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS). The phone and PC must be on the same Wi-Fi.

## 4. Build an APK for other phones (EAS)

One-time setup:

```powershell
npm install -g eas-cli
```

```powershell
cd apps/mobile
eas login
eas init
```

The `.env` file is not uploaded to the build servers (it is git-ignored), so store the two values in EAS once:

```powershell
eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR-PROJECT.supabase.co" --visibility plaintext
```

```powershell
eas env:create --environment preview --name EXPO_PUBLIC_SUPABASE_KEY --value "sb_publishable_..." --visibility plaintext
```

Build the APK (about 10–20 minutes in the cloud):

```powershell
eas build --platform android --profile preview
```

When it finishes, EAS prints a link and a QR code. Open it on any Android phone to download and install the APK. Testers may need to allow "Install unknown apps".

## 5. Test checklist

| # | Scenario | Expected |
| --- | --- | --- |
| 1 | Fresh install | Splash (logo + waves) → onboarding → swipe a short way to change slides |
| 2 | Sign up with your email | Code screen; email arrives with a 6-digit code |
| 3 | Enter a wrong code | Boxes shake, clear, "That code is incorrect or has expired." |
| 4 | Enter the right code | Profile setup opens |
| 5 | Close the app on the code screen, reopen | Returns to the code screen |
| 6 | Finish profile setup | App tabs open; Profile tab shows your name and email |
| 7 | Close and reopen the app | Splash → straight into the app (no sign-in) |
| 8 | Turn on airplane mode, reopen | Still opens into the app (offline) |
| 9 | Sign out, sign in with a wrong password 5 times | 5th attempt: "Try again in 15 minutes." |
| 10 | Sign up again with the same email | "An account with this email already exists." |
| 11 | Forgot password → code → new password | "Password updated", then the app opens; old password no longer works |
| 12 | Profile → Password & security → change password | Wrong current password is rejected; success signs out other devices |
| 13 | Sign out of all devices | Every device returns to sign-in |
| 14 | Any auth action in airplane mode | "You're offline" pill and a clear message |
| 15 | Resend code twice quickly | Second resend shows a countdown |
