import type {
  UserActivitySummaryResponse,
  RegistrationsAndGrowthResponse,
  TopScorersResponse,
  UsersByLocationResponse,
  MostActiveGroupsResponse,
  MostPopularQuizzesResponse,
  MostPopularQuestsResponse,
  HighAbandonRateQuestsResponse,
  FeedbackSummaryResponse,
  FeedbackCategoryBreakdownResponse,
  RecentFeedbackResponse,
  TimePeriod,
} from "@/resources/admin-dashboard/admin-dashboard.types";

const timePeriodUserTotals: Record<TimePeriod, number> = {
  last_7_days: 1200,
  last_30_days: 1500,
  last_60_days: 1800,
  last_90_days: 2100,
  all_time: 2500,
};

export const createUserActivitySummary = (timePeriod: TimePeriod = "last_30_days"): UserActivitySummaryResponse => ({
  totalRegisteredUsers: timePeriodUserTotals[timePeriod],
  newUsersInPeriod: 42,
  growthRate: 5.2,
  growthPeriodLabel: "vs Last month",
  quizCompletions: {
    count: 320,
    mostPopularQuiz: { id: "quiz-1", title: "Genesis Basics" },
  },
  questCompletions: {
    count: 180,
    mostPopularQuest: { id: "quest-1", title: "Faith Journey" },
  },
  feedback: {
    totalFeedback: 95,
    averageRating: 4.2,
    negativeFeedbackInPeriod: 8,
  },
});

export const mockRegistrationsAndGrowth: RegistrationsAndGrowthResponse = {
  newRegistrations: 42,
  growthRate: 12.5,
  currentPeriodNewUsers: 42,
  previousPeriodNewUsers: 37,
  periodLabel: "Last 30 days",
};

export const mockTopScorers: TopScorersResponse = {
  topScorers: [
    {
      rank: 1,
      userId: "user-1",
      name: "Alice Johnson",
      username: "alice",
      avatarUrl: null,
      country: "US",
      bibleIQScore: 980,
    },
    {
      rank: 2,
      userId: "user-2",
      name: "Bob Smith",
      username: "bob",
      avatarUrl: null,
      country: "UK",
      bibleIQScore: 920,
    },
  ],
};

export const mockUsersByLocation: UsersByLocationResponse = {
  locations: [
    { location: "United States", userCount: 500, percentage: 50 },
    { location: "United Kingdom", userCount: 200, percentage: 20 },
  ],
  totalUsers: 1000,
};

export const mockMostActiveGroups: MostActiveGroupsResponse = {
  items: [
    {
      groupId: "group-1",
      groupName: "Bible Study Circle",
      memberCount: 25,
      activityScore: 92,
      quizCompletions: 150,
      questCompletions: 80,
      assignmentParticipationRate: 78,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 5,
};

export const mockMostPopularQuizzes: MostPopularQuizzesResponse = {
  items: [
    {
      quizTypeId: "quiz-1",
      title: "Old Testament Trivia",
      completions: 210,
      averageScore: 85,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 5,
};

export const mockMostPopularQuests: MostPopularQuestsResponse = {
  items: [
    {
      questTypeId: "quest-1",
      title: "Psalms Journey",
      completions: 120,
      dropOffPercentage: 12,
      averageProgress: 88,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 5,
};

export const mockHighAbandonRateQuests: HighAbandonRateQuestsResponse = {
  items: [
    {
      questTypeId: "quest-2",
      title: "Revelation Deep Dive",
      dropOffPercentage: 45,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 5,
};

export const mockFeedbackSummary: FeedbackSummaryResponse = {
  totalFeedback: 95,
  averageRating: 4.2,
  bugReportsCount: 12,
  negativeFeedbackCount: 8,
  timePeriod: "last_30_days",
};

export const mockFeedbackCategoryBreakdown: FeedbackCategoryBreakdownResponse = {
  categories: [
    { category: "bug_report", label: "Bug Report", count: 12 },
    { category: "feature_request", label: "Feature Request", count: 20 },
    { category: "general", label: "General Feedback", count: 45 },
    { category: "other", label: "Other", count: 18 },
  ],
};

export const mockRecentFeedback: RecentFeedbackResponse = {
  items: [
    {
      feedbackId: "fb-1",
      userId: "user-1",
      userName: "Alice Johnson",
      date: "2026-06-01T10:00:00.000Z",
      category: "general",
      categoryLabel: "General Feedback",
      rating: 5,
      message: "Great app experience!",
    },
  ],
  total: 1,
  page: 1,
  pageSize: 5,
};

export const emptyMostActiveGroups: MostActiveGroupsResponse = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 5,
};
