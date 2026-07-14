import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { ReviewAction } from "@/screens/admin/SpiritFoodManagerPage/SpiritFoodManagerPage.types";
import type { AdminSpiritFoodSummary } from "@/resources/admin-spirit-food";
import { buttonVariants } from "@/components/ui/button";
import { VariantProps } from "class-variance-authority";

const reviewSchema = z.object({
  comment: z.string().min(1, "Comment is required"),
});

export type ReviewFormValues = z.infer<typeof reviewSchema>;

export const useSpiritFoodReviewModal = (
  open: boolean,
  action: ReviewAction,
  item: AdminSpiritFoodSummary | null,
  onConfirm: (comment: string, actionOverride?: ReviewAction) => Promise<void>,
  onOpenChange: (open: boolean) => void
) => {
  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      comment: "",
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({ comment: "" });
    }
  }, [open, form]);

  const getTitle = () => {
    switch (action) {
      case "submit":
        return "Submit Spirit Food";
      case "review":
        return "Review Entry";
      case "approve":
        return "Approve Spirit Food";
      case "reject":
        return "Reject Spirit Food";
      case "cancel":
        return "Cancel Review";
      case "request-delete":
        return "Request Deletion";
      case "approve-delete":
        return "Approve Deletion";
      case "cancel-delete":
        return "Cancel Deletion Request";
      default:
        return "Confirm Action";
    }
  };

  const getDescription = () => {
    if (!item) return "";
    const ref = item.verseReference;
    switch (action) {
      case "submit":
        return `Are you sure you want to submit "${ref}" for review?`;
      case "review":
        return `Review "${ref}" and approve or reject with your feedback.`;
      case "approve":
        return `Are you sure you want to approve "${ref}"?`;
      case "reject":
        return `Send "${ref}" back to the author with your feedback.`;
      case "cancel":
        return `Are you sure you want to withdraw "${ref}" from review?`;
      case "request-delete":
        return `Are you sure you want to request deletion of "${ref}"?`;
      case "approve-delete":
        return `Are you sure you want to approve deletion of "${ref}"?`;
      case "cancel-delete":
        return `Are you sure you want to cancel the deletion request for "${ref}"?`;
      default:
        return "Please confirm this action.";
    }
  };

  const getButtonText = () => {
    switch (action) {
      case "submit":
        return "Submit";
      case "approve":
        return "Approve";
      case "reject":
        return "Reject";
      case "cancel":
        return "Cancel Review";
      case "request-delete":
        return "Request Delete";
      case "approve-delete":
        return "Delete Permanently";
      case "cancel-delete":
        return "Cancel Request";
      default:
        return "Confirm";
    }
  };

  const getButtonVariant = (): VariantProps<typeof buttonVariants>["variant"] => {
    switch (action) {
      case "submit":
        return "actionPublish";
      case "approve":
        return "actionApprove";
      case "reject":
        return "actionReject";
      case "cancel":
        return "actionReject";
      case "request-delete":
        return "actionDelete";
      case "approve-delete":
        return "actionApprove";
      case "cancel-delete":
        return "actionReject";
      default:
        return "actionSubmit";
    }
  };

  const getCommentPlaceholder = () => {
    switch (action) {
      case "review":
        return "Add approval notes or explain what needs to be changed before approving...";
      case "reject":
        return "Explain what needs to be changed before this entry can be approved...";
      case "approve":
        return "Add a note for this approval...";
      default:
        return "Add a comment for this action...";
    }
  };

  const isReviewHub = action === "review";
  const requiresComment =
    action === "review" ||
    action === "approve" ||
    action === "reject" ||
    action === "approve-delete" ||
    action === "cancel-delete";

  const onFormSubmit = async (data: ReviewFormValues) => {
    await onConfirm(data.comment);
    onOpenChange(false);
  };

  const onReviewHubSubmit = async (data: ReviewFormValues, hubAction: "approve" | "reject") => {
    await onConfirm(data.comment, hubAction);
    onOpenChange(false);
  };

  const onSubmitWithoutComment = async () => {
    await onConfirm("");
    onOpenChange(false);
  };

  return {
    form,
    getTitle,
    getDescription,
    getButtonText,
    getButtonVariant,
    getCommentPlaceholder,
    isReviewHub,
    requiresComment,
    onFormSubmit,
    onReviewHubSubmit,
    onSubmitWithoutComment,
  };
};
