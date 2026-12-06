# DRAMORA Android

Native Android client for DRAMORA, built with Kotlin, Jetpack Compose, Material 3, and Supabase Auth.

## Open the project

Open the `android/` directory in Android Studio. Use JDK 17 and install Android SDK Platform 36.

## Configure Supabase

Do not commit credentials. Supply the project URL and publishable key as Gradle properties:

```properties
DRAMORA_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
DRAMORA_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
DRAMORA_API_BASE_URL=https://YOUR_DEPLOYED_DRAMORA_DOMAIN
```

For local development, put these values in your user-level `~/.gradle/gradle.properties` (recommended) or pass them to Gradle with `-P`:

```bash
./gradlew :app:assembleDebug \
  -PDRAMORA_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
  -PDRAMORA_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY \\
  -PDRAMORA_API_BASE_URL=https://YOUR_DEPLOYED_DRAMORA_DOMAIN
```

The publishable key is intended for client applications. Never put a Supabase secret/service-role key in the APK. Enforce authorization with Postgres RLS and server-side endpoints.

## Current scope

- Native Compose sign-in and registration screens.
- Supabase email/password authentication.
- Email-verification-aware registration messaging.
- Authenticated Supabase catalog and episode listings.
- Cloudflare Stream HLS playback using short-lived signed tokens issued by the server.
- Configuration is injected at build time and is not committed.

## Playback backend configuration

Set `DRAMORA_API_BASE_URL` to the deployed Next.js DRAMORA origin. The app sends its Supabase access token to `/api/playback`. The server validates the user, checks publication status, reads private media metadata with the server-only Supabase secret, and requests a short-lived Cloudflare Stream token. Configure `SUPABASE_SECRET_KEY`, `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_STREAM_API_TOKEN` only in the Next.js hosting environment. Never put these server credentials in the APK. Cloudflare Stream videos must reach `ready` through the existing signed webhook before playback is granted.

DRAMORA Studio remains a separate native milestone. Admin authorization must be checked against the authenticated user's server-side allowlist; hiding a button in the app is not authorization.

## Build

Requires Android Studio with Android SDK 36 and JDK 17:

```bash
./gradlew :app:assembleDebug
```
