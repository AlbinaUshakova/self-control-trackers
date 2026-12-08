# Release QA — 1.0.0 (1)

Mark only checks that were actually performed. Preparation results are recorded in `app-store/VALIDATION.md`.

## Automated

- [ ] `npm ci` from a clean checkout.
- [ ] `npm test`: backup schema/roundtrip, malformed input, duplicate IDs, UTF-8 size, merge conflicts, CSV quoting and spreadsheet formula safety.
- [ ] `npm run check:app-store`: versions/identifiers, opaque 1024 icon, native sources/resources, privacy reason, no microphone/insecure-network permission, metadata limits, identical policy copies.
- [ ] `npm run build` and `npx cap sync ios`.
- [ ] Xcode Release archive for generic iOS device; no signing for engineering verification, production signing before upload.

## Runtime — iPhone and iPad, English and Russian

- [ ] Fresh offline first launch shows usable Today; no PWA install prompt in native app.
- [ ] Add meal/snack, edit note/time, cancel/save, delete/cancel; daily summary updates.
- [ ] Force-quit/reopen preserves records, goals and language. Upgrade over an earlier build preserves them too.
- [ ] Statistics only 7/14/21, default 7; Today contains daily statistics; day detail is read-only.
- [ ] Native CSV opens share menu, Save to Files creates readable Unicode CSV; cancellation works.
- [ ] JSON export/import with Files adds recent entries, keeps existing edits and restores null/disabled goals; invalid/expired backup leaves state unchanged.
- [ ] Move real-format demo data from browser to native using backup; no automatic sync promise.
- [ ] ChatGPT Cancel does not copy/open; Continue copies only today's notes and opens external fixed temporary URL; no data in URL. Confirm service's temporary-chat UI manually.
- [ ] Support, privacy and back links work offline; email opens a mail app when configured.
- [ ] iPad portrait/landscape, small iPhone keyboard, safe areas and scrolling; no horizontal overflow.
- [ ] VoiceOver labels, logical focus, dynamic text/zoom, contrast and 44pt controls.
- [ ] Device keyboard dictation works; EatLog requests no microphone/speech/ATT permissions.
- [ ] Storage failure message persists until saving recovers; failed native reads do not overwrite saved state.
- [ ] Retention is rolling 21 days; export copies have independent retention.

## Submission

- [ ] Apple Developer membership, team, bundle registration and private review contact.
- [ ] Native screenshots for required iPhone/iPad classes in both languages.
- [ ] Public /support and /privacy show current native-aware text and working email after deployment.
- [ ] Signed archive passes Organizer validation; framework privacy manifests/signatures included.
- [ ] TestFlight smoke test on physical iPhone; owner resolves availability, pricing, age questionnaire and EU trader status.
- [ ] Manual release selected; owner approves submission/release when ready.
