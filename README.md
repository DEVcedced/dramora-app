# DRAMORA

**Where Every Story Comes Alive.**

DRAMORA is an AI-powered drama streaming platform concept focused on making serialized stories easy to discover, personalize, and enjoy.

## Brand identity

- **Product name:** DRAMORA
- **Repository:** `dramora-app`
- **Positioning:** AI-powered drama and entertainment streaming
- **Tagline:** Where Every Story Comes Alive.
- **Brand personality:** Cinematic, modern, immersive, and accessible

## Visual direction

Use a dark cinematic interface that feels premium without copying Netflix or another streaming service.

| Token | Value | Usage |
|---|---|---|
| Background | `#09090F` | Main app background |
| Surface | `#171522` | Cards and navigation surfaces |
| Primary | `#8B5CF6` | Primary actions and highlights |
| Accent | `#E879F9` | Secondary highlights |
| Text | `#F8FAFC` | Primary text |
| Muted text | `#A1A1AA` | Supporting text |

Use a distinctive DRAMORA wordmark and an original play/story emblem. Keep the app icon legible at small sizes.

## Product direction

The initial product should prioritize:

1. A polished home screen with featured dramas and curated collections.
2. Search and genre/category discovery.
3. Drama detail pages with synopsis, cast, episodes, and metadata.
4. A reliable video player with resume progress and watch history.
5. User accounts, favorites, and continue-watching.
6. AI-assisted recommendations based on viewing preferences, with clear user controls.

## Recommended implementation principles

- Separate presentation, domain logic, and data access.
- Keep authentication and content authorization on the server.
- Store video assets in a dedicated streaming/CDN pipeline; do not serve large video files directly from the app server.
- Keep AI provider keys on the backend and validate all model-generated output.
- Track playback progress server-side when signed-in users expect cross-device continuity.
- Add accessibility, loading, empty, and error states from the start.

## Suggested delivery sequence

- [ ] Define the target platforms and technology stack.
- [ ] Build the responsive design system and navigation shell.
- [ ] Implement catalog, search, and drama detail screens using sample data.
- [ ] Add authentication and persistent user libraries.
- [ ] Integrate a licensed video catalog and playback pipeline.
- [ ] Add AI recommendations after the core discovery and playback flows are reliable.
- [ ] Add automated tests, analytics, monitoring, and production deployment.

## Important

DRAMORA is an independent product concept. Do not use Netflix logos, trademarks, copyrighted artwork, or unlicensed video content. Obtain appropriate distribution rights for every title before publishing it.


## Run locally

Requirements: Node.js 20.9 or newer and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Production build:

```bash
npm run build
npm run start
```

## Current implementation

The repository contains a responsive Next.js App Router frontend with Supabase passwordless authentication, a published drama catalog loaded from Postgres, genre filters, title search, persistent per-user watchlists, and episode listings in the drama detail modal.

The eight initial drama entries and their 116 episode metadata rows are seeded demonstration content, not licensed shows or playable media. Catalog and episode tables expose published rows publicly; RLS restricts draft visibility and content writes to allowlisted administrators. Content can now be managed through the private `/studio` Creator Studio. Video upload uses Cloudflare Stream direct creator uploads when server credentials are configured. Playback and AI recommendations are not yet integrated.


## Authentication and user library

The app uses Supabase passwordless email authentication. The sign-in page is available at `/auth`; the callback endpoint is `/auth/callback`. Signed-in users can add and remove catalog items from their private watchlist, which is loaded from `public.watchlist` on authentication.

In Supabase Dashboard, open **Authentication → URL Configuration** and add the local callback URL `http://localhost:3000/auth/callback` to the redirect URL allow list. Add the production callback URL after deploying the site. Configure the project Site URL to the production app origin.

The catalog uses stable text IDs and demonstration metadata. The watchlist is persistent per authenticated user and references existing catalog records. Playback progress storage is present, but actual video playback and progress reporting are not implemented until a licensed video provider is configured.

## Supabase setup

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` plus `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Never commit `.env.local` or a Supabase secret key. The repository includes browser/server Supabase clients, Next.js session-refresh middleware, and SQL migrations for per-user watchlists/playback progress plus the published drama and episode catalog. The catalog migration is `supabase/migrations/20261206130723_drama_catalog_and_episodes.sql`. The live project already has these migrations applied. Keep migration files in version control when changing the schema.


## Private Creator Studio

The private dashboard is available at `/studio`. Access is enforced server-side and through database RLS using `public.admin_users`; signing in alone does not grant administrator access.

1. Create or sign in to your owner account at `/auth`.
2. In the Supabase SQL Editor, add that authenticated account to the admin allowlist using its verified email:

```sql
insert into public.admin_users (user_id)
select id from auth.users
where lower(email) = lower('YOUR_VERIFIED_EMAIL')
on conflict (user_id) do nothing;
```

3. Sign out and sign back in, then open `/studio`.

Do not expose or grant browser access to Supabase secret keys. The webhook uses the server-only `SUPABASE_SECRET_KEY`.

### Cloudflare Stream configuration

Set these server environment variables in your hosting provider:

```dotenv
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_STREAM_API_TOKEN=
CLOUDFLARE_STREAM_WEBHOOK_SECRET=
SUPABASE_SECRET_KEY=
```

The Cloudflare API token needs Stream video create permissions for the target account. Configure the Stream webhook URL as `https://YOUR_DOMAIN/api/webhooks/cloudflare-stream` and use the webhook secret Cloudflare provides. The upload route creates a one-time direct upload URL; the browser never receives the API token. The webhook verifies the signature before marking media ready.

The Studio currently supports drama drafts, episode drafts, direct video upload, processing status, and publishing gates. Episodes can be published only after a verified Stream webhook marks their video ready; a drama can be published only after at least one episode is published. Signed playback URLs and the public player are a separate integration step.
