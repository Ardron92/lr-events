# LR Events

A native iPhone app for VATSIM events in **Romania** and **Chișinău**, built with
Expo + React Native. It turns the myVATSIM event feed into a focused, radar-styled
briefing screen and pulls live ATC bookings from VATSIM's central booking system.

> Romania is detected from the **LR** ICAO prefix (LROP, LRCL, LRTR, LRIA, …).
> Chișinău is **LUKK**, in the LUUU FIR also covered by vACC Romania.

## What it does

- Fetches `https://my.vatsim.net/api/v2/events/latest` and keeps only events that
  touch an LR airport or LUKK.
- Shows the next event as a hero card with a countdown, banner, airports and
  booking count, followed by a timeline grouped by month.
- Opens a full briefing sheet with:
  - Zulu + Europe/Bucharest times and duration
  - every event airport (tracked airports first, partner airports for context)
  - the event's ATC bookings, controller rating and CID
  - the organiser's markdown briefing with tappable links
  - live ATC positions when the event is happening now
- Fetches central bookings from
  `https://atc-bookings.vatsim.net/api/booking?callsign=LR,LUKK,LUUU` and matches
  them to the event by airport/FIR and time overlap.
- Shows **live ATC** in Romania/Chișinău from
  `https://data.vatsim.net/v3/vatsim-data.json`.
- Adds controller ratings from `https://api.vatsim.net/v2/members/{cid}`.
- Caches the last good feed on-device, so the app still opens offline.
- Pull to refresh, retry states, haptics, animated radar sweep, glass buttons and
  an app icon generated from the same design system.

## Screens

| Home | Event briefing |
| --- | --- |
| ![Home](docs/home.png) | ![Detail](docs/detail.png) |

## Run it on your iPhone (no Mac required)

1. Install **Node.js 20+** on this PC (the current LTS is fine).
2. Install **Expo Go** from the App Store on your iPhone.
3. From this folder:

   ```bash
   npm install
   npx expo start
   ```

4. Make sure the iPhone and PC are on the same Wi-Fi, then scan the QR code
   shown in the terminal with the Camera app. It opens in Expo Go.
5. If the phone cannot reach the PC, allow Node through the Windows firewall or
   use `npx expo start --tunnel`.

Useful checks:

```bash
npm run typecheck   # TypeScript
npm run verify      # live smoke test against myVATSIM + booking API
```

The first successful fetch is cached, so subsequent launches paint immediately
and then refresh in the background.

## Install as an IPA (no App Store)

iOS will not install a bare `.ipa` by tapping it — every build must be signed for
the device. There are two practical routes:

### Free: unsigned IPA + Sideloadly (your own iPhone)

1. Push the project to GitHub and run **Actions → Build unsigned iOS IPA → Run
   workflow**. The workflow uses a macOS runner and uploads
   `LR-Events-unsigned.ipa` as an artifact.
2. On Windows, install iTunes/Apple Devices + [Sideloadly](https://sideloadly.io),
   connect the iPhone, drag in the IPA, enter your Apple ID, and install.
3. Trust the developer certificate in **Settings → General → VPN & Device
   Management**.

A free Apple ID profile expires after 7 days and is limited to 3 apps and your own
devices. Re-sideload to refresh. No Mac and no Apple fee required.

### Paid: ad-hoc IPA for other people (recommended for sharing)

Requires the **Apple Developer Program (€99/year)**. EAS creates a signed ad-hoc
IPA for up to 100 registered iPhones, valid for a year:

```powershell
npm install -g eas-cli
eas login
eas init
eas device:create                  # send the URL/QR to each tester
eas build -p ios --profile preview # downloads a signed .ipa + install link
```

Testers install from the EAS link, or you send the `.ipa` and they use
Sideloadly/Apple Configurator. New devices require a rebuild or
`eas build:resign`.

**Full walkthrough, EU/DMA notes and troubleshooting:**
[`docs/IPA-GUIDE.md`](docs/IPA-GUIDE.md)

### App Store (optional)

If you later change your mind:

1. Change `expo.ios.bundleIdentifier` in `app.json` from `ro.lrevents.app` to a
   bundle ID you own.
2. Run `eas build -p ios --profile production`.
3. Run `eas submit -p ios --profile production`.

`eas.json` contains development, preview and production profiles.

### Self-hosted OTA install page

For a signed ad-hoc IPA hosted on your own HTTPS storage:

```powershell
npm run ota -- `
  --ipa-url "https://your-host/LR-Events.ipa" `
  --base-url "https://your-host/ota"
```

This writes `ota/manifest.plist` and `ota/index.html`. Open the page in Safari on a
**registered** iPhone. The IPA and manifest must be HTTPS. The script and workflow
are explained in the IPA guide.

## Project layout

```
App.tsx                     Fonts, feed state, home + detail modal
src/
  theme.ts                  Night-flight-deck design tokens
  fonts.ts                  Only the 7 font weights we use
  types.ts                  myVATSIM / booking / live data types
  lib/
    api.ts                  Fetching, caching, member ratings
    airports.ts             LR/LUKK detection, airport + FIR metadata
    dates.ts                Safe VATSIM date parsing, zulu/local formatting
    events.ts               Event filtering, booking matching, roles/ratings
    links.ts, haptics.ts
  hooks/
    useFeed.ts              Cached feed + bookings + live + members
    useNow.ts               Shared countdown clock
  components/               Radar, hero, cards, booking rows, rich text…
  screens/                  HomeScreen, EventDetailModal
scripts/
  verify-feed.ts            Live data smoke test
  make-assets.py            Regenerates icon/adaptive icon/favicon
  make-ota.mjs              Generates manifest.plist + install page
  dev-proxy.mjs             Optional CORS proxy for the web preview
  phone-preview.html        iPhone frame for the web preview
.github/workflows/
  ios-unsigned.yml          Cloud build for the unsigned IPA (free route)
docs/
  home.png, detail.png      Screenshots
  IPA-GUIDE.md              Sideloading / ad-hoc / EU distribution guide
```

## Data notes and limitations

- **Bookings are central-system bookings only.** A controller may still staff a
  position without creating a central booking, and some vACCs use local booking
  tools. The app explicitly says this in the UI.
- The central booking API has a **substring** callsign filter. Asking for `LR`
  also returns positions such as `EDWW_ALR_CTR`; the app filters those out with a
  prefix check.
- VATSIM's event endpoint is rate-limited (60 requests/minute). The app makes one
  event request, one booking request and one live-data request per refresh.
- Times are shown in **UTC (zulu)** and **Europe/Bucharest** local time.
- This is an unofficial companion app. Event and booking data belong to VATSIM
  and its divisions. Not affiliated with VATSIM, ROMATSA or any real-world ANSP.

## Optional browser preview

`expo export --platform web` produces a browser build. The booking and member
APIs do not send CORS headers, so a tiny local proxy is included:

```bash
npm run proxy
```

Then in a second terminal (PowerShell):

```powershell
$env:EXPO_PUBLIC_BOOKINGS_BASE="http://localhost:8787/api"
$env:EXPO_PUBLIC_MEMBERS_BASE="http://localhost:8787/v2"
npx expo start --web
```

Then open the printed localhost URL. Native builds ignore these variables and
call VATSIM directly.

## Ideas for the next iteration

- Watch/favourite specific airports and filter by FIR.
- Local notifications 30 minutes before a watched event.
- "I'm flying" flight-plan helper with route suggestions.
- A real map view of the event airports.
- vACC Romania local event feed in addition to myVATSIM.
