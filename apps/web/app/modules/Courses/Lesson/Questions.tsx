import { Question } from "app/modules/Courses/Lesson/Question";

import type { GetLessonByIdResponse } from "~/api/generated-api";

type Questions = NonNullable<GetLessonByIdResponse["data"]["quizDetails"]>["questions"];

type QuestionsProps = {
  questions: Questions;
  isQuizCompleted?: boolean;
  lessonId: string;
  activeIndex?: number;
};

/** Number the rendered sequence independently of legacy persisted ordering offsets. */
export const Questions = ({
  questions,
  isQuizCompleted = false,
  lessonId,
  activeIndex,
}: QuestionsProps) => {
  return questions.map((question: Questions[number], index) => {
    if (!question || (activeIndex !== undefined && index !== activeIndex)) return null;

    return (
      <Question
        key={question.id}
        question={{ ...question, displayOrder: index + 1 }}
        isCompleted={isQuizCompleted}
        lessonId={lessonId}
      />
    );
  });
};
