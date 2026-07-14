import React, { useEffect } from "react";
import { useWatch } from "react-hook-form";
import {
  useCreateAdminTag,
  useUpdateAdminTag,
  useAdminTagCategories,
  useCreateAdminTagForm,
} from "@/resources/admin-tag";
import { defaultCreateTagFormValues } from "@/resources/admin-tag/admin-tag.data";

import { UseTagFormProps } from "./TagForm.types";

export const useTagForm = ({ mode, tag, onSuccess, onClose }: UseTagFormProps) => {
  const isEditMode = mode === "edit";

  const form = useCreateAdminTagForm();

  const { data: categories, isLoading: isCategoriesLoading } = useAdminTagCategories();

  const createMutation = useCreateAdminTag();
  const updateMutation = useUpdateAdminTag();

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (isEditMode && tag) {
      form.reset({
        name: tag.name,
        categoryId: tag.categoryId,
        description: tag.description ?? undefined,
      });
    } else {
      form.reset(defaultCreateTagFormValues);
    }
  }, [isEditMode, tag, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      if (isEditMode && tag) {
        await updateMutation.mutateAsync({ id: tag.id, input: values });
      } else {
        await createMutation.mutateAsync(values);
      }
      onSuccess?.();
      onClose?.();
    } catch {
      // Error handled by mutation
    }
  });

  const categoryOptions = (categories || []).map((cat) => ({
    label: cat.name,
    value: cat.id,
  }));

  const [isCategoryModalOpen, setIsCategoryModalOpen] = React.useState(false);

  const handleCategoryCreated = (categoryId: string) => {
    form.setValue("categoryId", categoryId, { shouldValidate: true });
  };

  const selectedCategoryId = useWatch({
    control: form.control,
    name: "categoryId",
  });
  const selectedCategory = categories?.find((c) => c.id === selectedCategoryId);

  return {
    form,
    onSubmit,
    categoryOptions,
    isCategoriesLoading,
    isMutationLoading,
    isEditMode,
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    handleCategoryCreated,
    selectedCategory,
  };
};
