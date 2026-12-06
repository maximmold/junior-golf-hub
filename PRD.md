# Product Requirements Document (PRD)
## Project: Junior Golf Hub (Charleston & South Carolina)
**Document Version:** 2.1  
**Date:** December 6, 2026  
**Status:** Active / Production (`main`)  
**Repository:** [github.com/maximmold/junior-golf-hub](https://github.com/maximmold/junior-golf-hub)  

---

## 1. Executive Summary & Vision

The **Junior Golf Hub** is a mobile-first web application and junior golf command center for **Owen Moldenhauer** and South Carolina junior golf families. It serves a dual purpose:
1. **Athlete Profile & Recruiting Showcase**: A clean, shareable landing page highlighting Owen's handicap, high school & tour honors, best rounds, and verified 2026 tournament results.
2. **Multi-Tour Schedule & Logistics Hub**: Aggregates **SCJGA**, **U.S. Kids Golf (Charleston Local Tour)**, and **HJGT** schedules—tracking multi-stage registration statuses, signup open/close windows, official event links, interactive course mapping, calendar `.ics` exports, and backward-calculated day-of departure itineraries.

---

## 2. Target Persona & Key Problems

### Target Users
- **Primary Athlete & Family (Owen Moldenhauer & Family)**:
  - **Profile**: Wando High School Freshman (Class of 2030), Mt. Pleasant, SC | Handicap Index `1.1` (Oct 2026) | USKG `Boys 13-14` / SCJGA `Boys 13-14 / 13-19` (`5,200–5,800 yds`).
  - **Home Base**: `2561 Rivertowne Pkwy, Mount Pleasant, SC 29466`.
- **Coaches, Extended Family, & Other Junior Golfers**: View accomplishments on the Profile tab, or switch players/home addresses for dynamic ETA calculation.

### Pain Points Solved
1. **Fragmented Tournament Information**: Consolidates SCJGA (BlueGolf), U.S. Kids Golf (Charleston Local Tour), and HJGT events with direct links to both registration portals and official event/tour pages.
2. **Missed Signup Windows & Deadlines**: Tracks both **Signup Open** and **Signup Close** dates (plus `TBA` states) across timeline cards, calendar grids, drawer views, and a dedicated "Next Sign-up" spotlight card.
3. **Complex Registration Lifecycles**: Competitive junior events involve waitlists, ranking-based approvals, backups, cancellations, and conflicts—requiring richer statuses beyond simple yes/no.
4. **Day-of Morning Logistics**: Automatically calculates exact home departure times from tee times, personalized warm-up buffers (`65 mins`), and curated Google Maps driving routes.
5. **Showcasing Results**: Provides an immediate, polished athlete resume and season performance snapshot as the app's landing experience.
6. **Zero-Backend Portability**: Runs completely client-side via GitHub Pages or as a single self-contained offline HTML bundle (`dist/standalone_junior_golf_hub.html`).

---

## 3. System Architecture & Core Capabilities

```mermaid
graph TD
    A[Junior Golf Hub Web App] --> P[Profile Landing Page & Hero Carousel]
    A --> B[Schedule, Filter & Sort Engine]
    A --> C[Calendar View w/ Signup Dates & Badges]
    A --> F[Keyless OSM / OpenTopoMap Course Map]
    A --> D[Travel & Day-of Departure Calculator]
    A --> E[Ingestion, Add Event & SCJGA Scraper]
    A --> G[Calendar .ics Exporter]

    P --> P1[6-Slide Touch/Auto Hero Carousel]
    P --> P2[Honors, Top Finishes, SCJGA & Wando HS Tables]

    B --> H["7 Multi-Select Statuses: Signed Up / Contingent / Considering / Open / Planned / Cancelling / Skipped"]
    B --> I["Dynamic Current/Future Month Pills + Sort (Date / Deadline / Distance)"]

    C --> C1["Signup Overlay Toggle: Both / Start Only / End Only / None"]
    C --> C2["Next Up & Next Sign-up Strip + Status Badges"]

    D --> K[Curated Google Maps ETAs from Rivertowne]
    D --> L[Dynamic Haversine + Lowcountry Road Fallback]
    D --> M["Tee Time - Warmup (65m) - Drive = Departure"]

    F --> F1[OpenStreetMap Tiles -> Auto Failover to OpenTopoMap]
    F --> F2[25mi & 50mi Rings + Map Date Presets]

    A --> N[Deployment: GitHub Pages CI/CD & Standalone HTML Bundle]
```

---

## 4. Key Feature Specifications

### 4.1. Athlete Profile Landing Page & Hero Carousel
- **Default Landing View (`viewMode = 'profile'`)**: Opens directly to Owen Moldenhauer's profile with a prominent **"View Tournament Schedule"** CTA button and hides schedule chrome (`StatsBar` and `FilterBar`) for a focused editorial layout.
- **Hero Carousel (`src/components/profile/HeroCarousel.tsx`)**:
  - 6 animated gradient highlight slides: *2026 All-Region Team*, *3rd Place Lake City (71)*, *3rd Place Myrtle Beach National (73)*, *US Kids Charleston Fall 2026 (2nd Place / Level 7 Priority)*, *Operation 36 Level 6 Graduate*, and *SCHSL State Qualifier (Varsity as 8th Grader)*.
  - Auto-advances every 5 seconds, pauses on hover, supports mobile touch-swipe navigation, arrow/dot controls, and respects `prefers-reduced-motion`.
- **Accomplishments & Results (`src/data/playerProfile.ts`, `src/components/profile/ProfileView.tsx`)**:
  - **Identity Card**: Name, Mt. Pleasant, SC, Wando High School Freshman (Class of 2030), Handicap Index `1.1` (Oct 2026).
  - **KPI Strip**: Best Round (`71`), Scoring Average (`80.33`), HCF Ranking (`225th`), Events Played (`20` in 2026).
  - **Honors & Achievements**: 6 milestone cards spanning SCHSL Varsity/All-Region, Operation 36 graduation, and USKG Priority Status.
  - **Top Finishes Grid & Result Tables**: Top 4 finishes, full **2026 SCJGA Results** table (9 events), **Wando High School 2026** table (3 events), and **Best Rounds Highlight** (`71 • 73 • 75 • 75`).

### 4.2. Multi-Tour Schedule & Expanded Registration Lifecycle
- **Supported Tours (`TourType`)**: `SCJGA`, `USKG` (scoped to Charleston Local Tour), and `OTHER` (e.g., `HJGT` College Prep).
- **Schedule Window (2026–2027)**: Curated current and upcoming schedule starting Nov 21, 2026 through Fall 2027 (past Aug–Nov 20, 2026 events pruned), covering Winter 2026/2027 Majors & Local Tour events (Cuthbert-Todd Hootie All Stars, Rose Hill Players Series, Ford-Picard Christmas Classic, USKG Westcott Plantation, Bobby D. Junior Classic) and Fall 2027 SCJGA Majors/Qualifiers.
- **10 Data Statuses / 7 Filterable Statuses**:
  - `registered` (`⭐ Signed Up` / `⭐ Accepted`)
  - `contingent` (`🔶 Contingent` / `🔶 Pending`)
  - `considering` (`💡 Considering`)
  - `not_registered` / `open` (`⛳ Open`)
  - `planned` (`📋 Planned`)
  - `cancel_pending` (`🚫 Cancelling`)
  - `skipped` (`⊘ Skipped`)
  - Plus `waitlist` (`⏳ Waitlist`) and `closed` supported in the data model and calendar badges.
- **Multi-Select Status Filtering**: Users can combine any subset of the 7 status pills simultaneously (e.g., `⭐ Signed Up` + `🔶 Contingent` + `📋 Planned`).
- **Official Event & Registration Links**: Separate `registrationUrl` and `officialUrl` fields render dedicated **"Event page"** / **"Tour page"** links on Timeline cards, Map popups, and the Details Drawer.

### 4.3. Signup Date Visibility, Deadlines & Spotlight Dashboard
- **Dual Registration Dates**: Tracks both `registrationOpenDate` (when signup opens) and `registrationDeadline` (when signup closes), with explicit **`TBA`** ("Date not yet announced") fallback cards in `TournamentDrawer.tsx` when dates are not yet published.
- **Eastern Time Accuracy**: All "today" comparisons and countdowns use `date-fns-tz` locked to `America/New_York`.
- **StatsBar 7-Card Overview (`src/components/layout/StatsBar.tsx`)**:
  1. **Upcoming Events** count
  2. **Signed Up** count (1-click quick filter)
  3. **Contingent** count (1-click quick filter)
  4. **Considering** count
  5. **Registered Travel** (total roundtrip miles)
  6. **Next Up Spotlight**: Prioritizes soonest `registered` → soonest `contingent` → soonest upcoming event, with relative countdown and drive ETA.
  7. **Next Sign-up Deadline Spotlight**: Surfaces the soonest upcoming deadline among non-registered events with urgency color coding (red `≤ 2d`, amber `≤ 7d`).
- **Card Deadline Urgency Badges**:
  - `🚨 Reg Closes Today!` (pulsing rose)
  - `⚡ Closes Tomorrow` (amber)
  - `⏰ Closes in Nd` (`≤ 5d`, amber)
  - `⏰ Reg Deadline: MMM d` (emerald/slate)
  - `🔒 Reg Closed` (muted slate)

### 4.4. Calendar View with Signup Overlays & Status Badges
- **Monthly Calendar Grid (`src/components/calendar/CalendarView.tsx`)**:
  - Month navigation (`Prev`, `Today`, `Next`) defaulting to the current month.
  - **Compact Next Up + Next Sign-up Strip**: Clickable quick-access bar at the top of the calendar.
  - **Signup Date Overlay Toggle (`SignupDateDisplay`)**: Switch between **`Both`** (default), **`Start Only`** (`DoorOpen`), **`End Only`** (`DoorClosed`), and **`None`**.
  - **Per-Day Counters & Rich Badges**: Displays event counts, signup counts, `2D` multi-day indicators, and color-coded registration status badges (`⭐ Accepted`, `🔶 Pending`, `⏳ Waitlist`, `📋 Planned`, `🚫 Cancelling`, `⊘ Skipped`).

### 4.5. Dynamic Filtering & Sorting Engine
- **Global FilterBar (`src/components/filters/FilterBar.tsx`)**:
  - Free-text search across tournament name, course, city, tour series, and notes.
  - `Upcoming Only` toggle and `Max Drive Time` filter (`30m`, `45m`, `1h`, `1.5h`, `2.5h`).
  - `Tour` (`All`, `U.S. Kids`, `SCJGA`, `HJGT / Other`) and `Format` (`All`, `1-Day`, `2-Day`) pills.
  - **Dynamic Current/Future Month Pills**: Automatically computes available months (`>= current YYYY-MM`, e.g., `Dec '26`, `Jan '27`, `Sep '27`, `Nov '27`) directly from the active tournament list—eliminating stale/past month buttons.
  - **3-Mode Sorting (`SortOption`)**:
    - `📅 Date`: Chronological by event start date (default).
    - `⏰ Deadline`: Soonest registration closing date first (events without deadlines sorted after dated events).
    - `🚗 Distance`: Closest driving distance from the active starting location.

### 4.6. Curated Google Maps Travel Engine & Day-of Departure Itinerary
- **34 Course Catalog (`src/data/courses.ts`)**: Includes Lowcountry, Midlands, Upstate SC, and NC venues (recently expanded with Palmetto Dunes Arthur Hills, Wild Dunes Resort, UNC Finley, and Westcott Plantation).
- **Curated Google Maps ETAs (`src/services/distanceService.ts`)**: Real-world distances and drive times from `2561 Rivertowne Pkwy, Mount Pleasant, SC 29466` for all 34 cataloged courses (including Palmetto Dunes Arthur Hills, Wild Dunes Resort, UNC Finley, and Westcott Plantation) when Owen/All Players is selected at Rivertowne.
- **Dynamic Fallback & Geocoding**: Automatically falls back to the calibrated Lowcountry Haversine + road-factor speed model (`38 / 48 / 58 mph` tiers + `3 min` buffer) for other golfers, custom addresses (geocoded via OpenStreetMap Nominatim), or user-added custom courses.
- **Drawer Status Management (`TournamentDrawer.tsx`)**: Exposes all 8 registration actions (`Signed Up`, `Contingent`, `Planned`, `Considering`, `Waitlist`, `Cancelling`, `Skipped`, and `Clear`) in a 4×2 selector grid with matching status badges.
- **Golfer Profiles & Warm-Up Buffers (`PlayerModal.tsx`)**: Configurable per-player `warmupMinutes` (default `65 mins` / `1h 5m` for Owen) with presets (`30m`, `45m`, `1h`, `1h 5m`, `1h 15m`, `1.5h`) and custom entry.
- **Tee Time Ingestion & Backward Departure Calculation**:
  - Inline tee time editor with quick presets (`8:30 AM` – `1:45 PM`) inside `TournamentDrawer.tsx`.
  - Computes:
    $$\text{Target Arrival Time} = \text{Tee Time} - \text{Warm-Up Buffer}$$
    $$\text{Recommended Departure Time} = \text{Target Arrival Time} - \text{Drive Time}$$
  - Rendered as a 3-step Travel & Departure Itinerary card (Depart Home → Arrive & Warm Up → Tee Off) with 1-click Google Maps and Apple Maps GPS deep links.

### 4.7. Interactive Course Map with Keyless Tiles & Failover
- **Keyless Basemap Architecture (`src/components/map/TournamentMap.tsx`)**:
  - Primary layer: Keyless **OpenStreetMap Standard** tiles (`tile.openstreetmap.org`).
  - Automatic failover: Monitors `tileerror` events and switches seamlessly to keyless **OpenTopoMap** tiles after 3+ failures—zero API keys required.
- **Spatial & Filtering Controls**:
  - Home pin with `25-mile` and `50-mile` dashed radius rings.
  - Color-coded tournament pins by tour & status (`★` Signed Up, `🔶` Contingent, `?` Considering) with rich popups containing ETA, Google/Apple Maps buttons, **Official event/tour page** link, and drawer trigger.
  - Built-in Map Date Filter bar (`All`, `7 Days`, `14 Days`, `30 Days`, dynamic future months, and expandable `Custom` date range pickers).

### 4.8. Responsive Mobile Navigation, Data Ingestion, Scraper & Calendar Export
- **Mobile-Responsive Header (`src/components/layout/Header.tsx`)**:
  - Eliminated horizontal overflow on narrow screens.
  - 4-column mobile view tab bar (`Timeline`, `Calendar`, `Map`, `Profile`) + compact overflow menu (`⋮`) for Home Location, Ingest Data, Export Calendar, and Add Tournament.
- **Data Management**:
  - **Bulk Ingestion (`IngestionModal.tsx`)**: Import registrations via CSV/JSON.
  - **Custom Event Creation (`AddTournamentModal.tsx`)**: Manually add qualifiers or tournaments.
  - **Live SCJGA BlueGolf Scraper (`scripts/scrape-scjga.js`)**: CLI tool (`npm run scrape:scjga`) parsing BlueGolf `bg-register-link` attributes (`data-regend`, `data-regstartdt`, `data-regfee`, `data-eurl`).
  - **Smart `.ics` Calendar Export (`src/services/calendarExport.ts`)**: Exports individual events or the entire filtered schedule with tee times, departure reminders, addresses, and links.

---

## 5. Technical Stack & Persistence

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React 18 + TypeScript 5.7 |
| **Styling** | Tailwind CSS 3.4 (dark Lowcountry golf theme) |
| **Icons & Effects** | Lucide React + Canvas Confetti |
| **Geospatial & Mapping** | Leaflet 1.9 + Keyless OSM / OpenTopoMap |
| **Date & Timezone Engine** | `date-fns` v4 + `date-fns-tz` v3 (`America/New_York`) |
| **Client Persistence** | Versioned `localStorage` (`v22`, resettable across `v1`–`v22`) |
| **Build & Bundling** | Vite 6 + Single-File HTML Bundler (`scripts/bundle-singlefile.js`) |
| **CI/CD & Hosting** | GitHub Actions (`checkout@v5`, `setup-node@v5` on Node 22, `deploy-pages@v5`) → GitHub Pages |

---

## 6. Verification & Quality Standards

- **Strict TypeScript Build**: `npm run build` (`tsc -b && vite build`) compiles cleanly with zero errors.
- **Offline Single-File Bundle**: `npm run bundle` generates a self-contained portable HTML bundle at `dist/standalone_junior_golf_hub.html`.
- **Automated Deployment**: Pushes to `main` (and manual `workflow_dispatch` runs) automatically build and deploy to GitHub Pages.
- **Mobile Layout Integrity**: Verified overflow-safe header, responsive filter wrapping, touch-swipe carousel, and `prefers-reduced-motion` support.

---

## 7. Future Roadmap

1. **Automated USKG & Multi-Tour Crawling**: Extend the BlueGolf scraper pattern to automatically refresh U.S. Kids Golf Charleston Winter/Spring schedules and signup dates as they move from `TBA` to announced.
2. **Dynamic Profile Stats & Score Logging**: Link the `ProfileView` results tables to live tournament records so post-round scores automatically update scoring average, best rounds, and event counts.
3. **Course Weather Forecasts**: Surface 7-day wind, rain probability, and temperature forecasts for upcoming rounds.
