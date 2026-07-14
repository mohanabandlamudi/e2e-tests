"use client";

import { useMemo } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AdminGroupReport } from "@/resources/admin-group-management/admin-group-management.types";
import { getReportStatusConfig } from "../ReportCard/ReportCard.utils";
import { PendingReportAction } from "./ReportDataTable.types";

export const useReportDataTableColumns = (
  onDismissReport?: (reportId: string) => void,
  onWarnLeader?: (reportId: string) => void,
  pendingAction?: PendingReportAction
): ColumnDef<AdminGroupReport>[] => {
  return useMemo(
    () => [
      {
        accessorKey: "title",
        header: "Report",
        cell: ({ row }) => (
          <div className="flex flex-col max-w-[300px]">
            <span className="text-xs text-muted-foreground truncate" title={row.original.description}>
              {row.original.description}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const { status } = row.original;
          const statusConfig = getReportStatusConfig(status);

          return (
            <div className="flex flex-col gap-1.5">
              <span
                className={`inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusConfig.badgeClassName}`}
              >
                {statusConfig.label}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "reportedBy",
        header: "Reported By",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-sm font-medium">{row.original.reportedBy.name}</span>
            <span className="text-xs text-muted-foreground">@{row.original.reportedBy.username}</span>
          </div>
        ),
      },
      {
        accessorKey: "reportedAt",
        header: "Date",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {format(new Date(row.original.reportedAt), "MM/dd/yyyy")}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <div className="">Actions</div>,
        enableHiding: false,
        cell: ({ row }) => {
          const report = row.original;
          const showActions = !report.status || report.status === "pending";
          const showWarningMessage = report.status === "resolved" && !!report.warningMessage;

          if (showWarningMessage) {
            return (
              <p className="text-[11px] leading-4 text-black break-words max-w-[260px]" title={report.warningMessage}>
                <span className="font-bold text-[#B76E00]">Warning Sent: </span>
                {report.warningMessage}
              </p>
            );
          }

          if (!showActions) {
            return null;
          }

          const isWarnLoading = pendingAction?.reportId === report.id && pendingAction.type === "warn";
          const isDismissLoading = pendingAction?.reportId === report.id && pendingAction.type === "dismiss";
          const isRowBusy = pendingAction?.reportId === report.id;

          return (
            <div className="flex items-center gap-2">
              <Button
                className="bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold h-9 rounded-lg px-4"
                size="sm"
                onClick={() => onWarnLeader?.(report.id)}
                disabled={isRowBusy}
              >
                {isWarnLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Shield className="h-4 w-4" />
                    Warn Leader
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDismissReport?.(report.id)}
                className="border-gray-200 text-slate-900 font-bold h-9 rounded-lg bg-white hover:bg-slate-50 px-4"
                disabled={isRowBusy}
              >
                {isDismissLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Dismiss Report"}
              </Button>
            </div>
          );
        },
      },
    ],
    [onDismissReport, onWarnLeader, pendingAction]
  );
};
