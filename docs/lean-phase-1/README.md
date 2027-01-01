# NextLearn | Lean phase 1 · 2027-01-01

Baseline c813b0039c88d61e12987d8a0ff37e7b6efceb8b, preview modern39. Clean main and GitHub matched before the audit. Only the API test helper type annotation changed. No product behavior, schema, runtime or dependency change. Repeat on the same host and browser settings after phase 2.

## Inventory

[Workspace dependency audit](dependencies.tsv) covers 392 direct external declarations across the root and workspace manifests, 337 names. Installed package versions matched the lock in all 392 cases. The npm registry latest tag differed on 299 rows (255 names). These are comparison points, not safe upgrade recommendations. All lookups confirmed at registry.npmjs.org including retries. Lock SHA-256 c530ef1bc5a150afbec22bd553cc815c7d3c0b885286162d731c54a5f1e497a0. The lock itself is the complete graph including optional platforms and peer contexts. 2,671 package names, 3,363 package entries, 3,374 snapshots, 511 names with multiple versions. Only 13 names had different versions directly declared between workspaces.

- Keep React 19.3.1 in the web client. React 18.3.1 belongs to email templates. Next 16.4.6 appears via React Email tooling. Do not infer duplicate client runtimes from the lock.
- Keep the existing Nest API, React Router / Vite, Drizzle, PostgreSQL and Redis for this pass. API Node 24.22.3 was also used for tests. The default host Node was 26.15.1. Pin the toolchain before upgrades.
- Investigate SWC CLI 0.8.0 resolving Chokidar 4.0.3 against ^5.0.0, and LangChain community 0.3.59 resolving Smithy signature-v4 5.7.5 against ^2.0.10. Two Tailwind ranges contain a non-semver insiders alternative but their numeric branches admit 4.3.5. This targeted peer check does not certify the full transitive tree.
- Align AI SDK 7.0.16 and 7.0.148 with the Zod 3/4 schema boundary. Review Express 4 in web versus 5 in API, ESLint, TypeScript ESLint, Prettier and types per workspace. Stage major upgrades independently with contract and browser tests.
- The reference column counts tracked source/config files with a matching token across the repo, excluding manifests, lock and files over 3 MB. Zero is a review flag only. Check CLI, runtime discovery, plugin registration, peer and dynamic imports before removal. Review react-player, i18next-http-backend, videojs-contrib-quality-levels, react-aria-components and the Tiptap image extension first. Review document parsers against ingestion requirements. Preserve RAG capability while replacing both legacy provider SDKs in phase 8.

## Measurements

Cold mobile Chromium, 390 × 844, fa-IR, service worker blocked, preview HTTPS routed locally. One paired sample to first visible login tab, 16,428 ms normal versus 1,975 ms with use.typekit.net blocked. Separate CDP runs to network idle recorded 129 finished loads / 1,314 KiB normal and 127 / 1,311 KiB with external fonts blocked. All three locale chunks en, fa and pl appeared. The small byte delta and large delay warrant removing the blocking imports first.

Isolated modern39 containers, disposable data, Persian, desktop 1360 × 950, external fonts blocked. Full page navigations share browser cache. First sample per route after waiting for main and 2.1 s, matrix measured for 2.7 s after click. React root commits via DevTools hook, not individual component renders. SQL counts are non-postgres role call deltas from pg_stat_statements including background and transaction work. Network counts include resources, not just API. Timings are diagnostic under server load, not field INP.

| Route                                |  DOM | React commits | SQL calls | Finished loads |  KiB | Max task ms |
| ------------------------------------ | ---: | ------------: | --------: | -------------: | ---: | ----------: |
| Dashboard                            |  523 |            38 |       415 |            292 | 1419 |         151 |
| Users                                |  438 |            29 |       312 |            291 |  181 |         157 |
| Open matrix (incremental except DOM) | 2699 |             9 |        49 |              1 |    9 |          62 |
| Reports                              |  680 |            58 |       374 |            285 |  554 |         118 |
| Activity                             |  416 |            29 |       289 |            270 |   54 |          69 |
| Quizzes                              |  320 |            26 |       293 |            248 |   28 |          88 |
| Courses                              |  599 |            32 |       300 |            329 | 1104 |         127 |
| Settings                             |  451 |            28 |       354 |            311 |  659 |          99 |

