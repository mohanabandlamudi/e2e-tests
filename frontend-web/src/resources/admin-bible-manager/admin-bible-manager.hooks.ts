import { useMutation } from "@tanstack/react-query";
import { ingestBible } from "./admin-bible-manager.api";
import type { AdminBibleIngestInput, AdminBibleIngestResponse } from "./admin-bible-manager.types";

export const useAdminBibleIngestMutation = () => {
  return useMutation<AdminBibleIngestResponse, Error, AdminBibleIngestInput>({
    mutationFn: ingestBible,
  });
};
