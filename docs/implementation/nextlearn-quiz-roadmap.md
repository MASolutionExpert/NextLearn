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

Share the course results view with quiz management. Support filtering and paginated inline edits for 200 or more learners. Preserve the automatic score. Record the original and revised grades, editor, time and optional reason. Define the effective attempt, pass status and certificate consequences before enabling overrides.

## 5. Reporting

Include participation, absences, grade distribution, question analysis, individual answers, attempt history and grade revisions. Apply the same tenant and course permissions to UI, API, Excel, PDF and print.

## 6. Release checks

Exercise concurrent submissions, expiry, disconnects, role scope, retained attempts and grade corrections. Test mobile and desktop RTL, review server resources, back up populated data and verify rollback. Validate Preview over HTTPS and compare the GitHub main SHA after every phase.
