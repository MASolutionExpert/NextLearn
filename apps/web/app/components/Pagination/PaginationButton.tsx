import { useTranslation } from "react-i18next";
import { cn } from "~/lib/utils";

import { Button } from "../ui/button";

interface PaginationButtonProps {
  page: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  text?: string | number;
  testId?: string;
}

export const PaginationButton = ({
  page,
  currentPage,
  onPageChange,
  text,
  testId,
}: PaginationButtonProps) => {
  const { i18n } = useTranslation();
  return (
    <Button
      key={page}
      aria-current={page === currentPage ? "page" : undefined}
      data-testid={testId}
      variant="ghost"
      size="sm"
      // Page numbers are circles, like the selected day in the calendar.
      className={cn(
        "size-9 rounded-full px-0 text-neutral-800 hover:bg-primary-200 hover:text-primary-700",
        {
          "bg-primary-700 text-white hover:bg-primary-600 hover:text-white": currentPage === page,
        },
      )}
      onClick={() => onPageChange(page)}
    >
      {text ?? (i18n?.language?.split("-")[0] === "fa" ? page.toLocaleString("fa-IR") : page)}
    </Button>
  );
};
