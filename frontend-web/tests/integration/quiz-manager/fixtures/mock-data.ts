import type {
  AdminQuizDetail,
  AdminQuizStatusStatsResponse,
  AdminQuizSummary,
} from "@/resources/admin-quiz/admin-quiz.types";

/** Valid UUID required by CreateAdminQuizRequestSchema (questionId: z.uuid()). */
export const MOCK_QUESTION_ID = "550e8400-e29b-41d4-a716-446655440001";

const baseTimestamps = {
  createdAt: "2026-06-01T08:00:00.000Z",
  updatedAt: "2026-06-01T08:00:00.000Z",
  publishAt: undefined as string | undefined,
  publishedAt: undefined as string | undefined,
};

export const mockQuizSummaries: AdminQuizSummary[] = [
  {
    id: "quiz-1",
    title: "Bible Basics",
    description: "A foundational quiz covering essential Bible knowledge.",
    status: "Draft",
    difficulty: "EASY",
    totalQuestions: 5,
    totalPoints: 50,
    tags: ["basics", "beginner"],
    isSwordDrillEnabled: false,
    enableForSample: false,
    ...baseTimestamps,
  },
  {
    id: "quiz-2",
    title: "Gospel Quiz",
    description: "Test your knowledge of the four Gospels.",
    status: "Published",
    difficulty: "MEDIUM",
    totalQuestions: 10,
    totalPoints: 100,
    tags: ["gospel", "new-testament"],
    isSwordDrillEnabled: true,
    enableForSample: false,
    createdAt: "2026-05-15T10:00:00.000Z",
    updatedAt: "2026-05-20T12:00:00.000Z",
    publishedAt: "2026-05-20T12:00:00.000Z",
  },
  {
    id: "quiz-3",
    title: "Prophets Challenge",
    description: "How well do you know the Old Testament prophets?",
    status: "Archived",
    difficulty: "HARD",
    totalQuestions: 15,
    totalPoints: 150,
    tags: ["prophets", "old-testament"],
    isSwordDrillEnabled: false,
    enableForSample: false,
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-06-01T08:00:00.000Z",
  },
  {
    id: "quiz-4",
    title: "Sample Quiz",
    description: "A sample quiz for guest users.",
    status: "Draft",
    difficulty: "EASY",
    totalQuestions: 0,
    totalPoints: 0,
    tags: ["sample"],
    isSwordDrillEnabled: false,
    enableForSample: true,
    createdAt: "2026-06-10T08:00:00.000Z",
    updatedAt: "2026-06-10T08:00:00.000Z",
  },
];

const baseQuizDetail = (summary: AdminQuizSummary): AdminQuizDetail => ({
  id: summary.id,
  title: summary.title,
  description: summary.description,
  status: summary.status,
  difficulty: summary.difficulty,
  tags: summary.tags,
  timeLimitType: "None",
  randomization: "None",
  totalQuestions: summary.totalQuestions,
  totalPoints: summary.totalPoints,
  questions: summary.totalQuestions
    ? [
        {
          questionId: MOCK_QUESTION_ID,
          questionText: "Who built the ark?",
          type: "MCQ",
          points: 10,
          difficulty: "EASY",
          order: 1,
        },
      ]
    : [],
  completionBadgeId: undefined,
  isSwordDrillEnabled: summary.isSwordDrillEnabled,
  enableForSample: summary.enableForSample,
  publishAt: summary.publishAt,
  publishedAt: summary.publishedAt,
  createdAt: summary.createdAt,
  updatedAt: summary.updatedAt,
});

export const mockQuizDetails: Record<string, AdminQuizDetail> = Object.fromEntries(
  mockQuizSummaries.map((summary) => [summary.id, baseQuizDetail(summary)])
);

export const mockQuizStatusStats: AdminQuizStatusStatsResponse = [
  { status: "Draft", count: 2 },
  { status: "Published", count: 1 },
  { status: "Archived", count: 1 },
  { status: "Scheduled", count: 0 },
];
