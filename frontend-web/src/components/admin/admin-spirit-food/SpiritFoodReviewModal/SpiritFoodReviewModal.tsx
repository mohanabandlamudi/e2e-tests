"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TextareaController } from "@/components/form-controllers/TextareaController";
import { Loader2 } from "lucide-react";
import { formatDate } from "@/utils/formatting";
import { SpiritFoodReviewModalProps } from "./SpiritFoodReviewModal.types";
import { useSpiritFoodReviewModal } from "./SpiritFoodReviewModal.hooks";

export function SpiritFoodReviewModal({
  open,
  onOpenChange,
  action,
  item,
  onConfirm,
  isLoading,
}: SpiritFoodReviewModalProps) {
  const {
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
  } = useSpiritFoodReviewModal(open, action, item, onConfirm, onOpenChange);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = form;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle>{getTitle()}</DialogTitle>
          <DialogDescription>{getDescription()}</DialogDescription>
        </DialogHeader>

        <div className="px-6 py-1 overflow-y-auto max-h-[60vh]">
          {item && (
            <div className="mb-4 rounded-lg bg-[#F3F3F5] p-3 border border-[#E9EAEC] space-y-1">
              <div className="flex justify-between items-start">
                <span className="text-sm font-bold text-black">{item.verseReference}</span>
                <span className="text-[10px] font-bold text-[#656A73]">
                  {formatDate(new Date(item.scheduledDate), "MM/DD/YYYY")}
                </span>
              </div>
              <p className="text-[11px] font-bold text-[#656A73] uppercase">{item.bibleVersion}</p>
              {item.concatenatedText && (
                <p className="text-xs text-[#4E4E4E] italic mt-1">&quot;{item.concatenatedText}&quot;</p>
              )}
            </div>
          )}
          {requiresComment && (
            <TextareaController
              variant="adminSecondary"
              control={control}
              name="comment"
              label="Comment / Note"
              placeholder={getCommentPlaceholder()}
              error={errors.comment?.message}
              className="px-4 py-3"
              rows={2}
            />
          )}
        </div>

        <DialogFooter className="p-6 pt-2 flex sm:justify-end gap-3">
          {isReviewHub ? (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="actionReject"
                onClick={handleSubmit((data) => onReviewHubSubmit(data, "reject"))}
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Reject
              </Button>
              <Button
                type="button"
                variant="actionApprove"
                onClick={handleSubmit((data) => onReviewHubSubmit(data, "approve"))}
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Approve
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                type="button"
                variant={getButtonVariant()}
                onClick={requiresComment ? handleSubmit(onFormSubmit) : onSubmitWithoutComment}
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {getButtonText()}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
