import type { AdminQuestionSummary, AdminQuestionDetail } from "@/resources/admin-question/admin-question.types";
import type { AdminMediaSummary, AdminMediaDetail } from "@/resources/admin-media/admin-media.types";
import type { AdminFlashcardSummary, AdminFlashcardDetail } from "@/resources/admin-flashcard/admin-flashcard.types";
import type {
  AdminFlashcardGroupSummary,
  AdminFlashcardGroupDetail,
} from "@/resources/admin-flashcard-group/admin-flashcard-group.types";
import type { AdminBadgeSummary, AdminBadgeDetail } from "@/resources/admin-badge/admin-badge.types";
import type { AdminTagCategory, AdminTagSummary } from "@/resources/admin-tag/admin-tag.types";

export const mockQuestions: AdminQuestionSummary[] = [
  {
    id: "question-1",
    questionText: "Who built the ark?",
    type: "MCQ",
    status: "Published",
    tags: ["genesis"],
    publishedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "question-2",
    questionText: "Is the Bible the word of God?",
    type: "TRUE_FALSE",
    status: "Draft",
    tags: ["basics"],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

export const mockQuestionDetail: Record<string, AdminQuestionDetail> = {
  "question-1": {
    id: "question-1",
    questionText: "Who built the ark?",
    type: "MCQ",
    status: "Published",
    tags: ["genesis"],
    shuffle: false,
    mcq: {
      options: [
        { text: "Noah", isCorrect: true },
        { text: "Moses", isCorrect: false },
      ],
      multiSelect: false,
    },
    trueFalse: null,
    matching: null,
    fillBlank: null,
    oneWord: null,
    order: null,
    publishedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  "question-2": {
    id: "question-2",
    questionText: "Is the Bible the word of God?",
    type: "TRUE_FALSE",
    status: "Draft",
    tags: ["basics"],
    shuffle: false,
    mcq: null,
    trueFalse: { isCorrect: true },
    matching: null,
    fillBlank: null,
    oneWord: null,
    order: null,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
};

export const mockMediaItems: AdminMediaSummary[] = [
  {
    id: "media-1",
    title: "Eden Garden",
    type: "IMAGE",
    status: "Published",
    url: "https://example.com/eden.jpg",
    sizeBytes: 1024,
    tags: ["genesis"],
    publishedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "media-2",
    title: "David Harp Solo",
    type: "AUDIO",
    status: "Draft",
    url: "https://example.com/david.mp3",
    sizeBytes: 2048,
    duration: 120,
    tags: ["worship"],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
  {
    id: "media-3",
    title: "Jesus Walks on Water",
    type: "VIDEO",
    status: "Published",
    url: "https://example.com/water.jpg",
    sizeBytes: 4096,
    duration: 180,
    tags: ["gospel", "miracles"],
    publishedAt: "2026-01-03T00:00:00.000Z",
    createdAt: "2026-01-03T00:00:00.000Z",
    updatedAt: "2026-01-03T00:00:00.000Z",
  },
];

export const mockMediaDetail: Record<string, AdminMediaDetail> = {
  "media-1": { ...mockMediaItems[0] },
  "media-2": { ...mockMediaItems[1] },
  "media-3": { ...mockMediaItems[2] },
};

export const mockFlashcards: AdminFlashcardSummary[] = [
  {
    id: "flashcard-1",
    word: "Genesis 1:1",
    definition: "In the beginning God created the heaven and the earth.",
    reference: "Genesis 1:1",
    status: "Published",
    tags: ["genesis", "creation"],
    publishedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "flashcard-2",
    word: "John 3:16",
    definition: "For God so loved the world...",
    reference: "John 3:16",
    status: "Draft",
    tags: ["love", "salvation"],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

export const mockFlashcardDetail: Record<string, AdminFlashcardDetail> = {
  "flashcard-1": { ...mockFlashcards[0] },
  "flashcard-2": { ...mockFlashcards[1] },
};

export const mockFlashcardGroups: AdminFlashcardGroupSummary[] = [
  {
    id: "fcg-1",
    name: "Creation Week",
    description: "Flashcards covering the days of creation.",
    status: "Published",
    tags: ["genesis", "creation"],
    flashcardCount: 2,
    publishedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "fcg-2",
    name: "Draft Group",
    description: "Unpublished flashcard group.",
    status: "Draft",
    tags: ["draft"],
    flashcardCount: 0,
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

export const mockFlashcardGroupDetail: Record<string, AdminFlashcardGroupDetail> = {
  "fcg-1": {
    ...mockFlashcardGroups[0],
    flashcards: [
      {
        flashcardId: "flashcard-1",
        order: 1,
        flashcard: {
          id: "flashcard-1",
          word: "Genesis 1:1",
          definition: "In the beginning God created the heaven and the earth.",
          reference: "Genesis 1:1",
          status: "Published",
        },
      },
      {
        flashcardId: "flashcard-2",
        order: 2,
        flashcard: {
          id: "flashcard-2",
          word: "John 3:16",
          definition: "For God so loved the world...",
          reference: "John 3:16",
          status: "Draft",
        },
      },
    ],
  },
  "fcg-2": {
    ...mockFlashcardGroups[1],
    flashcards: [],
  },
};

export const mockBadges: AdminBadgeSummary[] = [
  {
    id: "badge-1",
    name: "Bible Scholar",
    description: "Answer 100 questions correctly",
    rarity: "Epic",
    category: "Milestone",
    assignmentType: "Automatic",
    status: "Published",
    iconUrl: "https://example.com/badge1.png",
    tags: ["knowledge"],
    publishedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "badge-2",
    name: "Newcomer",
    description: "Sign up and play first quiz",
    rarity: "Common",
    category: "Consistency",
    assignmentType: "Manual",
    status: "Draft",
    iconUrl: "https://example.com/badge2.png",
    tags: ["general"],
    createdAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
];

export const mockBadgeDetail: Record<string, AdminBadgeDetail> = {
  "badge-1": {
    ...mockBadges[0],
    triggerConfig: {
      triggerType: "CountBased",
      metric: { type: "TotalQuizzes" },
      operator: "GreaterThanOrEqual",
      threshold: 100,
    },
  },
  "badge-2": {
    ...mockBadges[1],
    triggerConfig: {
      triggerType: "CountBased",
      metric: { type: "TotalQuizzes" },
      operator: "GreaterThanOrEqual",
      threshold: 1,
    },
  },
};

export const mockTagCategories: AdminTagCategory[] = [
  { id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee1", name: "General", color: "#3B82F6", tagCount: 1 },
  { id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee2", name: "Advanced", color: "#8B5CF6", tagCount: 1 },
];

export const mockTags: AdminTagSummary[] = [
  {
    id: "tag-1",
    name: "basics",
    categoryId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee1",
    categoryName: "General",
    categoryColor: "#3B82F6",
    description: null,
    usageCount: 10,
    createdAt: "2026-01-01T00:00:00.000Z",
    createdBy: "admin",
  },
  {
    id: "tag-2",
    name: "advanced",
    categoryId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeee2",
    categoryName: "Advanced",
    categoryColor: "#8B5CF6",
    description: null,
    usageCount: 2,
    createdAt: "2026-01-02T00:00:00.000Z",
    createdBy: "admin",
  },
];
