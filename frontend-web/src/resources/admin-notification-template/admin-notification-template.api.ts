import { apiClient } from "@/config/apiClient";
import { endpoints } from "@/constants/endpoints";
import { ApiResponseEnvelope } from "@/types/resource";
import { unwrapApiResponse } from "@/utils/network";
import type {
  NotificationTemplatePlaceholdersResponse,
  NotificationTemplateListResponse,
  NotificationTemplateItem,
  UpsertNotificationTemplateInput,
  PreviewNotificationTemplateInput,
  PreviewNotificationTemplateResponse,
  SpiritFoodTemplatePlaceholdersResponse,
  SpiritFoodDeliveryTemplatesResponse,
  PreviewSpiritFoodTemplateInput,
  PreviewSpiritFoodTemplateResponse,
  UpsertSmsTemplateInput,
  UpsertEmailTemplateInput,
  UpsertInAppTemplateInput,
  UpsertBibleVersionsInput,
} from "./admin-notification-template.types";

// Auth Notification Templates
export const getNotificationTemplatePlaceholders = async (): Promise<NotificationTemplatePlaceholdersResponse> => {
  const response = await apiClient.get<
    ApiResponseEnvelope<NotificationTemplatePlaceholdersResponse> | NotificationTemplatePlaceholdersResponse
  >(endpoints.notificationTemplatesAdmin.getPlaceholders);
  return unwrapApiResponse<NotificationTemplatePlaceholdersResponse>(response);
};

export const getNotificationTemplates = async (): Promise<NotificationTemplateListResponse> => {
  const response = await apiClient.get<
    ApiResponseEnvelope<NotificationTemplateListResponse> | NotificationTemplateListResponse
  >(endpoints.notificationTemplatesAdmin.getAll);
  return unwrapApiResponse<NotificationTemplateListResponse>(response);
};

export const getNotificationTemplateByKey = async (key: string): Promise<NotificationTemplateItem> => {
  const response = await apiClient.get<ApiResponseEnvelope<NotificationTemplateItem> | NotificationTemplateItem>(
    endpoints.notificationTemplatesAdmin.getByKey(key)
  );
  return unwrapApiResponse<NotificationTemplateItem>(response);
};

export const upsertNotificationTemplateByKey = async (
  key: string,
  input: UpsertNotificationTemplateInput
): Promise<NotificationTemplateItem> => {
  const response = await apiClient.put<ApiResponseEnvelope<NotificationTemplateItem> | NotificationTemplateItem>(
    endpoints.notificationTemplatesAdmin.upsertByKey(key),
    input
  );
  return unwrapApiResponse<NotificationTemplateItem>(response);
};

export const previewNotificationTemplateByKey = async (
  key: string,
  input: PreviewNotificationTemplateInput = {}
): Promise<PreviewNotificationTemplateResponse> => {
  const response = await apiClient.post<
    ApiResponseEnvelope<PreviewNotificationTemplateResponse> | PreviewNotificationTemplateResponse
  >(endpoints.notificationTemplatesAdmin.previewByKey(key), input);
  return unwrapApiResponse<PreviewNotificationTemplateResponse>(response);
};

// Spirit Food Delivery Templates
export const getSpiritFoodTemplatePlaceholders = async (): Promise<SpiritFoodTemplatePlaceholdersResponse> => {
  const response = await apiClient.get<
    ApiResponseEnvelope<SpiritFoodTemplatePlaceholdersResponse> | SpiritFoodTemplatePlaceholdersResponse
  >(endpoints.config.getTemplatePlaceholders);
  return unwrapApiResponse<SpiritFoodTemplatePlaceholdersResponse>(response);
};

export const getSpiritFoodDeliveryTemplates = async (): Promise<SpiritFoodDeliveryTemplatesResponse> => {
  const response = await apiClient.get<
    ApiResponseEnvelope<SpiritFoodDeliveryTemplatesResponse> | SpiritFoodDeliveryTemplatesResponse
  >(endpoints.config.getDeliveryTemplates);
  return unwrapApiResponse<SpiritFoodDeliveryTemplatesResponse>(response);
};

export const previewSpiritFoodTemplate = async (
  input: PreviewSpiritFoodTemplateInput
): Promise<PreviewSpiritFoodTemplateResponse> => {
  const response = await apiClient.post<
    ApiResponseEnvelope<PreviewSpiritFoodTemplateResponse> | PreviewSpiritFoodTemplateResponse
  >(endpoints.config.previewTemplate, input);
  return unwrapApiResponse<PreviewSpiritFoodTemplateResponse>(response);
};

export const upsertSpiritFoodSmsTemplate = async (input: UpsertSmsTemplateInput): Promise<void> => {
  const response = await apiClient.put(endpoints.config.saveSmsTemplate, input);
  return unwrapApiResponse<void>(response);
};

export const upsertSpiritFoodEmailTemplate = async (input: UpsertEmailTemplateInput): Promise<void> => {
  const response = await apiClient.put(endpoints.config.saveEmailTemplate, input);
  return unwrapApiResponse<void>(response);
};

export const upsertSpiritFoodInAppTemplate = async (input: UpsertInAppTemplateInput): Promise<void> => {
  const response = await apiClient.put(endpoints.config.saveInAppTemplate, input);
  return unwrapApiResponse<void>(response);
};

export const upsertSpiritFoodBibleVersions = async (input: UpsertBibleVersionsInput): Promise<void> => {
  const response = await apiClient.put(endpoints.config.saveBibleVersions, input);
  return unwrapApiResponse<void>(response);
};
