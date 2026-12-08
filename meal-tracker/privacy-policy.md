# Privacy implementation record

User-facing policy: `public/privacy.html`, mirrored at `privacy.html`. Support: `public/support.html`, mirrored at `support.html`. Both are bilingual, bundled for offline access, and published on Vercel at `/privacy` and `/support` after the branch is deployed.

- Native: UserDefaults snapshot, local web cache; web: browser localStorage. Same legacy keys and entry format.
- Stored values: food notes, timestamps, snack flags, goals, language, local notice flags.
- Rolling retention: 21 × 24 hours, pruned on load and add/import; no background deletion guarantee.
- No account, backend meal database, analytics, advertising, HealthKit, microphone or tracking SDK.
- User-selected CSV/JSON exports can be saved/shared elsewhere; copies have independent retention. JSON contains entries and goals, not login information.
- Optional ChatGPT action requires confirmation on iOS, copies notes locally, opens a fixed external URL, and leaves paste/send to the user. OpenAI does not receive notes automatically from EatLog. Clipboard behavior and device backups follow OS settings.
- Privacy manifest: no tracking/collected types; accessed API UserDefaults with CA92.1.
- Proposed App Privacy response: Data Not Collected for the audited native app. Reassess after any future integration. Optional support email and public website hosting are described in the policy; no in-app automatic collection is hidden behind that response.
- Deletion: individual meals or Clear history; preferences remain until changed/removing app data. Exports and OS/cloud backups must be managed separately by the user.
- Support: madebyalbi@gmail.com. No personal review contact number or legal seller identity is invented or committed.

Check the generated archive privacy report and the exact questions in App Store Connect before final attestation. Source audit is not an App Store validation result.
