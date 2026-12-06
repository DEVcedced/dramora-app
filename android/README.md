# DRAMORA Android

Native Android client for DRAMORA, built with Kotlin, Jetpack Compose, Material 3, and Supabase Auth.

## Open the project

Open the `android/` directory in Android Studio. Use JDK 17 and install Android SDK Platform 36.

## Configure Supabase

Do not commit credentials. Supply the project URL and publishable key as Gradle properties:

```properties
DRAMORA_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
DRAMORA_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

For local development, put these values in your user-level `~/.gradle/gradle.properties` (recommended) or pass them to Gradle with `-P`:

```bash
./gradlew :app:assembleDebug \
  -PDRAMORA_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co \
  -PDRAMORA_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

The publishable key is intended for client applications. Never put a Supabase secret/service-role key in the APK. Enforce authorization with Postgres RLS and server-side endpoints.

## Current scope

- Native Compose sign-in and registration screens.
- Supabase email/password authentication.
- Email-verification-aware registration messaging.
- Authenticated DRAMORA home shell.
- Configuration is injected at build time and is not committed.

The catalog, playback, and administrator-only Studio screens are planned follow-on milestones. Admin access must be checked against the authenticated user's server-side allowlist; hiding a button in the app is not authorization.

## Build

Requires Android Studio with Android SDK 36 and JDK 17:

```bash
./gradlew :app:assembleDebug
```
