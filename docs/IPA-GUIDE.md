# Installing LR Events as an IPA

iOS does not have an "install from file" switch. Every app must be signed for the
device it runs on. That is why a bare `.ipa` cannot simply be emailed and tapped —
the phone will refuse it. This guide covers the two routes that actually work
without the App Store.

| | Free route | Paid route |
| --- | --- | --- |
| Cost | €0 | €99/year Apple Developer Program |
| Build | GitHub Actions (unsigned IPA) | EAS Build (signed IPA) |
| Who can install | Your own devices, each signed with your free Apple ID | Up to 100 registered iPhones per year |
| Validity | **7 days**, then re-sign | Up to **1 year** |
| Mac required | No | No (EAS builds in the cloud) |
| Good for | Testing on your own iPhone | Sharing with VATSIM friends/testers |

> **EU note:** The Digital Markets Act now allows alternative app marketplaces and
> web distribution in the EU, but Apple still authorizes the developer and requires
> notarization. Eligibility includes criteria such as a financial audit, VC funding,
> a stock listing, or 1M annual installs. It is not a shortcut for sharing an
> arbitrary IPA. For a small VATSIM app, use one of the two routes above.
> Apple's rules: <https://developer.apple.com/support/web-distribution-eu/>

---

## Route 1 — Free: unsigned IPA + Sideloadly

This is the route to use if you only need the app on **your own iPhone** (or a
device you physically control) and do not want to pay Apple.

### 1. Build the unsigned IPA in GitHub Actions

The project contains `.github/workflows/ios-unsigned.yml`.

1. Create a GitHub repository and push this project. **A public repository gets
   free macOS runner minutes; a private repository uses your included minutes**
   (macOS minutes count at a multiplier). The build takes roughly 10–20 minutes.
2. On GitHub, open **Actions → Build unsigned iOS IPA → Run workflow**.
3. When it finishes, open the run and download the **LR-Events-unsigned-ipa**
   artifact. Unzip it; you get `LR-Events-unsigned.ipa`.
4. If the workflow fails, download the **xcodebuild-log** artifact and check the
   last errors. Most failures are a missing Pod or an Xcode/RN version mismatch.

You can also build it on any Mac with Xcode:

```bash
npx expo prebuild --platform ios
cd ios && pod install
# open the .xcworkspace in Xcode, set a free Personal Team,
# then Product → Archive → Distribute → Ad Hoc/Development
```

### 2. Install it on Windows with Sideloadly

You need:

- Windows PC
- iPhone + USB cable
- **iTunes** from apple.com (not the Microsoft Store stub) or the **Apple Devices**
  app — either installs the Apple Mobile Device drivers Sideloadly needs
- **Sideloadly** from <https://sideloadly.io>

Steps:

1. Connect the iPhone, unlock it, and tap **Trust**.
2. Open Sideloadly. Drag `LR-Events-unsigned.ipa` into the IPA box.
3. Enter your Apple ID. Sideloadly signs the app with a free Personal Team
   certificate.
4. Click **Start** and wait. The app installs to the home screen.
5. On the iPhone, open **Settings → General → VPN & Device Management**, tap your
   Apple ID under **Developer App**, and choose **Trust**.
6. Open **LR Events**.

### Free-account limits you should know

Apple's free Personal Team:

- expires the app after **7 days** — re-open Sideloadly and re-install to refresh;
- allows **3 apps per device**;
- allows **3 devices**;
- is for **your own devices only** — you cannot hand the signed app to someone else;
- does not support push notifications, in-app purchases, Sign in with Apple, etc.
  (LR Events does not need any of those).

If you send the **unsigned** IPA to a friend, they can repeat the Sideloadly steps
with their own Apple ID. That is still "their device, their signature"; it is not
a single file that installs for everyone.

### Updating

Download a new unsigned IPA and drag it into Sideloadly over the installed app.
Keep the same bundle identifier (`ro.lrevents.app`) so it upgrades in place.

---

## Route 2 — Paid: ad-hoc IPA via EAS (best for sharing)

This is the practical way to send one signed IPA to other people. Each iPhone must
be registered first. Apple allows up to **100 iPhones per membership year**.

### 1. Join the Apple Developer Program

Enrol as an individual at <https://developer.apple.com/programs/> (€99/year).
You need an Apple ID with two-factor authentication. You do **not** need a Mac.

### 2. Link the project to EAS

```powershell
npm install -g eas-cli
cd "C:\Users\andre\Documents\Default Project\lr-events"
eas login
eas init
```

`eas init` creates an Expo project and adds `extra.eas.projectId` to `app.json`.
The Expo account itself is free.

### 3. Register the iPhones

```powershell
eas device:create
```

Choose **Website** and send the generated URL/QR code to the testers. They open it
on their iPhone, install the registration profile, and their UDID is added to your
Apple account. You can also add a UDID manually in the Apple Developer portal under
**Devices**.

