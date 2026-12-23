# NextLearn course quizzes

Maintain one authoring form, one learner player and one grading workflow. The course curriculum remains the home of a published assessment. Keep the general lesson page unchanged. Maintain the existing question types and preserve existing answers and attempts.

## 1. Persian and quiz authoring

Use logical spacing, mixed-direction text isolation and responsive controls. New text single-choice questions start with four editable options. Authors select the correct answer explicitly. Keep the existing option count on edit. Check Persian and English, touch and keyboard selection, grading labels, feedback, timed quizzes and a small viewport.

## 2. Delivery and scoring

Present one question at a time. Persist each response and enforce forward-only progression on the server. Resume after an interruption without revisiting a confirmed response. Support per-question points, a configurable total (default 20), automatic grading, a pass threshold and optional score visibility. Keep timed expiry and retry semantics. Define migration and rollback for existing attempts before changing the schema.

## 3. Quiz management

Place Quizzes below Courses. List permitted assessments with their course, chapter and lesson. Use the existing editor for both entry points. Duplicate into a draft with independent questions, options, feedback, media references and settings. Do not copy attempts, marks or participants. Attach the draft to a course and chapter before publication. Agree on the draft storage model before implementation.

## 4. Gradebook

Share the course results view with quiz management. Support filtering and paginated inline edits for 200 or more learners. Preserve the automatic score. Record the original and revised grades, editor, time and optional reason. Define the effective attempt, pass status and certificate consequences before enabling overrides.

## 5. Reporting

Include participation, absences, grade distribution, question analysis, individual answers, attempt history and grade revisions. Apply the same tenant and course permissions to UI, API, Excel, PDF and print.

## 6. Release checks

Exercise concurrent submissions, expiry, disconnects, role scope, retained attempts and grade corrections. Test mobile and desktop RTL, review server resources, back up populated data and verify rollback. Validate Preview over HTTPS and compare the GitHub main SHA after every phase.
