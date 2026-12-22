import { mobileOf } from "@repo/shared";
import { z } from "zod";

import type i18next from "i18next";

export const magicLinkSchema = (t: typeof i18next.t) =>
  z.object({
    email: z
      .string()
      .trim()
      .refine(
        (v) => !!mobileOf(v) || z.string().email().safeParse(v).success,
        t("accessPhone.contact"),
      ),
  });
