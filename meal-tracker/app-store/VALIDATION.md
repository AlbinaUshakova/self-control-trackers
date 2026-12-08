# Preparation validation — 2026-12-08

Status: iOS preparation branch; not ready for App Store submission until the unchecked runtime and account steps below pass.

## Passed locally

- 11 Node.js tests: JSON roundtrip/empty transfer, schema and input rejection, duplicate IDs, timestamps/goals, UTF-8 size limit, unknown-field removal, merge conflict handling, Unicode/multiline CSV and spreadsheet formula prefixes.
- TypeScript and Vite production build; Capacitor iOS sync.
- App Store source checks: 1024 opaque icon, matching app versions, bundle ID, privacy resource/reason, custom bridge, metadata lengths, matching bilingual policy copies, no live server URL or microphone permission.
- `plutil -lint` for Info.plist, PrivacyInfo.xcprivacy and the Xcode project; `git diff --check`.
- Xcode 26.3 Debug build for iPhone 17 Pro Simulator succeeded. A launch-screen runtime-attribute error found by Xcode was fixed before the successful build.
- The actual native Today screen was observed with the approved icon, app header, meal input, daily summary and empty-state ChatGPT hint. No web/PWA installation dialog appeared.
- The built .app contains bundled web resources and the app, Capacitor and Cordova privacy manifests.

## Unresolved / not claimed as passed

- Repeated simulator launches were slow or blank and Xcode/Simulator accessibility became unresponsive. Logs include WebKit process-unresponsive messages. The cause has not been established; a complete runtime smoke test must pass on a stable simulator and physical device before release.
- Add/edit/delete, persistence after force-quit/upgrade, native Files sharing and backup import, native ChatGPT confirmation/cancel, iPad layout/rotation, VoiceOver and offline behavior have not completed end-to-end validation in this session.
- Native store screenshots are not included as completed assets. Capture them from the verified current iPhone/iPad build in both languages; see SUBMISSION.md.
- Local command-line archive was blocked while SwiftPM attempted to write diagnostic caches outside the writable workspace. The automated GitHub workflow builds an unsigned Release archive on macOS with Xcode 26.3; its run is separate evidence and must be checked.
- No Apple Developer membership/team, signing, Organizer validation, App Store Connect record, TestFlight upload or App Review approval. The account owner confirmed membership is not active yet.
- Native-aware public support/privacy pages are in this branch. Production URLs must be rechecked after this branch is reviewed and deployed.

An unsigned archive verifies compilation only. It cannot be uploaded to App Store Connect or installed as a distribution IPA. Do not mark account, screenshot or runtime checks complete based on a successful web/native compilation.
