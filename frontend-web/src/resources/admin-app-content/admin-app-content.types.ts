import { z } from "zod";
import {
  AppContentTypeEnum,
  AdminAppContentItemSchema,
  UpsertAdminAppContentInputSchema,
} from "./admin-app-content.schemas";

export type AppContentType = z.infer<typeof AppContentTypeEnum>;

export type AdminAppContentItem = z.infer<typeof AdminAppContentItemSchema>;

export type AdminAppContentListResponse = {
  items: AdminAppContentItem[];
};

export type UpsertAdminAppContentInput = z.infer<typeof UpsertAdminAppContentInputSchema>;
