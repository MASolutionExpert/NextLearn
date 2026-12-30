import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { categoriesQueryOptions } from "~/api/queries/useCategories";
import { queryClient } from "~/api/queryClient";
import { Button } from "~/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormMessage } from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";

import { useCreateCategoryForm } from "../hooks/useCreateCategoryForm";

type InlineCategoryCreationFormProps = {
  onCategoryCreated?: (categoryId: string) => Promise<void> | void;
};

export const InlineCategoryCreationForm = ({
  onCategoryCreated,
}: InlineCategoryCreationFormProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  const { form: createCategoryForm, onSubmit: createCategoryOnSubmit } = useCreateCategoryForm(
    async ({ data }) => {
      if (data.id) {
        await queryClient.invalidateQueries({ queryKey: categoriesQueryOptions().queryKey });
        await onCategoryCreated?.(data.id);
        createCategoryForm.reset();
        setOpen(false);
      }
    },
  );

  const { isValid: createCategoryIsFormValid } = createCategoryForm.formState;

  const submit = createCategoryForm.handleSubmit(createCategoryOnSubmit);
  if (!open)
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        data-testid="new-category"
        onClick={() => setOpen(true)}
      >
        + {t("adminCategoryView.button.createCategory")}
      </Button>
    );
  return (
    <>
      <Separator className="my-1" />
      <Form {...createCategoryForm}>
        <div role="group" className="flex flex-col gap-2 px-2 py-2">
          <FormField
            control={createCategoryForm.control}
            name="title"
            render={({ field }) => (
              <FormItem className="w-full">
                <Label htmlFor={id} className="text-xs font-medium text-neutral-700">
                  {t("adminCategoryView.field.newCategoryName")}
                </Label>
                <div className="flex flex-wrap gap-2">
                  <FormControl>
                    <Input
                      id={id}
                      data-testid="new-category-title"
                      autoFocus
                      {...field}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          e.stopPropagation();
                          void submit();
                        }
                      }}
                      className="min-w-0 basis-full text-sm"
                      placeholder={t("adminCategoryView.placeholder.categoryName")}
                    />
                  </FormControl>
                  <Button
                    data-testid="save-category"
                    type="button"
                    onClick={() => void submit()}
                    disabled={
                      !createCategoryIsFormValid || createCategoryForm.formState.isSubmitting
                    }
                    size="sm"
                  >
                    {t("adminCategoryView.button.createCategory")}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                    {t("meetings.close")}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </>
  );
};
