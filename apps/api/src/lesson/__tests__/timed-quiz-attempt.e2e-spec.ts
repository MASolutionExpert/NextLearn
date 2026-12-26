import {
  ASSESSMENT_ATTEMPT_GRADING_STATUSES,
  ASSESSMENT_ATTEMPT_RESULTS,
  ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES,
  ASSESSMENT_GRADING_MODES,
  ASSESSMENT_QUESTION_TYPES,
  ASSESSMENT_TIME_LIMIT_MINUTES,
  ASSESSMENT_TIMED_ATTEMPT_SUBMIT_GRACE_SECONDS,
  COURSE_ENROLLMENT,
  QUIZ_ATTEMPT_START_STATUSES,
  SUPPORTED_LANGUAGES,
  SYSTEM_ROLE_PERMISSIONS,
  SYSTEM_ROLE_SLUGS,
} from "@repo/shared";
import { and, eq, sql } from "drizzle-orm";
import request from "supertest";

import { buildJsonbField } from "src/common/helpers/sqlHelpers";
import { LESSON_TYPES } from "src/lesson/lesson.type";
import { QuizAttemptExpirationWorker } from "src/lesson/quiz-attempt-expiration.worker";
import { LessonService } from "src/lesson/services/lesson.service";
import { QUESTION_TYPE } from "src/questions/schema/question.types";
import { QUEUE_NAMES, QueueService } from "src/queue";
import { QuizAttemptService } from "src/quiz/services/quiz-attempt.service";
import { StatisticsRepository } from "src/statistics/repositories/statistics.repository";
import {
  assessmentAttemptQuestionAnswers,
  assessmentAttempts,
  assessmentQuestionChoiceOptions,
  assessmentQuestions,
  assessments,
  chapters,
  lessons,
  studentCourses,
  studentLessonProgress,
} from "src/storage/schema";

import { createE2ETest } from "../../../test/create-e2e-test";
import { createCategoryFactory } from "../../../test/factory/category.factory";
import { createChapterFactory } from "../../../test/factory/chapter.factory";
import { createCourseFactory } from "../../../test/factory/course.factory";
import { createSettingsFactory } from "../../../test/factory/settings.factory";
import { createUserFactory, fakeMobile, fakeNationalId } from "../../../test/factory/user.factory";
import { cookieFor, truncateTables } from "../../../test/helpers/test-helpers";

import type { INestApplication } from "@nestjs/common";
import type { DatabasePg, UUIDType } from "src/common";
import type { CurrentUserType } from "src/common/types/current-user.type";

