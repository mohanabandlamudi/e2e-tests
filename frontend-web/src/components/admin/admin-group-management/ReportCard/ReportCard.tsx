"use client";

import React from "react";
import { format } from "date-fns";
import { Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReportCardProps } from "./ReportCard.types";
import { getReportStatusConfig } from "./ReportCard.utils";

export function ReportCard({
  report,
  onDismissReport,
  onWarnLeader,
  isWarnLoading,
  isDismissLoading,
}: ReportCardProps) {
  const { description, reportedBy, reportedAt, status, warningMessage } = report;
  const statusConfig = getReportStatusConfig(status);
  const showActions = !status || status === "pending";

  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-white p-4">
      {/* Header */}
      <div>
        <p className="text-sm text-slate-500 line-clamp-2">{description || "No description provided"}</p>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 mb-0.5">Reported By</span>
          <span className="text-sm font-bold text-slate-900">{reportedBy.name}</span>
          <span className="text-xs text-slate-400">@{reportedBy.username}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 mb-0.5">Reported Date</span>
          <span className="text-sm font-bold text-slate-900">{format(new Date(reportedAt), "MM/dd/yyyy")}</span>
        </div>
      </div>

      {/* Status Badge */}
      <span
        className={`inline-flex w-fit items-center rounded-full border px-2 py-1 text-[10px] font-semibold ${statusConfig.badgeClassName}`}
      >
        {statusConfig.label}
      </span>

      {/* Warning Message */}
      {status === "resolved" && warningMessage && (
        <div className="rounded-xl border border-[#FFB020] bg-[#FFF4E5] p-3">
          <p className="mb-1 text-sm font-bold text-[#B76E00]">Warning Sent</p>
          <p className="text-[13px] leading-5 text-[#92400E]">{warningMessage}</p>
        </div>
      )}

      {/* Action Buttons */}
      {showActions && (
        <div className="flex flex-col gap-3 mt-2">
          <Button
            className="w-full bg-[#EF4444] hover:bg-[#DC2626] text-white font-bold h-11 rounded-xl"
            onClick={() => onWarnLeader?.(report.id)}
            disabled={isWarnLoading || isDismissLoading}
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
            className="w-full border-gray-200 text-slate-900 font-bold h-11 rounded-xl bg-white hover:bg-slate-50"
            onClick={() => onDismissReport?.(report.id)}
            disabled={isWarnLoading || isDismissLoading}
          >
            {isDismissLoading ? <Loader2 className="h-4 w-4 animate-spin text-slate-900" /> : "Dismiss Report"}
          </Button>
        </div>
      )}
    </div>
  );
}
