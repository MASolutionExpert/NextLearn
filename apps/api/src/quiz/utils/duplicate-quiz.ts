import { randomUUID } from "node:crypto";

import { parseAttemptCooldown } from "../mappers/quiz-authoring-to-legacy.mapper";

import type {
  QuizAuthoringInput,
  QuizAuthoringLocalizedReadModel,
  QuizAuthoringQuestion,
} from "../types/quiz-authoring.types";

export function duplicateQuestion(source: QuizAuthoringQuestion): QuizAuthoringQuestion {
  const question = structuredClone(source);
  question.id = randomUUID();
  const blanks = new Map(question.blanks.map((b) => [b.id, randomUUID()]));
  const remap = (text: string) =>
    text.replace(
      /(<\/?blank-answer-)([^>]+)>/g,
      (_, prefix: string, key: string) => prefix + (blanks.get(key) ?? key) + ">",
    );
  question.prompt = remap(question.prompt);
  if (question.description) question.description = remap(question.description);
  for (const blank of question.blanks) blank.id = blanks.get(blank.id)!;
  for (const child of [
    ...question.options,
    ...question.trueFalseStatements,
    ...question.scaleOptions,
    ...question.matchingPairs,
    ...question.dragAndDropOptions,
  ])
    child.id = randomUUID();
  for (const option of question.dragAndDropOptions)
    if (option.targetBlankId) option.targetBlankId = blanks.get(option.targetBlankId) ?? null;
  return question;
}

export function duplicateQuiz({
  assessment,
  lesson,
  questions,
  feedbackRanges,
}: QuizAuthoringLocalizedReadModel): QuizAuthoringInput {
  return {
    title: lesson.title,
    description: lesson.description ?? undefined,
    language: assessment.baseLanguage,
    thresholdScore: Number(assessment.passingScorePercentage),
    attemptsLimit: assessment.maximumAttempts,
    quizCooldownInHours: parseAttemptCooldown(assessment.attemptCooldown),
    timeLimitMinutes: assessment.timeLimitMinutes,
    forwardOnly: assessment.forwardOnly,
    totalGrade: assessment.totalGrade,
    showGrade: assessment.showGrade,
    feedbackMode: assessment.feedbackMode,
    questionOrderMode: assessment.questionOrderMode,
    answerOptionOrderMode: assessment.answerOptionOrderMode,
    feedbackRanges: feedbackRanges.map((range) => ({ ...range, id: randomUUID() })),
    questions: questions.map(duplicateQuestion),
  };
}
