import { TENANT_USER_CAPACITY_ALERT_LEVELS, type SupportedLanguages } from "@repo/shared";
import { match } from "ts-pattern";

import type {
  NotifiedTenantUserCapacityAlertLevel,
  TenantUserCapacity,
  TenantUserCapacityAlertTexts,
} from "src/user/types/tenant-user-limit.types";

export const getTenantUserCapacityAlertTexts = (
  alertLevel: NotifiedTenantUserCapacityAlertLevel,
  { activeUsersCount, maxUsers, allowedUsersCount }: TenantUserCapacity,
): Record<SupportedLanguages, TenantUserCapacityAlertTexts> => {
  const excessUsersCount = activeUsersCount - allowedUsersCount;

  return match(alertLevel)
    .with(TENANT_USER_CAPACITY_ALERT_LEVELS.APPROACHING_LIMIT, () => ({
      fa: {
        title: "سازمان شما در حال نزدیک شدن به محدودیت کاربر خود است",
        message: `${activeUsersCount} سوگند به نفس ${maxUsers} کاربران در برنامه شما فعال هستند. کاربران Archive که دیگر نیازی به دسترسی یا پشتیبانی تماس برای افزایش محدودیت ندارند.`,
      },
      en: {
        title: "Your organization is approaching its user limit",
        message: `${activeUsersCount} of the ${maxUsers} users in your plan are active. Archive users who no longer need access or contact support to raise the limit.`,
      },
    }))
    .with(TENANT_USER_CAPACITY_ALERT_LEVELS.LIMIT_REACHED, () => ({
      fa: {
        title: "سازمان شما به محدودیت کاربر خود رسیده است",
        message: `${activeUsersCount} کاربران فعال هستند و برنامه شما شامل ${maxUsers}. شما می توانید تا ${allowedUsersCount} کاربران در کل؛ پس از آن، کاربران جدید مسدود خواهند شد. پشتیبانی تماس بگیرید تا محدودیت را افزایش دهید.`,
      },
      en: {
        title: "Your organization has reached its user limit",
        message: `${activeUsersCount} users are active and your plan includes ${maxUsers}. You can have up to ${allowedUsersCount} users in total; after that, new users will be blocked. Contact support to raise the limit.`,
      },
    }))
    .with(TENANT_USER_CAPACITY_ALERT_LEVELS.CAPACITY_FULL, () => ({
      fa: {
        title: "سازمان شما نمی تواند کاربران بیشتری را اضافه کند",
        message: `همه ${allowedUsersCount} اسلات های کاربر در حال استفاده هستند، بنابراین کاربران نمی توانند اضافه شوند یا غیرارشته شوند. کاربران Archive که دیگر نیازی به دسترسی یا پشتیبانی تماس برای افزایش محدودیت ندارند.`,
      },
      en: {
        title: "Your organization can't add more users",
        message: `All ${allowedUsersCount} user slots are in use, so users can't be added or unarchived. Archive users who no longer need access or contact support to raise the limit.`,
      },
    }))
    .with(TENANT_USER_CAPACITY_ALERT_LEVELS.OVER_CAPACITY, () => ({
      fa: {
        title: "سازمان شما کاربران بیشتری نسبت به حد مجاز خود دارد.",
        message: `${activeUsersCount} کاربران فعال هستند، اما محدودیت شما در حال حاضر است ${allowedUsersCount}. کاربران را نمی توان اضافه کرد و یا بدون آن تا زمانی که حداقل ${excessUsersCount} کاربران آرشیو شده اند. پشتیبانی تماس اگر شما نیاز به یک محدودیت بالاتر.`,
      },
      en: {
        title: "Your organization has more users than its limit allows",
        message: `${activeUsersCount} users are active, but your limit is now ${allowedUsersCount}. Users can't be added or unarchived until at least ${excessUsersCount} users are archived. Contact support if you need a higher limit.`,
      },
    }))
    .exhaustive();
};
