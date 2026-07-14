"use client";

import { useMemo, useState, useEffect } from "react";
import { useForm, useWatch, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateAdminQuizRequestSchema } from "@/resources/admin-quiz/admin-quiz.schemas";
import { useCreateAdminQuiz, useUpdateAdminQuiz } from "@/resources/admin-quiz/admin-quiz.hooks";
import { defaultCreateQuizFormValues } from "@/resources/admin-quiz/admin-quiz.data";
import type { CreateAdminQuizInput, UpdateAdminQuizInput } from "@/resources/admin-quiz/admin-quiz.types";
import type { QuizFormProps } from "./QuizForm.types";
import type { AdminQuestionSummary } from "@/resources/admin-question/admin-question.types";

const sanitizeQuizPayload = (values: CreateAdminQuizInput): CreateAdminQuizInput => {
  const payload: CreateAdminQuizInput = {
    ...values,
    completionBadgeId: values.completionBadgeId || undefined,
  };

  // Backend expects randomSubsetConfig only when randomization is RandomSubset
  if (payload.randomization !== "RandomSubset") {
    payload.randomSubsetConfig = undefined;
    payload.subsetCount = undefined;
  }

  // When sword drill is disabled, config should not be sent
  if (!payload.isSwordDrillEnabled) {
    payload.swordDrillConfig = undefined;
    return payload;
  }

  // If enabled but somehow absent, keep as-is and let schema/backend validation handle it
  if (!payload.swordDrillConfig) {
    return payload;
  }

  // Backend expects sword drill subset config only for RandomSubset
  if (payload.swordDrillConfig.randomization !== "RandomSubset") {
    payload.swordDrillConfig = {
      ...payload.swordDrillConfig,
      swordDrillRandomSubsetConfig: undefined,
      subsetCount: undefined,
    };
  }

  return payload;
};

