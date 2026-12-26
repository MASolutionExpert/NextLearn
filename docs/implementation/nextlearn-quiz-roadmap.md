# NextLearn course quizzes

Maintain one authoring form, one learner player and one grading workflow. The course curriculum remains the home of a published assessment. Keep the general lesson page unchanged. Maintain the existing question types and preserve existing answers and attempts.

## 1. Persian and quiz authoring

Use logical spacing, mixed-direction text isolation and responsive controls. New text single-choice questions start with four editable options. Authors select the correct answer explicitly. Keep the existing option count on edit. Check Persian and English, touch and keyboard selection, grading labels, feedback, timed quizzes and a small viewport.

## 2. Delivery and scoring

Present one question at a time. Persist each response and enforce forward-only progression on the server. Resume after an interruption without revisiting a confirmed response. Support per-question points, a configurable total (default 20), automatic grading, a pass threshold and optional score visibility. Keep timed expiry and retry semantics. Define migration and rollback for existing attempts before changing the schema.

### Phase 2 compatibility and rollback

New quizzes in the editor default to forward-only. Existing quizzes and open attempts keep their mode. The server stores each confirmed prefix in the attempt and compares it atomically before accepting the next answer. A lost final acknowledgement can be recovered by reopening the quiz. Timers grade confirmed answers on expiry. Question weights are positive integers. Progress and the pass threshold use percentages. Learner grades use the configured scale, default 20.

Before migrating, snapshot Postgres, cache, objects and deployment settings. Migrations 0291 and 0292 preserve existing rows. To roll back, pause writes and check for open forward-only attempts. Do not serve them with the old player. Finish them first or restore the coordinated pre-deployment snapshot in isolation and reconcile later writes before switching. Keep the additive columns when reverting the application. Do not drop confirmed responses or set artificial deadlines.

## 3. Quiz management

Place Quizzes below Courses. List permitted assessments with their course, chapter and lesson. Use the existing editor for both entry points. Duplicate into a draft with independent questions, options, feedback, media references and settings. Do not copy attempts, marks or participants. Attach the draft to a course and chapter before publication. Select the destination course and chapter at copy time. Store a private snapshot for that owner and tenant in quiz_drafts, linked to the destination chapter. Publish once through the curriculum authoring service after checking current access. Only published lessons enter learner progress and reports. Migration 0293 is additive. On application rollback keep the table and unpublished drafts intact.

## 4. Gradebook

Share the course results view with quiz management. Support filtering and paginated inline edits for 200 or more learners. Preserve the automatic score. Record the original and revised grades, editor, time and optional reason. Use the latest submitted and graded attempt for the current course enrollment. Open attempts, pending reviews and legacy results without an attempt are read-only. Administrators and operators need course statistics and permission to edit this course. Self-grading and support sessions are excluded. Compare the observed revision, percentage and scale under the course learning lock. Keep original answers and record each correction separately in migration 0294. A correction recalculates quiz pass status against the threshold. A new pass uses normal completion logic. A downgrade does not revoke an issued certificate or reopen a completed course. The gradebook shows the precise attempt percentage while the existing integer progress summaries keep whole percentages. On rollback retain the revision table and reconcile corrections before resuming writes.

## 5. Reporting

Include participation, absences, grade distribution, question analysis, individual answers, attempt history and grade revisions. Apply the same tenant and course permissions to UI, API, Excel, PDF and print.

Open the detailed report from the existing quiz results tab after selecting one quiz. The report uses current enrollments and their current learning state. Ignore cancelled attempts for attendance. A learner with no active or submitted attempt and no legacy result counts as absent. The distribution counts each learner once using the latest graded attempt, with legacy progress as fallback. Question statistics use all submitted attempts. The learner name search and selected group apply to the eight sections and exports. Print includes all rows across pages. Times are displayed in Tehran time.

Run verification on the development server with isolated fixtures and sequential builds. Use a CI skip marker on tested sync commits. Reserve GitHub Actions for checks beyond server capacity.

## 6. Release checks

Exercise concurrent submissions, expiry, disconnects, role scope, retained attempts and grade corrections. Test mobile and desktop RTL, review server resources, back up populated data and verify rollback. Validate Preview over HTTPS and compare the GitHub main SHA after every phase.

### Server rehearsal, 2026-12-26

- Use the shared identity-aware user factory for implicit course and chapter authors. Keep identity triggers and tenant checks enabled during tests.
- Resume a forward-only quiz in a fresh session with and without a timer. Race two final submissions and retry once. Expect one success, two conflicts, one stored attempt and one progress increment.
- Checked the built Persian client in Chromium at 390 and 1536 CSS pixels against isolated API fixtures for four roles. Followed the course editor's results link at both widths. Verified the preview course and API client bundles over HTTPS.
- Restored the preview dump in isolated PostgreSQL and compared counts for users, courses, lessons, assessments, attempts, drafts and grade revisions. Checked Redis dump integrity and object archive readability. Tested a database read from the phase 4 API image and checked its companion nginx configuration. This was a compatibility check only. Preview had no quiz attempts, drafts or revisions. Use populated fixtures for grading checks.
- For a release incident, pause writes, preserve current data and switch back to the last tested image pair only if compatible with the schema. Verify sign-in, submission and results before reopening writes. If restoration is needed, restore matching data and configuration separately and reconcile subsequent writes before cutover. Full traffic cutover and off-host recovery remain production acceptance tasks.

### Course retake policy

The course settings switch below quiz feedback defaults to enabled for existing and new courses. Switching it off blocks the retake operation for a completed quiz, including after a cooldown. It does not erase any answers, reset progress, interrupt a first attempt, or modify individual quiz settings. Switching it on restores the existing quiz rules.

### Shared navigation and membership

Omit unavailable destinations, empty sections and unavailable dashboard widgets from the shared layout. Course editors land in the folder view and can still select the catalogue. Group management reuses the Users creation form and importer. Save a new group before opening member actions. Existing accounts are appended without dropping unrelated memberships. New accounts and imported rows join the selected group in the same transaction as creation. Identity values belong only in the authorized member detail response, never in the general list or the password field.
