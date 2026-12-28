# NextLearn provider migration

Phase 1 confines SDK imports to named exports in each runtime. Consumers still use
vendor-shaped types, enum values and error classes. Package coordinates remain
pinned in the workspace manifests and lockfile. This release requires the SDKs.
No database, external credentials, permissions or feature switches change.

| Capability | Version | Entry points relative to integrations/providers | Next contract tests |
|---|---|---|---|
| Tutorials | 0.2.0 | API guide, Node publisher providers/guide.mjs | Disabled state, search, tutorial version, publication retries |
| Content catalog | 0.2.0 | API content-marketplace | Browse, copy, access checks, signed downloads, updates |
| Competencies | 0.3.0 | API competencies | Tenant scope, learning events, limits, retries |
| Phishing training | 0.2.0 | API phishing-simulation | Report totals, event identity, webhook validation |
| AI and authoring | 0.9.0 | API luma, shared luma-contracts | Super-admin restriction, tenant identity, stream recovery, transcript compatibility |
| Voice UI and playback | 0.3.0 | Web voice and voice-core | Browser playback, session expiry, SDK CSS scan, dialog labels |

API modules live under apps/api/src, web under apps/web/app, and shared under
packages/shared/src. The shared barrel excludes provider internals. The publisher
runs from scripts/self-onboarding-publish without a TypeScript build. Tailwind
still scans the voice package for class names.

Start phase 2 with tutorials. HELPDESK_ENABLED defaults to true when absent.
HELPDESK_API_URL falls back to the original hosted catalog. Keep existing
deployments working while defining an explicit catalog for new installs.
Review CONTENT_MARKETPLACE_BASE_URL, COMPETENCIES_BASE_URL, PHISHING_BASE_URL
and LUMA_BASE_URL separately. Replace each named export with an owned contract
before removing the corresponding package. Keep provider enum comparisons,
including voice entitlement checks, covered until migrated.

Run python3 ops/check-providers.py before builds. The check scans static SDK
coordinates in JS and TS including tests and untracked non-ignored files.
It does not check network traffic or transitive dependency graphs.
Run the relevant client, service and UI tests and verify the packaged release.
Preserve old archive readers, calendar identifiers, transcript signatures and
session migration until the data compatibility phase.

For every phase, review touched Persian strings in context against the English
action, preserve interpolation and plural forms, and check mixed RTL and Latin
text. See https://www.w3.org/TR/alreq/ and https://www.i18next.com/translation-function/interpolation.
