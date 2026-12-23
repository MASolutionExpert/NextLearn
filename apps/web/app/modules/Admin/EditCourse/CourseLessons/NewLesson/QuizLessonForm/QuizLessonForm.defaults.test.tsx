import { SUPPORTED_LANGUAGES } from "@repo/shared";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

import { renderWith } from "~/utils/testUtils";
import { QUIZ_LESSON_FORM_HANDLES as H } from "../../../../../../../e2e/data/curriculum/handles";
import QuizLessonForm from "./QuizLessonForm";
import { QuestionType } from "./QuizLessonForm.types";

vi.mock("~/context/LeaveModalContext", () => ({
  useLeaveModal: () => ({ isLeaveModalOpen: false, setIsCurrectFormDirty: vi.fn() }),
}));

it("starts a single-choice question with four editable options and one correct answer", async () => {
  const user = userEvent.setup();
  renderWith({ withQuery: true }).render(
    <MemoryRouter>
      <div dir="rtl" lang="fa">
        <QuizLessonForm
          language={SUPPORTED_LANGUAGES.FA}
          baseLanguage={SUPPORTED_LANGUAGES.FA}
          chapterToEdit={null}
          lessonToEdit={null}
          baseLanguageLesson={null}
          setSelectedLesson={vi.fn()}
          setContentTypeToDisplay={vi.fn()}
        />
      </div>
    </MemoryRouter>,
  );
  await user.click(screen.getByTestId(H.ADD_QUESTION_BUTTON));
  await user.click(await screen.findByTestId(H.questionTypeOption(QuestionType.SINGLE_CHOICE)));
  for (let i = 0; i < 4; i++) {
    const input = screen.getByTestId(H.optionInput(0, i));
    expect(input).toHaveAttribute("dir", "auto");
    await user.type(input, "گزینه " + (i + 1));
  }
  expect(screen.queryByTestId(H.optionInput(0, 4))).toBeNull();
  const first = screen.getByTestId(H.correctOptionControl(0, 0));
  const last = screen.getByTestId(H.correctOptionControl(0, 3));
  await user.click(first);
  expect(first).toBeChecked();
  await user.click(last);
  expect(last).toBeChecked();
  expect(first).not.toBeChecked();
}, 20000);
