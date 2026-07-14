import { apiClient } from "@/config/apiClient";
import { endpoints } from "@/constants/endpoints";
import { ApiResponseEnvelope } from "@/types/resource";
import { unwrapApiResponse } from "@/utils/network";
import type {
  AdminAppContentItem,
  AdminAppContentListResponse,
  AppContentType,
  UpsertAdminAppContentInput,
} from "./admin-app-content.types";

export const getAdminAppContentList = async (): Promise<AdminAppContentListResponse> => {
  const response = await apiClient.get<ApiResponseEnvelope<AdminAppContentListResponse> | AdminAppContentListResponse>(
    endpoints.appContentAdmin.list
  );
  return unwrapApiResponse<AdminAppContentListResponse>(response);
};

export const getAdminAppContentByType = async (type: AppContentType): Promise<AdminAppContentItem> => {
  const response = await apiClient.get<ApiResponseEnvelope<AdminAppContentItem> | AdminAppContentItem>(
    endpoints.appContentAdmin.detail(type)
  );
  return unwrapApiResponse<AdminAppContentItem>(response);
};

export const upsertAdminAppContentByType = async (
  type: AppContentType,
  input: UpsertAdminAppContentInput
): Promise<AdminAppContentItem> => {
  const response = await apiClient.put<ApiResponseEnvelope<AdminAppContentItem> | AdminAppContentItem>(
    endpoints.appContentAdmin.upsert(type),
    input
  );
  return unwrapApiResponse<AdminAppContentItem>(response);
};
