import { useEffect } from "react";
import {
  useCreateAdminFlashcard,
  useUpdateAdminFlashcard,
  useCreateAdminFlashcardForm,
} from "@/resources/admin-flashcard";
import { defaultCreateFlashcardFormValues } from "@/resources/admin-flashcard/admin-flashcard.data";
import type { FlashcardFormProps } from "./FlashcardForm.types";

export const useFlashcardForm = ({ mode, flashcard, onSuccess, onClose }: FlashcardFormProps) => {
  const isEditMode = mode === "edit";

  const form = useCreateAdminFlashcardForm();

  const createMutation = useCreateAdminFlashcard();
  const updateMutation = useUpdateAdminFlashcard();

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (isEditMode && flashcard) {
      form.reset({
        word: flashcard.word,
        definition: flashcard.definition,
        reference: flashcard.reference ?? undefined,
        tags: flashcard.tags?.map((t: unknown) => (typeof t === "string" ? t : (t as { name: string }).name)) || [],
      });
    } else {
      form.reset(defaultCreateFlashcardFormValues);
    }
  }, [isEditMode, flashcard, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (isEditMode && flashcard) {
        await updateMutation.mutateAsync({ id: flashcard.id, input: values });
      } else {
        await createMutation.mutateAsync(values);
      }
      onSuccess?.();
      onClose?.();
    } catch {
      // Error handled by mutation
    }
  });

  return {
    form,
    onSubmit,
    isMutationLoading,
    isEditMode,
  };
};
