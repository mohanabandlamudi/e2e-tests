"use client";

import { useSearchParams } from "next/navigation";
import {
  useAdminGroupManagementReports,
  useAdminGroupReportsFilterStore,
  useDismissGroupReport,
  useWarnGroupLeader,
} from "@/resources/admin-group-management/admin-group-management.hooks";
import type { AdminGroupReportStatus } from "@/resources/admin-group-management/admin-group-management.types";
import { PendingReportAction } from "@/components/admin/admin-group-management/ReportDataTable/ReportDataTable.types";

export const useGroupReportsView = () => {
  const searchParams = useSearchParams();
  const groupId = searchParams.get("groupId") || "";
  const { page, pageSize, setFilters, status } = useAdminGroupReportsFilterStore();

  const { mutate: dismissReport, isPending: isDismissLoading, variables: dismissVariables } = useDismissGroupReport();

  const { mutate: warnLeader, isPending: isWarnLoading, variables: warnVariables } = useWarnGroupLeader();

  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useAdminGroupManagementReports(
    groupId,
    {
      pageSize,
      status,
    }
  );

  const reports = data?.pages.flatMap((page) => page.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  const pendingAction: PendingReportAction = isDismissLoading
    ? { reportId: dismissVariables?.reportId ?? "", type: "dismiss" }
    : isWarnLoading
      ? { reportId: warnVariables?.input.reportId ?? "", type: "warn" }
      : null;

  const handleLoadMore = () => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  };

  const handlePaginationChange = (pagination: { pageIndex: number; pageSize: number }) => {
    setFilters({
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
    });
  };

  const handleStatusChange = (value: string) => {
    setFilters({ status: value === "all" ? undefined : (value as AdminGroupReportStatus), page: 1 });
  };

  const triggerDismissReport = (reportId: string) => {
    dismissReport({ groupId, reportId });
  };

  const triggerWarnLeader = (reportId: string, message: string) => {
    warnLeader({
      groupId,
      input: {
        reportId,
        message,
        notificationType: "push",
      },
    });
  };

  return {
    reports,
    total,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    pendingAction,
    handleLoadMore,
    handlePaginationChange,
    handleStatusChange,
    triggerDismissReport,
    triggerWarnLeader,
    status: status as AdminGroupReportStatus | undefined,
    pagination: {
      pageIndex: page - 1,
      pageSize,
    },
  };
};
