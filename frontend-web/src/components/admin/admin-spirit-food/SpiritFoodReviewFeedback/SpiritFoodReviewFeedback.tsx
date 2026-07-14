"use client";

import { cn } from "@/lib/utils";
import type { ReviewerCommentDisplay } from "@/resources/admin-spirit-food";

const VARIANT_CLASSES: Record<ReviewerCommentDisplay["variant"], string> = {
  rejected: "text-[#DC2626]",
  approved: "text-[#16A34A]",
};

type SpiritFoodReviewFeedbackProps = {
  display: ReviewerCommentDisplay;
  className?: string;
};

export function SpiritFoodReviewFeedback({ display, className }: SpiritFoodReviewFeedbackProps) {
  const icon = display.variant === "rejected" ? "✗" : "✓";

  return (
    <p
      className={cn(
        "text-xs font-semibold line-clamp-5 whitespace-pre-wrap",
        VARIANT_CLASSES[display.variant],
        className
      )}
      role="status"
    >
      Reviewer Comment: {icon} {display.comment}
    </p>
  );
}
