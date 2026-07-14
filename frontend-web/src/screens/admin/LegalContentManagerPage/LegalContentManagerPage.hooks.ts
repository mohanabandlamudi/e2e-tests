"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useGetAdminAppContentByType, useUpsertAdminAppContentByType } from "@/resources/admin-app-content";
import { UpsertAdminAppContentInputSchema } from "@/resources/admin-app-content/admin-app-content.schemas";
import type { AppContentType, UpsertAdminAppContentInput } from "@/resources/admin-app-content";

const DEFAULT_TYPE: AppContentType = "terms";
const DEFAULT_VALUES: UpsertAdminAppContentInput = { title: "", content: "" };

export const useLegalContentManagerPage = () => {
  const [selectedType, setSelectedType] = useState<AppContentType>(DEFAULT_TYPE);
  const [isEditMode, setIsEditMode] = useState(false);
  const form = useForm<UpsertAdminAppContentInput>({
    resolver: zodResolver(UpsertAdminAppContentInputSchema),
    defaultValues: DEFAULT_VALUES,
    mode: "onChange",
  });

  const { data, isLoading, error, refetch, isRefetching } = useGetAdminAppContentByType(selectedType);
  const { mutateAsync: upsertContent, isPending: isSaving } = useUpsertAdminAppContentByType();

  useEffect(() => {
    form.reset({
      title: data?.title || "",
      content: data?.content || "",
    });
    queueMicrotask(() => {
      setIsEditMode(false);
    });
  }, [data, form]);

  const handleTypeChange = (type: AppContentType) => {
    setSelectedType(type);
    setIsEditMode(false);
  };

  const handleSave = form.handleSubmit(async (values) => {
    await upsertContent({ type: selectedType, input: values });
    form.reset(values);
    setIsEditMode(false);
  });

  const handleStartEdit = () => setIsEditMode(true);
  const handleCancelEdit = () => {
    form.reset({
      title: data?.title || "",
      content: data?.content || "",
    });
    setIsEditMode(false);
  };

  const watchedContent = useWatch({ control: form.control, name: "content" });
  const contentPreview = useMemo(
    () => (typeof watchedContent === "string" && watchedContent.trim() ? watchedContent : "No preview content yet."),
    [watchedContent]
  );

  return {
    form,
    selectedType,
    handleTypeChange,
    isEditMode,
    handleStartEdit,
    handleCancelEdit,
    isLoading,
    isSaving,
    isRefetching,
    error,
    refetch,
    handleSave,
    contentPreview,
    updatedAt: data?.updatedAt,
  };
};
