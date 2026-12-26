# SafeSafar — سفر، حفاظت کے ساتھ

**A synthetic-first, bilingual safety & journey-awareness demo for Punjab, Pakistan.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-safesafar--pk.vercel.app-0e4d3a?style=for-the-badge&logo=vercel&logoColor=white)](https://safesafar-pk.vercel.app)
[![CI](https://github.com/ImranMZ/safesafar-pk/actions/workflows/ci.yml/badge.svg)](https://github.com/ImranMZ/safesafar-pk/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-15.5.9-black?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.1-149eca?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-marigold)](LICENSE)

[![SafeSafar home screen](docs/screenshot-home.png)](https://safesafar-pk.vercel.app)

> **⚠️ SafeSafar is a demonstration, not an emergency service.**
> Every record, map point, scenario, patrol unit, facility, notification, and workflow is **fictional and synthetic**. Nothing in the app is a real incident, a safety rating, or a dispatch. In a real emergency call **Rescue 1122**, **Police 15**, or **Edhi 115**.

---

## What is SafeSafar?

SafeSafar explores how a calm, honest, privacy-respecting safety product for Punjab could feel — **without using a single real incident record**.

- **Synthetic by default** — every dataset is generated with a fixed seed and visibly labelled `synthetic` in the UI.
- **Private and local** — accounts, reports, contacts, rides and settings are simulated in the browser and stored only in `localStorage`. No GPS or device location is ever requested.
- **No safety scores** — SafeSafar deliberately does not rank areas, score routes, or predict crime.
- **Bilingual** — English UI with Urdu accents and Nastaliq typography.
- **Zero-config** — bundled data; no account, API key, or database required to start.
- **Emergency services first** — Rescue 1122, Police 15 and Edhi 115 are surfaced throughout the interface; the app never pretends to dispatch help.

## Highlights

| Area | What you can try |
| --- | --- |
| **Safety map** | Animated Leaflet map of fictional Punjab scenarios, hazards, facilities, corridors and patrol units, with layer filters and synthetic labelling |
| **Journey planner** | Plan driving, walking or cycling routes between places in Pakistan; save routes and places |
| **Safe Arrival** | Simulated ride-monitoring session with check-ins, progress and deviation previews |
| **SOS & contacts** | Trusted-contact preview, consent-based sharing screens, and prominent real emergency numbers |
| **Community** | Submit synthetic observations, browse reports, request simulated assistance, track notifications |
| **Simulated workspaces** | Resident, officer and admin roles — moderation queue, patrol duty, team, audit log, data health, scoring methodology |
| **Data & methodology** | Dataset explorer, integrity checks, provenance, and an open methodology page |

### Screenshots

| Home | Safety map |
| --- | --- |
| ![Home screen](docs/screenshot-home.png) | ![Safety map](docs/screenshot-safety-map.png) |

## Tech stack

- **[Next.js 15.5.9](https://nextjs.org)** (App Router) with **React 19**
- **TypeScript 5.8** (strict)
- **Tailwind CSS 3.4**
- **Leaflet + React Leaflet** with OpenStreetMap tiles
- **Motion** (Framer Motion) for animation with `prefers-reduced-motion` support
- **Zod** for schema validation
- Optional **Supabase** mirror (seeding script only; not needed at runtime)

## Getting started

**Requirements:** Node.js **22 or 24** (tested on 24.14.1) and npm.

```bash
git clone https://github.com/ImranMZ/safesafar-pk.git
cd safesafar-pk
npm ci
npm run dev
```

Open <http://localhost:3000>.

### Production build

```bash
npm run build
npm start
```

On Windows you can also double-click `run-localhost.bat`, which builds and starts the production server.

### Other scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run generate:synthetic` | Regenerate the synthetic dataset from its fixed seed |
| `npm run validate:synthetic` | Validate dataset record counts, schema and labels |
| `npm run seed:synthetic` | Optional: mirror the synthetic data into Supabase |

### Environment variables

The app needs **no environment variables** to run. Everything below is optional:

| Variable | When it is used |
| --- | --- |
| `NEXT_PUBLIC_MAP_TILES_URL` | Override the default OpenStreetMap tile URL template |
| `NEXT_PUBLIC_SUPABASE_URL` | Only for `npm run seed:synthetic` (server-side) |
| `SUPABASE_SERVICE_ROLE_KEY` | Only for `npm run seed:synthetic` (server-side, never commit) |

See [`.env.example`](.env.example). Never commit real credentials.

## Synthetic data

The bundled dataset (`src/data/synthetic/`) is **SafeSafar Synthetic Universe 2.0**:

- **12 Punjab districts** — Lahore, Faisalabad, Rawalpindi, Multan, Gujranwala, Sialkot, Bahawalpur, Sargodha, Sheikhupura, Rahim Yar Khan, Dera Ghazi Khan, Gujrat
- **2,214 synthetic records** across **12 datasets** — scenarios, map points, hazards, corridors, corridor hotspots, facilities, points of interest, patrol units, exhibition scenarios and notifications
- Deterministic generator seed: `20261221`
- Excluded from use as a live incident feed, real crime statistics, safety scoring, crime prediction training, or real emergency response

Regenerate or validate it any time:

```bash
npm run generate:synthetic
npm run validate:synthetic
```

An optional read-only Supabase migration lives in [`supabase/migrations/`](supabase/migrations/).

## Real external services

Only map and routing infrastructure talks to the outside world; every SafeSafar record remains synthetic:

- Map tiles: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Place search: [Nominatim](https://nominatim.openstreetmap.org) and [Photon](https://photon.komoot.io)
- Routing: [routing.openstreetmap.de](https://routing.openstreetmap.de)
- Fonts: served via `next/font` (Google Fonts at build time)

The `/api/places` and `/api/routes` routes proxy these services with input validation and in-memory rate limiting. On low-traffic demos, public rate limits may occasionally cause search to fall back to bundled places.

## Project structure

```text
src/
  app/
    (app)/          # 36 application pages (map, planner, SOS, workspaces, data)
    (auth)/         # Simulated auth screens
    api/            # /api/places and /api/routes proxies
  components/       # UI, map, journey planner, explorers
  data/synthetic/   # Bundled synthetic datasets + meta.json
  lib/              # Demo workspace state, synthetic provider, catalog, utils
scripts/            # Generator, validator, optional Supabase seeder
supabase/           # Optional read-only migration for seeding
docs/               # README screenshots
```

### Simulated behaviour

This is a **front-end demonstration**. There is no real backend, authentication or dispatch. Sign-in and all actions are simulated in React state and persisted to `localStorage` under `safesafar.demo.v1`. Use the in-app reset option to clear the workspace.

## Deployment

The live demo is hosted on **Vercel** at <https://safesafar-pk.vercel.app>. Pushes to `main` deploy automatically.

Any Node host works too:

- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Node: 22 or 24
- Required env vars: none

> The build fetches Google Fonts, so the build environment needs network access. Runtime search and routing depend on public OpenStreetMap services.

## Contributing

This project is a demonstration and design exploration. Issues and ideas are welcome — please keep the synthetic-first, privacy-respecting and "no safety scores" principles intact.

## License

[MIT](LICENSE) © 2026 ImranMZ

## Disclaimer

SafeSafar is a fictional demonstration workspace for Punjab, Pakistan. All scenarios, hazards, facilities, patrol units, requests, notifications, accounts and actions are synthetic or simulated. SafeSafar is **not** an emergency service, dispatch system, live incident feed, crime map, or safety scorer, and is **not connected to any real authority**. If you or someone else is in danger, contact **Rescue 1122**, **Police 15**, or **Edhi 115** immediately.
