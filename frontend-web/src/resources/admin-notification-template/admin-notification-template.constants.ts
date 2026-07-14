export const adminNotificationTemplateQueryKeys = {
  all: ["admin-notification-template"] as const,
  authTemplates: {
    all: () => [...adminNotificationTemplateQueryKeys.all, "auth-templates"] as const,
    placeholders: () => [...adminNotificationTemplateQueryKeys.authTemplates.all(), "placeholders"] as const,
    list: () => [...adminNotificationTemplateQueryKeys.authTemplates.all(), "list"] as const,
    detail: (key: string) => [...adminNotificationTemplateQueryKeys.authTemplates.all(), "detail", key] as const,
  },
  spiritFoodTemplates: {
    all: () => [...adminNotificationTemplateQueryKeys.all, "spirit-food-templates"] as const,
    placeholders: () => [...adminNotificationTemplateQueryKeys.spiritFoodTemplates.all(), "placeholders"] as const,
    delivery: () => [...adminNotificationTemplateQueryKeys.spiritFoodTemplates.all(), "delivery"] as const,
  },
};
