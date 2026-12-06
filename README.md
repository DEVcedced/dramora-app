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

The repository contains the consumer-facing Next.js App Router frontend with Supabase passwordless authentication, a published drama catalog loaded from Postgres, genre filters, title search, persistent per-user watchlists, and episode listings in the drama detail modal.

The eight initial drama entries and their 116 episode metadata rows are seeded demonstration content, not licensed shows or playable media. Catalog and episode tables expose published rows publicly. Creator operations have been moved into the standalone private [DRAMORA Studio repository](https://github.com/DEVcedced/-dramora-studio). The consumer app no longer owns Studio routes or upload endpoints. Playback and AI recommendations are not yet integrated.


## Authentication and user library

The app uses Supabase passwordless email authentication. The sign-in page is available at `/auth`; the callback endpoint is `/auth/callback`. Signed-in users can add and remove catalog items from their private watchlist, which is loaded from `public.watchlist` on authentication.

In Supabase Dashboard, open **Authentication → URL Configuration** and add the local callback URL `http://localhost:3000/auth/callback` to the redirect URL allow list. Add the production callback URL after deploying the site. Configure the project Site URL to the production app origin.

The catalog uses stable text IDs and demonstration metadata. The watchlist is persistent per authenticated user and references existing catalog records. Playback progress storage is present, but actual video playback and progress reporting are not implemented until a licensed video provider is configured.

## Supabase setup

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` plus `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Never commit `.env.local` or a Supabase secret key. The repository includes browser/server Supabase clients, Next.js session-refresh middleware, and SQL migrations for per-user watchlists/playback progress plus the published drama and episode catalog. The catalog migration is `supabase/migrations/20261206130723_drama_catalog_and_episodes.sql`. The live project already has these migrations applied. Keep migration files in version control when changing the schema.


## Creator Studio

Creator management, administrator-only publishing, and Cloudflare Stream uploads live in the separate private [DRAMORA Studio repository](https://github.com/DEVcedced/-dramora-studio). Follow that repository's README for Studio setup. The consumer application retains the shared Supabase catalog and user-library schema.
