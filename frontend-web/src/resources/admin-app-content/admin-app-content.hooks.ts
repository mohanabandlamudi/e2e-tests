import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "@/config/queryClient";
import { getErrorMessage } from "@/utils/error";
import Toast from "@/lib/toast";
import { getAdminAppContentByType, getAdminAppContentList, upsertAdminAppContentByType } from "./admin-app-content.api";
import { adminAppContentQueryKeys } from "./admin-app-content.constants";
import type { AppContentType, UpsertAdminAppContentInput } from "./admin-app-content.types";

export const useGetAdminAppContentList = () =>
  useQuery({
    queryKey: adminAppContentQueryKeys.list(),
    queryFn: () => getAdminAppContentList(),
  });

export const useGetAdminAppContentByType = (type: AppContentType, enabled = true) =>
  useQuery({
    queryKey: adminAppContentQueryKeys.detail(type),
    queryFn: () => getAdminAppContentByType(type),
    enabled,
  });

export const useUpsertAdminAppContentByType = () =>
  useMutation({
    mutationFn: ({ type, input }: { type: AppContentType; input: UpsertAdminAppContentInput }) =>
      upsertAdminAppContentByType(type, input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: adminAppContentQueryKeys.detail(data.type) });
      queryClient.invalidateQueries({ queryKey: adminAppContentQueryKeys.list() });

      Toast.show({
        type: "success",
        text1: "App content updated",
        text2: "Changes were saved successfully",
      });
    },
    onError: (error) => {
      const errorMessage = getErrorMessage(error);
      Toast.show({
        type: "error",
        text1: "Failed to update app content",
        text2: errorMessage || "Please try again later",
      });
    },
  });
