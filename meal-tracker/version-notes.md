# iOS preparation — 2026-12-08

- Native iOS storage, CSV/JSON system sharing and validated backup restore.
- Consent before the optional external ChatGPT handoff; custom meal editor.
- Approved icon and launch screen; app privacy manifest and shared Xcode scheme.
- Bilingual App Store metadata, native-aware policies, unsigned archive command and CI.
- See app-store/VALIDATION.md for actual checks and remaining submission blockers.

# Version Notes

## 2026-12-07 — simpler input and daily summary

- Removed the app microphone button and browser speech-recognition integration; standard keyboard dictation remains available through the text field.
- Moved the current-day summary to Today and removed the duplicate daily selector from Stats. Period choices are 7, 14, and 21 days, defaulting to 7.
- Kept the ChatGPT feature hint visible for an empty diary.

## 2026-12-07 — voice input

- Added editable Russian/English meal dictation using the browser speech API, with stop, permission/error feedback, and a keyboard-dictation hint when unsupported.
- Existing draft text is preserved; interim recognition updates do not duplicate words. Recording stops when leaving the screen or hiding the app.
- Added a short ChatGPT feature hint for an empty Today screen.
- Documented browser speech processing and audio handling on the privacy pages.
- Added lifecycle tests for dictation, including late results, manual-edit cancellation, stop, silence, permission failure, and start failure.

## 2026-12-07 — visual refresh

- Refreshed Today, Stats, and Goals with warm light surfaces and a plum accent.
- Matched support and privacy pages, contact links, and footer actions to the same theme; localized footer labels.
- Removed repeated input hints and shortened goals and export copy.
- Added consistent card, button, empty-state, snack badge, and dialog styles.
- Kept existing meal and goal storage keys, data formats, calculations, and retention unchanged.
- Added keyboard tab navigation, localized action labels, and dialog focus handling.
- Replaced the illustrated avatar icon with a clear plate-and-cutlery mark across web/PWA sizes.
- The macro-analysis link now opens a temporary ChatGPT chat and copies a shorter bilingual prompt requesting daily totals and up to two suggestions.
- Matched the PWA theme color to the new app shell and bumped the offline cache version.
- Verified the production build and TypeScript checks, Russian and English layouts, mobile and desktop views, meal/snack entries, goals, day details, persisted entries after reload, and the clipboard/temporary-chat flow on the Vercel preview.

## 2026-08-04

- Added public support and privacy pages.
- Added public support email `madebyalbi@gmail.com`.
- Added support and privacy links inside the app footer.
- Moved install help to an explicit on-demand action instead of auto-opening onboarding.
- Added safe-area-aware padding for the app shell and detail screen.
- Made the day detail view read-only to match the baseline stats flow.
- Increased mobile tap targets for language switch, row actions, period filters, and footer links.
- Raised editable input text to 16px to avoid iPhone auto-zoom.
- Reduced aggressive word breaking for long text to better match the content rules baseline.
- Added publish and release QA checklists plus store-facing documentation stubs.
- Public deploy smoke-check is still required before release.
