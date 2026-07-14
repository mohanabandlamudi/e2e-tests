import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AdminBibleIngestSchema,
  type AdminBibleIngestInput,
  useAdminBibleIngestMutation,
} from "@/resources/admin-bible-manager";

export const useBibleIngestionForm = () => {
  const [isDragging, setIsDragging] = useState(false);
  const { mutateAsync: ingestBible, isPending: isSubmitting } = useAdminBibleIngestMutation();

  const form = useForm<AdminBibleIngestInput>({
    resolver: zodResolver(AdminBibleIngestSchema),
    defaultValues: {
      format: "lockman",
      bibleId: "",
      bibleVersionCode: "",
      bibleVersionName: "",
      languageCode: "eng",
    },
    mode: "onChange",
  });

  const onSubmit = async (values: AdminBibleIngestInput) => {
    try {
      const response = await ingestBible(values);
      toast.success(
        `Successfully processed ${response?.data?.uploadedChunksCount || 0} chapters. The AI is now processing the verses in the background.`
      );
      form.reset();
    } catch (error: unknown) {
      console.error("Bible ingestion error:", error);
      const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage =
        axiosError.response?.data?.message || axiosError.message || "An error occurred during ingestion";
      toast.error(errorMessage);
    }
  };

  return {
    form,
    isSubmitting,
    isDragging,
    setIsDragging,
    onSubmit,
  };
};
