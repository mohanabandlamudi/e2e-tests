import type {
  ChatbotConfigDetail,
  ChatbotQuickActionDetail,
  ChatbotResponseDetail,
  ChatbotConversationSummary,
  ChatbotConversationDetail,
  ChatbotConversationStatsResponse,
  ChatbotTotalConversationsResponse,
  ChatbotAvgResponseTimeResponse,
  ChatbotMostAskedQuestionsResponse,
} from "@/resources/admin-chatbot/admin-chatbot.types";

export const mockChatbotConfig: ChatbotConfigDetail = {
  id: "config-1",
  name: "BibleIQ Helper",
  tagline: "Your Bible companion",
  welcomeMessage: "Hello! How can I help you today?",
  leftAvatarUrl: "https://example.com/left.png",
  rightAvatarUrl: "https://example.com/right.png",
  position: "BOTTOM_RIGHT",
  enabled: true,
  showOnPages: ["dashboard", "quizzes", "quests"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

export const mockChatbotQuickActions: ChatbotQuickActionDetail[] = [
  {
    id: "qa-1",
    section: "quiz",
    label: "How to play",
    enabled: true,
    sortOrder: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "qa-2",
    section: "profile",
    label: "Reset Password",
    enabled: false,
    sortOrder: 2,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

export const mockChatbotResponses: ChatbotResponseDetail[] = [
  {
    id: "resp-1",
    category: "GENERAL_HELP",
    question: "how to play",
    answer: "Go to quizzes section and choose a level.",
    keywords: ["play", "start", "begin"],
    enabled: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

export const mockChatbotConversations: ChatbotConversationSummary[] = [
  {
    id: "conv-1",
    userId: "user-1",
    userName: "John Doe",
    name: "John Doe",
    username: "johndoe",
    status: "UNRESOLVED",
    messageCount: 2,
    startedAt: "2026-06-01T10:00:00.000Z",
    lastMessageAt: "2026-06-01T10:05:00.000Z",
  },
];

export const mockChatbotConversationDetail: ChatbotConversationDetail = {
  id: "conv-1",
  user: { id: "user-1", name: "John Doe" },
  status: "UNRESOLVED",
  startedAt: "2026-06-01T10:00:00.000Z",
  messages: {
    items: [
      {
        id: "msg-1",
        role: "USER",
        content: "Hello, how do I reset my password?",
        createdAt: "2026-06-01T10:00:00.000Z",
      },
      {
        id: "msg-2",
        role: "ASSISTANT",
        content: "You can click on 'Reset Password' in settings.",
        createdAt: "2026-06-01T10:01:00.000Z",
      },
    ],
    total: 2,
    page: 1,
    pageSize: 20,
  },
};

export const mockChatbotConversationStats: ChatbotConversationStatsResponse = {
  total: 150,
  resolved: 100,
  unresolved: 50,
};

export const mockChatbotTotalConversations: ChatbotTotalConversationsResponse = {
  total: 150,
  changePercent: 5,
};

export const mockChatbotAvgResponseTime: ChatbotAvgResponseTimeResponse = {
  avgResponseTimeSeconds: 1.2,
  changePercent: -2,
};

export const mockChatbotMostAskedQuestions: ChatbotMostAskedQuestionsResponse = {
  items: [
    { question: "How to play?", count: 50 },
    { question: "Password reset", count: 30 },
  ],
};