Only builds created **after** registration include the new device. On a brand-new
Apple membership, Apple can take 24–72 hours to process a new device; retry the
build after that.

### 4. Build the ad-hoc IPA

```powershell
eas build --platform ios --profile preview
```

- Log in to Apple when prompted.
- EAS creates the distribution certificate and an **ad-hoc provisioning profile**
  containing the registered UDIDs.
- Select the devices when prompted.
- The build page gives you a **downloadable .ipa** and an **install URL/QR code**.
  Testers whose UDIDs are in the profile can install directly from that link.

If you add devices later, run `eas device:create` and either rebuild or re-sign:

```powershell
eas build:resign
```

The command prompts for the build and signing profile. For non-interactive CI
builds, add `--refresh-ad-hoc-provisioning-profile` to `eas build` so the profile
device list is refreshed (EAS CLI 19.1+).

### 5. Send the file or the link

- **Easiest:** send the EAS install URL. EAS hosts the manifest for you.
- **As a file:** download the `.ipa` and send it. The recipient installs it with
  Sideloadly or Apple Configurator. It will only install on a registered device.
- **Self-hosted OTA:** use the included script:

  ```powershell
  npm run ota -- `
    --ipa-url "https://your-host.example/LR-Events.ipa" `
    --base-url "https://your-host.example/ota"
  ```

  This writes `ota/manifest.plist` and `ota/index.html`. Upload both plus the IPA
  to HTTPS storage (GitHub Pages, Netlify, Cloudflare Pages, S3…). Open
  `https://your-host.example/ota/` in **Safari** on a registered iPhone and tap
  Install. The manifest and IPA must be reachable over HTTPS.

  Be careful with public hosting: the ad-hoc IPA contains a provisioning profile
  with your testers' UDIDs. Use an unguessable path or private hosting.

### Validity and renewals

Ad-hoc profiles last up to a year. Before they expire, rebuild/re-sign and send the
new IPA. Apple's 100-device limit is per membership year; removing a device does
not immediately free a slot.

For every new build, bump `expo.version` and `expo.ios.buildNumber` in `app.json`
(for example `1.0.1` / `"2"`). iOS uses the build number to recognise updates; if
you keep it the same, an installed copy may not upgrade cleanly.

### If you need more than 100 testers

TestFlight is Apple's official beta channel and is **not** the public App Store.
With a paid account it supports up to 10,000 external testers, but builds expire
after 90 days and external testing goes through a beta review. Use it if you want
a link that anyone can install without collecting UDIDs:

```powershell
eas build -p ios --profile production
eas submit -p ios
```

Then add testers in App Store Connect → TestFlight. The app never has to be
released publicly on the App Store.

---

## Why not "just send the IPA"?

A signed IPA contains a provisioning profile that names:

- the app's bundle identifier,
- the certificate that signed it,
- the device UDIDs allowed to run it,
- an expiry date.

If any of those don't match the phone, iOS shows **Unable to Install** or
**App is not available**. There is no developer-mode toggle that bypasses this.
The free route is for your own device; the paid ad-hoc route is for registered
testers.

## Why not EU web distribution?

Apple's Web Distribution for the EU requires an authorized Apple Developer account
and eligibility such as a financial audit, VC funding, a stock exchange listing, or
one million first annual installs. It also requires notarization, a registered
domain, and App Store Connect setup. Alternative marketplaces (AltStore PAL,
Setapp Mobile, etc.) have similar requirements. Neither is a practical channel for
a small community app.

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| **Unable to Install** | Device UDID not in the ad-hoc profile. Register it and rebuild/re-sign. |
| **Untrusted Developer** | Settings → General → VPN & Device Management → trust your Apple ID. |
| **App is not available** | Free 7-day profile expired, or the certificate was revoked. Re-sign/reinstall. |
| **Sideloadly cannot find the device** | Install iTunes/Apple Devices drivers, unlock and trust the phone, try another cable/port. |
| **Maximum number of apps** | Free account limit (3 apps per device). Delete an old sideloaded app or use a paid account. |
| **Bundle ID already registered** | Change `expo.ios.bundleIdentifier` in `app.json`, then rebuild. |
| **GitHub build fails** | Check the `xcodebuild-log` artifact; usually CocoaPods or an Xcode version issue. |
| **EAS says no devices** | Run `eas device:create`; for a new membership wait 24–72 h, then rebuild. |
| **Install link opens nothing** | Open it in Safari, not an in-app browser. HTTPS is required. |

## Safety and terms

- Only distribute **your own** app. Do not share certificates, provisioning
  profiles, or Apple ID credentials.
- Avoid third-party "signing services" that use enterprise certificates. They
  violate Apple's terms, can be revoked at any time, and put your users at risk.
- LR Events is an unofficial VATSIM companion. Event and booking data belong to
  VATSIM and its divisions. It is not affiliated with VATSIM or ROMATSA.
