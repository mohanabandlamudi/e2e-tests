import { z } from "zod";

export const NotificationChannelEnum = z.enum(["email", "sms", "inapp"]);

export const NotificationTemplateKeySchema = z.enum([
  "email_verification",
  "password_reset_otp",
  "phone_verification_otp",
]);

const SPIRIT_FOOD_SMS_REQUIRED = ["{verse_text}", "{verse_reference}"] as const;

export const UpsertNotificationTemplateInputSchema = z.object({
  subject: z.string().optional().nullable(),
  body: z.string().min(1, { message: "Body is required" }),
});

export const PreviewNotificationTemplateInputSchema = z.object({
  vars: z.record(z.string(), z.string()).optional(),
});

function validateSpiritFoodSmsPlaceholders(template: string, ctx: z.RefinementCtx) {
  for (const token of SPIRIT_FOOD_SMS_REQUIRED) {
    if (!template.includes(token)) {
      ctx.addIssue({
        code: "custom",
        message: `Missing required placeholder: ${token}`,
      });
    }
  }
}

export const SpiritFoodPreviewSampleSchema = z
  .object({
    verse_text: z.string().optional(),
    verse_reference: z.string().optional(),
    reflection: z.string().optional(),
    date: z.string().optional(),
    bible_version: z.string().optional(),
  })
  .optional();

export const PreviewSpiritFoodTemplateInputSchema = z.object({
  template: z.string().min(1, { message: "Template is required" }),
  sample: SpiritFoodPreviewSampleSchema,
});

export const UpsertSmsTemplateInputSchema = z
  .object({
    template: z.string().min(1, { message: "Template is required" }),
  })
  .superRefine(({ template }, ctx) => {
    validateSpiritFoodSmsPlaceholders(template, ctx);
  });

export const UpsertEmailTemplateInputSchema = z.object({
  subject: z.string().min(1, { message: "Subject is required" }),
  html: z.string().min(1, { message: "HTML body is required" }),
});

export const UpsertInAppTemplateInputSchema = z.object({
  title: z.string().min(1, { message: "Title is required" }),
  body: z.string().min(1, { message: "Body is required" }),
});

export const UpsertBibleVersionsInputSchema = z
  .object({
    enabled: z.array(z.string().min(1)).min(1, { message: "At least one version must be enabled" }),
    default: z.string().min(1, { message: "Default version is required" }),
  })
  .superRefine(({ enabled, default: defaultVersion }, ctx) => {
    if (!enabled.includes(defaultVersion)) {
      ctx.addIssue({
        code: "custom",
        path: ["default"],
        message: "Default must be one of the enabled versions",
      });
    }
  });
