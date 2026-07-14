"use client";

import { useEffect } from "react";
import { useWatch } from "react-hook-form";
import { stripInactiveTypeConfigs } from "@/resources/admin-question/admin-question.schemas";
import {
  useCreateAdminQuestion,
  useUpdateAdminQuestion,
  useCreateAdminQuestionForm,
} from "@/resources/admin-question/admin-question.hooks";
import { defaultCreateQuestionFormValues } from "@/resources/admin-question/admin-question.data";
import type {
  CreateAdminQuestionInput,
  UpdateAdminQuestionInput,
} from "@/resources/admin-question/admin-question.types";
import type { QuestionFormProps } from "./QuestionForm.types";

export const useQuestionForm = ({ item, onSuccess }: QuestionFormProps) => {
  const isEditMode = !!item;

  const createMutation = useCreateAdminQuestion();
  const updateMutation = useUpdateAdminQuestion();

  const form = useCreateAdminQuestionForm();

  useEffect(() => {
    if (isEditMode && item) {
      form.reset({
        questionText: item.questionText,
        type: item.type,
        tags: item.tags || [],
        shuffle: item.shuffle ?? true,
        mcq: item.mcq || undefined,
        trueFalse: item.trueFalse || undefined,
        matching: item.matching || undefined,
        fillBlank: item.fillBlank || undefined,
        oneWord: item.oneWord
          ? {
              ...item.oneWord,
              additionalAcceptedAnswers: item.oneWord.additionalAcceptedAnswers ?? [],
            }
          : undefined,
        order: item.order || undefined,
      } as CreateAdminQuestionInput);
    } else {
      form.reset(defaultCreateQuestionFormValues);
    }
  }, [isEditMode, item, form]);

  const questionType = useWatch({
    control: form.control,
    name: "type",
  });

  // Field clearing is handled during form submission via stripInactiveTypeConfigs,
  // and schema validation ignores inactive fields via superRefine.

  const onSubmit = form.handleSubmit(async (values) => {
    // Preprocess to strip inactive type configs
    const data = stripInactiveTypeConfigs(values) as CreateAdminQuestionInput;

    try {
      if (isEditMode && item) {
        await updateMutation.mutateAsync({
          id: item.id,
          input: data as UpdateAdminQuestionInput,
        });
      } else {
        await createMutation.mutateAsync(data);
      }
      onSuccess?.();
    } catch (error) {
      console.error("Form submission error:", error);
    }
  });

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  return {
    form,
    onSubmit,
    isMutationLoading,
    isEditMode,
    questionType,
    createMutation,
    updateMutation,
  };
};
