/**
 * Generate an over-the-air install page + manifest.plist for a SIGNED ad-hoc
 * IPA. The IPA and this folder must be hosted over HTTPS.
 *
 * Usage:
 *   npm run ota -- \
 *     --ipa-url https://example.com/LR-Events.ipa \
 *     --manifest-url https://example.com/ota/manifest.plist
 *
 * Or let the script build the manifest URL from a base URL:
 *   npm run ota -- --ipa-url https://example.com/LR-Events.ipa \
 *                  --base-url https://example.com/ota
 *
 * Only iPhones whose UDIDs are in the ad-hoc provisioning profile can install
 * the IPA. This is not a replacement for App Store review or notarization.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const appConfig = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8")).expo;

const args = {};
const argv = process.argv.slice(2);
for (let index = 0; index < argv.length; index += 1) {
  const token = argv[index];
  if (!token?.startsWith("--")) continue;
  const key = token.slice(2);
  const value = argv[index + 1];
  if (value && !value.startsWith("--")) {
    args[key] = value;
    index += 1;
  } else {
    args[key] = "true";
  }
}

const ipaUrl = args["ipa-url"];
if (!ipaUrl) {
  console.error(
    "Missing --ipa-url.\n\nExample:\n  npm run ota -- --ipa-url https://example.com/LR-Events.ipa --base-url https://example.com/ota",
  );
  process.exit(1);
}

const baseUrl = (args["base-url"] ?? "").replace(/\/$/, "");
const manifestUrl = args["manifest-url"] ?? (baseUrl ? `${baseUrl}/manifest.plist` : "");
if (!manifestUrl) {
  console.error("Missing --manifest-url or --base-url.");
  process.exit(1);
}

if (!ipaUrl.startsWith("https://")) {
  console.warn("Warning: iOS over-the-air install normally requires an HTTPS IPA URL.");
}
if (!manifestUrl.startsWith("https://")) {
  console.warn("Warning: iOS over-the-air install normally requires an HTTPS manifest URL.");
}

const name = args.title ?? appConfig.name ?? "LR Events";
const bundleId = appConfig.ios?.bundleIdentifier;
const version = appConfig.version ?? "1.0.0";
const buildNumber = args["bundle-version"] ?? appConfig.ios?.buildNumber ?? "1";
if (!bundleId) {
  console.error("app.json is missing expo.ios.bundleIdentifier.");
  process.exit(1);
}

function xmlEscape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>items</key>
  <array>
    <dict>
      <key>assets</key>
      <array>
        <dict>
          <key>kind</key>
          <string>software-package</string>
          <key>url</key>
          <string>${xmlEscape(ipaUrl)}</string>
        </dict>
      </array>
      <key>metadata</key>
      <dict>
        <key>bundle-identifier</key>
        <string>${xmlEscape(bundleId)}</string>
        <key>bundle-version</key>
        <string>${xmlEscape(buildNumber)}</string>
        <key>kind</key>
        <string>software</string>
        <key>title</key>
        <string>${xmlEscape(name)}</string>
      </dict>
    </dict>
  </array>
</dict>
</plist>
`;

const installHref = `itms-services://?action=download-manifest&url=${encodeURIComponent(manifestUrl)}`;

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#040A12" />
    <title>Install ${xmlEscape(name)}</title>
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 28px;
        background:
          radial-gradient(circle at 50% 0%, rgba(67,245,165,0.14), transparent 45%),
          #040a12;
        color: #f3f8ff;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .card {
        width: min(430px, 100%);
        padding: 32px 26px;
        border-radius: 28px;
        border: 1px solid rgba(148,178,214,0.18);
        background: #0a1626;
        box-shadow: 0 30px 80px rgba(0,0,0,0.5);
        text-align: center;
      }
      .radar {
        width: 74px;
        height: 74px;
        margin: 0 auto 18px;
        border-radius: 50%;
        border: 1px solid rgba(67,245,165,0.35);
        box-shadow: inset 0 0 0 12px rgba(67,245,165,0.05), inset 0 0 0 24px rgba(67,245,165,0.03);
        display: grid;
        place-items: center;
        color: #43f5a5;
        font: 700 20px ui-monospace, SFMono-Regular, Menlo, monospace;
        letter-spacing: 2px;
      }
      .kicker {
        margin: 0 0 8px;
        color: #43f5a5;
        font: 700 10px ui-monospace, SFMono-Regular, Menlo, monospace;
        letter-spacing: 2px;
      }
      h1 { margin: 0; font-size: 28px; letter-spacing: -0.5px; }
      .version { margin: 8px 0 24px; color: #8fa3bf; font-size: 13px; }
      .button {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        padding: 15px 18px;
        border-radius: 14px;
        background: linear-gradient(135deg, #5cffb8, #2bdd87);
        color: #04140c;
        text-decoration: none;
        font: 700 12px ui-monospace, SFMono-Regular, Menlo, monospace;
        letter-spacing: 1px;
      }
      .note {
        margin-top: 20px;
        color: #8fa3bf;
        font-size: 11.5px;
        line-height: 1.65;
        text-align: left;
      }
      .note strong { color: #f3f8ff; }
      .links {
        margin-top: 18px;
        padding-top: 16px;
        border-top: 1px solid rgba(148,178,214,0.14);
        display: grid;
        gap: 6px;
        text-align: left;
        font: 10px ui-monospace, SFMono-Regular, Menlo, monospace;
        color: #6f87a3;
        word-break: break-all;
      }
      a { color: #43f5a5; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="radar">LR</div>
      <p class="kicker">ROMANIA ON VATSIM</p>
      <h1>${xmlEscape(name)}</h1>
      <p class="version">Version ${xmlEscape(version)} (${xmlEscape(buildNumber)}) · ${xmlEscape(bundleId)}</p>
      <a class="button" href="${xmlEscape(installHref)}">INSTALL ON THIS IPHONE</a>
      <p class="note">
        <strong>Open this page in Safari on the iPhone.</strong> The iPhone must be
        registered in the ad-hoc provisioning profile used to sign this build.
        If installation fails, the device UDID is probably not included.
      </p>
      <div class="links">
        <span>IPA: <a href="${xmlEscape(ipaUrl)}">${xmlEscape(ipaUrl)}</a></span>
        <span>Manifest: <a href="${xmlEscape(manifestUrl)}">${xmlEscape(manifestUrl)}</a></span>
      </div>
    </main>
  </body>
</html>
`;

const outputDir = path.resolve(root, args.output ?? "ota");
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, "manifest.plist"), manifest);
fs.writeFileSync(path.join(outputDir, "index.html"), html);

console.log(`Wrote ${path.relative(root, path.join(outputDir, "manifest.plist"))}`);
console.log(`Wrote ${path.relative(root, path.join(outputDir, "index.html"))}`);
console.log("");
console.log("Next steps:");
console.log(`1. Upload ${path.relative(root, path.join(outputDir, "index.html"))} and manifest.plist to HTTPS storage.`);
console.log(`2. Keep the IPA reachable at: ${ipaUrl}`);
console.log(`3. Open the install page in Safari on a registered iPhone.`);
console.log("");
console.log("Only ad-hoc signed IPAs with the device UDID in the profile will install.");
