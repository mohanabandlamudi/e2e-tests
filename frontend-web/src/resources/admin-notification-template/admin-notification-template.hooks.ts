import { useMutation, useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/utils/error";
import Toast from "@/lib/toast";
import {
  getNotificationTemplatePlaceholders,
  getNotificationTemplates,
  getNotificationTemplateByKey,
  upsertNotificationTemplateByKey,
  previewNotificationTemplateByKey,
  getSpiritFoodTemplatePlaceholders,
  getSpiritFoodDeliveryTemplates,
  previewSpiritFoodTemplate,
  upsertSpiritFoodSmsTemplate,
  upsertSpiritFoodEmailTemplate,
  upsertSpiritFoodInAppTemplate,
  upsertSpiritFoodBibleVersions,
} from "./admin-notification-template.api";
import { adminNotificationTemplateQueryKeys } from "./admin-notification-template.constants";
import type {
  UpsertNotificationTemplateInput,
  PreviewNotificationTemplateInput,
  PreviewSpiritFoodTemplateInput,
  UpsertSmsTemplateInput,
  UpsertEmailTemplateInput,
  UpsertInAppTemplateInput,
  UpsertBibleVersionsInput,
} from "./admin-notification-template.types";
import { queryClient } from "@/config/queryClient";

// Auth Notification Templates
export const useGetNotificationTemplatePlaceholders = () =>
  useQuery({
    queryKey: adminNotificationTemplateQueryKeys.authTemplates.placeholders(),
    queryFn: getNotificationTemplatePlaceholders,
  });

export const useGetNotificationTemplates = () =>
  useQuery({
    queryKey: adminNotificationTemplateQueryKeys.authTemplates.list(),
    queryFn: getNotificationTemplates,
  });

export const useGetNotificationTemplateByKey = (key: string, enabled = true) =>
  useQuery({
    queryKey: adminNotificationTemplateQueryKeys.authTemplates.detail(key),
    queryFn: () => getNotificationTemplateByKey(key),
    enabled: !!key && enabled,
  });

export const useUpsertNotificationTemplateByKey = () =>
  useMutation({
    mutationFn: ({ key, input }: { key: string; input: UpsertNotificationTemplateInput }) =>
      upsertNotificationTemplateByKey(key, input),
    onSuccess: (_, { key }) => {
      queryClient.invalidateQueries({ queryKey: adminNotificationTemplateQueryKeys.authTemplates.list() });
      queryClient.invalidateQueries({ queryKey: adminNotificationTemplateQueryKeys.authTemplates.detail(key) });
      Toast.show({
        type: "success",
        text1: "Template saved successfully",
      });
    },
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to save template",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });

export const usePreviewNotificationTemplateByKey = () =>
  useMutation({
    mutationFn: ({ key, input }: { key: string; input: PreviewNotificationTemplateInput }) =>
      previewNotificationTemplateByKey(key, input),
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to generate preview",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });

// Spirit Food Delivery Templates
export const useGetSpiritFoodTemplatePlaceholders = () =>
  useQuery({
    queryKey: adminNotificationTemplateQueryKeys.spiritFoodTemplates.placeholders(),
    queryFn: getSpiritFoodTemplatePlaceholders,
  });

export const useGetSpiritFoodDeliveryTemplates = () =>
  useQuery({
    queryKey: adminNotificationTemplateQueryKeys.spiritFoodTemplates.delivery(),
    queryFn: getSpiritFoodDeliveryTemplates,
  });

export const usePreviewSpiritFoodTemplate = () =>
  useMutation({
    mutationFn: (input: PreviewSpiritFoodTemplateInput) => previewSpiritFoodTemplate(input),
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to generate preview",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });

export const useUpsertSpiritFoodSmsTemplate = () =>
  useMutation({
    mutationFn: (input: UpsertSmsTemplateInput) => upsertSpiritFoodSmsTemplate(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminNotificationTemplateQueryKeys.spiritFoodTemplates.delivery(),
      });
      Toast.show({
        type: "success",
        text1: "SMS Template saved successfully",
      });
    },
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to save template",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });

export const useUpsertSpiritFoodEmailTemplate = () =>
  useMutation({
    mutationFn: (input: UpsertEmailTemplateInput) => upsertSpiritFoodEmailTemplate(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminNotificationTemplateQueryKeys.spiritFoodTemplates.delivery(),
      });
      Toast.show({
        type: "success",
        text1: "Email Template saved successfully",
      });
    },
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to save template",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });

export const useUpsertSpiritFoodInAppTemplate = () =>
  useMutation({
    mutationFn: (input: UpsertInAppTemplateInput) => upsertSpiritFoodInAppTemplate(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminNotificationTemplateQueryKeys.spiritFoodTemplates.delivery(),
      });
      Toast.show({
        type: "success",
        text1: "Push Notification Template saved successfully",
      });
    },
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to save template",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });

export const useUpsertSpiritFoodBibleVersions = () =>
  useMutation({
    mutationFn: (input: UpsertBibleVersionsInput) => upsertSpiritFoodBibleVersions(input),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminNotificationTemplateQueryKeys.spiritFoodTemplates.delivery(),
      });
      Toast.show({
        type: "success",
        text1: "Bible versions saved successfully",
      });
    },
    onError: (error) => {
      Toast.show({
        type: "error",
        text1: "Failed to save Bible versions",
        text2: getErrorMessage(error) || "Please try again later",
      });
    },
  });
