import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiClient } from "@/config/apiClient";
import { endpoints } from "@/constants/endpoints";
import { ApiResponseEnvelope } from "@/types/resource";
import { useCreateAdminSpiritFood, useUpdateAdminSpiritFood } from "@/resources/admin-spirit-food";
import { CreateAdminSpiritFoodRequestSchema } from "@/resources/admin-spirit-food/admin-spirit-food.schemas";
import type { CreateAdminSpiritFoodInput } from "@/resources/admin-spirit-food";
import type { SpiritFoodFormProps } from "./SpiritFoodForm.types";
import { mapSpiritFoodToForm, formatDateForSubmission, type SpiritFoodFormInput } from "./SpiritFoodForm.utils";
import { PREDEFINED_BIBLE_VERSIONS } from "./SpiritFoodForm.constants";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

const SpiritFoodFormSchema = CreateAdminSpiritFoodRequestSchema.omit({ scheduledDate: true }).extend({
  scheduledDate: z
    .date({ message: "Scheduled date is required" })
    .nullable()
    .refine((val) => val !== null, {
      message: "Scheduled date is required",
    }),
});

type BibleVersionItem = {
  code: string;
  name: string;
  bibleId: string;
};

type BibleVersionResponse = {
  versions: BibleVersionItem[];
};

type BibleSearchResult = {
  chunkId: string;
  reference: string;
  content: string;
  bookId: string;
  chapterNumber: string;
  chapterNum?: number;
  verseCount: number;
  bookName?: string;
  scores: {
    bm25?: number;
    vector?: number;
    hybrid?: number;
  };
};

const fetchBibleVersions = async (): Promise<BibleVersionItem[]> => {
  try {
    // Directly expect { versions: [...] } from backend
    const response = await apiClient.get<BibleVersionResponse>(endpoints.config.getAvailableBibleVersions);

    return response.versions ?? [];
  } catch {
    return [];
  }
};

export const useBibleVersions = () => {
  const { data: apiVersions, isLoading } = useQuery({
    queryKey: ["bible-versions"],
    queryFn: fetchBibleVersions,
    retry: false,
  });

  const bibleVersionOptions = useMemo(() => {
    if (apiVersions && apiVersions.length > 0) {
      return apiVersions.map((version) => ({
        value: version.code,
        label: `${version.code} (${version.name})`,
      }));
    }
    return PREDEFINED_BIBLE_VERSIONS;
  }, [apiVersions]);

  return {
    bibleVersionOptions,
    isLoading,
  };
};

export const useSpiritFoodForm = (props: SpiritFoodFormProps) => {
  const { mode, spiritFood, onClose, onSuccess } = props;
  const isEditMode = mode === "edit";
  const spiritFoodId = spiritFood?.id ?? "";

  const form = useForm<SpiritFoodFormInput>({
    resolver: zodResolver(SpiritFoodFormSchema),
    defaultValues: {
      scheduledDate: new Date(),
      verseReference: "",
      bibleVersion: "",
      verseText: "",
      reflectionText: undefined,
    },
    mode: "onChange",
  });

  const [isBibleSearchLoading, setIsBibleSearchLoading] = useState(false);

  const createMutation = useCreateAdminSpiritFood();
  const updateMutation = useUpdateAdminSpiritFood();

  const isMutationLoading = createMutation.isPending || updateMutation.isPending;

  const watchedVerseReference = useWatch({
    control: form.control,
    name: "verseReference",
  });
  const watchedBibleVersion = useWatch({
    control: form.control,
    name: "bibleVersion",
  });

  useEffect(() => {
    const fetchVerse = async () => {
      const verseReference = watchedVerseReference?.trim();
      const bibleVersion = watchedBibleVersion?.trim();

      if (!verseReference || !bibleVersion) {
        return;
      }

      try {
        setIsBibleSearchLoading(true);
        const response = await apiClient.get<ApiResponseEnvelope<BibleSearchResult[]>>(
          endpoints.bibleSearch.searchBible,
          {
            params: {
              reference: verseReference,
              bibleVersion,
              limit: 1,
            },
          }
        );

        const data = (response && "data" in response ? response.data : []) ?? [];

        if (Array.isArray(data) && data.length > 0) {
          form.setValue("verseText", data[0].content ?? "", { shouldValidate: true });
          form.clearErrors("verseReference");
        } else {
          form.setError("verseReference", { type: "manual", message: "Verse not found" });
        }
      } catch (error) {
        form.setError("verseReference", { type: "manual", message: getErrorMessage(error) || "Failed to fetch verse" });
      } finally {
        setIsBibleSearchLoading(false);
      }
    };

    const timer = setTimeout(() => {
      fetchVerse();
    }, 500); // Debounce search

    return () => clearTimeout(timer);
  }, [watchedVerseReference, watchedBibleVersion, form, isEditMode]);

  useEffect(() => {
    if (isEditMode && spiritFood) {
      try {
        form.reset(mapSpiritFoodToForm(spiritFood));
      } catch {
        // Error resetting form
      }
    } else {
      try {
        form.reset({
          scheduledDate: new Date(),
          verseReference: "",
          bibleVersion: "",
          verseText: "",
          reflectionText: undefined,
        });
      } catch {
        // Error resetting form
      }
    }
  }, [isEditMode, spiritFood, form]);

  const onSubmit = form.handleSubmit(
    (values: SpiritFoodFormInput) => {
      if (!values.scheduledDate) {
        toast.error("Validation error", {
          description: "Scheduled date is required",
        });
        return;
      }
      const submissionData: CreateAdminSpiritFoodInput = {
        ...values,
        scheduledDate: formatDateForSubmission(values.scheduledDate),
      };

      if (isEditMode && spiritFoodId) {
        updateMutation.mutate(
          { id: spiritFoodId, input: submissionData },
          {
            onSuccess: () => {
              onSuccess?.();
              onClose?.();
            },
          }
        );
      } else {
        createMutation.mutate(submissionData, {
          onSuccess: () => {
            onSuccess?.();
            onClose?.();
          },
        });
      }
    },
    (errors) => {
      const firstError = Object.values(errors)[0];
      if (firstError && typeof firstError === "object" && "message" in firstError) {
        toast.error("Validation error", {
          description: (firstError as { message: string }).message,
        });
      } else {
        toast.error("Validation error", {
          description: "Please fix the form errors before submitting",
        });
      }
    }
  );

  return {
    form,
    onSubmit,
    isEditMode,
    isMutationLoading,
    onClose,
    isBibleSearchLoading,
    isVerseTextEditable: !!(watchedBibleVersion && watchedVerseReference) && !isBibleSearchLoading,
  };
};
