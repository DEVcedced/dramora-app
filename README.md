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

The repository now contains a responsive Next.js App Router frontend with a cinematic landing page, sample drama catalog, genre filters, title search, watchlist interactions, continue-watching preview, and drama detail modal.

The current catalog is demonstration data. Supabase SSR client setup and a private user-library database migration are now scaffolded. The database migration has not been applied to a live project yet. Authentication UI, a licensed streaming catalog, real video playback, and AI recommendations are not connected yet. The watchlist UI still uses in-memory demo state until it is wired to the authenticated user.


## Authentication and user library

The app uses Supabase passwordless email authentication. The sign-in page is available at `/auth`; the callback endpoint is `/auth/callback`. Signed-in users can add and remove catalog items from their private watchlist, which is loaded from `public.watchlist` on authentication.

In Supabase Dashboard, open **Authentication → URL Configuration** and add the local callback URL `http://localhost:3000/auth/callback` to the redirect URL allow list. Add the production callback URL after deploying the site. Configure the project Site URL to the production app origin.

The current catalog uses demo drama metadata and numeric demo IDs. The watchlist is persistent per authenticated user. Playback progress storage exists in the database, but actual video playback and progress reporting are not implemented until a licensed video source/player is connected.

## Supabase setup

Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` plus `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project. Never commit `.env.local` or a Supabase secret key. The repository includes browser/server Supabase clients, Next.js session-refresh middleware, and `supabase/migrations/20261206000100_user_library.sql` for per-user watchlists and playback progress. Apply the migration only after connecting the intended Supabase project.
