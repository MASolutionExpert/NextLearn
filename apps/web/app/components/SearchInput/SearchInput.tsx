import { useTranslation } from "react-i18next";

import { IconX, Search } from "../../assets/svgs";
import { cn } from "../../lib/utils";
import { Input } from "../ui/input";

import type { ChangeEvent, ReactNode } from "react";
import type { InputProps } from "~/components/ui/input";

export type SearchInputProps = InputProps & {
  wrapperClassName?: string;
  clearable?: boolean;
  value?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  rightAdornment?: ReactNode;
  leadingIcon?: ReactNode;
};

export const SearchInput = ({
  rightAdornment,
  leadingIcon,
  clearable,
  wrapperClassName,
  ...props
}: SearchInputProps) => {
  const { t } = useTranslation();
  return (
    <div className={cn("group relative max-w-2xl flex-grow", wrapperClassName)}>
      {leadingIcon ?? (
        <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 transform text-neutral-800 transition-colors group-focus-within:text-primary-500" />
      )}
      <Input
        type="text"
        dir={undefined}
        {...props}
        placeholder={props.placeholder || `${t("common.other.search")}...`}
        className={cn(
          "w-full max-w-[320px] ps-11 md:max-w-none",
          clearable ? "pe-11" : "pe-4",
          props.className,
        )}
      />
      {rightAdornment}
      {clearable && props.value && props.value.length > 0 && (
        <button
          type="button"
          aria-label={t("globalSearch.clear")}
          className="absolute end-2 top-1/2 grid size-8 place-items-center rounded-full -translate-y-1/2 transform cursor-pointer text-neutral-800"
          onClick={() =>
            props.onChange?.({ target: { value: "" } } as ChangeEvent<HTMLInputElement>)
          }
        >
          <IconX width={16} height={16} aria-hidden />
        </button>
      )}
    </div>
  );
};
