# Phase 3 – frontend performance

Baseline commit 6ac4e02. The API image, database, access rules, dependencies and toolkit versions are unchanged.

- The shell loads the assistant dock only for an eligible account with the feature enabled. Opening the conversation loads its code. The dashboard registry defers the mentor widget. The voice detector checks capture generation after import and initialization.
- Room, video and report chart code load at the relevant UI boundary. Active video playback and keyboard focus are covered by component tests. This does not certify external live providers.
- The all-roles matrix initially renders the first group. Other groups can be expanded independently. Choosing an editable role retains all inputs and the existing draft and save logic. Grant checks use a set per role.
- Report queries forward the abort signal. Parsing the initial URL configuration is deferred to state initialization. User row identifiers are stable between data changes. Tables over 60 rows request native offscreen rendering deferral for non-selection cells. This is a browser hint and does not change result size or virtualize rows.
- The editor reuses sanitized content when inputs are unchanged and skips serializing an echoed edit. Toolbar transaction behavior is retained.
- Persian import templates now use a CSV filename and a valid example email.

## Verification method

Run the production client with the existing API against an isolated database. Use Chromium in Persian after checking both locales. Reload routes and sample resource timing and long tasks. Count DOM elements after opening the role matrix, expand another group, select a role, toggle a permission twice without persisting changes. Compare against phase 2 with the same route order. Samples include navigation and initial rendering. They are not field INP or a load test.

## Chromium observations

| Route | Requests before / after | Longest task before / after (ms) |
| --- | --- | --- |
| Dashboard | 288 / 256 | 138 / 125 |
| Users (first navigation) | 287 / 262 | 143 / 101 |
| Reports | 281 / 260 | 151 / 96 |
| Activity logs | 267 / 242 | 82 / 100 |
| Quizzes | 243 / 217 | 116 / 74 |
| Courses | 325 / 301 | 125 / 104 |
| Settings | 307 / 286 | 139 / 105 |

No ChatMessage request on any of these routes, previously one each. Precache remained at four entries (100.52 KiB). Matrix total DOM went from 2,696 to 740 in both observations. The first open had no task over 50 ms, the second peaked at 54 ms. The activity log peak increased in this sample despite fewer requests. Repeat under representative data volumes before concluding that intermittent stalls are resolved.

## Release checks

- 278 of 279 tests passed initially. Correcting the expected Video.js Persian region name resolved the one failure. All 54 tests across the ten changed test suites passed on rerun. ESLint completed on changed TypeScript sources.
- The first role selection probe lost its selector when group buttons disappeared in edit mode. The independent dialog-scoped run verified expand, select, toggle and undo.
- Production build, nginx configuration, preview HTTPS release checks, locale switching, anonymous report redirect and local font/voice comparisons passed. Median cold Persian login was 1,437 ms vs 1,415 ms previously (three samples each). No login speed gain established.
- Preview web tag lean3, API image identical to lean2. Revert web via the previous lean2 compose tag. External meeting participation, sustained editing with large documents, high-volume pagination and field responsiveness still need representative workloads.
