"use client";

import * as React from "react";
import { FormProvider } from "react-hook-form";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { InputController, TextareaController, TagSelectorController } from "@/components/form-controllers";
import { useFlashcardForm } from "./FlashcardForm.hooks";
import type { FlashcardFormProps } from "./FlashcardForm.types";

export function FlashcardForm(props: FlashcardFormProps) {
  const { form, onSubmit, isMutationLoading, isEditMode } = useFlashcardForm(props);
  const [open, setOpen] = React.useState(true);

  const errors = form.formState.errors;

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      props.onClose?.();
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-0">
        <FormProvider {...form}>
          <div className="flex flex-col h-full px-4 pt-4 pb-8">
            <SheetHeader className="px-0 pb-2">
              <SheetTitle className="text-xl font-bold text-black">
                {isEditMode ? "Edit Flashcard" : "Create New Flashcard"}
              </SheetTitle>
              <SheetDescription className="text-sm font-semibold text-[#656A73]">
                {isEditMode ? "Update the flashcard details." : "Fill in the details to create new flashcard."}
              </SheetDescription>
            </SheetHeader>

            <ScrollArea className="flex-1">
              <div className="space-y-5 pt-2.5 pb-4 px-1">
                <InputController
                  variant="adminPrimary"
                  control={form.control}
                  name="word"
                  label="Word"
                  placeholder="Enter word"
                  required
                  error={errors.word?.message}
                />

                <TextareaController
                  variant="adminPrimary"
                  control={form.control}
                  name="definition"
                  label="Definition"
                  placeholder="Enter definition"
                  required
                  error={errors.definition?.message}
                  rows={4}
                />

                <InputController
                  variant="adminPrimary"
                  control={form.control}
                  name="reference"
                  label="Reference"
                  placeholder="Enter reference (e.g., John 3:16)"
                  error={errors.reference?.message}
                />

                <TagSelectorController
                  control={form.control}
                  name="tags"
                  label="Tags"
                  placeholder="Select tags"
                  error={errors.tags?.message}
                />
              </div>
            </ScrollArea>

            <SheetFooter className="px-0 pt-4 pb-0 border-t border-[#E2E8F0] bg-white mt-auto flex flex-row gap-3 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                className="flex-1 h-11 text-sm font-bold"
                disabled={isMutationLoading}
              >
                Cancel
              </Button>
              <Button
                variant="actionSubmit"
                onClick={onSubmit}
                disabled={isMutationLoading || !form.formState.isValid}
                className="flex-1 h-11 text-sm font-bold"
              >
                {isMutationLoading ? "Saving..." : isEditMode ? "Update Flashcard" : "Create Flashcard"}
              </Button>
            </SheetFooter>
          </div>
        </FormProvider>
      </SheetContent>
    </Sheet>
  );
}
