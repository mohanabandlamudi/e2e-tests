import type { ReportCardProps } from "./ReportCard.types";

export function getReportStatusConfig(status: ReportCardProps["report"]["status"]) {
  switch (status) {
    case "pending":
      return {
        label: "Pending",
        badgeClassName: "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]",
      };
    case "resolved":
      return {
        label: "Resolved",
        badgeClassName: "bg-[#ECFDF5] border-[#6EE7B7] text-[#047857]",
      };
    case "dismissed":
      return {
        label: "Dismissed",
        badgeClassName: "bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]",
      };
    default:
      return {
        label: "Unknown",
        badgeClassName: "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]",
      };
  }
}
