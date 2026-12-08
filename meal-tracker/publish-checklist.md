# Publishing

## App Store

Use `app-store/SUBMISSION.md`, `app-store/metadata/`, `native-packaging-setup.md` and `release-qa-checklist.md`. A successful web build alone is not an iOS release. Never submit an unsigned archive or use browser screenshots as native screenshots.

## Web deployment

- Build and test the branch before merging into the Vercel production branch `main`.
- Check Today, edit modal, CSV export, JSON backup/import and existing localStorage migration on mobile and desktop.
- Confirm no horizontal overflow at 360, 390, 768 and 1024px.
- Public `/support` and `/privacy` must match the policy shipped in iOS.
- Check manifest, 192/512 icons, apple-touch-icon and service worker on the public host.
- Verify PWA offline launch after an initial online visit; iOS native offline launch uses bundled files instead.
- Smoke-check the public deployed URL. A branch/PR is not a production deployment.
