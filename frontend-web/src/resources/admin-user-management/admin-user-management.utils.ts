import type { AdminUserSpiritFood, DeliveryChannel } from "./admin-user-management.types";

const DELIVERY_CHANNELS: DeliveryChannel[] = ["sms", "email", "inapp"];

/** GET /admin/users/:userId/spirit-food (current API) */
export type AdminUserSpiritFoodGetApiData = {
  savedVerses: number;
  deliveryTime: string;
  deliveryMethods: DeliveryChannel[];
  timezone?: string;
};

/** Legacy GET shape (deliveryPreferences booleans) — kept for backward compatibility */
type LegacySpiritFoodApiDeliveryPreferences = {
  smsNotifications: boolean;
  emailDevotion: boolean;
  pushNotifications: boolean;
};

type LegacyAdminUserSpiritFoodApiData = {
  savedVerses: number;
  deliveryTime: string;
  deliveryPreferences: LegacySpiritFoodApiDeliveryPreferences;
};

/** PATCH /admin/users/:userId/spirit-food/delivery-preferences */
export type DeliveryPreferencesPatchApiData = {
  userId: string;
  deliveryMethods: DeliveryChannel[];
  deliveryTime: string;
  timezone: string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const sanitizeDeliveryMethods = (methods: unknown): DeliveryChannel[] => {
  if (!Array.isArray(methods)) return [];
  return methods.filter((method): method is DeliveryChannel => DELIVERY_CHANNELS.includes(method as DeliveryChannel));
};

const deliveryPreferencesToMethods = (prefs: LegacySpiritFoodApiDeliveryPreferences): DeliveryChannel[] => {
  const methods: DeliveryChannel[] = [];
  if (prefs.smsNotifications) methods.push("sms");
  if (prefs.emailDevotion) methods.push("email");
  if (prefs.pushNotifications) methods.push("inapp");
  return methods;
};

export const mapAdminUserSpiritFoodFromGet = (
  data: AdminUserSpiritFoodGetApiData,
  previous?: AdminUserSpiritFood
): AdminUserSpiritFood => {
  const deliveryMethods = sanitizeDeliveryMethods(data.deliveryMethods);
  return {
    savedVerses: data.savedVerses,
    deliveryTime: data.deliveryTime,
    deliveryMethods,
    timezone: data.timezone ?? previous?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    isEnabled: deliveryMethods.length > 0,
  };
};

const mapLegacyAdminUserSpiritFoodFromApi = (data: LegacyAdminUserSpiritFoodApiData): AdminUserSpiritFood => {
  const deliveryMethods = deliveryPreferencesToMethods(data.deliveryPreferences);
  return {
    savedVerses: data.savedVerses,
    deliveryTime: data.deliveryTime,
    deliveryMethods,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    isEnabled: deliveryMethods.length > 0,
  };
};

export const mapDeliveryPreferencesPatchToSpiritFood = (
  data: DeliveryPreferencesPatchApiData,
  previous?: AdminUserSpiritFood
): AdminUserSpiritFood => ({
  savedVerses: previous?.savedVerses ?? 0,
  deliveryTime: data.deliveryTime,
  deliveryMethods: sanitizeDeliveryMethods(data.deliveryMethods),
  timezone: data.timezone,
  isEnabled: data.isEnabled,
});

export const isDeliveryPreferencesPatchApiData = (data: unknown): data is DeliveryPreferencesPatchApiData => {
  if (!isRecord(data)) return false;
  return (
    typeof data.userId === "string" && Array.isArray(data.deliveryMethods) && typeof data.deliveryTime === "string"
  );
};

export const isAdminUserSpiritFoodGetApiData = (data: unknown): data is AdminUserSpiritFoodGetApiData => {
  if (!isRecord(data)) return false;
  return (
    typeof data.savedVerses === "number" && typeof data.deliveryTime === "string" && Array.isArray(data.deliveryMethods)
  );
};

const isLegacyAdminUserSpiritFoodApiData = (data: unknown): data is LegacyAdminUserSpiritFoodApiData => {
  if (!isRecord(data) || !isRecord(data.deliveryPreferences)) return false;
  const prefs = data.deliveryPreferences;
  return (
    typeof data.savedVerses === "number" &&
    typeof data.deliveryTime === "string" &&
    typeof prefs.smsNotifications === "boolean" &&
    typeof prefs.emailDevotion === "boolean" &&
    typeof prefs.pushNotifications === "boolean"
  );
};

export const normalizeAdminUserSpiritFoodResponse = (
  data: unknown,
  previous?: AdminUserSpiritFood
): AdminUserSpiritFood => {
  if (isDeliveryPreferencesPatchApiData(data)) {
    return mapDeliveryPreferencesPatchToSpiritFood(data, previous);
  }
  if (isAdminUserSpiritFoodGetApiData(data)) {
    return mapAdminUserSpiritFoodFromGet(data, previous);
  }
  if (isLegacyAdminUserSpiritFoodApiData(data)) {
    return mapLegacyAdminUserSpiritFoodFromApi(data);
  }
  return data as AdminUserSpiritFood;
};
