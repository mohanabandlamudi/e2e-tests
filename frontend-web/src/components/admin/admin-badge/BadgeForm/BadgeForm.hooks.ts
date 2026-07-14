import { useEffect } from "react";
import {
  useCreateAdminBadge,
  useUpdateAdminBadge,
  useCreateAdminBadgeForm,
  useAdminBadgeDetail,
  CreateAdminBadgeInput,
} from "@/resources/admin-badge";
import { defaultCreateBadgeFormValues, defaultTriggerConfig } from "@/resources/admin-badge/admin-badge.data";
import type { UseBadgeFormProps, BadgeFormReturn } from "./BadgeForm.types";

export const useBadgeForm = ({ mode, badge, onSuccess, onClose }: UseBadgeFormProps): BadgeFormReturn => {
  // Fetch detail for editing to ensure we have all fields including iconMediaId
  const { data: badgeDetail } = useAdminBadgeDetail(badge?.id || "", mode === "edit" && !!badge?.id);

  const form = useCreateAdminBadgeForm();

  const assignmentType = form.watch("assignmentType");

  // Populate form when detail loads
  useEffect(() => {
    if (mode === "edit" && badgeDetail) {
      form.reset({
        name: badgeDetail.name,
        description: badgeDetail.description,
        iconMediaId: badgeDetail.iconMediaId,
        rarity: badgeDetail.rarity,
        category: badgeDetail.category,
        assignmentType: badgeDetail.assignmentType,
        triggerConfig: badgeDetail.triggerConfig,
        tags: badgeDetail.tags,
      } as CreateAdminBadgeInput);
    } else if (mode === "create") {
      form.reset(defaultCreateBadgeFormValues);
    }
  }, [mode, badgeDetail, form]);

  // Sync triggerConfig when assignmentType changes
  useEffect(() => {
    if (assignmentType === "Automatic" && !form.getValues("triggerConfig")) {
      form.setValue("triggerConfig", defaultTriggerConfig, { shouldValidate: true });
    } else if (assignmentType === "Manual") {
      form.setValue("triggerConfig", undefined, { shouldValidate: true });
    }
  }, [assignmentType, form]);

  const createMutation = useCreateAdminBadge();
  const updateMutation = useUpdateAdminBadge();

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (mode === "create") {
        await createMutation.mutateAsync(values);
      } else if (badge) {
        await updateMutation.mutateAsync({ id: badge.id, input: values });
      }
      onSuccess?.();
      onClose();
    } catch {
      // Error handled by mutation
    }
  });

  return {
    form,
    onSubmit,
    isMutationLoading,
    isEditMode: mode === "edit",
  };
};
