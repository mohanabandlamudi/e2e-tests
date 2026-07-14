import { apiClient } from "@/config/apiClient";
import { endpoints } from "@/constants/endpoints";
import type { AdminBibleIngestInput, AdminBibleIngestResponse } from "./admin-bible-manager.types";

export const ingestBible = async (input: AdminBibleIngestInput): Promise<AdminBibleIngestResponse> => {
  const formData = new FormData();
  formData.append("file", input.file);
  formData.append("format", input.format);
  formData.append("bibleId", input.bibleId);
  formData.append("bibleVersionCode", input.bibleVersionCode);
  formData.append("bibleVersionName", input.bibleVersionName);

  if (input.languageCode) {
    formData.append("languageCode", input.languageCode);
  }

  return apiClient.post<AdminBibleIngestResponse>(endpoints.bibleAdmin.ingest, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    // Keep an override in case global timeout is lowered in the future
    timeout: 300000,
  });
};
