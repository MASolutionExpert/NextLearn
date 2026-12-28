import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { formatLocalizedDate } from "~/utils/formatLocalizedDate";

export function LocalizedDate({ date, pattern }: { date: Date; pattern: string }) {
  const { i18n } = useTranslation();
  return (
    <bdi>
      {i18n?.language?.startsWith("fa")
        ? formatLocalizedDate("fa", date, pattern)
        : format(date, pattern)}
    </bdi>
  );
}
