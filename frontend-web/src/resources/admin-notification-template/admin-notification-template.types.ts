import { z } from "zod";
import {
  NotificationChannelEnum,
  UpsertNotificationTemplateInputSchema,
  PreviewNotificationTemplateInputSchema,
  PreviewSpiritFoodTemplateInputSchema,
  UpsertSmsTemplateInputSchema,
  UpsertEmailTemplateInputSchema,
  UpsertInAppTemplateInputSchema,
  UpsertBibleVersionsInputSchema,
} from "./admin-notification-template.schemas";

export type NotificationChannel = z.infer<typeof NotificationChannelEnum>;

export type UpsertNotificationTemplateInput = z.infer<typeof UpsertNotificationTemplateInputSchema>;
export type PreviewNotificationTemplateInput = z.infer<typeof PreviewNotificationTemplateInputSchema>;

export type PreviewSpiritFoodTemplateInput = z.infer<typeof PreviewSpiritFoodTemplateInputSchema>;
export type UpsertSmsTemplateInput = z.infer<typeof UpsertSmsTemplateInputSchema>;
export type UpsertEmailTemplateInput = z.infer<typeof UpsertEmailTemplateInputSchema>;
export type UpsertInAppTemplateInput = z.infer<typeof UpsertInAppTemplateInputSchema>;
export type UpsertBibleVersionsInput = z.infer<typeof UpsertBibleVersionsInputSchema>;

// Response Types

export type NotificationTemplatePlaceholder = {
  name: string;
  token: string;
  description: string;
  example: string;
  required: boolean;
};

export type NotificationTemplatePlaceholderItem = {
  key: string;
  channel: NotificationChannel;
  description: string;
  placeholders: NotificationTemplatePlaceholder[];
};

export type NotificationTemplatePlaceholdersResponse = {
  items: NotificationTemplatePlaceholderItem[];
};

export type NotificationTemplateItem = {
  key: string;
  channel: NotificationChannel;
  subject?: string;
  body: string;
  updatedAt?: string;
  updatedBy?: string;
  updatedByName?: string;
  updatedByUsername?: string;
};

export type NotificationTemplateListResponse = {
  items: NotificationTemplateItem[];
};

export type PreviewNotificationTemplateResponse = {
  subject?: string;
  body: string;
  text?: string;
};

export type SpiritFoodTemplatePlaceholderItem = {
  channel: string;
  description: string;
  placeholders: NotificationTemplatePlaceholder[];
};

export type SpiritFoodTemplatePlaceholdersResponse = {
  items: SpiritFoodTemplatePlaceholderItem[];
  sample: Record<string, string>;
};

export type BibleVersion = {
  code: string;
  enabled: boolean;
};

export type SpiritFoodDeliveryTemplatesResponse = {
  sms: string;
  email: {
    subject: string;
    html: string;
  };
  inapp: {
    title: string;
    body: string;
  };
  defaultVersion: string;
  versions: BibleVersion[];
};

export type PreviewSpiritFoodTemplateResponse = {
  rendered: string;
};
