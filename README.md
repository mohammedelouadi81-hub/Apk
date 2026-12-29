# Apex District for Android

This package keeps the supplied Three.js game and adds an installable, landscape PWA shell, offline app-shell caching, and install icons. The original race, time attack, drift, free-roam, camera, day/night, sound, and keyboard/touch features remain in `index.html`.

## Test the PWA

Serve this folder over HTTPS (or `localhost` during development). For a local smoke test, run `python3 -m http.server 8080` from this folder and open `http://localhost:8080` in Chrome. A service worker will cache the app shell and cache the Three.js CDN script after it loads successfully. The first visit therefore needs internet access; after that, the game can start offline. The optional Google Font falls back to a system font when offline.

PWA installation, orientation locking, fullscreen and WebGL are browser/device-dependent. On Android, open the hosted site in Chrome, rotate to landscape, and start a mode to enter the game. The manifest requests fullscreen and landscape; the game also requests fullscreen and locks orientation when supported.

## Build an Android APK (Trusted Web Activity)

A PWA does not itself produce an APK. To make a Play-ready Android package, host the contents of this folder at a stable **HTTPS origin** first. A Trusted Web Activity (TWA) wraps that hosted PWA and uses Digital Asset Links to verify ownership of the website.

1. Install Node.js and the Android SDK (including build-tools/platform-tools), then install Bubblewrap:

   ```sh
   npm install --global @bubblewrap/cli
   ```

2. Initialize the Android wrapper from the deployed web manifest:

   ```sh
   bubblewrap init --manifest https://YOUR_DOMAIN/manifest.json
   ```

   Use a unique application ID you control (for example `com.example.apexdistrict`) and the deployed HTTPS origin. Keep the generated Android project outside the web root.

3. Build the APK:

   ```sh
   cd apex-district
   bubblewrap build
   ```

   Follow the prompts to create or select a signing key and keep the keystore and passwords safe. Bubblewrap reports the generated APK path. For Google Play, generate an Android App Bundle if prompted/required by your Bubblewrap version; retain the same signing identity for updates.

4. Publish the generated Digital Asset Links file at:

   ```text
   https://YOUR_DOMAIN/.well-known/assetlinks.json
   ```

   It must name the exact package ID and SHA-256 fingerprint for the signing certificate used by the installed APK. Bubblewrap can generate or report the statement. The `assetlinks.example.json` file is a template only; replace all placeholders and do not publish it unchanged. Without a matching statement, Android opens the site with browser UI instead of a verified fullscreen TWA.

The APK depends on the hosted website remaining available. Test the installed app on a physical Android device, including landscape launch, fullscreen, touch controls, offline startup after the first online launch, and audio.

## Files

- `index.html` — supplied game with PWA metadata and service-worker registration.
- `manifest.json` — fullscreen display, landscape orientation, app identity and icons.
- `service-worker.js` — app-shell caching and runtime caching for the existing Three.js CDN script.
- `icons/` — vector artwork and generated PNG app icons, including a maskable icon.
- `tools/generate-icons.mjs` — regenerates the PNG icons using only Node.js built-ins.

The game already lowers its render pixel ratio on sustained slow frames and merges static city geometry to reduce draw calls. Those optimizations are retained.
