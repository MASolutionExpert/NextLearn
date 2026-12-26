import { validOptionalPassword } from "./utils/userPassword";
import { SUPPORTED_LANGUAGES } from "@repo/shared";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "~/components/ui/select";
import { mobileOf } from "@repo/shared";
import { nationalIdOf } from "@repo/shared";
import { Input } from "~/components/ui/input";
import { useCurrentUserSessionSuspense } from "~/api/queries/useCurrentUserSessionSuspense";
import { useParams } from "@remix-run/react";
import { useMatrix } from "./components/RoleEditor";
import { PERMISSIONS, SYSTEM_ROLE_SLUGS } from "@repo/shared";
import { startCase } from "lodash-es";
import { Info, KeyRound, UserCircle2 } from "lucide-react";
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { useDirectoryEdit } from "~/api/mutations/admin/useDirectoryEdit";
import { useAdminUpdateUser } from "~/api/mutations/admin/useAdminUpdateUser";
import { useBulkSendPasswordEmails } from "~/api/mutations/admin/useBulkSendPasswordEmails";
import { userQueryOptions, useUserById } from "~/api/queries/admin/useUserById";
import { ENROLLED_USERS_QUERY_KEY } from "~/api/queries/admin/useUsersEnrolled";
import { queryClient } from "~/api/queryClient";
import { PageWrapper } from "~/components/PageWrapper";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/components/ui/tooltip";
import { PermissionsMatrix } from "~/modules/Admin/Users/components/PermissionsMatrix";
import { buildPermissionsUnionForRoleSlugs } from "~/modules/Admin/Users/utils/permissionsMatrix";
import Loader from "~/modules/common/Loader/Loader";
import { useLanguageStore } from "~/modules/Dashboard/Settings/Language/LanguageStore";
import { setPageTitle } from "~/utils/setPageTitle";

import { USER_PAGE_HANDLES } from "../../../../e2e/data/users/handles";

import { UserInfo } from "./components/UserInfo";

import type { MetaFunction } from "@remix-run/react";
import type { PermissionKey } from "@repo/shared";
import type { AdminUpdateUserBody as UpdateUserBody } from "~/api/generated-api";

export const meta: MetaFunction = ({ matches }) => setPageTitle(matches, "pages.userDetails");

const displayedFields = [
  "firstName",
  "lastName",
  "nationalId",
  "phone",
  "password",
  "email",
  "roleSlugs",
  "language",
  "groups",
  "archived",
] as const;

