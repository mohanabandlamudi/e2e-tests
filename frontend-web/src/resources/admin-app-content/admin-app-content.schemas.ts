import { z } from "zod";

export const AppContentTypeEnum = z.enum(["about", "terms", "privacy", "twilio"]);

export const AdminAppContentItemSchema = z.object({
  id: z.string(),
  type: AppContentTypeEnum,
  title: z.string(),
  content: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  updatedBy: z.string().nullable().optional(),
});

export const UpsertAdminAppContentInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  content: z.string().trim().min(1, "Content is required"),
});
