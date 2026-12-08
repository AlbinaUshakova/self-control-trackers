# EatLog for iOS

The iOS project is committed in `ios/App/App.xcodeproj`. Do not regenerate it with `cap add ios`: that would lose the custom bridge and launch screen. Open the shared `App` scheme.

- Bundle ID: `com.albinaushakova.eatlog` (keep stable after registration).
- Version/build: `1.0.0` / `1`; increment the build number before each App Store upload.
- Deployment target: iOS/iPadOS 15+, iPhone and iPad.
- Build tools: Node 22.18+ (24 recommended), npm, macOS, Xcode 26+ and iOS 26 SDK or newer. Use `npm ci` and the committed SwiftPM resolution.

```bash
cd meal-tracker
npm ci
npm test
npm run check:app-store
npm run build
npx cap sync ios
npm run cap:open:ios
```

`cap sync ios` bundles `dist`; there is no remote `server.url`. Native launch does not depend on Vercel or a service worker. Internet is needed for package resolution on a clean developer machine, not for the diary at runtime.

## Native functionality

`EatLogViewController` registers `EatLogNativePlugin` directly with Capacitor. No new third-party plugins are required.

- A complete snapshot in UserDefaults is the authoritative native store. Before rendering, it hydrates the existing localStorage keys used by React. First native launch adopts any existing local state; a read failure shows Retry instead of writing empty defaults. Writes are serialized and a saving failure is visible.
- CSV and JSON export use UIActivityViewController, with an iPad popover anchor. Temporary protected files are removed after sharing.
- JSON backups validate schema, timestamps, goals, duplicate IDs and file size. Import merges recent entries, keeps current edits on ID conflicts, and confirms restoring goals. This is the manual migration path from the website; browsers and native apps do not share storage.
- Optional ChatGPT handoff asks permission, copies food notes to the system clipboard, and opens an external temporary-chat link. No automatic OpenAI API call or food data in the URL.
- iOS has no PWA installation prompt, app microphone permission, ads, analytics or login requirement.
- The app privacy manifest declares UserDefaults reason CA92.1. Capacitor/Cordova framework manifests ship with the SDK; check the final archive privacy report as well.

## Archives

Without paid membership, compile/test in Simulator and make an unsigned archive:

```bash
npm run ios:archive:unsigned
```

The output in `artifacts/EatLog-unsigned.xcarchive` is an engineering artifact, not an installable IPA and not uploadable to App Store Connect.

After Apple Developer enrollment, add the Apple account to Xcode, register the bundle ID, and choose the corresponding team. No team ID, signing key or credential is committed.

```bash
EATLOG_TEAM_ID=YOURTEAMID npm run ios:archive
```

The script stops if the team ID is missing. It archives locally and does not upload or release anything. In Xcode Organizer, validate the signed archive, inspect its privacy report, and use Distribute App → App Store Connect. Follow `app-store/SUBMISSION.md` and the runtime checks before submitting.

A shell sandbox on the preparation machine blocked Xcode's global SwiftPM diagnostic cache and CoreSimulator service. Native compilation was performed through Xcode itself. Do not change signing, sandbox or dependency settings to work around that restriction. The GitHub workflow independently archives Release on a standard macOS runner; verify its result.
