import { z } from "zod";
import { AdminBibleIngestSchema } from "./admin-bible-manager.schemas";

export type AdminBibleIngestInput = z.infer<typeof AdminBibleIngestSchema>;

export interface AdminBibleIngestResponse {
  message: string;
  data?: {
    uploadedChunksCount: number;
    jobId?: string;
  };
}
