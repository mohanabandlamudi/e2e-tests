import { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { ADMIN_ROUTES } from "@/constants/routes/admin.routes";
import {
  useAdminUserManagementFilterStore,
  useAdminUserManagementList,
  useAdminUserManagementListPaginated,
  useGetAdminUserManagementStats,
} from "@/resources/admin-user-management";
import type { AdminUserListInput } from "@/resources/admin-user-management/admin-user-management.types";

export const useUserManagerPage = () => {
  const router = useRouter();
  const { status, q, page, pageSize, sort, setFilters } = useAdminUserManagementFilterStore();

  const debouncedQ = useDebounce(q ?? "", 500);

  const filters = useMemo(
    () => ({
      status,
      q: debouncedQ || undefined,
      page,
      pageSize,
      sort,
    }),
    [status, debouncedQ, page, pageSize, sort]
  );

  const {
    data: listData,
    isLoading: isListLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useAdminUserManagementList(filters);
  const { data: statusStats, isLoading: isStatusStatsLoading } = useGetAdminUserManagementStats();

  // For card view (infinite scroll)
  const users = useMemo(() => listData?.pages.flatMap((page) => page?.items ?? []) ?? [], [listData]);
  const total = useMemo(() => listData?.pages[0]?.total ?? 0, [listData]);

  // For table view (paginated)
  const tableFilters = useMemo(
    () => ({
      status,
      q: debouncedQ || undefined,
      page: page || 1,
      pageSize: pageSize || 10,
      sort,
    }),
    [status, debouncedQ, page, pageSize, sort]
  );
  const { data: tableData, isLoading: isTableLoading } = useAdminUserManagementListPaginated(tableFilters);
  const usersForTable = tableData?.items ?? [];
  const totalForTable = tableData?.total ?? 0;

  // Handlers
  const handleSearchChange = useCallback(
    (value: string) => {
      setFilters({ q: value });
    },
    [setFilters]
  );

  const handleStatusFilterChange = useCallback(
    (value: string | undefined) => {
      setFilters({ status: value || undefined });
    },
    [setFilters]
  );

  const handlePaginationChange = useCallback(
    (pagination: { pageIndex: number; pageSize: number }) => {
      setFilters({ page: pagination.pageIndex + 1, pageSize: pagination.pageSize });
    },
    [setFilters]
  );

  const handleSortChange = useCallback(
    (value: AdminUserListInput["sort"]) => {
      setFilters({ sort: value });
    },
    [setFilters]
  );

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleViewUser = useCallback(
    (userId: string) => {
      router.push(ADMIN_ROUTES.USER_MANAGER_DETAIL(userId));
    },
    [router]
  );

  const sortOptions = useMemo(
    () => [
      { label: "Newest First", value: "-createdAt" as const },
      { label: "Oldest First", value: "createdAt" as const },
      { label: "Recently Updated", value: "-updatedAt" as const },
      { label: "Name (A-Z)", value: "name" as const },
      { label: "Name (Z-A)", value: "-name" as const },
    ],
    []
  );

  return {
    users,
    usersForTable,
    total,
    totalForTable,
    statusStats,
    isStatusStatsLoading,
    filterStore: { status, q, page, pageSize, sort },
    isLoading: isListLoading,
    isTableLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    handleSearchChange,
    handleStatusFilterChange,
    handlePaginationChange,
    handleSortChange,
    sortOptions,
    handleLoadMore,
    handleViewUser,
  };
};
