import type { AppContentType } from "./admin-app-content.types";

export const adminAppContentQueryKeys = {
  all: ["admin-app-content"] as const,
  list: () => [...adminAppContentQueryKeys.all, "list"] as const,
  detail: (type: AppContentType) => [...adminAppContentQueryKeys.all, "detail", type] as const,
};

export const APP_CONTENT_LABELS: Record<AppContentType, string> = {
  about: "About",
  terms: "Terms & Conditions",
  privacy: "Privacy Policy",
  twilio: "Phone consent",
};

export const APP_CONTENT_TAB_ORDER: AppContentType[] = ["terms", "privacy", "about", "twilio"];
