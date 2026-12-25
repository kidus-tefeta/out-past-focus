# Kidus Billionaire

A Mac desktop habit tracker (Electron + React + Vite) that connects to **all** your
Google Calendars — including secondary ones like “Habbits” — and shows how much of
your day you actually used vs. wasted.

## The model

- **Active window:** 4:00am → 11:00pm every day (19h).
- **Productive:** time covered by a calendar event inside the window (overlapping
  events are merged so they don't double-count).
- **Wasted:** empty gaps inside the *elapsed* part of the window.
- **Done:** an event that ran on its scheduled day.
- **Pushed:** a recurring event instance moved to a later day — its original slot
  shows up as a wasted gap.

## Features

- Google OAuth2 sign-in (loopback desktop flow), pulling from **every** calendar.
- Auto-pull on launch, manual refresh button, and an hourly background refresh.
- **Daily** — done%/wasted% rings, 3 colored bars (productive/wasted/done),
  timeline, and events split into DONE / WASTED GAPS / COMING UP by the current time.
- **Weekly** — 3 totals bars + a 7-day stacked breakdown.
- **Monthly** — 3 totals bars + 30-day heatmap + top 5 days + averages.
- Instagram-style circular profile photo (click to upload).
- Red 12-hour Eastern Time clock in the top bar.
- Full-screen dark layout, teal `#00ffcc` accent.

## Prerequisites

- Node 18+ (built with Node 26).
- A Google Cloud OAuth client (free) — see below.

## Google Cloud setup (one time)

1. Open [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create / pick a project, then **Enable APIs & Services → Google Calendar API**.
3. Configure the **OAuth consent screen** (External). Under **Test users**, add your
   own Google account (kept in "Testing" mode is fine for personal use).
4. **Create Credentials → OAuth client ID → Application type: Desktop app.**
5. Copy the **Client ID** and **Client Secret**.
6. Launch the app and paste both into the login screen (stored locally in your
   macOS user-data dir, never bundled).

The app uses the loopback redirect (`http://127.0.0.1:<random-port>`), which Google
allows automatically for Desktop-app clients — no redirect URI to register.

Scopes requested: `calendar.readonly`, `userinfo.email`, `userinfo.profile`.

## Develop

```bash
npm install
npm run dev          # Vite dev server + Electron with hot reload
```

## Package as a .app

```bash
npm run build        # builds the renderer, then electron-builder --mac (.dmg + .app)
# or, just the unpacked .app without a dmg:
npm run pack
```

Output lands in `release/`:
- `release/mac-arm64/Kidus Billionaire.app` (and/or `mac/`)
- `release/Kidus Billionaire-1.0.0-*.dmg`

> **App icon:** drop a `build/icon.icns` (1024×1024 source) to brand the bundle.
> Without it, electron-builder uses the default Electron icon.

## Where data lives

Tokens, credentials, cached events, and your profile photo are stored in
`~/Library/Application Support/Kidus Billionaire/kidus-billionaire.json`.
Disconnecting from Settings clears tokens and cached events.
