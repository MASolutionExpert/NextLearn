import { SUPPORTED_LANGUAGES, SYSTEM_ROLE_SLUGS } from "@repo/shared";

export const CREATED_USER_ROLE_CASES = [
  { roleSlug: SYSTEM_ROLE_SLUGS.STUDENT, getsPublicContactEmail: false },
  { roleSlug: SYSTEM_ROLE_SLUGS.CONTENT_CREATOR, getsPublicContactEmail: true },
  { roleSlug: SYSTEM_ROLE_SLUGS.ADMIN, getsPublicContactEmail: true },
];

export const CREATED_USER_LANGUAGE_CASES = [
  {
    description: "the language chosen by the admin",
    requestedLanguage: SUPPORTED_LANGUAGES.FA,
    creatorLanguage: SUPPORTED_LANGUAGES.EN,
    expectedLanguage: SUPPORTED_LANGUAGES.FA,
  },
  {
    description: "the creating admin's language when none is chosen",
    requestedLanguage: undefined,
    creatorLanguage: SUPPORTED_LANGUAGES.FA,
    expectedLanguage: SUPPORTED_LANGUAGES.FA,
  },
];

export const CREATING_ADMIN_NAME = { firstName: "Grace", lastName: "Hopper" } as const;