describe("Timed quiz attempts (e2e)", () => {
  let app: INestApplication;
  let db: DatabasePg;
  let baseDb: DatabasePg;
  let enqueueSpy: jest.SpyInstance;
  let runAsTenant: Awaited<ReturnType<typeof createE2ETest>>["runAsTenant"];
  let userFactory: ReturnType<typeof createUserFactory>;
  let settingsFactory: ReturnType<typeof createSettingsFactory>;
  let categoryFactory: ReturnType<typeof createCategoryFactory>;
  let courseFactory: ReturnType<typeof createCourseFactory>;
  let chapterFactory: ReturnType<typeof createChapterFactory>;
  const password = "password123";

  beforeAll(async () => {
    const test = await createE2ETest({
      customProviders: [{ provide: QuizAttemptExpirationWorker, useValue: {} }],
      // Lazy finalization must reuse the lesson view transaction and its course lock.
      useDbProxy: true,
    });

    ({ app, db, dbAdmin: baseDb, runAsTenant } = test);
    enqueueSpy = jest.spyOn(app.get(QueueService), "enqueue").mockResolvedValue({} as never);
    userFactory = createUserFactory(db);
    settingsFactory = createSettingsFactory(db);
    categoryFactory = createCategoryFactory(db);
    courseFactory = createCourseFactory(db);
    chapterFactory = createChapterFactory(db);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    enqueueSpy.mockClear();
    await settingsFactory.create({ userId: null });
  });

  afterEach(async () => {
    await truncateTables(baseDb, [
      "assessment_attempts",
      "assessment_questions",
      "assessment_question_choice_options",
      "assessments",
      "courses",
      "chapters",
      "lessons",
      "student_lesson_progress",
      "student_chapter_progress",
      "student_courses",
      "users",
      "categories",
      "settings",
    ]);
  });

  const setupQuiz = async (timeLimitMinutes: number | null) => {
    const category = await categoryFactory.create();
    const author = await userFactory
      .withCredentials({ password })
      .withContentCreatorSettings(db)
      .create({ role: SYSTEM_ROLE_SLUGS.CONTENT_CREATOR });
    const student = await userFactory
      .withCredentials({ password })
      .withUserSettings(db)
      .create({ role: SYSTEM_ROLE_SLUGS.STUDENT });
    const cookies = await cookieFor(student, app);
    const course = await courseFactory.create({
      authorId: author.id,
      categoryId: category.id,
      status: "published",
      settings: { lessonSequenceEnabled: false, quizFeedbackEnabled: true },
    });
    const chapter = await chapterFactory.create({ courseId: course.id, authorId: author.id });
    await db.update(chapters).set({ lessonCount: 1 }).where(eq(chapters.id, chapter.id));
    await db.insert(studentCourses).values({
      studentId: student.id,
      courseId: course.id,
      status: COURSE_ENROLLMENT.ENROLLED,
      enrolledAt: new Date().toISOString(),
    });

    const [lesson] = await db
      .insert(lessons)
      .values({
        chapterId: chapter.id,
        type: LESSON_TYPES.QUIZ,
        title: buildJsonbField("en", "Timed quiz"),
        description: buildJsonbField("en", "Timed quiz"),
        thresholdScore: 50,
        displayOrder: 1,
      })
      .returning();
    const [assessment] = await db
      .insert(assessments)
      .values({
        lessonId: lesson.id,
        passingScorePercentage: "50",
        timeLimitMinutes,
        baseLanguage: SUPPORTED_LANGUAGES.EN,
        availableLocales: [SUPPORTED_LANGUAGES.EN],
      })
      .returning();

    const createQuestion = async (displayOrder: number) => {
      const [question] = await db
        .insert(assessmentQuestions)
        .values({
          assessmentId: assessment.id,
          questionType: ASSESSMENT_QUESTION_TYPES.SINGLE_CHOICE,
          gradingMode: ASSESSMENT_GRADING_MODES.AUTOMATIC,
          prompt: buildJsonbField("en", `Question ${displayOrder}`),
          title: buildJsonbField("en", `Question ${displayOrder}`),
          displayOrder,
        })
        .returning();
      const [correct, wrong] = await db
        .insert(assessmentQuestionChoiceOptions)
        .values([
          {
            questionId: question.id,
            language: SUPPORTED_LANGUAGES.EN,
            label: "correct",
            isCorrect: true,
            displayOrder: 1,
          },
          {
            questionId: question.id,
            language: SUPPORTED_LANGUAGES.EN,
            label: "wrong",
            isCorrect: false,
            displayOrder: 2,
          },
        ])
        .returning();
      return { questionId: question.id, correctId: correct.id, wrongId: wrong.id };
    };

    const questions = [await createQuestion(1), await createQuestion(2)];
    const allCorrect = questions.map(({ questionId, correctId }) => ({
      questionId,
      answers: [{ answerId: correctId }],
    }));

    return { author, chapter, course, student, cookies, lesson, assessment, questions, allCorrect };
  };

  const startAttempt = (cookies: string, lessonId: UUIDType) =>
    request(app.getHttpServer())
      .post("/api/lesson/quiz-attempt/start")
      .set("Cookie", cookies)
      .send({ lessonId, language: "en" });

  const startAttemptState = async (cookies: string, lessonId: UUIDType) => {
    const response = await startAttempt(cookies, lessonId).expect(201);
    expect(response.body.data.status).toBe(QUIZ_ATTEMPT_START_STATUSES.IN_PROGRESS);
    return response.body.data.attempt;
  };

  const getLessonView = (cookies: string, lessonId: UUIDType) =>
    request(app.getHttpServer())
      .get(`/api/lesson/${lessonId}`)
      .query({ language: "en" })
      .set("Cookie", cookies);

  const saveDraft = (
    cookies: string,
    lessonId: UUIDType,
    attemptId: UUIDType,
    questionsAnswers: unknown[],
  ) =>
    request(app.getHttpServer())
      .put("/api/lesson/quiz-attempt/draft")
      .set("Cookie", cookies)
      .send({ lessonId, attemptId, questionsAnswers });

  const submit = (cookies: string, lessonId: UUIDType, questionsAnswers: unknown[]) =>
    request(app.getHttpServer())
      .post("/api/lesson/evaluation-quiz")
      .set("Cookie", cookies)
      .send({ lessonId, language: "en", questionsAnswers });

  const expireAttempt = (attemptId: UUIDType, secondsAgo: number) =>
    db
      .update(assessmentAttempts)
      .set({ expiresAt: sql`now() - make_interval(secs => ${secondsAgo}::int)` })
      .where(eq(assessmentAttempts.id, attemptId));

  const getAttempts = (assessmentId: UUIDType) =>
    db
      .select()
      .from(assessmentAttempts)
      .where(eq(assessmentAttempts.assessmentId, assessmentId))
      .orderBy(assessmentAttempts.attemptNumber);

  const getProgress = async (studentId: UUIDType, lessonId: UUIDType) => {
    const [progress] = await db
      .select()
      .from(studentLessonProgress)
      .where(
        and(
          eq(studentLessonProgress.studentId, studentId),
          eq(studentLessonProgress.lessonId, lessonId),
        ),
      );
    return progress;
  };

  const actorFor = (student: { id: UUIDType; email: string; tenantId: UUIDType }) =>
    ({
      userId: student.id,
      email: student.email,
      roleSlugs: [SYSTEM_ROLE_SLUGS.STUDENT],
      permissions: SYSTEM_ROLE_PERMISSIONS[SYSTEM_ROLE_SLUGS.STUDENT],
      tenantId: student.tenantId,
    }) as CurrentUserType;

  const finalizeExpiredAttempt = (attemptId: UUIDType, actor: CurrentUserType) =>
    runAsTenant(actor.tenantId, () =>
      app.get(LessonService).finalizeExpiredQuizAttempt(attemptId, actor),
    );

  const GRACE_MS = ASSESSMENT_TIMED_ATTEMPT_SUBMIT_GRACE_SECONDS * 1000;
  const pastGrace = ASSESSMENT_TIMED_ATTEMPT_SUBMIT_GRACE_SECONDS + 10;
  const draftWithFirstCorrect = (
    questions: Array<{ questionId: UUIDType; correctId: UUIDType }>,
  ) => [{ questionId: questions[0].questionId, answers: [{ answerId: questions[0].correctId }] }];

  it("restricts the quiz catalog to course editors without returning answers", async () => {
    const first = await setupQuiz(null);
    const second = await setupQuiz(null);
    const list = (cookies: string) =>
      request(app.getHttpServer()).get("/api/lesson/quizzes/catalog").set("Cookie", cookies);
    await list(first.cookies).expect(403);
    const owner = await cookieFor(first.author, app);
    const own = await list(owner).expect(200);
    expect(own.body.data).toHaveLength(1);
    expect(own.body.data[0]).toMatchObject({
      courseId: first.course.id,
      chapterId: first.chapter.id,
      lessonId: first.lesson.id,
    });
    expect(JSON.stringify(own.body.data)).not.toContain(first.questions[0].correctId);
    const admin = await userFactory
      .withCredentials({ password })
      .withAdminSettings(db)
      .create({ role: SYSTEM_ROLE_SLUGS.ADMIN });
    const all = await list(await cookieFor(admin, app)).expect(200);
    expect(all.body.data.map((r: { lessonId: string }) => r.lessonId)).toEqual(
      expect.arrayContaining([first.lesson.id, second.lesson.id]),
    );
  });

  it("copies into a private chapter draft and publishes once without duplicating learner data", async () => {
    const first = await setupQuiz(10);
    const second = await setupQuiz(null);
    const owner = await cookieFor(first.author, app);
    const other = await cookieFor(second.author, app);
    const url = "/api/lesson/quizzes";
    const server = app.getHttpServer();
    const copy = (chapterId: string) =>
      request(server)
        .post(url + "/" + first.lesson.id + "/copy")
        .set("Cookie", owner)
        .send({ chapterId });
    await copy(second.chapter.id).expect(403);
    const chapter = await chapterFactory.create({
      courseId: first.course.id,
      authorId: first.author.id,
    });
    const catalog = await request(server)
      .get(url + "/catalog")
      .set("Cookie", owner)
      .expect(200);
    expect(catalog.body.data.map((r: { chapterId: string }) => r.chapterId)).toEqual(
      expect.arrayContaining([first.chapter.id, chapter.id]),
    );
    const {
      body: {
        data: { id },
      },
    } = await copy(chapter.id).expect(201);
    expect(await db.select().from(lessons).where(eq(lessons.chapterId, chapter.id))).toHaveLength(
      0,
    );
    const drafts = await request(server)
      .get(url + "/drafts")
      .set("Cookie", owner)
      .expect(200);
    expect(drafts.body.data).toMatchObject([{ id, chapterId: chapter.id, title: "Timed quiz" }]);
    expect(JSON.stringify(drafts.body.data)).not.toContain("questions");
    const publish = (cookie: string) =>
      request(server)
        .post(url + "/drafts/" + id + "/publish")
        .set("Cookie", cookie);
    await publish(other).expect(404);
    const {
      body: {
        data: { lessonId },
      },
    } = await publish(owner).expect(201);
    await publish(owner).expect(404);
    const another = await copy(chapter.id).expect(201);
    const remove = (cookie: string) =>
      request(server)
        .delete(url + "/drafts/" + another.body.data.id)
        .set("Cookie", cookie);
    await remove(other).expect(404);
    await remove(owner).expect(200);
    expect(
      (
        await request(server)
          .get(url + "/drafts")
          .set("Cookie", owner)
          .expect(200)
      ).body.data,
    ).toEqual([]);
    const [newQuiz] = await db.select().from(assessments).where(eq(assessments.lessonId, lessonId));
    expect(newQuiz.timeLimitMinutes).toBe(10);
    const copied = await db
      .select()
      .from(assessmentQuestions)
      .where(eq(assessmentQuestions.assessmentId, newQuiz.id));
    expect(copied).toHaveLength(first.questions.length);
    expect(copied.some((q) => first.questions.some((old) => old.questionId === q.id))).toBe(false);
    expect(await db.select().from(lessons).where(eq(lessons.chapterId, chapter.id))).toHaveLength(
      1,
    );
  });

  it("lets authors set, keep, validate and clear the quiz time limit", async () => {
    const { lesson, assessment, questions } = await setupQuiz(null);
    const legacyQuestions = questions.map(({ questionId, correctId, wrongId }, index) => ({
      id: questionId,
      type: QUESTION_TYPE.SINGLE_CHOICE,
      title: `Question ${index + 1}`,
      displayOrder: index + 1,
      options: [
        { id: correctId, optionText: "correct", isCorrect: true, displayOrder: 1 },
        { id: wrongId, optionText: "wrong", isCorrect: false, displayOrder: 2 },
      ],
    }));
    const admin = await userFactory
      .withCredentials({ password })
      .withAdminSettings(db)
      .create({ role: SYSTEM_ROLE_SLUGS.ADMIN });
    const adminCookies = await cookieFor(admin, app);
    const updateQuiz = (body: Record<string, unknown>) =>
      request(app.getHttpServer())
        .patch("/api/lesson/beta-update-lesson/quiz")
        .query({ id: lesson.id })
        .set("Cookie", adminCookies)
        .send({ language: "en", questions: legacyQuestions, ...body });
    const storedLimit = async () =>
      (
        await db
          .select({ timeLimitMinutes: assessments.timeLimitMinutes })
          .from(assessments)
          .where(eq(assessments.id, assessment.id))
      )[0].timeLimitMinutes;

    await updateQuiz({ timeLimitMinutes: 20 }).expect(200);
    expect(await storedLimit()).toBe(20);

    await updateQuiz({ title: "Renamed quiz" }).expect(200);
    expect(await storedLimit()).toBe(20);

    await updateQuiz({ timeLimitMinutes: ASSESSMENT_TIME_LIMIT_MINUTES.MAX + 1 }).expect(400);
    expect(await storedLimit()).toBe(20);

    await updateQuiz({ timeLimitMinutes: null }).expect(200);
    expect(await storedLimit()).toBeNull();
  });

  it.each([null, 10])(
    "confirms answers once, resumes and grades stored answers (limit %s)",
    async (limit) => {
      const { cookies, lesson, assessment, allCorrect, questions } = await setupQuiz(limit);
      await db
        .update(assessments)
        .set({ forwardOnly: true, totalGrade: 30, showGrade: false })
        .where(eq(assessments.id, assessment.id));
      await db
        .update(assessmentQuestions)
        .set({ maximumPoints: "3" })
        .where(eq(assessmentQuestions.id, questions[0].questionId));
      const { attemptId, expiresAt } = await startAttemptState(cookies, lesson.id);
      expect(Boolean(expiresAt)).toBe(Boolean(limit));
      const save = (answers: unknown[]) => saveDraft(cookies, lesson.id, attemptId, answers);
      await save([allCorrect[1]]).expect(400);
      const race = await Promise.all([save([allCorrect[0]]), save([allCorrect[0]])]);
      expect(race.filter((r) => r.status === 200)).toHaveLength(1);
      expect((await startAttemptState(cookies, lesson.id)).draftAnswers).toEqual([allCorrect[0]]);
      const wrong = questions.map((x) => ({
        questionId: x.questionId,
        answers: [{ answerId: x.wrongId }],
      }));
      await save(wrong).expect(400);
      await submit(cookies, lesson.id, allCorrect).expect(400);
      await save([allCorrect[0], wrong[1]]).expect(200);
      const response = await submit(cookies, lesson.id, allCorrect).send({ attemptId }).expect(201);
      expect(response.body.data.data.score).toBeNull();
      const [attempt] = await getAttempts(assessment.id);
      expect(Number(attempt.scorePercentage)).toBe(75);
      const view = await getLessonView(cookies, lesson.id).expect(200);
      expect(view.body.data.quizDetails.score).toBeNull();
      expect(view.body.data.totalGrade).toBe(30);
    },
  );

  it.each([null, 10])(
    "recovers final confirmation after reconnect and records one concurrent submission (limit %s)",
    async (limit) => {
      const { cookies, student, lesson, assessment, allCorrect } = await setupQuiz(limit);
      await db
        .update(assessments)
        .set({ forwardOnly: true })
        .where(eq(assessments.id, assessment.id));
      const { attemptId } = await startAttemptState(cookies, lesson.id);
      await saveDraft(cookies, lesson.id, attemptId, allCorrect.slice(0, 1)).expect(200);
      const fresh = await cookieFor(student, app);
      const resumed = await startAttemptState(fresh, lesson.id);
      expect(resumed.attemptId).toBe(attemptId);
      expect(resumed.draftAnswers).toEqual(allCorrect.slice(0, 1));
      await saveDraft(fresh, lesson.id, attemptId, allCorrect).expect(200);
      const restored = await startAttemptState(fresh, lesson.id);
      expect(restored.draftAnswers).toEqual(allCorrect);
      const send = () => submit(fresh, lesson.id, restored.draftAnswers).send({ attemptId });
      const race = await Promise.all([send(), send()]);
      expect(race.map((r) => r.status).sort()).toEqual([201, 409]);
      await send().expect(409);
      const attempts = await getAttempts(assessment.id);
      expect(attempts).toHaveLength(1);
      expect(attempts[0].id).toBe(attemptId);
      expect(Number(attempts[0].scorePercentage)).toBe(100);
      expect((await getProgress(student.id, lesson.id)).attempts).toBe(1);
    },
  );
  it("keeps untimed quizzes on the existing submit flow", async () => {
    const { cookies, lesson, assessment, allCorrect } = await setupQuiz(null);

    const start = await startAttempt(cookies, lesson.id).expect(400);
    expect(start.body.message).toBe("studentLessonView.validation.quizNotTimed");

    const partial = await submit(cookies, lesson.id, allCorrect.slice(0, 1)).expect(400);
    expect(partial.body.message).toBe("studentLessonView.validation.quizEvaluationFailed");

    const response = await submit(cookies, lesson.id, allCorrect).expect(201);
    expect(response.body.data.data.score).toBe(100);

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt.submissionStatus).toBe(ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED);
    expect(attempt.expiresAt).toBeNull();
  });

  it("starts, resumes and exposes the open attempt on the lesson view", async () => {
    const { cookies, lesson, assessment } = await setupQuiz(10);

    const state = await startAttemptState(cookies, lesson.id);

    expect(new Date(state.expiresAt).getTime() - new Date(state.startedAt).getTime()).toBe(
      10 * 60 * 1000,
    );
    expect(state.submitGraceSeconds).toBe(ASSESSMENT_TIMED_ATTEMPT_SUBMIT_GRACE_SECONDS);
    expect(state.draftAnswers).toEqual([]);
    expect(enqueueSpy).toHaveBeenCalledWith(
      QUEUE_NAMES.QUIZ_ATTEMPT_EXPIRATION,
      expect.any(String),
      expect.objectContaining({ attemptId: state.attemptId }),
      expect.objectContaining({ jobId: state.attemptId }),
    );
    const expectedDelay = 10 * 60 * 1000 + GRACE_MS + 1000;
    const { delay } = enqueueSpy.mock.calls[0][3];
    // expiresAt comes from the DB clock and the delay from Node's, so allow a small skew
    expect(delay).toBeLessThanOrEqual(expectedDelay + 1000);
    expect(delay).toBeGreaterThan(expectedDelay - 10_000);

    const resumed = await startAttemptState(cookies, lesson.id);
    expect(resumed.attemptId).toBe(state.attemptId);
    expect(await getAttempts(assessment.id)).toHaveLength(1);
    expect(enqueueSpy).toHaveBeenCalledTimes(2);
    expect(enqueueSpy.mock.calls[1][3]).toMatchObject({ jobId: state.attemptId });

    const lessonView = await getLessonView(cookies, lesson.id).expect(200);

    expect(lessonView.body.data.timeLimitMinutes).toBe(10);
    expect(lessonView.body.data.quizAttempt.attemptId).toBe(state.attemptId);
    expect(lessonView.body.data.lessonCompleted).toBe(false);
  });

  it("still starts the attempt when scheduling the expiration job fails", async () => {
    const { cookies, lesson } = await setupQuiz(10);
    enqueueSpy.mockRejectedValueOnce(new Error("redis down"));

    const state = await startAttemptState(cookies, lesson.id);
    expect(state.attemptId).toEqual(expect.any(String));
  });

  it("saves valid drafts only for the open attempt and before the deadline", async () => {
    const { cookies, lesson, questions } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    const draft = draftWithFirstCorrect(questions);

    const saved = await saveDraft(cookies, lesson.id, attemptId, draft).expect(200);
    expect(saved.body.data.draftSavedAt).toEqual(expect.any(String));
    expect((await startAttemptState(cookies, lesson.id)).draftAnswers).toEqual(draft);

    const wrongAttempt = await saveDraft(cookies, lesson.id, lesson.id, draft).expect(409);
    expect(wrongAttempt.body.message).toBe("studentLessonView.validation.quizAttemptNotStarted");

    const invalid = await saveDraft(cookies, lesson.id, attemptId, [
      { questionId: questions[0].questionId, answers: [{ answerId: questions[1].correctId }] },
    ]).expect(400);
    expect(invalid.body.message).toBe("studentLessonView.validation.quizDraftInvalid");

    await expireAttempt(attemptId, 1);
    const late = await saveDraft(cookies, lesson.id, attemptId, draft).expect(409);
    expect(late.body.message).toBe("studentLessonView.validation.quizAttemptExpired");
  });

  it("rejects a timed submit without a started attempt", async () => {
    const { cookies, lesson, allCorrect } = await setupQuiz(10);

    const response = await submit(cookies, lesson.id, allCorrect).expect(409);
    expect(response.body.message).toBe("studentLessonView.validation.quizAttemptNotStarted");
  });

  it("accepts the sent answers within the grace period", async () => {
    const { student, cookies, lesson, assessment, allCorrect } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await expireAttempt(attemptId, ASSESSMENT_TIMED_ATTEMPT_SUBMIT_GRACE_SECONDS - 10);

    const response = await submit(cookies, lesson.id, allCorrect).expect(201);
    expect(response.body.data.data.score).toBe(100);

    const attempts = await getAttempts(assessment.id);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      id: attemptId,
      attemptNumber: 1,
      submissionStatus: ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED,
      scorePercentage: "100.00",
    });
    expect(attempts[0].submittedAt).not.toBeNull();
    expect((await getProgress(student.id, lesson.id)).completedAt).not.toBeNull();

    const again = await submit(cookies, lesson.id, allCorrect).expect(409);
    expect(again.body.message).toBe("studentLessonView.validation.quizAlreadyAnswered");
  });

  it("grades a partial in-time submit with unanswered questions as 0 points", async () => {
    const { cookies, lesson, allCorrect } = await setupQuiz(10);
    await startAttemptState(cookies, lesson.id);

    const response = await submit(cookies, lesson.id, allCorrect.slice(0, 1)).expect(201);
    expect(response.body.data.data).toMatchObject({
      score: 50,
      correctAnswerCount: 1,
      wrongAnswerCount: 1,
      questionCount: 2,
    });
  });

  it("ignores late submitted answers and grades the saved draft", async () => {
    const { cookies, lesson, assessment, questions, allCorrect } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await saveDraft(cookies, lesson.id, attemptId, draftWithFirstCorrect(questions)).expect(200);
    await expireAttempt(attemptId, pastGrace);

    const response = await submit(cookies, lesson.id, allCorrect).expect(201);
    expect(response.body.data.data.score).toBe(50);

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt.submissionStatus).toBe(ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED);
    const answers = await db
      .select()
      .from(assessmentAttemptQuestionAnswers)
      .where(eq(assessmentAttemptQuestionAnswers.attemptId, attemptId));
    expect(answers).toHaveLength(2);

    const resubmit = await submit(cookies, lesson.id, allCorrect).expect(409);
    expect(resubmit.body.message).toBe("studentLessonView.validation.quizAttemptExpired");
  });

  const addReviewedOpenQuestion = async (assessmentId: UUIDType) => {
    const [question] = await db
      .insert(assessmentQuestions)
      .values({
        assessmentId,
        questionType: ASSESSMENT_QUESTION_TYPES.BRIEF_RESPONSE,
        gradingMode: ASSESSMENT_GRADING_MODES.MANUAL,
        maximumPoints: "1",
        prompt: buildJsonbField("en", "Explain"),
        title: buildJsonbField("en", "Explain"),
        displayOrder: 3,
      })
      .returning();

    return question.id;
  };

  it("leaves an in-time submit with a reviewed open answer awaiting review", async () => {
    const { student, cookies, lesson, assessment, allCorrect } = await setupQuiz(10);
    const openQuestionId = await addReviewedOpenQuestion(assessment.id);
    const { attemptId } = await startAttemptState(cookies, lesson.id);

    const response = await submit(cookies, lesson.id, [
      ...allCorrect,
      { questionId: openQuestionId, answers: [{ value: "My open answer" }] },
    ]).expect(201);

    expect(response.body.data.data).toMatchObject({ awaitingReview: true });

    const [attempt] = await getAttempts(assessment.id);

    expect(attempt).toMatchObject({
      id: attemptId,
      submissionStatus: ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED,
      gradingStatus: ASSESSMENT_ATTEMPT_GRADING_STATUSES.PENDING,
      result: ASSESSMENT_ATTEMPT_RESULTS.PENDING,
      scorePercentage: null,
      gradedAt: null,
    });
    expect((await getProgress(student.id, lesson.id)).completedAt).toBeNull();

    const restart = await startAttempt(cookies, lesson.id).expect(409);

    expect(restart.body.message).toBe("studentLessonView.validation.quizAwaitingReview");
  });

  it("grades an abandoned attempt whose draft skipped the reviewed open question", async () => {
    const { cookies, lesson, assessment, questions } = await setupQuiz(10);

    await addReviewedOpenQuestion(assessment.id);
    const { attemptId } = await startAttemptState(cookies, lesson.id);

    await saveDraft(cookies, lesson.id, attemptId, draftWithFirstCorrect(questions)).expect(200);
    await expireAttempt(attemptId, pastGrace);

    await startAttempt(cookies, lesson.id).expect(201);

    const [attempt] = await getAttempts(assessment.id);

    expect(attempt).toMatchObject({
      id: attemptId,
      gradingStatus: ASSESSMENT_ATTEMPT_GRADING_STATUSES.GRADED,
      result: ASSESSMENT_ATTEMPT_RESULTS.FAILED,
      scorePercentage: "33.33",
    });
  });

  it("finalizes an expired attempt on a late start and reports it as finalized", async () => {
    const { cookies, lesson, assessment } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await expireAttempt(attemptId, pastGrace);

    const response = await startAttempt(cookies, lesson.id).expect(201);
    expect(response.body.data).toEqual({
      status: QUIZ_ATTEMPT_START_STATUSES.FINALIZED,
      attempt: null,
    });

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt).toMatchObject({
      id: attemptId,
      submissionStatus: ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED,
    });
  });

  it("finalizes an abandoned attempt once and counts it as an attempt", async () => {
    const { student, cookies, lesson, assessment, questions } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await saveDraft(cookies, lesson.id, attemptId, draftWithFirstCorrect(questions)).expect(200);

    await expect(finalizeExpiredAttempt(attemptId, actorFor(student))).resolves.toEqual({
      status: "not_expired",
      msUntilGraceEnds: expect.any(Number),
    });

    await expireAttempt(attemptId, pastGrace);
    await expect(finalizeExpiredAttempt(attemptId, actorFor(student))).resolves.toEqual({
      status: "closed",
    });
    await expect(finalizeExpiredAttempt(attemptId, actorFor(student))).resolves.toEqual({
      status: "closed",
    });

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt).toMatchObject({
      submissionStatus: ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED,
      scorePercentage: "50.00",
    });
    const progress = await getProgress(student.id, lesson.id);
    expect(progress.completedAt).not.toBeNull();
    expect(progress.quizScore).toBe(50);

    const blocked = await startAttempt(cookies, lesson.id).expect(409);
    expect(blocked.body.message).toBe("studentLessonView.validation.quizAlreadyAnswered");

    await request(app.getHttpServer())
      .delete("/api/lesson/delete-student-quiz-answers")
      .query({ lessonId: lesson.id })
      .set("Cookie", cookies)
      .expect(200);

    const retake = await startAttemptState(cookies, lesson.id);
    const attempts = await getAttempts(assessment.id);
    expect(attempts).toHaveLength(2);
    expect(attempts[1]).toMatchObject({ id: retake.attemptId, attemptNumber: 2 });
  });

  it("enforces the course retake switch without overwriting quiz limits", async () => {
    const { student, author, course, cookies, lesson } = await setupQuiz(10);
    const owner = await cookieFor(author, app);
    const api = request(app.getHttpServer());
    const toggle = (v: boolean) =>
      api
        .patch("/api/course/settings/" + course.id)
        .set("Cookie", owner)
        .field("quizRetakeEnabled", String(v))
        .expect(200);
    await toggle(false);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await expireAttempt(attemptId, pastGrace);
    await finalizeExpiredAttempt(attemptId, actorFor(student));
    const retake = () =>
      api
        .delete("/api/lesson/delete-student-quiz-answers")
        .query({ lessonId: lesson.id })
        .set("Cookie", cookies);
    await retake().expect(409);
    await toggle(true);
    await retake().expect(200);
  });
  it("creates a member, returns the identity to the editor and appends groups without replacing them", async () => {
    const { author, cookies } = await setupQuiz(null);
    const owner = await cookieFor(author, app);
    const api = request(app.getHttpServer());
    const group = async (name: string) =>
      (
        await api
          .post("/api/group")
          .set("Cookie", owner)
          .send({ name, language: SUPPORTED_LANGUAGES.EN })
          .expect(201)
      ).body.data.id;
    const first = await group("First group");
    const second = await group("Second group");
    const nationalId = fakeNationalId(),
      phone = fakeMobile();
    const member = await api
      .post("/api/user")
      .query({ groupId: first })
      .set("Cookie", owner)
      .send({
        nationalId,
        phone,
        firstName: "Test",
        lastName: "Member",
        roleSlugs: [SYSTEM_ROLE_SLUGS.STUDENT],
      })
      .expect(201);
    const id = member.body.data.id;
    const add = (session: typeof cookies) =>
      api
        .post("/api/group/set")
        .query({ userId: id, mode: "append" })
        .set("Cookie", session)
        .send([second]);
    await add(cookies).expect(403);
    await add(owner).expect(201);
    await add(owner).expect(201);
    const detail = (await api.get("/api/user").query({ id }).set("Cookie", owner).expect(200)).body
      .data;
    expect(detail.groups.map((g: { id: string }) => g.id).sort()).toEqual([first, second].sort());
    expect(detail).toMatchObject({ nationalId, phone });
    expect(detail).not.toHaveProperty("password");
    const code = fakeNationalId();
    const csv = [
      "nationalId,phone,password,firstName,lastName,email,role,groups,language",
      [code, fakeMobile(), "", "Imported", "Student", "", "student", "", "en"].join(","),
    ].join("\n");
    await api
      .post("/api/user/import")
      .query({ groupId: second })
      .set("Cookie", owner)
      .attach("usersFile", Buffer.from(csv), { filename: "members.csv", contentType: "text/csv" })
      .expect(201);
    const found = await api
      .get("/api/user/all")
      .query({ keyword: code, page: 1, perPage: 10 })
      .set("Cookie", owner)
      .expect(200);
    expect(found.body.data).toHaveLength(1);
    expect(found.body.data[0].groups).toEqual([expect.objectContaining({ id: second })]);
  });
  it("blocks the retake of an abandoned attempt under the attempt limit and cooldown", async () => {
    const { student, cookies, lesson } = await setupQuiz(10);
    await db
      .update(lessons)
      .set({ attemptsLimit: 1, quizCooldownInHours: 24 })
      .where(eq(lessons.id, lesson.id));
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await expireAttempt(attemptId, pastGrace);
    await finalizeExpiredAttempt(attemptId, actorFor(student));

    const retake = await request(app.getHttpServer())
      .delete("/api/lesson/delete-student-quiz-answers")
      .query({ lessonId: lesson.id })
      .set("Cookie", cookies)
      .expect(409);
    expect(retake.body.message).toBe("studentLessonView.validation.quizRetakeUnavailable");
  });

  it("cancels an expired attempt whose learner lost access", async () => {
    const { student, cookies, lesson, assessment } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await expireAttempt(attemptId, pastGrace);
    await db.delete(studentCourses).where(eq(studentCourses.studentId, student.id));

    await expect(finalizeExpiredAttempt(attemptId, actorFor(student))).resolves.toEqual({
      status: "closed",
    });

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt.submissionStatus).toBe(ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.CANCELLED);
    expect((await getProgress(student.id, lesson.id))?.completedAt ?? null).toBeNull();
  });

  it("finalizes a stale draft whose question was deleted", async () => {
    const { student, cookies, lesson, assessment, questions } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await saveDraft(
      cookies,
      lesson.id,
      attemptId,
      questions.map(({ questionId, correctId }) => ({
        questionId,
        answers: [{ answerId: correctId }],
      })),
    ).expect(200);
    await db.delete(assessmentQuestions).where(eq(assessmentQuestions.id, questions[1].questionId));
    await expireAttempt(attemptId, pastGrace);

    await expect(finalizeExpiredAttempt(attemptId, actorFor(student))).resolves.toEqual({
      status: "closed",
    });

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt).toMatchObject({
      submissionStatus: ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED,
      scorePercentage: "100.00",
    });
    await getLessonView(cookies, lesson.id).expect(200);
  });

  it("lazily finalizes an expired attempt when the learner opens the lesson", async () => {
    const { cookies, lesson, assessment, questions } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await saveDraft(cookies, lesson.id, attemptId, draftWithFirstCorrect(questions)).expect(200);
    await expireAttempt(attemptId, pastGrace);

    const lessonView = await getLessonView(cookies, lesson.id).expect(200);

    expect(lessonView.body.data.lessonCompleted).toBe(true);
    expect(lessonView.body.data.quizAttempt).toBeNull();
    expect(lessonView.body.data.quizDetails.score).toBe(50);

    const [attempt] = await getAttempts(assessment.id);
    expect(attempt.submissionStatus).toBe(ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED);
  });

  it("serves the lesson when the worker and the lesson view finalize concurrently", async () => {
    const { student, cookies, lesson, assessment } = await setupQuiz(10);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await expireAttempt(attemptId, pastGrace);

    const [, lessonView] = await Promise.all([
      finalizeExpiredAttempt(attemptId, actorFor(student)),
      getLessonView(cookies, lesson.id),
    ]);

    expect(lessonView.status).toBe(200);
    expect(lessonView.body.data.quizAttempt).toBeNull();
    const attempts = await getAttempts(assessment.id);
    expect(attempts).toHaveLength(1);
    expect(attempts[0].submissionStatus).toBe(ASSESSMENT_ATTEMPT_SUBMISSION_STATUSES.SUBMITTED);
  });

  it("scopes quiz reporting and Excel to enrolled learners and excludes drafts", async () => {
    const { author, course, lesson, cookies, allCorrect, questions } = await setupQuiz(10);
    const owner = await cookieFor(author, app);
    const other = await setupQuiz(null);
    const url = "/api/course/" + course.id + "/statistics/quiz-report/";
    const view = (cookie: string, id = lesson.id, format?: string) =>
      request(app.getHttpServer())
        .get(url + id)
        .set("Cookie", cookie)
        .query({ language: "en", format });
    await view(cookies).expect(403);
    await view(await cookieFor(other.author, app)).expect(403);
    await view(owner, other.lesson.id).expect(404);
    expect((await view(owner).expect(200)).body.data.sections[0].rows[0]).toEqual([1, 0, 0, 1]);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await saveDraft(cookies, lesson.id, attemptId, draftWithFirstCorrect(questions)).expect(200);
    const open = (await view(owner).expect(200)).body.data.sections;
    expect(open[0].rows[0]).toEqual([1, 1, 0, 0]);
    expect(open[5].rows).toEqual([]);
    await submit(cookies, lesson.id, allCorrect).expect(201);
    const report = (await view(owner).expect(200)).body.data.sections;
    expect(report[0].rows[0]).toEqual([1, 1, 1, 0]);
    expect(report[3].rows[4][1]).toBe(1);
    expect(report[4].rows[0][3]).toBe(1);
    expect(report[5].rows[0][3]).toBe("correct");
    for (const filter of [{ search: "unmatched-name-01999282" }, { groupId: other.course.id }]) {
      const filtered = (await view(owner).query(filter).expect(200)).body.data.sections;
      expect(filtered[0].rows[0]).toEqual([0, 0, 0, 0]);
      expect(filtered[5].rows).toEqual([]);
      expect(filtered[6].rows).toEqual([]);
    }
    await view(cookies, lesson.id, "pdf").expect(403);
    await view(owner, lesson.id, "xlsx")
      .expect(200)
      .expect("Content-Type", /spreadsheetml/);
  });
  it("guards gradebook corrections, preserves the original and detects concurrent writes", async () => {
    const { author, course, lesson, cookies, allCorrect, student } = await setupQuiz(10);
    const owner = await cookieFor(author, app);
    const other = await cookieFor((await setupQuiz(10)).author, app);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await submit(cookies, lesson.id, allCorrect.slice(0, 1)).expect(201);
    const revise = (cookie: string, grade: number, revision = 0, expectedPercentage = 50) =>
      request(app.getHttpServer())
        .post("/api/quiz-grading/attempts/" + attemptId + "/revise")
        .set("Cookie", cookie)
        .send({ grade, expectedPercentage, expectedTotal: 20, revision, reason: "review" });
    await revise(cookies, 18).expect(403);
    await revise(other, 18).expect(403);
    await revise(owner, 21).expect(400);
    const responses = await Promise.all([revise(owner, 8), revise(owner, 8)]);
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await getProgress(student.id, lesson.id)).toMatchObject({
      isQuizPassed: false,
      quizScore: 40,
    });
    await revise(owner, 16.25, 1, 40).expect(201);
    const list = await request(app.getHttpServer())
      .get("/api/course/" + course.id + "/statistics/students-quiz-results")
      .set("Cookie", owner)
      .query({ quizId: lesson.id, language: "en" })
      .expect(200);
    expect((await getLessonView(cookies, lesson.id).expect(200)).body.data.earnedGrade).toBe(16.25);
    const audit = await request(app.getHttpServer())
      .get("/api/course/" + course.id + "/statistics/quiz-report/" + lesson.id)
      .query({ language: "fa" })
      .set("Cookie", owner)
      .expect(200);
    expect(audit.body.data.sections[7].rows).toHaveLength(2);
    expect(audit.body.data.sections[7].rows[0][5]).toBe(16.25);
    expect(list.body.data[0]).toMatchObject({
      passed: true,
      percentage: 81.25,
      history: [
        {
          revision: 2,
          grade: 16.25,
          originalPercentage: 50,
          previousPercentage: 40,
          reason: "review",
        },
        { revision: 1, grade: 8, originalPercentage: 50 },
      ],
    });
  });
  it("paginates the gradebook across 205 learners without duplicates and scopes it to the course", async () => {
    const { author, course, chapter, lesson, student, cookies, allCorrect } = await setupQuiz(10);
    const owner = await cookieFor(author, app);
    const { attemptId } = await startAttemptState(cookies, lesson.id);
    await submit(cookies, lesson.id, allCorrect.slice(0, 1)).expect(201);
    const list = (cookie: string, page = 1, search = "") =>
      request(app.getHttpServer())
        .get("/api/course/" + course.id + "/statistics/students-quiz-results")
        .set("Cookie", cookie)
        .query({ page, perPage: 50, quizId: lesson.id, language: "en", search });
    await list(cookies).expect(403);
    const initial = await list(owner).expect(200);
    expect(initial.body.data[0]).toMatchObject({
      attemptId,
      totalGrade: 20,
      percentage: 50,
      passed: true,
      history: [],
    });
    const learners = [];
    for (let i = 0; i < 204; i++)
      learners.push(
        await userFactory.create({
          firstName: "Gradebook",
          lastName: "Learner",
          role: SYSTEM_ROLE_SLUGS.STUDENT,
        }),
      );
    await db.insert(studentCourses).values(
      learners.map((u) => ({
        studentId: u.id,
        courseId: course.id,
        status: COURSE_ENROLLMENT.ENROLLED,
        enrolledAt: new Date().toISOString(),
      })),
    );
    await db.insert(studentLessonProgress).values(
      learners.map((u) => ({
        studentId: u.id,
        chapterId: chapter.id,
        lessonId: lesson.id,
        attempts: 1,
        quizScore: 75,
        isQuizPassed: true,
        completedAt: new Date().toISOString(),
      })),
    );
    const ids = new Set<string>();
    for (let page = 1; page <= 5; page++) {
      const { body } = await list(owner, page).expect(200);
      expect(body.pagination.totalItems).toBe(205);
      expect(body.data).toHaveLength(page === 5 ? 5 : 50);
      for (const row of body.data) ids.add(row.studentId);
    }
    expect(ids.size).toBe(205);
    expect(ids.has(student.id)).toBe(true);
    expect((await list(owner, 1, "Gradebook").expect(200)).body.pagination.totalItems).toBe(204);
  });
  it("keeps an open attempt out of statistics and feedback", async () => {
    const { student, cookies, lesson, assessment } = await setupQuiz(10);
    await startAttemptState(cookies, lesson.id);

    const stats = await runAsTenant(student.tenantId, () =>
      app.get(StatisticsRepository).getQuizStats(student.id),
    );
    expect(stats.totalAttempts).toBe(0);
    await expect(
      runAsTenant(student.tenantId, () =>
        app.get(QuizAttemptService).findLatestAttemptFeedback(assessment.id, student.id),
      ),
    ).resolves.toBeNull();
  });
});
