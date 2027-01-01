import { USER_ROLE } from "~/config/userRoles";

import { EMAIL_TEMPLATES_HANDLES } from "../../data/email-templates/handles";
import {
  EMAIL_TEMPLATE_DATA,
  emailTemplateDocument,
} from "../../data/test-data/email-template.data";
import { appendEmailTextFlow } from "../../flows/email-templates/canvas.flow";
import { editEmailTemplateFlow } from "../../flows/email-templates/edit-email-template.flow";
import {
  createEmailLanguageFlow,
  openEmailTemplateFlow,
  selectEmailLanguageFlow,
} from "../../flows/email-templates/editor.flow";
import { saveEmailDraftFlow } from "../../flows/email-templates/template-actions.flow";

import { expect, test } from "./email-template.fixture";

test("translations persist independently and a complete saved translation can become the base", async ({
  withWorkerPage,
  emailTemplateFactory: factory,
  createEmailTemplate,
}) => {
  await withWorkerPage(USER_ROLE.admin, async ({ page }) => {
    const template = await createEmailTemplate();
    await openEmailTemplateFlow(page, template.id);
    await editEmailTemplateFlow(page, {
      subject: "English subject",
      text: { index: 0, value: "English body" },
    });
    await createEmailLanguageFlow(page, EMAIL_TEMPLATE_DATA.persian);
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.BASE_LANGUAGE)).toBeDisabled();
    await editEmailTemplateFlow(page, { name: "Persian name", subject: "Persian subject" });
    await appendEmailTextFlow(page, { index: 0, text: "Persian body" });
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.BASE_LANGUAGE)).toBeDisabled();
    await saveEmailDraftFlow(page);
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.SAVE_MENU)).toBeDisabled();
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.BASE_LANGUAGE)).toBeEnabled();
    await page.getByTestId(EMAIL_TEMPLATES_HANDLES.BASE_LANGUAGE).click();
    await expect
      .poll(async () => (await factory.getById(template.id)).baseLanguage)
      .toBe(EMAIL_TEMPLATE_DATA.persian);
    await page.reload();
    await selectEmailLanguageFlow(page, EMAIL_TEMPLATE_DATA.persian);
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.SUBJECT)).toHaveValue("Persian subject");
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.BLOCK)).toHaveText(["Persian body"]);
    await selectEmailLanguageFlow(page, EMAIL_TEMPLATE_DATA.english);
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.SUBJECT)).toHaveValue("English subject");
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.BLOCK)).toHaveText(["English body"]);
  });
});

test("saving English preserves another administrator's Persian changes", async ({
  withWorkerPage,
  emailTemplateFactory: factory,
  createEmailTemplate,
}) => {
  await withWorkerPage(USER_ROLE.admin, async ({ page }) => {
    const template = await createEmailTemplate({
      name: { en: "English name", fa: "Old Persian name" },
      subject: { en: "English subject", fa: "Old Persian subject" },
      content: {
        en: emailTemplateDocument("English body"),
        fa: emailTemplateDocument("Old Persian body"),
      },
    });
    await openEmailTemplateFlow(page, template.id);
    await editEmailTemplateFlow(page, {
      name: "Updated English name",
      subject: "Updated English subject",
      text: { index: 0, value: "Updated English body" },
    });
    await factory.update(template.id, {
      name: { fa: "Updated Persian name" },
      subject: { fa: "Updated Persian subject" },
      content: { fa: emailTemplateDocument("Updated Persian body") },
    });
    await saveEmailDraftFlow(page);
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.SAVE_MENU)).toBeDisabled();
    await expect
      .poll(async () => (await factory.getById(template.id)).content)
      .toMatchObject({
        en: emailTemplateDocument("Updated English body"),
        fa: emailTemplateDocument("Updated Persian body"),
      });
    await page.reload();
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.NAME)).toHaveValue(
      "Updated English name",
    );
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.SUBJECT)).toHaveValue(
      "Updated English subject",
    );
    await selectEmailLanguageFlow(page, EMAIL_TEMPLATE_DATA.persian);
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.NAME)).toHaveValue("Updated Persian name");
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.SUBJECT)).toHaveValue(
      "Updated Persian subject",
    );
    await expect(page.getByTestId(EMAIL_TEMPLATES_HANDLES.BLOCK)).toHaveText([
      "Updated Persian body",
    ]);
  });
});
