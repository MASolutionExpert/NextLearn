# NextLearn compatibility and service independence

The release is built from this repository and its package lock. The installer uses prebuilt application images. Running the core installation on an internal Docker network checks that boot, migrations, storage and password sign-in work without an upstream SaaS connection. It does not prove that optional integrations work offline.

## Release baseline

NextLearn is the default display name, repository identity and new archive label. Organization logos and names still take precedence. Existing calendars are reused. The application accepts prior package identifiers and signed transcript requests, rejects mixed signature header families, and moves valid session selections to the new browser namespace.

Keep the stored assistant source value, workflow job prefix and deterministic run IDs stable. The SCORM frame protocol and managed calendar markers also remain stable for installed clients. The original source attribution, historical issue URLs, reviewed migration files, provider coordinates and public SDK enum members must be audited separately from rendered branding. No stored customer content is rewritten.

## Dependency inventory

| Package | Pinned version | Boundary for a future replacement |
| --- | --- | --- |
| @mentingo/competencies-sdk | 0.3.0 | API competency synchronization and payloads |
| @mentingo/content-marketplace-sdk | 0.2.0 | API marketplace catalog and import |
| @mentingo/guide-sdk | 0.2.0 | API help search and tutorials. HELPDESK_ENABLED=false disables the remote catalog. Configure HELPDESK_API_URL before re-enabling it |
| @mentingo/luma-sdk | 0.9.0 | API and shared types for authoring, voice and AI capabilities |
| @mentingo/phishing-simulation-sdk | 0.2.0 | API simulation provider, callback verification and reports |
| @mentingo/voice | 0.3.0 | Browser audio transport |

Keep import and registry coordinates valid until replacement adapters pass contract tests. A package alias alone still fetches the upstream dependency. The performance test workspace has a separate local package name. Verify package licenses before redistributing any code. Preserve original MIT attribution.

## Change order

1. Save a baseline with `python3 ops/brand-audit.py --details`. The classifier uses one priority group per line. Inspect remaining matches and binary art manually. Review database branding separately with organization owners. Exclude user-authored material from automatic replacements.
2. Centralize product labels, public origins, sender defaults and asset references. Update all locales and RTL layouts, PWA metadata, login, help, email, certificates, PDF, video player CSS and achievement icons. Check cached browsers and old URLs.
3. Rename internal modules and workspace scripts together with imports and tests. Regenerate clients, schemas and lockfiles from their source. Keep third-party registry names and legal references on an explicit exceptions list.
4. Preserve old package import formats, transcript signature headers and version strings, Microsoft calendar marker IDs, Google calendar metadata, persisted conversation sources and existing storage keys. Introduce dual readers and migration tests before changing writers. Create forward SQL migrations for stored values. Never rewrite applied migrations or recalculate historical checksums.
5. Keep Compose project names, volumes, bucket names, tenant IDs, encryption keys and DNS stable during a label-only change. If hostnames change, rebuild both public web URLs, update tenant origins, callback allowlists, TLS, signed file URLs and external providers in a separate deployment.
6. Verify fresh install, upgrade of a restored backup, login for every role, old course package import, calendar deduplication, file access, quiz results, live attendance and rollback. Compare the inventory with the baseline and document each retained compatibility token.