const User = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: actor } = useCurrentUserSessionSuspense();
  const language = useLanguageStore((state) => state.language);

  if (!id) throw new Error(t("adminUserView.error.userNotFound"));

  const { data: user, isLoading } = useUserById(id, language);
  const { mutate: updateUser, isPending } = useAdminUpdateUser();
  const { mutateAsync: sendPasswordEmail, isPending: isSendingPasswordEmail } =
    useBulkSendPasswordEmails();

  const {
    control,
    handleSubmit,
    register,
    reset,
    formState: { isDirty, errors, dirtyFields },
  } = useForm<UpdateUserBody>({ mode: "onChange" });

  const permissionsOrder = useMemo(() => Object.values(PERMISSIONS) as PermissionKey[], []);

  const getFieldLabel = (field: keyof UpdateUserBody) => {
    if (field === "archived") return t("adminUserView.field.status");
    if (field === "roleSlugs") return t("adminUsersView.dropdown.roles");
    return startCase(t(`adminUserView.field.${field}`));
  };

  const userRoleSlugs = useMemo(() => user?.roleSlugs ?? [], [user]);

  const selectedRoleSlugs = useWatch({
    control,
    name: "roleSlugs",
  });

  const showManagedGroups = (selectedRoleSlugs ?? userRoleSlugs).includes(
    SYSTEM_ROLE_SLUGS.GROUP_MANAGER,
  );

  const manage = !!actor?.permissions.includes(PERMISSIONS.USER_MANAGE);
  const edit = useDirectoryEdit();
  const canEdit =
    manage ||
    (!!actor &&
      !actor.isSupportMode &&
      !user?.isDirectoryManaged &&
      actor.roleSlugs.includes(SYSTEM_ROLE_SLUGS.CONTENT_CREATOR) &&
      ((userRoleSlugs[0] === SYSTEM_ROLE_SLUGS.STUDENT &&
        actor.permissions.includes(PERMISSIONS.USER_UPDATE_STUDENT)) ||
        (userRoleSlugs[0] === SYSTEM_ROLE_SLUGS.TRAINER &&
          actor.permissions.includes(PERMISSIONS.USER_UPDATE_TRAINER))));
  const { data: matrix } = useMatrix(manage);
  const userPermissionsUnion = useMemo(
    () =>
      buildPermissionsUnionForRoleSlugs({
        roleSlugs: userRoleSlugs,
        permissionsByRoleSlug: Object.fromEntries(
          (matrix ?? []).map((row) => [
            row.slug,
            permissionsOrder.filter((key) => row.permissions.includes(key)),
          ]),
        ),
        permissionsOrder,
      }),
    [permissionsOrder, userRoleSlugs, matrix],
  );

  const permissionsRole = useMemo(
    () => [
      {
        slug: "effective",
        label: t("adminUserView.permissions.effective"),
        permissions: userPermissionsUnion,
      },
    ],
    [t, userPermissionsUnion],
  );

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!user) throw new Error(t("adminUserView.error.userNotFound"));

  const onSubmit = (data: UpdateUserBody) => {
    if (!canEdit) return;
    if (!manage) {
      edit.mutate(
        {
          id,
          firstName: data.firstName ?? user.firstName,
          lastName: data.lastName ?? user.lastName,
          email: data.email ?? user.email ?? "",
        },
        { onSuccess: () => reset(data) },
      );
      return;
    }
    const patch = Object.fromEntries(
      Object.entries(data).filter(
        ([key, value]) =>
          key in dirtyFields && (value || !["password", "nationalId", "phone"].includes(key)),
      ),
    );
    if (!Object.keys(patch).length) return;
    updateUser(
      { data: patch, userId: id },
      {
        onSuccess: () => {
          reset({
            ...data,
            password: "",
            nationalId: data.nationalId || user.nationalId || "",
            phone: data.phone || user.phone || "",
          });
          queryClient.invalidateQueries(userQueryOptions(id, language));
          queryClient.invalidateQueries({ queryKey: [ENROLLED_USERS_QUERY_KEY], exact: false });
        },
      },
    );
  };

  const handleSendPasswordEmail = () => {
    sendPasswordEmail({ userIds: [id] });
  };

  const breadcrumbs = [
    { title: t("adminUserView.breadcrumbs.users"), href: "/admin/users" },
    { title: t("adminUserView.breadcrumbs.userDetails"), href: `/admin/users/${id}` },
  ];

  return (
    <PageWrapper breadcrumbs={breadcrumbs}>
      <div className="flex flex-col gap-6" data-testid={USER_PAGE_HANDLES.PAGE}>
        <div className="rounded-xl border bg-gradient-to-r from-neutral-50 to-background p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-neutral-900">
                <UserCircle2 className="size-7 text-primary-700" />
                <h2 className="h4 text-neutral-950">
                  {user.firstName} {user.lastName}
                </h2>
              </div>
            </div>
            <div>
              <Badge
                data-testid={USER_PAGE_HANDLES.STATUS_BADGE}
                data-status={user.archived ? "archived" : "active"}
                variant={user.archived ? "outline" : "secondary"}
                className="capitalize"
              >
                {user.archived ? t("common.other.archived") : t("common.other.active")}
              </Badge>
            </div>
          </div>
        </div>
        <Tabs defaultValue="information" className="w-full">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList className="rounded-lg border bg-neutral-50 p-1">
              <TabsTrigger data-testid={USER_PAGE_HANDLES.INFORMATION_TAB} value="information">
                {t("adminUserView.tabs.information")}
              </TabsTrigger>
              {manage && (
                <TabsTrigger data-testid={USER_PAGE_HANDLES.PERMISSIONS_TAB} value="permissions">
                  {t("adminUserView.tabs.permissions")}
                </TabsTrigger>
              )}
            </TabsList>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {manage && (
                <Button
                  data-testid={USER_PAGE_HANDLES.PASSWORD_EMAIL_BUTTON}
                  type="button"
                  variant="outline"
                  className="h-10 gap-2"
                  onClick={handleSendPasswordEmail}
                  disabled={isSendingPasswordEmail}
                >
                  <KeyRound className="size-4 shrink-0" />
                  {t("adminUserView.button.passwordEmail")}
                </Button>
              )}
            </div>
          </div>
          <TabsContent value="information" className="pt-4">
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-xl border bg-background p-5 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="h5 text-neutral-950">{t("adminUserView.editUserHeader")}</h3>
                </div>
                {canEdit && (
                  <Button
                    data-testid={USER_PAGE_HANDLES.SAVE_BUTTON}
                    type="submit"
                    disabled={!isDirty || isPending || edit.isPending}
                    className="min-w-28"
                  >
                    {t("common.button.save")}
                  </Button>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {displayedFields.map((field) => {
                  if (
                    !manage &&
                    ![
                      "firstName",
                      "lastName",
                      "roleSlugs",
                      ...(canEdit ? ["email", "nationalId", "phone", "language"] : []),
                      ...(actor?.permissions.includes(PERMISSIONS.GROUP_READ) ? ["groups"] : []),
                    ].includes(field)
                  )
                    return null;
                  const admin = actor?.roleSlugs?.includes(SYSTEM_ROLE_SLUGS.ADMIN);
                  if (field === "language" && !admin)
                    return (
                      <div key={field}>
                        <Label>{t("adminUserView.field.language")}</Label>
                        <p>{user.language ? t(`common.languages.${user.language}`) : "—"}</p>
                      </div>
                    );
                  if (field === "language")
                    return (
                      admin && (
                        <div key={field}>
                          <Label htmlFor="language">{t("adminUserView.field.language")}</Label>
                          <Controller
                            control={control}
                            name="language"
                            defaultValue={user.language ?? SUPPORTED_LANGUAGES.EN}
                            render={({ field: input }) => (
                              <Select value={input.value} onValueChange={input.onChange}>
                                <SelectTrigger id="language">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {Object.values(SUPPORTED_LANGUAGES).map((lang) => (
                                    <SelectItem key={lang} value={lang}>
                                      {t(`common.languages.${lang}`)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </div>
                      )
                    );
                  if (field === "password" || field === "nationalId" || field === "phone")
                    return (
                      (admin || (canEdit && field !== "password")) && (
                        <div key={field} className="md:col-span-2">
                          <Label htmlFor={field}>
                            {t(
                              field === "nationalId"
                                ? "identity.label"
                                : field === "phone"
                                  ? "accessPhone.phone"
                                  : "accessPhone.password",
                            )}
                          </Label>
                          <Input
                            id={field}
                            dir="ltr"
                            className="text-left"
                            type={
                              field === "password" ? "password" : field === "phone" ? "tel" : "text"
                            }
                            autoComplete={field === "password" ? "new-password" : "off"}
                            inputMode={field === "nationalId" ? "numeric" : undefined}
                            maxLength={field === "nationalId" ? 10 : undefined}
                            dir="ltr"
                            readOnly={!manage}
                            defaultValue={
                              field === "phone"
                                ? (user.phone ?? "")
                                : field === "nationalId"
                                  ? (user.nationalId ?? "")
                                  : ""
                            }
                            {...register(field, {
                              validate: (v) =>
                                field === "password"
                                  ? validOptionalPassword(v) || t("accessPhone.passwordRule")
                                  : field === "phone"
                                    ? (!v && !user.phone) ||
                                      !!mobileOf(v ?? "") ||
                                      t("sms.recipient")
                                    : !v || !!nationalIdOf(v) || t("identity.invalid"),
                            })}
                          />
                          {manage && field !== "phone" && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {t(
                                field === "password"
                                  ? "accessPhone.keepPassword"
                                  : user.hasNationalId
                                    ? "identity.keep"
                                    : "identity.missing",
                              )}
                            </p>
                          )}
                          {errors[field] && (
                            <p role="alert" className="text-sm text-destructive">
                              {errors[field]?.message}
                            </p>
                          )}
                        </div>
                      )
                    );
                  return (
                    <div
                      key={field}
                      className={
                        field === "email"
                          ? "min-w-0 md:col-span-2"
                          : "min-w-0 [overflow-wrap:anywhere]"
                      }
                    >
                      <Label htmlFor={field}>{getFieldLabel(field)}</Label>
                      <UserInfo
                        name={field}
                        control={control}
                        isEditing={
                          manage || (canEdit && ["email", "firstName", "lastName"].includes(field))
                        }
                        user={user}
                      />
                    </div>
                  );
                })}
              </div>
              {manage && showManagedGroups && (
                <section className="mt-6 border-t border-neutral-200 pt-5">
                  <div className="mb-4 flex items-center gap-2">
                    <h4 className="h6 text-neutral-950">
                      {t("adminUserView.field.managedGroups")}
                    </h4>
                    <TooltipProvider delayDuration={0}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className="rounded-full text-neutral-500 hover:text-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                            aria-label={t("adminUserView.managedGroupsTooltip")}
                          >
                            <Info className="size-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          {t("adminUserView.managedGroupsTooltip")}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <UserInfo name="managedGroupIds" control={control} isEditing user={user} />
                </section>
              )}
            </form>
          </TabsContent>
          <TabsContent value="permissions" className="pt-4">
            <div className="rounded-xl border bg-background p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="h5 text-neutral-950">{t("adminUserView.permissions.title")}</h3>
                </div>
              </div>
              {matrix ? (
                <PermissionsMatrix roles={permissionsRole} permissionsOrder={permissionsOrder} />
              ) : (
                <p>{t("common.button.loading")}</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageWrapper>
  );
};

export default User;
