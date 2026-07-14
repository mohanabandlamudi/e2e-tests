"use client";

import { useMemo } from "react";
import { useChatbotConversationDetail } from "@/resources/admin-chatbot/admin-chatbot.hooks";

export const useChatbotConversationDetailDrawer = (conversationId?: string) => {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useChatbotConversationDetail(
    conversationId ?? ""
  );

  const messages = useMemo(() => {
    if (!data) return [];
    const allItems = data.pages.flatMap((page) => page.messages.items);
    return allItems.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [data]);

  const conversationDetail = useMemo(() => {
    if (!data || data.pages.length === 0) return null;
    return data.pages[0];
  }, [data]);

  return {
    messages,
    conversationDetail,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  };
};