export const useQuizForm = ({ item, onSuccess, onClose }: QuizFormProps) => {
  const isEditMode = !!item;
  const [isOpen, setIsOpen] = useState(true);

  const createMutation = useCreateAdminQuiz();
  const updateMutation = useUpdateAdminQuiz();

  const [addedQuestionsMeta, setAddedQuestionsMeta] = useState<
    Map<string, Pick<AdminQuestionSummary, "id" | "questionText" | "type">>
  >(new Map());

  const allQuestionsMap = useMemo(() => {
    const map = new Map<string, Pick<AdminQuestionSummary, "id" | "questionText" | "type">>();

    item?.questions?.forEach((q) => {
      map.set(q.questionId, { id: q.questionId, questionText: q.questionText, type: q.type });
    });

    addedQuestionsMeta.forEach((q, id) => {
      map.set(id, q);
    });

    return map;
  }, [item, addedQuestionsMeta]);

  const defaultValues = useMemo(() => {
    if (item) {
      return {
        title: item.title,
        description: item.description,
        difficulty: item.difficulty,
        tags: item.tags || [],
        timeLimitType: item.timeLimitType,
        timeLimitValue: item.timeLimitValue,
        randomization: item.randomization,
        subsetCount: item.subsetCount,
        isSwordDrillEnabled: item.isSwordDrillEnabled,
        swordDrillConfig: item.swordDrillConfig,
        completionBadgeId: item.completionBadgeId,
        enableForSample: item.enableForSample,
        randomSubsetConfig: item.randomSubsetConfig || {
          easyQuestionCount: 0,
          mediumQuestionCount: 0,
          hardQuestionCount: 0,
          easyQuestionPoints: 5,
          mediumQuestionPoints: 10,
          hardQuestionPoints: 15,
        },
        questions: item.questions.map((q) => ({
          questionId: q.questionId,
          order: q.order,
          points: q.points,
          difficulty: q.difficulty,
        })),
      } as CreateAdminQuizInput;
    }
    return defaultCreateQuizFormValues;
  }, [item]);

  const form = useForm<CreateAdminQuizInput>({
    resolver: zodResolver(CreateAdminQuizRequestSchema),
    defaultValues,
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions",
  });

  const isSwordDrillEnabled = useWatch({
    control: form.control,
    name: "isSwordDrillEnabled",
  });

  const timeLimitType = useWatch({
    control: form.control,
    name: "timeLimitType",
  });

  const randomization = useWatch({
    control: form.control,
    name: "randomization",
  });

  // Watch nested sword drill config
  const allowMultiplayer = useWatch({ control: form.control, name: "swordDrillConfig.allowMultiplayer" });
  const allowQuick = useWatch({ control: form.control, name: "swordDrillConfig.allowQuick" });
  const swordDrillTimeLimitType = useWatch({ control: form.control, name: "swordDrillConfig.timeLimitType" });
  const swordDrillRandomization = useWatch({ control: form.control, name: "swordDrillConfig.randomization" });

  const watchedQuestions = useWatch({
    control: form.control,
    name: "questions",
  });

  // Clamp subset counts when question pool (e.g. difficulties) changes
  useEffect(() => {
    if (!watchedQuestions) return;

    const easyPool = watchedQuestions.filter((q) => q.difficulty === "EASY").length;
    const mediumPool = watchedQuestions.filter((q) => q.difficulty === "MEDIUM").length;
    const hardPool = watchedQuestions.filter((q) => q.difficulty === "HARD").length;

    const currentConfig = form.getValues("randomSubsetConfig");
    if (currentConfig) {
      let changed = false;
      const newConfig = { ...currentConfig };

      if ((newConfig.easyQuestionCount || 0) > easyPool) {
        newConfig.easyQuestionCount = easyPool;
        changed = true;
      }
      if ((newConfig.mediumQuestionCount || 0) > mediumPool) {
        newConfig.mediumQuestionCount = mediumPool;
        changed = true;
      }
      if ((newConfig.hardQuestionCount || 0) > hardPool) {
        newConfig.hardQuestionCount = hardPool;
        changed = true;
      }

      if (changed) {
        form.setValue("randomSubsetConfig", newConfig, { shouldDirty: true, shouldValidate: true });
      }
    }

    const currentSdConfig = form.getValues("swordDrillConfig.swordDrillRandomSubsetConfig");
    if (currentSdConfig) {
      let changed = false;
      const newSdConfig = { ...currentSdConfig };

      if ((newSdConfig.easyQuestionCount || 0) > easyPool) {
        newSdConfig.easyQuestionCount = easyPool;
        changed = true;
      }
      if ((newSdConfig.mediumQuestionCount || 0) > mediumPool) {
        newSdConfig.mediumQuestionCount = mediumPool;
        changed = true;
      }
      if ((newSdConfig.hardQuestionCount || 0) > hardPool) {
        newSdConfig.hardQuestionCount = hardPool;
        changed = true;
      }

      if (changed) {
        form.setValue("swordDrillConfig.swordDrillRandomSubsetConfig", newSdConfig, {
          shouldDirty: true,
          shouldValidate: true,
        });
      }
    }
  }, [watchedQuestions, form]);

  // Initialize or fix swordDrillConfig when enabled
  useEffect(() => {
    if (isSwordDrillEnabled) {
      const currentConfig = form.getValues("swordDrillConfig");

      // Populate completely if missing, or ensure required fields are present
      if (!currentConfig || !currentConfig.randomization || currentConfig.allowSolo === undefined) {
        form.setValue(
          "swordDrillConfig",
          {
            timeLimitType: currentConfig?.timeLimitType || "TotalQuizTime",
            timeLimitValue: currentConfig?.timeLimitValue,
            randomization: currentConfig?.randomization || "ShuffleAll",
            swordDrillRandomSubsetConfig: currentConfig?.swordDrillRandomSubsetConfig
              ? currentConfig.swordDrillRandomSubsetConfig
              : undefined,
            allowSolo: currentConfig?.allowSolo ?? true,
            allowMultiplayer: currentConfig?.allowMultiplayer ?? true,
            allowQuick: currentConfig?.allowQuick ?? true,
            firstRankPoints: currentConfig?.firstRankPoints,
            secondRankPoints: currentConfig?.secondRankPoints,
            thirdRankPoints: currentConfig?.thirdRankPoints,
            otherRankPoints: currentConfig?.otherRankPoints,
            pointsForWinner: currentConfig?.pointsForWinner,
            pointsForLoser: currentConfig?.pointsForLoser,
          },
          { shouldValidate: true, shouldDirty: true }
        );
      }
    } else if (isSwordDrillEnabled === false) {
      form.setValue("swordDrillConfig", undefined, { shouldValidate: true, shouldDirty: true });
    }
  }, [isSwordDrillEnabled, form]);

  useEffect(() => {
    if (randomization === "RandomSubset") {
      const currentConfig = form.getValues("randomSubsetConfig");
      form.setValue(
        "randomSubsetConfig",
        {
          easyQuestionCount: currentConfig?.easyQuestionCount ?? 0,
          mediumQuestionCount: currentConfig?.mediumQuestionCount ?? 0,
          hardQuestionCount: currentConfig?.hardQuestionCount ?? 0,
          easyQuestionPoints: currentConfig?.easyQuestionPoints ?? 5,
          mediumQuestionPoints: currentConfig?.mediumQuestionPoints ?? 10,
          hardQuestionPoints: currentConfig?.hardQuestionPoints ?? 15,
        },
        { shouldValidate: true, shouldDirty: true }
      );
    }
  }, [randomization, form]);

  useEffect(() => {
    if (swordDrillRandomization === "RandomSubset") {
      const currentConfig = form.getValues("swordDrillConfig.swordDrillRandomSubsetConfig");
      form.setValue(
        "swordDrillConfig.swordDrillRandomSubsetConfig",
        {
          easyQuestionCount: currentConfig?.easyQuestionCount ?? 0,
          mediumQuestionCount: currentConfig?.mediumQuestionCount ?? 0,
          hardQuestionCount: currentConfig?.hardQuestionCount ?? 0,
          easyQuestionPoints: currentConfig?.easyQuestionPoints ?? 5,
          mediumQuestionPoints: currentConfig?.mediumQuestionPoints ?? 10,
          hardQuestionPoints: currentConfig?.hardQuestionPoints ?? 15,
        },
        { shouldValidate: true, shouldDirty: true }
      );
    }
  }, [swordDrillRandomization, form]);

  // Auto-calculate subsetCount for main quiz
  const randomSubsetConfig = useWatch({
    control: form.control,
    name: "randomSubsetConfig",
  });

  useEffect(() => {
    if (randomization === "RandomSubset" && randomSubsetConfig) {
      const total =
        (randomSubsetConfig.easyQuestionCount || 0) +
        (randomSubsetConfig.mediumQuestionCount || 0) +
        (randomSubsetConfig.hardQuestionCount || 0);
      form.setValue("subsetCount", total, { shouldValidate: true, shouldDirty: true });
    }
  }, [randomization, randomSubsetConfig, form]);

  // Auto-calculate subsetCount for sword drill
  const swordDrillRandomSubsetConfig = useWatch({
    control: form.control,
    name: "swordDrillConfig.swordDrillRandomSubsetConfig",
  });

  useEffect(() => {
    if (swordDrillRandomization === "RandomSubset" && swordDrillRandomSubsetConfig) {
      const total =
        (swordDrillRandomSubsetConfig.easyQuestionCount || 0) +
        (swordDrillRandomSubsetConfig.mediumQuestionCount || 0) +
        (swordDrillRandomSubsetConfig.hardQuestionCount || 0);
      form.setValue("swordDrillConfig.subsetCount", total, { shouldValidate: true, shouldDirty: true });
    }
  }, [swordDrillRandomization, swordDrillRandomSubsetConfig, form]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      onClose?.();
    }
  };

  const handleAddQuestions = (
    selectedIds: string[],
    selectedMeta: Pick<AdminQuestionSummary, "id" | "questionText" | "type">[]
  ) => {
    const currentIds = (fields as unknown as { questionId: string }[]).map((f) => f.questionId);

    const indexesToRemove = (fields as unknown as { questionId: string }[])
      .map((field, index) => (!selectedIds.includes(field.questionId) ? index : -1))
      .filter((index) => index !== -1)
      .sort((a, b) => b - a);

    indexesToRemove.forEach((index) => remove(index));

    selectedIds.forEach((id) => {
      if (!currentIds.includes(id)) {
        append({
          questionId: id,
          order: fields.length,
          points: 5,
          difficulty: "EASY",
        });
      }
    });

    setAddedQuestionsMeta((prev) => {
      const next = new Map(prev);
      selectedMeta.forEach((q) => next.set(q.id, q));
      return next;
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const sanitizedValues = sanitizeQuizPayload(values);

      if (isEditMode && item) {
        await updateMutation.mutateAsync({
          id: item.id,
          input: sanitizedValues as UpdateAdminQuizInput,
        });
      } else {
        await createMutation.mutateAsync(sanitizedValues);
      }
      onSuccess?.();
      handleOpenChange(false);
    } catch (error) {
      console.error("Failed to save quiz:", error);
    }
  });

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  return {
    form,
    onSubmit,
    isMutationLoading,
    isEditMode,
    isSwordDrillEnabled,
    timeLimitType,
    randomization,
    fields,
    remove,
    isOpen,
    handleOpenChange,
    handleAddQuestions,
    allowMultiplayer,
    allowQuick,
    swordDrillTimeLimitType,
    swordDrillRandomization,
    allQuestionsMap,
    watchedQuestions,
  };
};
