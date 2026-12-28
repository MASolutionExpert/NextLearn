import { useParams } from "@remix-run/react";
import { COURSE_ENROLLMENT, type SupportedLanguages } from "@repo/shared";
import { useReactTable, flexRender, getCoreRowModel } from "@tanstack/react-table";
import { formatLocalizedDate } from "~/utils/formatLocalizedDate";
import { format } from "date-fns";
import { Minus, User, Users } from "lucide-react";
import React, { startTransition, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { match } from "ts-pattern";

import { useUnenrollCourse } from "~/api/mutations";
import { useBulkCourseEnroll } from "~/api/mutations/admin/useBulkCourseEnroll";
import { useGroupsQuerySuspense } from "~/api/queries/admin/useGroups";
import { useGroupsByCourseQuery } from "~/api/queries/admin/useGroupsByCourse";
import { useAllUsersEnrolledSuspense } from "~/api/queries/admin/useUsersEnrolled";
import { Icon } from "~/components/Icon";
import { Pagination, ITEMS_PER_PAGE_OPTIONS } from "~/components/Pagination/Pagination";
import SortButton from "~/components/TableSortButton/TableSortButton";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/components/ui/tooltip";
import { useQuery } from "@tanstack/react-query";
import { useUsersEnrolledQuery } from "~/api/queries/admin/useUsersEnrolled";
import { formatHtmlString } from "~/lib/formatters/formatHtmlString";
import { cn } from "~/lib/utils";
import { SearchFilter } from "~/modules/common/SearchFilter/SearchFilter";
import { handleRowSelectionRange } from "~/utils/tableRangeSelection";
import { tanstackSortingToParam } from "~/utils/tanstackSortingToParam";

import { COURSE_ENROLLED_HANDLES } from "../../../../../e2e/data/courses/handles";

import { GroupEnrollModal } from "./GroupEnrollModal";
import { GroupUnenrollModal } from "./GroupUnenrollModal";

import type {
  Row,
  SortingState,
  RowSelectionState,
  ColumnDef,
  OnChangeFn,
} from "@tanstack/react-table";
import type { ReactElement, FormEvent } from "react";
import type { GetStudentsWithEnrollmentDateResponse } from "~/api/generated-api";
import type { UsersEnrolledSearchParams } from "~/api/queries/admin/useUsersEnrolled";
import type { ItemsPerPageOption } from "~/components/Pagination/Pagination";
import type { FilterConfig, FilterValue } from "~/modules/common/SearchFilter/SearchFilter";

type EnrolledStudent = GetStudentsWithEnrollmentDateResponse["data"][number];

type CourseEnrolledProps = {
  courseId?: string;
  language?: SupportedLanguages;
};

export const CourseEnrolled = ({
  courseId: explicitCourseId,
  language,
}: CourseEnrolledProps): ReactElement => {
  const { t, i18n } = useTranslation();
  const { id: routeCourseId } = useParams();
  const courseId = explicitCourseId ?? routeCourseId;

  const { mutate: bulkEnroll, isPending: adding } = useBulkCourseEnroll(courseId);
  const { mutateAsync: unenrollCourse } = useUnenrollCourse();

  const { data: groupData } = useGroupsQuerySuspense({ language });
  const { data: enrolledGroups } = useGroupsByCourseQuery(courseId ?? "", language);

  const [searchParams, setSearchParams] = useState<UsersEnrolledSearchParams>({
    page: 1,
    perPage: ITEMS_PER_PAGE_OPTIONS[0],
  });

  const [lastSelectedRowIndex, setLastSelectedRowIndex] = React.useState<number>(0);

  const [sorting, setSorting] = useState<SortingState>([{ id: "enrolledAt", desc: false }]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const [isGroupEnrollDialogOpen, setIsGroupEnrollDialogOpen] = useState<boolean>(false);
  const [isGroupUnenrollDialogOpen, setIsGroupUnenrollDialogOpen] = useState<boolean>(false);

  const [openDropdown, setOpenDropdown] = useState(false);
  const [openGroupDropdown, setOpenGroupDropdown] = useState(false);

  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [isUnenrollDialogOpen, setIsUnenrollDialogOpen] = useState<boolean>(false);

  const queryParams = useMemo(() => {
    const sort = tanstackSortingToParam(sorting) as UsersEnrolledSearchParams["sort"];
    return { ...searchParams, sort };
  }, [searchParams, sorting]);

  const { data: usersResponse } = useAllUsersEnrolledSuspense(courseId, queryParams);
  const usersData = usersResponse?.data ?? [];
  const pagination = usersResponse?.pagination;

  const columns: ColumnDef<EnrolledStudent>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label={t("a11y.selectAll")}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          data-testid={COURSE_ENROLLED_HANDLES.rowCheckbox(row.original.id)}
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label={t("a11y.selectRow")}
          onClick={(event) => {
            event.stopPropagation();
            handleRowSelectionRange({
              table,
              event,
              id: row.id,
              value: row.getIsSelected(),
              lastSelectedRowIndex,
              setLastSelectedRowIndex,
            });
          }}
        />
      ),
      enableSorting: false,
    },
    {
      accessorKey: "firstName",
      header: ({ column }) => (
        <SortButton<EnrolledStudent>
          column={column}
          testId={COURSE_ENROLLED_HANDLES.sortButton("firstName")}
        >
          {t("adminCourseView.enrolled.table.name")}
        </SortButton>
      ),
      cell: ({ row }) => (
        <div className="max-w-40 truncate">{formatHtmlString(row.original.firstName)}</div>
      ),
    },
    {
      accessorKey: "lastName",
      header: ({ column }) => (
        <SortButton<EnrolledStudent>
          column={column}
          testId={COURSE_ENROLLED_HANDLES.sortButton("lastName")}
        >
          {t("adminCourseView.enrolled.table.surname")}
        </SortButton>
      ),
      cell: ({ row }) => (
        <div className="max-w-40 truncate">{formatHtmlString(row.original.lastName)}</div>
      ),
    },
    {
      accessorKey: "email",
      header: ({ column }) => (
        <SortButton column={column} testId={COURSE_ENROLLED_HANDLES.sortButton("email")}>
          {t("adminCourseView.enrolled.table.email")}
        </SortButton>
      ),
      cell: ({ row }) => (
        <div className="max-w-40 truncate">{formatHtmlString(row.original.email)}</div>
      ),
    },
    {
      accessorKey: "groups",
      header: t("adminUsersView.field.group"),
      enableSorting: false,
      cell: ({ row }) => {
        const groups = row.original.groups;
        const visibleGroups = groups.slice(0, 1);
        const remainingCount = groups.length - visibleGroups.length;

        return (
          <div className="flex gap-1">
            {visibleGroups.map((group) => (
              <Badge key={group.id} variant="secondary" className="max-w-48" title={group.name}>
                <span className="truncate">{group.name}</span>
              </Badge>
            ))}
            {remainingCount > 0 && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Badge variant="default" className="cursor-help">
                      +{remainingCount}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent className="p-2 rounded-lg">
                    <div className="flex flex-col gap-1 !px-0">
                      {groups.slice(1).map((group) => (
                        <Badge key={group.id} variant="secondary">
                          {group.name}
                        </Badge>
                      ))}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "isEnrolledByGroup",
      header: ({ column }) => (
        <SortButton<EnrolledStudent>
          column={column}
          testId={COURSE_ENROLLED_HANDLES.sortButton("isEnrolledByGroup")}
        >
          {t("adminCourseView.enrolled.table.status")}
        </SortButton>
      ),
      cell: ({ row }) => {
        const enrollmentStatus = match(row.original)
          .when(
            ({ isEnrolledByGroup }) => Boolean(isEnrolledByGroup),
            () => COURSE_ENROLLMENT.GROUP_ENROLLED,
          )
          .when(
            ({ enrolledAt }) => Boolean(enrolledAt),
            () => COURSE_ENROLLMENT.ENROLLED,
          )
          .otherwise(() => COURSE_ENROLLMENT.NOT_ENROLLED);

        const isEnrolled = enrollmentStatus !== COURSE_ENROLLMENT.NOT_ENROLLED;

        return (
          <Badge
            variant={isEnrolled ? "secondary" : "default"}
            className="w-max"
            data-testid={COURSE_ENROLLED_HANDLES.statusBadge(row.original.id, enrollmentStatus)}
          >
            {match(enrollmentStatus)
              .with(COURSE_ENROLLMENT.GROUP_ENROLLED, () =>
                t("adminCourseView.enrolled.statuses.enrolledByGroup"),
              )
              .with(COURSE_ENROLLMENT.ENROLLED, () =>
                t("adminCourseView.enrolled.statuses.individuallyEnrolled"),
              )
              .otherwise(() => t("adminCourseView.enrolled.statuses.notEnrolled"))}
          </Badge>
        );
      },
    },
    {
      accessorKey: "enrolledAt",
      header: ({ column }) => (
        <SortButton<EnrolledStudent>
          column={column}
          testId={COURSE_ENROLLED_HANDLES.sortButton("enrolledAt")}
        >
          {t("adminCourseView.enrolled.table.enrollmentDate")}
        </SortButton>
      ),
      cell: ({ row }) => {
        return row.original.enrolledAt
          ? i18n?.language === "fa"
            ? formatLocalizedDate("fa", row.original.enrolledAt, "PPpp")
            : format(new Date(row.original.enrolledAt), "PPpp")
          : null;
      },
    },
  ];

  const keywordFilterConfig: FilterConfig[] = [
    {
      type: "text",
      name: "keyword",
      placeholder: t("adminCourseView.enrolled.filters.placeholder.searchByKeyword"),
      testId: COURSE_ENROLLED_HANDLES.SEARCH_INPUT,
    },
  ];
  const groupsFilterConfig: FilterConfig[] = [
    {
      name: "groups",
      type: "multiselect",
      placeholder: t("adminUsersView.filters.placeholder.groups"),
      testId: COURSE_ENROLLED_HANDLES.GROUPS_FILTER,
      optionTestId: (option) => COURSE_ENROLLED_HANDLES.groupFilterOption(option.value),
      options:
        groupData.map((item) => ({
          value: item.id,
          label: item.name,
        })) ?? [],
    },
  ];

  const filterValues = {
    ...searchParams,
    page: String(searchParams.page),
    perPage: String(searchParams.perPage),
  };

  const clearFilters = () => {
    startTransition(() => {
      setSearchParams((prev) => ({ ...prev, keyword: undefined, groups: undefined, page: 1 }));
    });
  };

  const handleFilterChange = (name: string, value: FilterValue) => {
    startTransition(() => {
      setSearchParams((prev) => ({
        ...prev,
        [name]: value,
        page: 1,
      }));
    });
  };

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((prevSorting) => {
      const nextSorting = typeof updater === "function" ? updater(prevSorting) : updater;

      startTransition(() => {
        setSearchParams((prev) => ({ ...prev, page: 1 }));
      });

      return nextSorting;
    });
  };

  const table = useReactTable({
    getRowId: (row) => row.id,
    data: usersData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    onSortingChange: handleSortingChange,
    onRowSelectionChange: setRowSelection,
    manualSorting: true,
    enableMultiSort: false,
    state: {
      sorting,
      rowSelection,
    },
  });

  const handleRowClick = (row: Row<EnrolledStudent>) => () => {
    row.toggleSelected(!row.getIsSelected());
  };

  const [term, setTerm] = useState("");
  const [keyword, setKeyword] = useState("");
  const [candidatePage, setCandidatePage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(term.trim());
      setCandidatePage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [term]);
  const ready = !!courseId && isDialogOpen && keyword.length >= 2 && keyword === term.trim();
  const candidates = useQuery({
    ...useUsersEnrolledQuery(courseId ?? "", {
      keyword,
      scope: "candidates",
      page: candidatePage,
      perPage: 10,
      sort: "lastName",
    }),
    enabled: ready,
  });
  const closePicker = () => {
    setIsDialogOpen(false);
    setTerm("");
    setKeyword("");
    setCandidatePage(1);
  };
  const handleUnenrollFormSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const userIds = Object.keys(rowSelection).filter((id) =>
      usersData.some((user) => user.id === id && user.enrolledAt),
    );

    if (userIds.length > 0 && courseId) {
      await unenrollCourse({ courseId, userIds });
    }

    setRowSelection({});
    setIsUnenrollDialogOpen(false);
  };

  const handleOpenUnenroll = () => setIsUnenrollDialogOpen(true);
  const handleOpenEnroll = () => setIsDialogOpen(true);
  const handleOpenGroupEnroll = () => setIsGroupEnrollDialogOpen(true);
  const handleOpenGroupUnenroll = () => setIsGroupUnenrollDialogOpen(true);

  const page = pagination?.page ?? searchParams.page ?? 1;
  const perPage = pagination?.perPage ?? searchParams.perPage ?? ITEMS_PER_PAGE_OPTIONS[0];
  const totalItems = pagination?.totalItems ?? usersData.length;
  const hasSelectedUsers = Object.values(rowSelection).some(Boolean);

  const handlePageChange = (page: number) =>
    startTransition(() => setSearchParams((prev) => ({ ...prev, page })));

  const handleItemsPerPageChange = (itemsPerPageValue: string) => {
    const parsedPerPage = Number(itemsPerPageValue);

    startTransition(() =>
      setSearchParams((prev) => ({
        ...prev,
        perPage: Number.isNaN(parsedPerPage) ? ITEMS_PER_PAGE_OPTIONS[0] : parsedPerPage,
        page: 1,
      })),
    );
  };

  useEffect(() => {
    setRowSelection({});
  }, [page, perPage, searchParams.keyword, searchParams.groups]);

  return (
    <div data-testid={COURSE_ENROLLED_HANDLES.ROOT} className="flex min-w-0 max-w-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-mds-8 pt-mds-24">
        <SearchFilter
          filters={keywordFilterConfig}
          values={filterValues}
          onChange={handleFilterChange}
          isLoading={false}
          showClearAll={false}
          className="py-0"
        />

        <GroupEnrollModal
          isOpen={isGroupEnrollDialogOpen}
          onOpenChange={setIsGroupEnrollDialogOpen}
          courseId={courseId ?? ""}
          groups={groupData}
          enrolledGroups={enrolledGroups}
          renderTrigger={false}
        />

        <GroupUnenrollModal
          isOpen={isGroupUnenrollDialogOpen}
          onOpenChange={setIsGroupUnenrollDialogOpen}
          courseId={courseId ?? ""}
          enrolledGroups={enrolledGroups}
          renderTrigger={false}
        />

        <DropdownMenu onOpenChange={(open) => setOpenDropdown(open)}>
          <DropdownMenuTrigger asChild>
            <Button
              data-testid={COURSE_ENROLLED_HANDLES.USER_ACTIONS_TRIGGER}
              variant="outline"
              className="flex gap-2"
            >
              <User className="size-4" />
              {t("adminCourseView.enrolled.enroll")}
              <Icon className="size-4" name={openDropdown ? "ArrowUp" : "ArrowDown"} />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="w-64 rounded bg-white p-2 text-black shadow-lg transition-all duration-200">
            <DropdownMenuItem>
              <Button
                data-testid={COURSE_ENROLLED_HANDLES.USER_ENROLL_SELECTED_ACTION}
                className="body-sm w-full justify-start gap-2 text-neutral-950 hover:text-neutral-950"
                variant="ghost"
                onClick={handleOpenEnroll}
              >
                <Icon name="Plus" className="size-4 text-accent-foreground" />
                {t("adminCourseView.enrolled.enrollSelected")}
              </Button>
            </DropdownMenuItem>

            <DropdownMenuItem>
              <Button
                data-testid={COURSE_ENROLLED_HANDLES.USER_UNENROLL_SELECTED_ACTION}
                disabled={!hasSelectedUsers}
                onClick={handleOpenUnenroll}
                variant="ghost"
                className="body-sm w-full justify-start gap-2 text-error-700 hover:text-error-700"
              >
                <Minus className="size-4 text-errir-700" />
                {t("adminCourseView.enrolled.unenrollSelected")}
              </Button>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu onOpenChange={(open) => setOpenGroupDropdown(open)}>
          <DropdownMenuTrigger asChild>
            <Button
              data-testid={COURSE_ENROLLED_HANDLES.GROUP_ACTIONS_TRIGGER}
              variant="outline"
              className="flex gap-2"
            >
              <Users className="size-4" />
              {t("adminCourseView.enrolled.enrollGroups")}
              <Icon
                className="size-4 text-black"
                name={openGroupDropdown ? "ArrowUp" : "ArrowDown"}
              />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="w-64 rounded bg-white p-2 text-black shadow-lg transition-all duration-200">
            <DropdownMenuItem>
              <Button
                data-testid={COURSE_ENROLLED_HANDLES.GROUP_ENROLL_ACTION}
                className="body-sm w-full justify-start gap-2 text-neutral-950 hover:text-neutral-950"
                variant="ghost"
                onClick={handleOpenGroupEnroll}
              >
                <Icon name="Plus" className="size-4 text-accent-foreground" />
                {t("adminCourseView.enrolled.enrollGroups")}
              </Button>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Button
                data-testid={COURSE_ENROLLED_HANDLES.GROUP_UNENROLL_ACTION}
                onClick={handleOpenGroupUnenroll}
                variant="ghost"
                className="body-sm w-full justify-start gap-2 text-error-700 hover:text-error-700"
                disabled={!enrolledGroups?.length}
              >
                <Minus className="size-4 text-error-700" />
                {t("adminCourseView.enrolled.unenrollGroups")}
              </Button>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Dialog open={isUnenrollDialogOpen} onOpenChange={setIsUnenrollDialogOpen}>
          <DialogPortal>
            <DialogOverlay />
            <DialogContent data-testid={COURSE_ENROLLED_HANDLES.USER_UNENROLL_DIALOG}>
              <DialogTitle>{t("adminCourseView.enrolled.unenrollConfirmation.title")}</DialogTitle>
              <DialogDescription>
                {t("adminCourseView.enrolled.unenrollConfirmation.description")}
              </DialogDescription>
              <form onSubmit={handleUnenrollFormSubmit}>
                <div className="flex justify-end">
                  <Button
                    data-testid={COURSE_ENROLLED_HANDLES.USER_UNENROLL_CONFIRM_BUTTON}
                    type="submit"
                  >
                    {t("common.button.save")}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </DialogPortal>
        </Dialog>

        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => (open ? setIsDialogOpen(true) : closePicker())}
        >
          <DialogPortal>
            <DialogOverlay />
            <DialogContent data-testid={COURSE_ENROLLED_HANDLES.USER_ENROLL_DIALOG}>
              <DialogTitle>{t("adminCourseView.enrolled.enrollSelected")}</DialogTitle>
              <DialogDescription>{t("adminGroupsView.groupSearch")}</DialogDescription>
              <input
                type="search"
                dir="auto"
                autoFocus
                aria-label={t("adminGroupsView.groupSearch")}
                className="w-full min-w-0 rounded-lg border p-3"
                value={term}
                maxLength={100}
                onChange={(event) => setTerm(event.target.value)}
              />
              <div className="max-h-[50dvh] min-w-0 overflow-y-auto" aria-live="polite">
                {ready &&
                  (candidates.isFetching ? (
                    t("common.button.loading")
                  ) : candidates.isError ? (
                    t("common.toast.somethingWentWrong")
                  ) : !candidates.data?.data.length ? (
                    t("adminGroupsView.groupEmpty")
                  ) : (
                    <>
                      {candidates.data.data.map((user) => (
                        <div
                          key={user.id}
                          className="flex items-center justify-between gap-2 border-b py-3"
                        >
                          <div className="min-w-0 [overflow-wrap:anywhere]">
                            {user.firstName} {user.lastName}
                            <bdi dir="ltr" className="block truncate text-xs text-muted-foreground">
                              {user.email}
                            </bdi>
                          </div>
                          <Button
                            type="button"
                            disabled={adding}
                            data-testid={COURSE_ENROLLED_HANDLES.USER_ENROLL_CONFIRM_BUTTON}
                            onClick={() =>
                              bulkEnroll({ studentIds: [user.id] }, { onSuccess: closePicker })
                            }
                          >
                            {t("adminCourseView.enrolled.enroll")}
                          </Button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        {candidatePage > 1 && (
                          <Button onClick={() => setCandidatePage(candidatePage - 1)}>
                            {candidatePage - 1}
                          </Button>
                        )}
                        {candidatePage * 10 < (candidates.data.pagination?.totalItems ?? 0) && (
                          <Button onClick={() => setCandidatePage(candidatePage + 1)}>
                            {candidatePage + 1}
                          </Button>
                        )}
                      </div>
                    </>
                  ))}
              </div>
            </DialogContent>
          </DialogPortal>
        </Dialog>
      </div>
      <SearchFilter
        filters={groupsFilterConfig}
        values={filterValues}
        onChange={handleFilterChange}
        onClearAll={clearFilters}
        isLoading={false}
        className="pb-mds-16 pt-0"
      />
      <div className="min-w-0 max-w-full overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <Table data-testid={COURSE_ENROLLED_HANDLES.TABLE} className="w-max min-w-full">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header, index) => (
                  <TableHead key={header.id} className={cn({ "size-12": index === 0 })}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row: Row<EnrolledStudent>) => (
              <TableRow
                key={row.id}
                data-course-id={row.original.id}
                data-testid={COURSE_ENROLLED_HANDLES.row(row.original.id)}
                data-state={row.getIsSelected() && "selected"}
                onClick={handleRowClick(row)}
                className="cursor-pointer hover:bg-neutral-50"
              >
                {row.getVisibleCells().map((cell, index) => (
                  <TableCell key={cell.id} className={cn({ "size-12": index === 0 })}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pagination
          className="border-t"
          emptyDataClassName="border-t"
          totalItems={totalItems}
          currentPage={page}
          itemsPerPage={perPage as ItemsPerPageOption}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      </div>
    </div>
  );
};
