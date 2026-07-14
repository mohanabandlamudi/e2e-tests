import { useEffect, useState, useCallback } from "react";
import { useCreateAdminQuestForm, useCreateAdminQuest, useUpdateAdminQuest } from "@/resources/admin-quest";
import type { CreateAdminQuestInput } from "@/resources/admin-quest";
import { mapQuestToForm } from "@/resources/admin-quest/admin-quest.utils";
import type { QuestFormProps } from "./QuestForm.types";
import { queryClient } from "@/config/queryClient";
import { adminMediaQueryKeys } from "@/resources/admin-media";
import { adminBadgeQueryKeys } from "@/resources/admin-badge";
import { adminTagQueryKeys } from "@/resources/admin-tag";

export const useQuestForm = (props: QuestFormProps) => {
  const { item, onSuccess, onClose } = props;
  const isEditMode = !!item?.id;
  const [isOpen, setIsOpen] = useState(true);

  const form = useCreateAdminQuestForm();
  const createMutation = useCreateAdminQuest();
  const updateMutation = useUpdateAdminQuest();

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (isEditMode && item) {
      form.reset(mapQuestToForm(item));
    }
  }, [isEditMode, item, form]);

  const getStepFields = useCallback((step: number) => {
    if (step === 0) return ["title", "description"] as const;
    if (step === 1) return ["welcome.title", "welcome.description", "welcome.startQuestButtonText"] as const;
    if (step === 2)
      return ["introduction.title", "introduction.dialogue", "introduction.startStageButtonText"] as const;
    if (step === 3) return ["completion.mascotMessage"] as const;
    return [] as const;
  }, []);

  const validateCurrentStep = async (step: number): Promise<boolean> => {
    let fieldsToValidate: (keyof CreateAdminQuestInput | `${keyof CreateAdminQuestInput}.${string}`)[] = [];

    if (step === 0) {
      fieldsToValidate = ["title", "description"];
    } else if (step === 1) {
      fieldsToValidate = ["welcome.title", "welcome.description", "welcome.startQuestButtonText"];
    } else if (step === 2) {
      fieldsToValidate = ["introduction.title", "introduction.dialogue", "introduction.startStageButtonText"];
    } else if (step === 3) {
      fieldsToValidate = ["completion.mascotMessage"];
    }

    const result = await form.trigger(fieldsToValidate as Parameters<typeof form.trigger>[0]);
    return result;
  };

  const checkStepValid = useCallback(
    (step: number): boolean => {
      const errors = form.formState.errors;
      const values = form.getValues();
      const fields = getStepFields(step);
      return !fields.some((field) => {
        const parts = field.split(".");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let err: any = errors;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let val: any = values;
        for (const part of parts) {
          err = err?.[part];
          val = val?.[part];
        }
        // Disabled if there's an error OR if the value is empty/missing
        return !!err || !val || (typeof val === "string" && val.trim() === "");
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form.formState.errors, form.watch(), getStepFields]
  );

  const onSubmit = async (step: number, isLast: boolean) => {
    const isValid = await validateCurrentStep(step);
    if (!isValid) return;

    const values = form.getValues();
    const submitValues = {
      ...values,
      tags: values.tags?.length ? values.tags : undefined,
      theme: values.theme || undefined,
      welcome: {
        ...values.welcome,
        backgroundImageId: values.welcome.backgroundImageId || undefined,
      },
      introduction: {
        ...values.introduction,
        backgroundImageId: values.introduction.backgroundImageId || undefined,
        backgroundMusicId: values.introduction.backgroundMusicId || undefined,
      },
      completion: {
        ...values.completion,
        completionBadgeId: values.completion.completionBadgeId || undefined,
      },
    };

    if (!isLast) return true;

    try {
      if (isEditMode && item) {
        await updateMutation.mutateAsync({ id: item.id, input: submitValues }, { onSuccess: () => onSuccess?.() });
      } else {
        await createMutation.mutateAsync(submitValues, { onSuccess: () => onSuccess?.() });
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      // Delay onClose so Sheet can finish its close animation before parent unmounts
      setTimeout(() => onClose?.(), 350);
    }
  };
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: adminMediaQueryKeys.all });
    queryClient.invalidateQueries({ queryKey: adminBadgeQueryKeys.all });
    queryClient.invalidateQueries({ queryKey: adminTagQueryKeys.all });
  }, []);

  return {
    form,
    onSubmit,
    isEditMode,
    isMutationLoading,
    isOpen,
    handleOpenChange,
    checkStepValid,
  };
};