Users repeat reached 86 ms, matrix repeat 91 ms. Meetings redirected to dashboard in this fixture with live training unavailable. No claim about enabled meetings. ChatMessage appeared on every measured page. Prior client output included 602 JS files (15,293,191 bytes), one MJS worker (1,046,214), 8 CSS (449,477), 22 WOFF2 (358,860). These are full build totals, not login payloads.

Preview idle snapshot: API 453.9 MiB / 0.36% CPU, web 7.46 MiB / 0%, DB 94.32 MiB / 0.25%. Docker image sizes API 3.19 GB, web 129 MB. Root free 2.7 GB at start. Reserve space before rebuilding images. No Docker pruning.

## Recovery

Restricted server backup under the private lean1 directory, outside Git. Includes PostgreSQL custom dump, media volume tar, deployment env copies, source SHA, image IDs and checksums. Isolated PG16 restore compared table and RLS counts, constraints, policies, migration history, user and course counts. Media extraction matched 51 regular files byte for byte (64,695,364 bytes). Initial unprivileged extraction changed ownership and modes. A second isolated numeric-owner tar restore and comparison passed including metadata.

Rollback procedure: verify checksums, preserve current data, restore into separate DB and media volumes, recreate roles from protected configuration, select recorded image IDs and source SHA, validate counts and object reads, then switch only after health and role checks. This is a local recovery point. Off-host durability, coordinated write freeze and full object-service recovery remain release checks.

## Handoff

1. Phase 2: remove Adobe and Google imports in apps/web/app/index.css and packages/email-templates/src/components/EmailLayout.tsx. Replace Voice VAD and ONNX jsDelivr assets in apps/web/app/modules/Voice/audio-stream.ts with version-matched lazy local assets. Preserve font licenses. Check branding, icons, editors, player, email and service worker with a request allowlist.
2. Keep fa/en only. Retire cs, de, es, fr, lt and pl across selectors, validators, templates, locale bundles and fallback configuration. Inventory stored preferences and content first, preserve authored documents and avoid destructive locale cascades. Verify RTL/LTR switching, login, SMS, password and redirect. Require zero external visual requests and only the active language on cold login.
3. Phase 3: separate AssistantDock and ChatMessage from shared navigation, profile matrix, tables, editor, player and precache. Phase 7: trace SQL by endpoint before changing queries or indexes.

## Verification

- [Installed peer audit](installed-peers.tsv) traversed workspace manifests, direct dev tooling and reachable regular/optional dependencies using resolved real paths. Of 1,160 resolved peer checks, two distinct ranges failed. [Lock peer audit](lock-peers.tsv) found nine distinct mismatches among 1,197 recorded peer edges with snapshot resolutions. These checks cover different graphs. Lock overrides can rewrite ranges including Zod. Do not sum these counts or assume every warning reproduces at runtime. Review both before the next clean install.
- API: `pnpm test --runInBand --forceExit --runTestsByPath src/utils/safe-jsonb.spec.ts src/storage/schema/custom-types.spec.ts` passed 5/5. Isolated PostgreSQL and Redis: `pnpm test:e2e --runInBand --runTestsByPath src/lesson/__tests__/timed-quiz-attempt.e2e-spec.ts --forceExit` passed 30/30. Forced Jest exit leaves handle cleanup unverified.
- Web: `pnpm test --maxWorkers=1 --minWorkers=1 app/Guards app/api/api-client.test.ts app/api/queries/useDashboardEventCalendar.test.ts` passed 32/32. This is a targeted run, not the entire monorepo.
- Preview: HTTPS API health returned 200. Login switched between Persian RTL and English LTR at 390 and 1440 px with no horizontal overflow. Anonymous reports navigation timed out at 30 s and again at 95 s with normal resources. With third-party fonts blocked the same smoke test passed, including redirect to login and zero captured JS errors. Keep the unmodified failure open for phase 2. Repeat after localization under comparable load.
- Initial API build stopped with TS2339 in test/helpers/test-helpers.ts. Annotated table metadata with the optional schema property that Drizzle exposes. The tenant exclusion, quoted identifiers and fallback to public are unchanged. Rebuilt and repeated all 30 timed quiz cases on fresh isolated services through createE2ETest.
- Node 24.22.3, pnpm 10.34.9, pnpm build in each app. Web succeeded in 165.31 s with BUILD_SOURCEMAPS=false, source location warnings, chunks over 500 kB and 607 generated precache entries (15,028 KiB). API including workflow checks succeeded in 137.01 s. These were local builds, not a deployed release. The web output had 719 files as before, 149 byte-identical by relative path. Reproduce the original build environment and compare content before publishing assets.
