import type {
  AdminQuestDetail,
  AdminQuestStatusStatsResponse,
  AdminQuestSummary,
  StageDetail,
  StageSummary,
} from "@/resources/admin-quest/admin-quest.types";

const baseTimestamps = {
  createdAt: "2026-06-01T08:00:00.000Z",
  updatedAt: "2026-06-01T08:00:00.000Z",
  publishAt: undefined as string | undefined,
  publishedAt: undefined as string | undefined,
  archivedAt: undefined as string | undefined,
};

export const mockQuestSummaries: AdminQuestSummary[] = [
  {
    id: "quest-1",
    title: "Faith Journey",
    description: "A guided quest through foundational Bible stories.",
    status: "Draft",
    totalStages: 2,
    tags: ["faith", "beginner"],
    ...baseTimestamps,
  },
  {
    id: "quest-2",
    title: "Psalm Explorer",
    description: "Discover the beauty and wisdom of the Psalms.",
    status: "Published",
    totalStages: 3,
    tags: ["psalms", "worship"],
    createdAt: "2026-05-15T10:00:00.000Z",
    updatedAt: "2026-05-20T12:00:00.000Z",
    publishedAt: "2026-05-20T12:00:00.000Z",
  },
  {
    id: "quest-3",
    title: "Old Testament Tour",
    description: "Walk through key events in the Old Testament.",
    status: "Archived",
    totalStages: 1,
    tags: ["old-testament"],
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-06-01T08:00:00.000Z",
    archivedAt: "2026-06-01T08:00:00.000Z",
  },
  {
    id: "quest-4",
    title: "Gospel Highlights",
    description: "Explore the life and teachings of Jesus Christ.",
    status: "Draft",
    totalStages: 0,
    tags: ["gospel"],
    createdAt: "2026-06-10T08:00:00.000Z",
    updatedAt: "2026-06-10T08:00:00.000Z",
  },
];

const baseQuestDetail = (summary: AdminQuestSummary): AdminQuestDetail => ({
  id: summary.id,
  title: summary.title,
  description: summary.description,
  tags: summary.tags,
  theme: "forest",
  status: summary.status,
  publishAt: summary.publishAt,
  publishedAt: summary.publishedAt,
  archivedAt: summary.archivedAt,
  createdAt: summary.createdAt,
  updatedAt: summary.updatedAt,
  welcome: {
    title: "Welcome to the Quest",
    description: "Begin your spiritual journey today.",
    startQuestButtonText: "Start Quest",
  },
  introduction: {
    title: "Introduction",
    dialogue: "Let us explore God's word together.",
    startStageButtonText: "Let's Begin!",
  },
  completion: {
    mascotMessage: "Congratulations on completing the quest!",
    totalPoints: 100,
  },
});

export const mockQuestDetails: Record<string, AdminQuestDetail> = Object.fromEntries(
  mockQuestSummaries.map((summary) => [summary.id, baseQuestDetail(summary)])
);

export const mockQuestStatusStats: AdminQuestStatusStatsResponse = [
  { status: "Draft", count: 2 },
  { status: "Published", count: 1 },
  { status: "Archived", count: 1 },
  { status: "Scheduled", count: 0 },
];

export const mockStageSummaries: Record<string, StageSummary[]> = {
  "quest-1": [
    {
      id: "stage-1",
      order: 1,
      title: "Introduction",
      description: "Learn the basics of faith.",
      tags: ["intro"],
      createdAt: "2026-06-01T09:00:00.000Z",
      updatedAt: "2026-06-01T09:00:00.000Z",
    },
    {
      id: "stage-2",
      order: 2,
      title: "First Challenge",
      description: "Put your knowledge to the test.",
      tags: ["challenge"],
      createdAt: "2026-06-01T10:00:00.000Z",
      updatedAt: "2026-06-01T10:00:00.000Z",
    },
  ],
  "quest-2": [
    {
      id: "stage-3",
      order: 1,
      title: "Psalm 23",
      description: "The Lord is my shepherd.",
      tags: ["psalm"],
      createdAt: "2026-05-15T11:00:00.000Z",
      updatedAt: "2026-05-15T11:00:00.000Z",
    },
  ],
};

const baseStageDetail = (questId: string, summary: StageSummary): StageDetail => ({
  id: summary.id,
  questId,
  order: summary.order,
  title: summary.title,
  description: summary.description,
  tags: summary.tags,
  verse: {
    verseText: "For God so loved the world.",
    verseReference: "John 3:16",
    commentary: "God's love for humanity.",
    startButtonText: "Start Stage",
  },
  content: {
    quiz: [
      {
        quizId: "quiz-2",
        title: "Gospel Quiz",
        difficultyOverride: "EASY" as const,
        questionOverrides: [],
        order: 0,
      },
    ],
    media: [{ mediaId: "media-1", title: "Eden Garden", order: 1, points: 10 }],
    flashcards: [{ flashcardId: "flashcard-1", word: "Genesis 1:1", order: 2, points: 5 }],
    flashcardGroups: [{ flashcardGroupId: "fcg-1", name: "Creation Week", order: 3, points: 8 }],
  },
  successCompletion: {
    passingPoints: 50,
    mascotMessage: "Great job!",
    reflectionPrompt: "What did you learn?",
    nextButtonText: "Next",
  },
  failureCompletion: {
    failureMessage: "Try again.",
    mascotEncouragement: "You can do it!",
    retryButtonText: "Retry",
  },
  createdAt: summary.createdAt,
  updatedAt: summary.updatedAt,
});

export const mockStageDetails: Record<string, StageDetail> = Object.fromEntries(
  Object.entries(mockStageSummaries).flatMap(([questId, stages]) =>
    stages.map((stage) => [`${questId}:${stage.id}`, baseStageDetail(questId, stage)])
  )
);
