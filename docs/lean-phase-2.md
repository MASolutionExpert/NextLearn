# NextLearn phase 2 · 2027-01-01

Preview lean2 replaces modern39. No production deployment. No authored content migration or deletion. Eight existing preferences were Persian and none used retired languages. The public UI and API now support fa/en. Old browser preferences are validated. Importing an archive with retired learning outcome keys requires conversion first. Never drop existing translations automatically. The legacy authoring SDK only accepts English among these two locales pending the BYOK work.

## Validation

- Shared and email tsup, Nest build and workflow compilation, regenerated Swagger schemas and client, Vite production build and nginx validation. Source location warnings and large chunks remain.
- Preview HTTPS via local gateway, cold Chromium at 390 px, first login tab in 1415, 1494 and 1371 ms for fa, 1349 ms for en. Unsupported browser locale plus stored pl defaulted to fa. One dictionary per load. No external HTTP requests recorded. Separate network-idle sample 125 completed loads / 1065 KiB versus 129 / 1314 in phase 1. Generated precache 4 entries / 100.52 KiB versus 607 / 15028.01 KiB.
- RTL and LTR at 390 and 1440 px, anonymous reports redirect, authenticated isolated navigation and settings writes in both languages. External avatar requests disappeared after replacing Gravatar. All four font and four voice assets matched build bytes over HTTPS. Real microphone and external provider calls were not exercised.
- 76 web tests, 3 email tests and 30 isolated timed quiz cases passed. API unit run had 287 passes and one archive fixture failure. The corrected archive suite passed 33 tests including a new retired locale rejection check. Full monorepo E2E was not run.
- Rollback via previous compose tag modern39 and recorded private configuration. No secret material in Git.

## Phase 3

Remove ChatMessage from default navigation. Measure the matrix (435 to 2696 nodes), reports (151 ms maximum task), users (143 ms), dashboard (138 ms) and courses (125 ms) again under comparable conditions. These are isolated samples, not field INP. Profile table rendering and editor transactions before changing shared controls.
