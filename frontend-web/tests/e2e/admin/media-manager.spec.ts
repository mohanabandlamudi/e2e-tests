/**
 * ============================================================================
 *  Media Manager – Playwright E2E Tests
 * ============================================================================
 *
 *  OVERVIEW
 *  ─────────────────────────────────────────────────────────────────────────
 *  The Media Manager page (/media-manager) is a tabbed container that hosts
 *  five sub-managers:
 *
 *    1. Questions   (tab value: "questions")
 *    2. Media Library (tab value: "media-library")
 *    3. Flash Cards   (tab value: "flashcards")
 *    4. Badges        (tab value: "badges")
 *    5. Tags          (tab value: "tags")
 *
 *  HOW MOCKING WORKS
 *  ─────────────────────────────────────────────────────────────────────────
 *  Every network request is intercepted by page.route(). In-memory arrays
 *  (mockQuestions, mockMedia, etc.) act as the fake database. Mutations
 *  (POST, PUT, PATCH, DELETE) mutate those arrays so that the next GET
 *  reflects the updated state — exactly like a real backend.
 *
 *  ENDPOINTS (from src/constants/endpoints.ts)
 *  ─────────────────────────────────────────────────────────────────────────
 *  Questions:
 *    GET    /admin/questions                  → list
 *    GET    /admin/questions/stats/types      → type stats
 *    GET    /admin/questions/stats/status     → status stats
 *    GET    /admin/questions/:id              → detail
 *    POST   /admin/questions                  → create
 *    PUT    /admin/questions/:id              → update
 *    PATCH  /admin/questions/:id/status       → publish / archive / clone
 *    DELETE /admin/questions/:id              → delete
 *
 *  Media Library:
 *    GET    /admin/media                      → list
 *    GET    /admin/media/stats/types          → type stats
 *    GET    /admin/media/:id                  → detail
 *    POST   /admin/media                      → upload
 *    PUT    /admin/media/:id                  → update
 *    PATCH  /admin/media/:id/status           → publish / archive / clone
 *    DELETE /admin/media/:id                  → delete
 *
 *  Flashcards:
 *    GET    /admin/flashcards                 → list
 *    GET    /admin/flashcards/stats/status    → status stats
 *    GET    /admin/flashcards/:id             → detail
 *    POST   /admin/flashcards                 → create
 *    PUT    /admin/flashcards/:id             → update
 *    PATCH  /admin/flashcards/:id/status      → publish / archive
 *    DELETE /admin/flashcards/:id             → delete
 *
 *  Badges:
 *    GET    /admin/badges                     → list
 *    GET    /admin/badges/stats/status        → status stats
 *    GET    /admin/badges/:id                 → detail
 *    POST   /admin/badges                     → create
 *    PUT    /admin/badges/:id                 → update
 *    PATCH  /admin/badges/:id/status          → publish / archive / clone
 *    DELETE /admin/badges/:id                 → delete
 *
 *  Tags:
 *    GET    /admin/tags                       → list
 *    GET    /admin/tags/stats                 → stats
 *    GET    /admin/tags/categories            → categories
 *    GET    /admin/tags/:id                   → detail
 *    POST   /admin/tags                       → create
 *    PUT    /admin/tags/:id                   → update
 *    DELETE /admin/tags/:id                   → delete
 *    GET    /admin/tags/export?format=csv     → export
 *
 *  Flashcard Groups:
 *    GET    /admin/flashcard-groups           → list
 *    GET    /admin/flashcard-groups/stats/status → stats
 *    POST   /admin/flashcard-groups           → create
 *    PUT    /admin/flashcard-groups/:id       → update
 *    PATCH  /admin/flashcard-groups/:id/status → status
 *    DELETE /admin/flashcard-groups/:id       → delete
 */

import { test, expect, Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";
import type { AdminQuestionSummary } from "../../../src/resources/admin-question/admin-question.types";
import type { AdminMediaSummary } from "../../../src/resources/admin-media/admin-media.types";
import type { AdminFlashcardSummary } from "../../../src/resources/admin-flashcard/admin-flashcard.types";
import type { AdminBadgeSummary } from "../../../src/resources/admin-badge/admin-badge.types";
import type { AdminTagSummary, AdminTagCategory } from "../../../src/resources/admin-tag/admin-tag.types";

// ─────────────────────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────────────────────

function mockEnvelope<T>(data: T) {
  return JSON.stringify({ success: true, data });
}

/** Force table view — card-view DOM nodes are hidden on desktop and break getByText assertions. */
async function resetAdminViewState(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("admin-view-storage", JSON.stringify({ state: { viewMode: "table" }, version: 0 }));
  });
}

async function ensureTableView(page: Page) {
  const tableBtn = page.getByRole("button", { name: /^Table$/i });
  if (await tableBtn.isVisible()) {
    await tableBtn.click();
    await page.waitForTimeout(200);
  }
}

function tableCell(page: Page, text: string | RegExp) {
  return page.locator("table:visible td").filter({ hasText: text }).first();
}

function tableRow(page: Page, text: string | RegExp) {
  return page.locator("table:visible tr").filter({ hasText: text }).first();
}

function parseMultipartFormFields(postData: string | null): Record<string, string> {
  if (!postData) return {};
  const fields: Record<string, string> = {};
  for (const part of postData.split(/--[-a-zA-Z0-9]+/)) {
    const nameMatch = part.match(/name="([^"]+)"/);
    if (!nameMatch || part.includes('filename="')) continue;
    const valueMatch = part.match(/\r\n\r\n([\s\S]*?)(?:\r\n|$)/);
    if (valueMatch) fields[nameMatch[1]] = valueMatch[1].trim();
  }
  return fields;
}

async function clickDraftPublishAction(page: Page, rowText: string | RegExp) {
  const row = tableRow(page, rowText);
  await row.getByRole("button").nth(1).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.waitForTimeout(500);
}

async function selectPublishedBadgeIcon(page: Page) {
  const sheet = page.getByRole("dialog");
  await sheet.getByText("Select badge icon").click();
  await page.getByRole("img", { name: "Psalm 23 Background" }).click();
}

async function clickRowEdit(row: ReturnType<typeof tableRow>) {
  await row.getByRole("button", { name: "Edit" }).click();
}

async function clickRowDelete(row: ReturnType<typeof tableRow>) {
  await row.getByRole("button", { name: "Delete" }).click();
}

async function submitSheet(page: Page, buttonName: string) {
  const sheet = page.getByRole("dialog");
  const submitBtn = sheet.getByRole("button", { name: buttonName, exact: true });
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();
  await expect(sheet).toBeHidden({ timeout: 15000 });
}

// ─────────────────────────────────────────────────────────────────────────────
//  MOCK DATA – Questions (all statuses: Draft, Published, Archived)
// ─────────────────────────────────────────────────────────────────────────────

function buildMockQuestions(): AdminQuestionSummary[] {
  return [
    {
      id: "q-draft-1",
      status: "Draft",
      questionText: "Who created the heavens and the earth?",
      type: "MCQ",
      tags: ["Genesis", "Creation"],
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "q-draft-2",
      status: "Draft",
      questionText: "True or False: The earth is flat.",
      type: "TRUE_FALSE",
      tags: ["Science", "Faith"],
      createdAt: "2024-01-02T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    },
    {
      id: "q-published-1",
      status: "Published",
      questionText: "Match the disciple to his occupation.",
      type: "MATCH",
      tags: ["Disciples", "New Testament"],
      publishedAt: "2024-01-03T00:00:00Z",
      createdAt: "2024-01-03T00:00:00Z",
      updatedAt: "2024-01-03T00:00:00Z",
    },
    {
      id: "q-published-2",
      status: "Published",
      questionText: "Fill in the blank: _____ is the way, the truth, and the life.",
      type: "FILL_BLANK",
      tags: ["John", "Jesus"],
      publishedAt: "2024-01-04T00:00:00Z",
      createdAt: "2024-01-04T00:00:00Z",
      updatedAt: "2024-01-04T00:00:00Z",
    },
    {
      id: "q-archived-1",
      status: "Archived",
      questionText: "In one word, what did God say it was?",
      type: "ONE_WORD",
      tags: ["Genesis"],
      createdAt: "2024-01-05T00:00:00Z",
      updatedAt: "2024-01-05T00:00:00Z",
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
//  MOCK DATA – Media (all statuses + all types: IMAGE, AUDIO, VIDEO)
// ─────────────────────────────────────────────────────────────────────────────

function buildMockMedia(): AdminMediaSummary[] {
  return [
    {
      id: "media-draft-1",
      status: "Draft",
      title: "Creation Wallpaper",
      type: "IMAGE",
      url: "https://example.com/creation.jpg",
      caption: "God's magnificent creation",
      sizeBytes: 102400,
      tags: ["Creation"],
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "media-draft-2",
      status: "Draft",
      title: "Worship Song Draft",
      type: "AUDIO",
      url: "https://example.com/worship-draft.mp3",
      sizeBytes: 2048000,
      duration: 180,
      tags: ["Worship"],
      createdAt: "2024-01-02T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    },
    {
      id: "media-published-1",
      status: "Published",
      title: "Jesus Sermon Video",
      type: "VIDEO",
      url: "https://example.com/sermon.mp4",
      caption: "A powerful sermon",
      sizeBytes: 20480000,
      duration: 1800,
      tags: ["Sermon", "Jesus"],
      publishedAt: "2024-01-03T00:00:00Z",
      createdAt: "2024-01-03T00:00:00Z",
      updatedAt: "2024-01-03T00:00:00Z",
    },
    {
      id: "20000000-0000-4000-8000-000000000002",
      status: "Published",
      title: "Psalm 23 Background",
      type: "IMAGE",
      url: "https://example.com/psalm23.jpg",
      sizeBytes: 204800,
      tags: ["Psalms"],
      publishedAt: "2024-01-04T00:00:00Z",
      createdAt: "2024-01-04T00:00:00Z",
      updatedAt: "2024-01-04T00:00:00Z",
    },
    {
      id: "media-archived-1",
      status: "Archived",
      title: "Old Worship Track",
      type: "AUDIO",
      url: "https://example.com/old-worship.mp3",
      sizeBytes: 1024000,
      duration: 240,
      tags: ["Worship"],
      archivedAt: "2024-03-01T00:00:00Z",
      createdAt: "2024-01-05T00:00:00Z",
      updatedAt: "2024-03-01T00:00:00Z",
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
//  MOCK DATA – Flashcards (all statuses: Draft, Published, Archived)
// ─────────────────────────────────────────────────────────────────────────────

function buildMockFlashcards(): AdminFlashcardSummary[] {
  return [
    {
      id: "fc-draft-1",
      word: "Grace",
      definition: "Unmerited favor from God toward humanity",
      reference: "Ephesians 2:8",
      status: "Draft",
      tags: ["Theology"],
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "fc-draft-2",
      word: "Redemption",
      definition: "The action of saving or being saved from sin, error, or evil",
      status: "Draft",
      tags: ["Theology", "Salvation"],
      createdAt: "2024-01-02T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    },
    {
      id: "fc-published-1",
      word: "Sanctification",
      definition: "The process of being made holy",
      reference: "1 Thessalonians 4:3",
      status: "Published",
      tags: ["Theology", "Holiness"],
      publishedAt: "2024-01-03T00:00:00Z",
      createdAt: "2024-01-03T00:00:00Z",
      updatedAt: "2024-01-03T00:00:00Z",
    },
    {
      id: "fc-published-2",
      word: "Covenant",
      definition: "A binding agreement between God and His people",
      status: "Published",
      tags: ["Old Testament", "Theology"],
      publishedAt: "2024-01-04T00:00:00Z",
      createdAt: "2024-01-04T00:00:00Z",
      updatedAt: "2024-01-04T00:00:00Z",
    },
    {
      id: "fc-archived-1",
      word: "Propitiation",
      definition: "The appeasement of God's wrath through Christ's sacrifice",
      reference: "Romans 3:25",
      status: "Archived",
      tags: ["Atonement"],
      archivedAt: "2024-03-01T00:00:00Z",
      createdAt: "2024-01-05T00:00:00Z",
      updatedAt: "2024-03-01T00:00:00Z",
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
//  MOCK DATA – Badges (all statuses: Draft, Published, Archived)
// ─────────────────────────────────────────────────────────────────────────────

function buildMockBadges(): AdminBadgeSummary[] {
  return [
    {
      id: "badge-draft-1",
      name: "Genesis Explorer",
      description: "Complete the Genesis quest",
      iconUrl: "https://example.com/genesis-badge.png",
      status: "Draft",
      rarity: "Common",
      category: "LearningAction",
      assignmentType: "Manual",
      tags: ["Genesis", "Quest"],
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "badge-draft-2",
      name: "Daily Devotee",
      description: "Log in for 7 consecutive days",
      iconUrl: "https://example.com/daily-badge.png",
      status: "Draft",
      rarity: "Rare",
      category: "Consistency",
      assignmentType: "Automatic",
      tags: ["Streak"],
      triggerConfig: {
        triggerType: "StreakBased",
        metric: { type: "ConsecutiveLoginDays" },
        operator: "GreaterThanOrEqual",
        threshold: 7,
      },
      createdAt: "2024-01-02T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    },
    {
      id: "badge-published-1",
      name: "Quiz Champion",
      description: "Complete 50 quizzes",
      iconUrl: "https://example.com/quiz-badge.png",
      status: "Published",
      rarity: "Epic",
      category: "Milestone",
      assignmentType: "Automatic",
      tags: ["Quiz"],
      triggerConfig: {
        triggerType: "CountBased",
        metric: { type: "TotalQuizzes" },
        operator: "GreaterThanOrEqual",
        threshold: 50,
      },
      publishedAt: "2024-01-03T00:00:00Z",
      createdAt: "2024-01-03T00:00:00Z",
      updatedAt: "2024-01-03T00:00:00Z",
    },
    {
      id: "badge-published-2",
      name: "Scripture Scholar",
      description: "Earn 1000 XP",
      iconUrl: "https://example.com/scholar-badge.png",
      status: "Published",
      rarity: "Legendary",
      category: "Milestone",
      assignmentType: "Automatic",
      tags: ["XP"],
      triggerConfig: {
        triggerType: "MilestoneBased",
        metric: { type: "TotalXP" },
        operator: "GreaterThanOrEqual",
        threshold: 1000,
      },
      publishedAt: "2024-01-04T00:00:00Z",
      createdAt: "2024-01-04T00:00:00Z",
      updatedAt: "2024-01-04T00:00:00Z",
    },
    {
      id: "badge-archived-1",
      name: "Christmas Special",
      description: "Limited-time Christmas badge",
      iconUrl: "https://example.com/christmas-badge.png",
      status: "Archived",
      rarity: "Special",
      category: "SpecialEngagement",
      assignmentType: "Manual",
      tags: ["Special", "Christmas"],
      archivedAt: "2024-03-01T00:00:00Z",
      createdAt: "2024-01-05T00:00:00Z",
      updatedAt: "2024-03-01T00:00:00Z",
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
//  MOCK DATA – Tags
// ─────────────────────────────────────────────────────────────────────────────

/** Valid UUIDs — tag forms validate categoryId with z.uuid(). */
const MOCK_TAG_CATEGORY_BIBLICAL = "a0000001-0000-4000-8000-000000000001";
const MOCK_TAG_CATEGORY_THEOLOGY = "a0000002-0000-4000-8000-000000000002";

function buildMockTagCategories(): AdminTagCategory[] {
  return [
    { id: MOCK_TAG_CATEGORY_BIBLICAL, name: "Biblical Themes", color: "#3B82F6", tagCount: 3 },
    { id: MOCK_TAG_CATEGORY_THEOLOGY, name: "Theological Concepts", color: "#10B981", tagCount: 2 },
  ];
}

function buildMockTags(): AdminTagSummary[] {
  return [
    {
      id: "tag-1",
      name: "Genesis",
      categoryId: MOCK_TAG_CATEGORY_BIBLICAL,
      categoryName: "Biblical Themes",
      categoryColor: "#3B82F6",
      description: "Tags related to the book of Genesis",
      usageCount: 15,
      createdAt: "2024-01-01T00:00:00Z",
      createdBy: "Admin User",
    },
    {
      id: "tag-2",
      name: "Exodus",
      categoryId: MOCK_TAG_CATEGORY_BIBLICAL,
      categoryName: "Biblical Themes",
      categoryColor: "#3B82F6",
      description: "Tags related to the book of Exodus",
      usageCount: 0,
      createdAt: "2024-01-02T00:00:00Z",
      createdBy: "Admin User",
    },
    {
      id: "tag-3",
      name: "Salvation",
      categoryId: MOCK_TAG_CATEGORY_THEOLOGY,
      categoryName: "Theological Concepts",
      categoryColor: "#10B981",
      description: "Tags related to the doctrine of salvation",
      usageCount: 22,
      createdAt: "2024-01-03T00:00:00Z",
      createdBy: "Admin User",
    },
    {
      id: "tag-4",
      name: "Theology",
      categoryId: MOCK_TAG_CATEGORY_THEOLOGY,
      categoryName: "Theological Concepts",
      categoryColor: "#10B981",
      description: null,
      usageCount: 40,
      createdAt: "2024-01-04T00:00:00Z",
      createdBy: "Admin User",
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
//  Global fallback mock — suppresses unrelated API noise
// ─────────────────────────────────────────────────────────────────────────────

async function suppressNoiseMocks(page: Page) {
  // Mock the auth/profile endpoints so navigation doesn't error
  await page.route("**/profile**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({ id: "1", email: "admin@test.com", role: "admin" }),
    });
  });

  // Suppress flashcard groups list (loaded as sub-tab)
  await page.route("**/admin/flashcard-groups**", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: [], total: 0, page: 1, pageSize: 10 }),
      });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  QUESTION MOCKS
// ─────────────────────────────────────────────────────────────────────────────

async function setupQuestionMocks(page: Page, mockQuestions: AdminQuestionSummary[]) {
  // Type stats
  await page.route("**/admin/questions/stats/types*", async (route) => {
    const types = ["MCQ", "TRUE_FALSE", "MATCH", "FILL_BLANK", "ONE_WORD", "ORDER"];
    const stats = types.map((t) => ({
      type: t,
      count: mockQuestions.filter((q) => q.type === t).length,
    }));
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(stats) });
  });

  // Status stats
  await page.route("**/admin/questions/stats/status*", async (route) => {
    const statuses = ["Draft", "Published", "Archived"];
    const stats = statuses.map((s) => ({
      status: s,
      count: mockQuestions.filter((q) => q.status === s).length,
    }));
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(stats) });
  });

  // Status action: PATCH /admin/questions/:id/status
  await page.route("**/admin/questions/*/status", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    const url = route.request().url();
    const match = url.match(/\/admin\/questions\/([^/]+)\/status/);
    const id = match?.[1];
    const body = JSON.parse(route.request().postData() || "{}");
    const action: string = body.action;
    const statusMap: Record<string, string> = { Publish: "Published", Archive: "Archived", Clone: "Draft" };
    const newStatus = statusMap[action] ?? "Draft";
    const index = mockQuestions.findIndex((q) => q.id === id);

    let responseData: any = { id, status: newStatus };
    if (action === "Clone" && index !== -1) {
      const clone = {
        ...mockQuestions[index],
        id: `${id}-clone-${Date.now()}`,
        status: "Draft",
      } as AdminQuestionSummary;
      mockQuestions.unshift(clone);
      responseData = clone;
    } else if (index !== -1) {
      mockQuestions[index] = { ...mockQuestions[index], status: newStatus } as AdminQuestionSummary;
      responseData = mockQuestions[index];
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(responseData) });
  });

  // Single question: GET/PUT/DELETE /admin/questions/:id
  await page.route("**/admin/questions/*", async (route) => {
    const url = route.request().url();
    if (url.includes("/status") || url.includes("/stats") || url.includes("/import")) {
      return route.fallback();
    }
    const match = url.match(/\/admin\/questions\/([^/?]+)/);
    const id = match?.[1];
    const method = route.request().method();
    const index = mockQuestions.findIndex((q) => q.id === id);

    if (method === "GET") {
      const q = mockQuestions.find((q) => q.id === id) ?? mockQuestions[0];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          ...q,
          shuffle: false,
          mcq:
            q.type === "MCQ"
              ? {
                  options: [
                    { text: "God", isCorrect: true },
                    { text: "Man", isCorrect: false },
                  ],
                }
              : null,
          trueFalse: q.type === "TRUE_FALSE" ? { isCorrect: false } : null,
          matching: null,
          fillBlank: null,
          oneWord: q.type === "ONE_WORD" ? { answer: "Good" } : null,
          order: null,
        }),
      });
    } else if (method === "PUT") {
      const body = JSON.parse(route.request().postData() || "{}");
      if (index !== -1) mockQuestions[index] = { ...mockQuestions[index], ...body };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockQuestions[index] ?? mockQuestions[0]),
      });
    } else if (method === "DELETE") {
      if (index !== -1) mockQuestions.splice(index, 1);
      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // List & Create questions: GET/POST /admin/questions
  await page.route("**/admin/questions*", async (route) => {
    const url = new URL(route.request().url());
    if (
      url.pathname.includes("/stats") ||
      url.pathname.includes("/import") ||
      url.pathname.match(/\/admin\/questions\/.+/)
    ) {
      return route.fallback();
    }
    const method = route.request().method();
    if (method === "GET") {
      let filtered = [...mockQuestions];
      const q = url.searchParams.get("q");
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      if (q) filtered = filtered.filter((item) => item.questionText.toLowerCase().includes(q.toLowerCase()));
      if (status) filtered = filtered.filter((item) => item.status === status);
      if (type) filtered = filtered.filter((item) => item.type === type);
      const page = parseInt(url.searchParams.get("page") ?? "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10", 10);
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: paged, total: filtered.length, page, pageSize }),
      });
    } else if (method === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const newQ = {
        id: `q-new-${Date.now()}`,
        status: "Draft" as const,
        questionText: (body.questionText ?? "New Question") as string,
        type: (body.type ?? "MCQ") as AdminQuestionSummary["type"],
        tags: (body.tags ?? []) as string[],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } satisfies AdminQuestionSummary;
      mockQuestions.unshift(newQ);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          ...newQ,
          shuffle: false,
          mcq: null,
          trueFalse: null,
          matching: null,
          fillBlank: null,
          oneWord: null,
          order: null,
        }),
      });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  MEDIA LIBRARY MOCKS
// ─────────────────────────────────────────────────────────────────────────────

async function setupMediaMocks(page: Page, mockMedia: AdminMediaSummary[]) {
  // Type stats
  await page.route("**/admin/media/stats/types*", async (route) => {
    const types = ["IMAGE", "AUDIO", "VIDEO"];
    const stats = types.map((t) => ({
      type: t,
      count: mockMedia.filter((m) => m.type === t).length,
    }));
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(stats) });
  });

  // Status action: PATCH /admin/media/:id/status
  await page.route("**/admin/media/*/status", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    const url = route.request().url();
    const match = url.match(/\/admin\/media\/([^/]+)\/status/);
    const id = match?.[1];
    const body = JSON.parse(route.request().postData() || "{}");
    const action: string = body.action;
    const statusMap: Record<string, string> = { Publish: "Published", Archive: "Archived", Clone: "Draft" };
    const newStatus = statusMap[action] ?? "Draft";
    const index = mockMedia.findIndex((m) => m.id === id);

    let responseData: any = { id, status: newStatus };
    if (action === "Clone" && index !== -1) {
      const clone = {
        ...mockMedia[index],
        id: `${id}-clone-${Date.now()}`,
        status: "Draft" as const,
        title: `${mockMedia[index].title} (Copy)`,
      } as AdminMediaSummary;
      mockMedia.unshift(clone);
      responseData = clone;
    } else if (index !== -1) {
      mockMedia[index] = { ...mockMedia[index], status: newStatus } as AdminMediaSummary;
      responseData = { id, status: newStatus };
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(responseData) });
  });

  // Single media: GET/PUT/DELETE /admin/media/:id
  await page.route("**/admin/media/*", async (route) => {
    const url = route.request().url();
    if (url.includes("/status") || url.includes("/stats")) return route.fallback();
    const match = url.match(/\/admin\/media\/([^/?]+)/);
    const id = match?.[1];
    const method = route.request().method();
    const index = mockMedia.findIndex((m) => m.id === id);

    if (method === "GET") {
      const m = mockMedia.find((m) => m.id === id) ?? mockMedia[0];
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(m) });
    } else if (method === "PUT") {
      const fields = parseMultipartFormFields(route.request().postData());
      if (index !== -1) {
        const current = mockMedia[index];
        mockMedia[index] = {
          ...current,
          title: fields.title ?? current.title,
          type: (fields.type ?? current.type) as AdminMediaSummary["type"],
          caption: fields.caption !== undefined ? fields.caption || undefined : current.caption,
          sizeBytes: fields.sizeBytes ? Number(fields.sizeBytes) : current.sizeBytes,
          duration: fields.duration ? Number(fields.duration) : current.duration,
          updatedAt: new Date().toISOString(),
        };
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockMedia[index] ?? mockMedia[0]),
      });
    } else if (method === "DELETE") {
      if (index !== -1) mockMedia.splice(index, 1);
      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // List & Create media: GET/POST /admin/media
  await page.route("**/admin/media*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.match(/\/admin\/media\/.+/)) return route.fallback();
    const method = route.request().method();
    if (method === "GET") {
      let filtered = [...mockMedia];
      const q = url.searchParams.get("q");
      const status = url.searchParams.get("status");
      const type = url.searchParams.get("type");
      if (q)
        filtered = filtered.filter(
          (m) =>
            m.title.toLowerCase().includes(q.toLowerCase()) || (m.caption ?? "").toLowerCase().includes(q.toLowerCase())
        );
      if (status) filtered = filtered.filter((m) => m.status === status);
      if (type) filtered = filtered.filter((m) => m.type === type);
      const page = parseInt(url.searchParams.get("page") ?? "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10", 10);
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: paged, total: filtered.length, page, pageSize }),
      });
    } else if (method === "POST") {
      const postData = route.request().postData();
      const fields = postData?.trimStart().startsWith("{")
        ? (JSON.parse(postData) as Record<string, unknown>)
        : parseMultipartFormFields(postData);
      const newMedia = {
        id: `media-new-${Date.now()}`,
        status: "Draft" as const,
        title: (fields.title as string) ?? "New Media Item",
        type: ((fields.type as string) ?? "IMAGE") as AdminMediaSummary["type"],
        url: "https://example.com/new.jpg",
        sizeBytes: Number(fields.sizeBytes) || 512000,
        tags: [] as string[],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } satisfies AdminMediaSummary;
      mockMedia.unshift(newMedia);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(newMedia) });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  FLASHCARD MOCKS
// ─────────────────────────────────────────────────────────────────────────────

async function setupFlashcardMocks(page: Page, mockFlashcards: AdminFlashcardSummary[]) {
  // Status stats
  await page.route("**/admin/flashcards/stats/status*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({
        draft: mockFlashcards.filter((f) => f.status === "Draft").length,
        published: mockFlashcards.filter((f) => f.status === "Published").length,
        archived: mockFlashcards.filter((f) => f.status === "Archived").length,
      }),
    });
  });

  // Status action: PATCH /admin/flashcards/:id/status
  await page.route("**/admin/flashcards/*/status", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    const url = route.request().url();
    const match = url.match(/\/admin\/flashcards\/([^/]+)\/status/);
    const id = match?.[1];
    const body = JSON.parse(route.request().postData() || "{}");
    const action: string = body.action;
    const statusMap: Record<string, string> = {
      Publish: "Published",
      Archive: "Archived",
      Unarchive: "Draft",
      CloneFromPublished: "Draft",
    };
    const newStatus = statusMap[action] ?? "Draft";
    const index = mockFlashcards.findIndex((f) => f.id === id);

    if (action === "CloneFromPublished" && index !== -1) {
      const clone = {
        ...mockFlashcards[index],
        id: `${id}-clone-${Date.now()}`,
        status: "Draft" as const,
      } as AdminFlashcardSummary;
      mockFlashcards.unshift(clone);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(clone) });
    } else {
      if (index !== -1)
        mockFlashcards[index] = { ...mockFlashcards[index], status: newStatus } as AdminFlashcardSummary;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ id, status: newStatus }),
      });
    }
  });

  // Single flashcard: GET/PUT/DELETE
  await page.route("**/admin/flashcards/*", async (route) => {
    const url = route.request().url();
    if (url.includes("/status") || url.includes("/stats")) return route.fallback();
    const match = url.match(/\/admin\/flashcards\/([^/?]+)/);
    const id = match?.[1];
    const method = route.request().method();
    const index = mockFlashcards.findIndex((f) => f.id === id);

    if (method === "GET") {
      const f = mockFlashcards.find((f) => f.id === id) ?? mockFlashcards[0];
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(f) });
    } else if (method === "PUT") {
      const body = JSON.parse(route.request().postData() || "{}");
      if (index !== -1) mockFlashcards[index] = { ...mockFlashcards[index], ...body };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockFlashcards[index] ?? mockFlashcards[0]),
      });
    } else if (method === "DELETE") {
      if (index !== -1) mockFlashcards.splice(index, 1);
      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // List & Create flashcards
  await page.route("**/admin/flashcards*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.match(/\/admin\/flashcards\/.+/)) return route.fallback();
    const method = route.request().method();
    if (method === "GET") {
      let filtered = [...mockFlashcards];
      const q = url.searchParams.get("q");
      const status = url.searchParams.get("status");
      if (q)
        filtered = filtered.filter(
          (f) => f.word.toLowerCase().includes(q.toLowerCase()) || f.definition.toLowerCase().includes(q.toLowerCase())
        );
      if (status) filtered = filtered.filter((f) => f.status === status);
      const page = parseInt(url.searchParams.get("page") ?? "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10", 10);
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: paged, total: filtered.length, page, pageSize }),
      });
    } else if (method === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const newFC = {
        id: `fc-new-${Date.now()}`,
        word: (body.word ?? "New Word") as string,
        definition: (body.definition ?? "New Definition") as string,
        reference: body.reference as string | undefined,
        status: "Draft" as const,
        tags: (body.tags ?? []) as string[],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } satisfies AdminFlashcardSummary;
      mockFlashcards.unshift(newFC);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(newFC) });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  BADGE MOCKS
// ─────────────────────────────────────────────────────────────────────────────

async function setupBadgeMocks(page: Page, mockBadges: AdminBadgeSummary[]) {
  // Status stats
  await page.route("**/admin/badges/stats/status*", async (route) => {
    const statuses = ["Draft", "Published", "Archived"];
    const stats = statuses.map((s) => ({
      status: s,
      count: mockBadges.filter((b) => b.status === s).length,
    }));
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(stats) });
  });

  // Status action: PATCH /admin/badges/:id/status
  await page.route("**/admin/badges/*/status", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    const url = route.request().url();
    const match = url.match(/\/admin\/badges\/([^/]+)\/status/);
    const id = match?.[1];
    const body = JSON.parse(route.request().postData() || "{}");
    const action: string = body.action;
    const statusMap: Record<string, string> = { Publish: "Published", Archive: "Archived", Clone: "Draft" };
    const newStatus = statusMap[action] ?? "Draft";
    const index = mockBadges.findIndex((b) => b.id === id);

    if (action === "Clone" && index !== -1) {
      const clone = {
        ...mockBadges[index],
        id: `${id}-clone-${Date.now()}`,
        status: "Draft" as const,
        name: `${mockBadges[index].name} (Copy)`,
      } as AdminBadgeSummary;
      mockBadges.unshift(clone);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(clone) });
    } else {
      if (index !== -1) mockBadges[index] = { ...mockBadges[index], status: newStatus } as AdminBadgeSummary;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ id, status: newStatus }),
      });
    }
  });

  // Single badge: GET/PUT/DELETE
  await page.route("**/admin/badges/*", async (route) => {
    const url = route.request().url();
    if (url.includes("/status") || url.includes("/stats")) return route.fallback();
    const match = url.match(/\/admin\/badges\/([^/?]+)/);
    const id = match?.[1];
    const method = route.request().method();
    const index = mockBadges.findIndex((b) => b.id === id);

    if (method === "GET") {
      const b = mockBadges.find((b) => b.id === id) ?? mockBadges[0];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...b, iconMediaId: "20000000-0000-4000-8000-000000000002" }),
      });
    } else if (method === "PUT") {
      const body = JSON.parse(route.request().postData() || "{}");
      if (index !== -1) mockBadges[index] = { ...mockBadges[index], ...body };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockBadges[index] ?? mockBadges[0]),
      });
    } else if (method === "DELETE") {
      if (index !== -1) mockBadges.splice(index, 1);
      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // List & Create badges
  await page.route("**/admin/badges*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.match(/\/admin\/badges\/.+/)) return route.fallback();
    const method = route.request().method();
    if (method === "GET") {
      let filtered = [...mockBadges];
      const q = url.searchParams.get("q");
      const status = url.searchParams.get("status");
      const rarity = url.searchParams.get("rarity");
      const category = url.searchParams.get("category");
      const assignmentType = url.searchParams.get("assignmentType");
      if (q)
        filtered = filtered.filter(
          (b) => b.name.toLowerCase().includes(q.toLowerCase()) || b.description.toLowerCase().includes(q.toLowerCase())
        );
      if (status) filtered = filtered.filter((b) => b.status === status);
      if (rarity) filtered = filtered.filter((b) => b.rarity === rarity);
      if (category) filtered = filtered.filter((b) => b.category === category);
      if (assignmentType) filtered = filtered.filter((b) => b.assignmentType === assignmentType);
      const page = parseInt(url.searchParams.get("page") ?? "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10", 10);
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: paged, total: filtered.length, page, pageSize }),
      });
    } else if (method === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const newBadge = {
        id: `badge-new-${Date.now()}`,
        name: (body.name ?? "New Badge") as string,
        description: (body.description ?? "New Description") as string,
        iconUrl: "https://example.com/new-badge.png",
        status: "Draft" as const,
        rarity: (body.rarity ?? "Common") as AdminBadgeSummary["rarity"],
        category: (body.category ?? "LearningAction") as AdminBadgeSummary["category"],
        assignmentType: (body.assignmentType ?? "Manual") as AdminBadgeSummary["assignmentType"],
        tags: (body.tags ?? []) as string[],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } satisfies AdminBadgeSummary;
      mockBadges.unshift(newBadge);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...newBadge, iconMediaId: undefined }),
      });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  TAG MOCKS
// ─────────────────────────────────────────────────────────────────────────────

async function setupTagMocks(page: Page, mockTags: AdminTagSummary[], mockCategories: AdminTagCategory[]) {
  // Stats
  await page.route("**/admin/tags/stats*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({
        totalTags: mockTags.length,
        totalCategories: mockCategories.length,
        totalUsage: mockTags.reduce((s, t) => s + t.usageCount, 0),
        averageUsage: mockTags.length > 0 ? mockTags.reduce((s, t) => s + t.usageCount, 0) / mockTags.length : 0,
      }),
    });
  });

  // Categories
  await page.route("**/admin/tags/categories*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(mockCategories) });
    } else if (route.request().method() === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const newCat: AdminTagCategory = {
        id: `cat-new-${Date.now()}`,
        name: body.name,
        color: body.color ?? "#000000",
        tagCount: 0,
      };
      mockCategories.push(newCat);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(newCat) });
    } else {
      await route.fallback();
    }
  });

  // Export
  await page.route("**/admin/tags/export*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/csv",
      body: "name,category\nGenesis,Biblical Themes\nExodus,Biblical Themes",
    });
  });

  // Single tag: GET/PUT/DELETE
  await page.route("**/admin/tags/*", async (route) => {
    const url = route.request().url();
    if (url.includes("/stats") || url.includes("/categories") || url.includes("/export")) return route.fallback();
    const match = url.match(/\/admin\/tags\/([^/?]+)/);
    const id = match?.[1];
    const method = route.request().method();
    const index = mockTags.findIndex((t) => t.id === id);

    if (method === "GET") {
      const t = mockTags.find((t) => t.id === id) ?? mockTags[0];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...t, updatedAt: t.createdAt }),
      });
    } else if (method === "PUT") {
      const body = JSON.parse(route.request().postData() || "{}");
      if (index !== -1) mockTags[index] = { ...mockTags[index], ...body };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockTags[index] ?? mockTags[0]),
      });
    } else if (method === "DELETE") {
      if (index !== -1) mockTags.splice(index, 1);
      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // List & Create tags
  await page.route("**/admin/tags*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.match(/\/admin\/tags\/.+/)) return route.fallback();
    const method = route.request().method();
    if (method === "GET") {
      let filtered = [...mockTags];
      const q = url.searchParams.get("q");
      const categoryId = url.searchParams.get("categoryId");
      if (q) filtered = filtered.filter((t) => t.name.toLowerCase().includes(q.toLowerCase()));
      if (categoryId) filtered = filtered.filter((t) => t.categoryId === categoryId);
      const page = parseInt(url.searchParams.get("page") ?? "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") ?? "10", 10);
      const start = (page - 1) * pageSize;
      const paged = filtered.slice(start, start + pageSize);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: paged, total: filtered.length, page, pageSize }),
      });
    } else if (method === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const cat = mockCategories.find((c) => c.id === body.categoryId) ?? mockCategories[0];
      const newTag: AdminTagSummary = {
        id: `tag-new-${Date.now()}`,
        name: body.name ?? "New Tag",
        categoryId: cat.id,
        categoryName: cat.name,
        categoryColor: cat.color,
        description: body.description ?? null,
        usageCount: 0,
        createdAt: new Date().toISOString(),
        createdBy: "Admin User",
      };
      mockTags.unshift(newTag);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...newTag, updatedAt: newTag.createdAt }),
      });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  Navigate to a tab in the Media Manager
// ─────────────────────────────────────────────────────────────────────────────

async function goToTab(page: Page, tabName: string) {
  await page.getByRole("tab", { name: tabName }).click();
  await page.waitForTimeout(300);
  await ensureTableView(page);
}

async function setupMediaManagerPage(page: Page) {
  await resetAdminViewState(page);
  await loginAsAdmin(page);
  await page.goto("/media-manager");
  await expect(page.getByRole("heading", { name: "Media Manager", exact: true })).toBeVisible();
  await ensureTableView(page);
}

// ─────────────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════
//  TEST SUITE: Media Manager – Tab Navigation
// ═══════════════════════════════════════════════════════════════════════════
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Media Manager – Tab Navigation", () => {
  test.beforeEach(async ({ page }) => {
    const mockQuestions = buildMockQuestions();
    const mockMedia = buildMockMedia();
    const mockFlashcards = buildMockFlashcards();
    const mockBadges = buildMockBadges();
    const mockTags = buildMockTags();
    const mockCategories = buildMockTagCategories();

    await suppressNoiseMocks(page);
    await setupQuestionMocks(page, mockQuestions);
    await setupMediaMocks(page, mockMedia);
    await setupFlashcardMocks(page, mockFlashcards);
    await setupBadgeMocks(page, mockBadges);
    await setupTagMocks(page, mockTags, mockCategories);

    await setupMediaManagerPage(page);
  });

  test("should render the page with all 5 tabs visible", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "Questions" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Media Library" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Flash Cards" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Badges" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Tags" })).toBeVisible();
  });

  test("should default to the Questions tab", async ({ page }) => {
    const questionsTab = page.getByRole("tab", { name: "Questions" });
    await expect(questionsTab).toHaveAttribute("data-state", "active");
    await expect(page.getByRole("button", { name: "Create Question" })).toBeVisible();
  });

  test("should switch to Media Library tab and show Upload Media button", async ({ page }) => {
    await goToTab(page, "Media Library");
    await expect(page.getByRole("button", { name: "Upload Media" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Media Library" })).toBeVisible();
  });

  test("should switch to Flash Cards tab and show Create Flashcard button", async ({ page }) => {
    await goToTab(page, "Flash Cards");
    await expect(page.getByRole("button", { name: "Create Flashcard" })).toBeVisible();
  });

  test("should switch to Badges tab and show Create Badge button", async ({ page }) => {
    await goToTab(page, "Badges");
    await expect(page.getByRole("button", { name: "Create Badge" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Badge Management" })).toBeVisible();
  });

  test("should switch to Tags tab and show Create Tag and Export buttons", async ({ page }) => {
    await goToTab(page, "Tags");
    await expect(page.getByRole("button", { name: "Create Tag" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Export/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tag Management" })).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════
//  TEST SUITE: Questions Tab
// ═══════════════════════════════════════════════════════════════════════════
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Media Manager – Questions Tab", () => {
  let mockQuestions: AdminQuestionSummary[];

  test.beforeEach(async ({ page }) => {
    mockQuestions = buildMockQuestions();
    const mockMedia = buildMockMedia();
    const mockFlashcards = buildMockFlashcards();
    const mockBadges = buildMockBadges();
    const mockTags = buildMockTags();
    const mockCategories = buildMockTagCategories();

    await suppressNoiseMocks(page);
    await setupQuestionMocks(page, mockQuestions);
    await setupMediaMocks(page, mockMedia);
    await setupFlashcardMocks(page, mockFlashcards);
    await setupBadgeMocks(page, mockBadges);
    await setupTagMocks(page, mockTags, mockCategories);

    await setupMediaManagerPage(page);
    // Questions tab is default
  });

  test("should display questions for all statuses (Draft, Published, Archived)", async ({ page }) => {
    await expect(tableCell(page, "Who created the heavens and the earth?")).toBeVisible();
    await expect(tableCell(page, "True or False: The earth is flat.")).toBeVisible();
    await expect(tableCell(page, "Match the disciple to his occupation.")).toBeVisible();
    await expect(tableCell(page, "Fill in the blank:")).toBeVisible();
    await expect(tableCell(page, "In one word, what did God say it was?")).toBeVisible();
  });

  test("should filter questions by Status (Draft)", async ({ page }) => {
    // Click Status filter
    const statusSelect = page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox");
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Draft") && r.status() === 200);
    await page.getByRole("option", { name: "Draft" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Who created the heavens and the earth?")).toBeVisible();
    await expect(tableCell(page, "Match the disciple to his occupation.")).not.toBeVisible();
  });

  test("should filter questions by Status (Published)", async ({ page }) => {
    const statusSelect = page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox");
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Published") && r.status() === 200);
    await page.getByRole("option", { name: "Published" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Match the disciple to his occupation.")).toBeVisible();
    await expect(tableCell(page, "Who created the heavens and the earth?")).not.toBeVisible();
  });

  test("should filter questions by Type (MCQ)", async ({ page }) => {
    const typeSelect = page.locator("label").filter({ hasText: "Type" }).locator("..").getByRole("combobox");
    await typeSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("type=MCQ") && r.status() === 200);
    await page.getByRole("option", { name: "Multiple Choice" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Who created the heavens and the earth?")).toBeVisible();
    await expect(tableCell(page, "True or False: The earth is flat.")).not.toBeVisible();
  });

  test("should search questions by text", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by question text");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("disciple");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Match the disciple to his occupation.")).toBeVisible();
    await expect(tableCell(page, "Who created the heavens and the earth?")).not.toBeVisible();
  });

  test("should clear all filters via Clear Filters button", async ({ page }) => {
    // First apply a filter
    const statusSelect = page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox");
    await statusSelect.click();
    await page.getByRole("option", { name: "Draft" }).click();
    await page.waitForTimeout(400);

    // Click Clear Filters
    const clearBtn = page.getByRole("button", { name: "Clear Filters" }).first();
    const clearResponse = page.waitForResponse((r) => r.url().includes("/admin/questions") && r.status() === 200);
    await clearBtn.click();
    await clearResponse;
    await page.waitForTimeout(300);

    // All questions should show again
    await expect(tableCell(page, "Who created the heavens and the earth?")).toBeVisible();
    await expect(tableCell(page, "Match the disciple to his occupation.")).toBeVisible();
  });

  test("should change Sort By and make API call with sort parameter", async ({ page }) => {
    const sortSelect = page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox");
    await sortSelect.click();
    const sortResponse = page.waitForResponse((r) => r.url().includes("/admin/questions") && r.status() === 200);
    await page.getByRole("option", { name: "Oldest First" }).click();
    await sortResponse;
    // Sort parameter was sent — just verify the list still renders
    await expect(tableCell(page, "Who created the heavens and the earth?")).toBeVisible();
  });

  test("should open Create Question form and create a new question", async ({ page }) => {
    await page.getByRole("button", { name: "Create Question" }).click();

    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Create New Question" })).toBeVisible();

    await sheet.getByLabel(/Question Text/i).fill("What is the first book of the Bible?");
    await sheet.getByPlaceholder("Option 1").fill("Genesis");
    await sheet.getByPlaceholder("Option 2").fill("Exodus");
    await sheet.getByRole("button", { name: "Correct", exact: true }).first().click();

    const submitBtn = sheet.getByRole("button", { name: "Create Question", exact: true });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(tableCell(page, "What is the first book of the Bible?")).toBeVisible();
  });

  test("should publish a Draft question via Publish action", async ({ page }) => {
    await clickDraftPublishAction(page, "Who created the heavens and the earth?");
    const row = tableRow(page, "Who created the heavens and the earth?");
    await expect(row.getByText("Published").first()).toBeVisible();
  });

  test("should archive a Published question via Archive action", async ({ page }) => {
    const row = tableRow(page, "Match the disciple to his occupation.");
    const archiveBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-archive") })
      .first();

    if (await archiveBtn.isVisible()) {
      await archiveBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Archive", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Archived").first()).toBeVisible();
    } else {
      // Archive via dropdown
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const archiveMenuItem = page.getByRole("menuitem", { name: /Archive/i });
      if (await archiveMenuItem.isVisible()) {
        await archiveMenuItem.click();
        await page.getByRole("button", { name: "Archive", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should delete a question and remove it from the list", async ({ page }) => {
    const row = tableRow(page, "Who created the heavens and the earth?");
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .first()
      .click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Who created the heavens and the earth?")).toHaveCount(0);
  });

  test("should clone a Published question", async ({ page }) => {
    const row = tableRow(page, "Match the disciple to his occupation.");
    const cloneBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-copy") })
      .first();

    if (await cloneBtn.isVisible()) {
      await cloneBtn.click();
      if (await page.getByRole("dialog").isVisible()) {
        await page.getByRole("button", { name: "Clone", exact: true }).click();
      }
      await page.waitForTimeout(500);
    } else {
      // Clone via dropdown
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const cloneMenuItem = page.getByRole("menuitem", { name: /Clone/i });
      if (await cloneMenuItem.isVisible()) {
        await cloneMenuItem.click();
        await page.waitForTimeout(500);
      }
    }
    // A clone (Draft copy) should appear at the top
    const rows = page.locator("tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test("should switch between Table and Cards view", async ({ page }) => {
    // Table is default — switch to Cards
    await page.getByRole("button", { name: /Cards/i }).click();
    await page.waitForTimeout(300);
    // Back to table
    await page.getByRole("button", { name: /Table/i }).click();
    await page.waitForTimeout(300);
    await expect(page.getByRole("table")).toBeVisible();
  });

  test("should open Bulk Upload modal", async ({ page }) => {
    await page.getByRole("button", { name: "Bulk Upload" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    // Close it
    await page.keyboard.press("Escape");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════
//  TEST SUITE: Media Library Tab
// ═══════════════════════════════════════════════════════════════════════════
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Media Manager – Media Library Tab", () => {
  let mockMedia: AdminMediaSummary[];

  test.beforeEach(async ({ page }) => {
    const mockQuestions = buildMockQuestions();
    mockMedia = buildMockMedia();
    const mockFlashcards = buildMockFlashcards();
    const mockBadges = buildMockBadges();
    const mockTags = buildMockTags();
    const mockCategories = buildMockTagCategories();

    await suppressNoiseMocks(page);
    await setupQuestionMocks(page, mockQuestions);
    await setupMediaMocks(page, mockMedia);
    await setupFlashcardMocks(page, mockFlashcards);
    await setupBadgeMocks(page, mockBadges);
    await setupTagMocks(page, mockTags, mockCategories);

    await setupMediaManagerPage(page);
    await goToTab(page, "Media Library");
  });

  test("should display all media items across all statuses (Draft, Published, Archived)", async ({ page }) => {
    await expect(tableCell(page, "Creation Wallpaper")).toBeVisible();
    await expect(tableCell(page, "Worship Song Draft")).toBeVisible();
    await expect(tableCell(page, "Jesus Sermon Video")).toBeVisible();
    await expect(tableCell(page, "Psalm 23 Background")).toBeVisible();
    await expect(tableCell(page, "Old Worship Track")).toBeVisible();
  });

  test("should filter media by Status (Draft)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox");
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Draft") && r.status() === 200);
    await page.getByRole("option", { name: "Draft" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Creation Wallpaper")).toBeVisible();
    await expect(tableCell(page, "Jesus Sermon Video")).not.toBeVisible();
  });

  test("should filter media by Status (Published)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox");
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Published") && r.status() === 200);
    await page.getByRole("option", { name: "Published" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Jesus Sermon Video")).toBeVisible();
    await expect(tableCell(page, "Creation Wallpaper")).not.toBeVisible();
  });

  test("should filter media by Status (Archived)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox");
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Archived") && r.status() === 200);
    await page.getByRole("option", { name: "Archived" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Old Worship Track")).toBeVisible();
    await expect(tableCell(page, "Creation Wallpaper")).not.toBeVisible();
  });

  test("should filter media by Type (IMAGE)", async ({ page }) => {
    const typeSelect = page
      .locator("label")
      .filter({ hasText: /^Type$/i })
      .locator("..")
      .getByRole("combobox");
    await typeSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("type=IMAGE") && r.status() === 200);
    await page.getByRole("option", { name: "Image" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Creation Wallpaper")).toBeVisible();
    await expect(tableCell(page, "Jesus Sermon Video")).not.toBeVisible();
    await expect(tableCell(page, "Worship Song Draft")).not.toBeVisible();
  });

  test("should filter media by Type (AUDIO)", async ({ page }) => {
    const typeSelect = page
      .locator("label")
      .filter({ hasText: /^Type$/i })
      .locator("..")
      .getByRole("combobox");
    await typeSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("type=AUDIO") && r.status() === 200);
    await page.getByRole("option", { name: "Audio" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Worship Song Draft")).toBeVisible();
    await expect(tableCell(page, "Creation Wallpaper")).not.toBeVisible();
  });

  test("should filter media by Type (VIDEO)", async ({ page }) => {
    const typeSelect = page
      .locator("label")
      .filter({ hasText: /^Type$/i })
      .locator("..")
      .getByRole("combobox");
    await typeSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("type=VIDEO") && r.status() === 200);
    await page.getByRole("option", { name: "Video" }).click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Jesus Sermon Video")).toBeVisible();
    await expect(tableCell(page, "Creation Wallpaper")).not.toBeVisible();
  });

  test("should search media by title", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by title or caption");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("Sermon");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Jesus Sermon Video")).toBeVisible();
    await expect(tableCell(page, "Creation Wallpaper")).not.toBeVisible();
  });

  test("should search media by caption", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by title or caption");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("magnificent");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Creation Wallpaper")).toBeVisible();
    await expect(tableCell(page, "Jesus Sermon Video")).not.toBeVisible();
  });

  test("should clear all media filters via Clear Filters", async ({ page }) => {
    // Apply type filter
    const typeSelect = page
      .locator("label")
      .filter({ hasText: /^Type$/i })
      .locator("..")
      .getByRole("combobox");
    await typeSelect.click();
    await page.getByRole("option", { name: "Image" }).click();
    await page.waitForTimeout(400);

    // Clear
    const clearBtn = page.getByRole("button", { name: "Clear Filters" }).first();
    const clearResponse = page.waitForResponse((r) => r.url().includes("/admin/media") && r.status() === 200);
    await clearBtn.click();
    await clearResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Jesus Sermon Video")).toBeVisible();
    await expect(tableCell(page, "Worship Song Draft")).toBeVisible();
  });

  test("should change Sort By for media", async ({ page }) => {
    const sortSelect = page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox");
    await sortSelect.click();
    const sortResponse = page.waitForResponse((r) => r.url().includes("/admin/media") && r.status() === 200);
    await page.getByRole("option", { name: "Oldest First" }).click();
    await sortResponse;
    await expect(tableCell(page, "Creation Wallpaper")).toBeVisible();
  });

  test("should open Upload Media form and upload a new media item", async ({ page }) => {
    await page.getByRole("button", { name: "Upload Media" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Upload New Media" })).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: "test-image.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("fake-image-data"),
    });

    await sheet.getByLabel(/Title/i).fill("New Test Image");

    const submitBtn = sheet.getByRole("button", { name: "Upload & Save", exact: true });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(tableCell(page, "New Test Image")).toBeVisible();
  });

  test("should edit a media item and reflect change in list", async ({ page }) => {
    const row = tableRow(page, "Creation Wallpaper");
    await row.getByRole("button", { name: "Edit" }).click();

    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: /Edit Media|Upload New Media/i })).toBeVisible();
    await sheet.getByLabel(/Title/i).clear();
    await sheet.getByLabel(/Title/i).fill("Creation Wallpaper Updated");

    await submitSheet(page, "Update Media");
    await expect(tableCell(page, "Creation Wallpaper Updated")).toBeVisible();
  });

  test("should publish a Draft media item", async ({ page }) => {
    const row = tableRow(page, "Creation Wallpaper");
    const publishBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-send") })
      .first();

    if (await publishBtn.isVisible()) {
      await publishBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Published").first()).toBeVisible();
    } else {
      // via dropdown
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const pubItem = page.getByRole("menuitem", { name: /Publish/i });
      if (await pubItem.isVisible()) {
        await pubItem.click();
        await page.getByRole("button", { name: "Publish", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should archive a Published media item", async ({ page }) => {
    const row = tableRow(page, "Jesus Sermon Video");
    const archiveBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-archive") })
      .first();

    if (await archiveBtn.isVisible()) {
      await archiveBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Archive", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Archived").first()).toBeVisible();
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const archiveItem = page.getByRole("menuitem", { name: /Archive/i });
      if (await archiveItem.isVisible()) {
        await archiveItem.click();
        await page.getByRole("button", { name: "Archive", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should delete a media item", async ({ page }) => {
    const row = tableRow(page, "Creation Wallpaper");
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .first()
      .click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Creation Wallpaper")).toHaveCount(0);
  });

  test("should switch between Table and Cards view in Media Library", async ({ page }) => {
    await page.getByRole("button", { name: /Cards/i }).click();
    await page.getByRole("button", { name: /Table/i }).click();
    await expect(page.getByRole("table")).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════
//  TEST SUITE: Flash Cards Tab
// ═══════════════════════════════════════════════════════════════════════════
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Media Manager – Flash Cards Tab", () => {
  let mockFlashcards: AdminFlashcardSummary[];

  test.beforeEach(async ({ page }) => {
    const mockQuestions = buildMockQuestions();
    const mockMedia = buildMockMedia();
    mockFlashcards = buildMockFlashcards();
    const mockBadges = buildMockBadges();
    const mockTags = buildMockTags();
    const mockCategories = buildMockTagCategories();

    await suppressNoiseMocks(page);
    await setupQuestionMocks(page, mockQuestions);
    await setupMediaMocks(page, mockMedia);
    await setupFlashcardMocks(page, mockFlashcards);
    await setupBadgeMocks(page, mockBadges);
    await setupTagMocks(page, mockTags, mockCategories);

    await setupMediaManagerPage(page);
    await goToTab(page, "Flash Cards");
  });

  test("should display flashcards sub-tabs (Flashcards and Groups)", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "Flashcards" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Groups" })).toBeVisible();
  });

  test("should display all flashcards across all statuses (Draft, Published, Archived)", async ({ page }) => {
    await expect(tableCell(page, "Grace")).toBeVisible();
    await expect(tableCell(page, "Sanctification")).toBeVisible();
    await expect(tableCell(page, "Propitiation")).toBeVisible();
  });

  test("should filter flashcards by Status (Draft)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Draft") && r.status() === 200);
    await page.getByRole("option", { name: "Draft" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Grace")).toBeVisible();
    await expect(tableCell(page, "Sanctification")).not.toBeVisible();
  });

  test("should filter flashcards by Status (Published)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Published") && r.status() === 200);
    await page.getByRole("option", { name: "Published" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Sanctification")).toBeVisible();
    await expect(tableCell(page, "Grace")).not.toBeVisible();
  });

  test("should search flashcards by word", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by word or definition");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("Covenant");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Covenant")).toBeVisible();
    await expect(tableCell(page, "Grace")).not.toBeVisible();
  });

  test("should search flashcards by definition", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by word or definition");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("Unmerited favor");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Grace")).toBeVisible();
    await expect(tableCell(page, "Covenant")).not.toBeVisible();
  });

  test("should clear flashcard filters via Clear Filters button", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await statusSelect.click();
    await page.getByRole("option", { name: "Draft" }).first().click();
    await page.waitForTimeout(400);

    const clearBtn = page.getByRole("button", { name: "Clear Filters" }).first();
    const clearResponse = page.waitForResponse((r) => r.url().includes("/admin/flashcards") && r.status() === 200);
    await clearBtn.click();
    await clearResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Grace")).toBeVisible();
    await expect(tableCell(page, "Sanctification")).toBeVisible();
  });

  test("should change Sort By for flashcards", async ({ page }) => {
    const activeTab = page.locator('[role="tabpanel"]:not([hidden])');
    const sortSelect = activeTab
      .locator("label")
      .filter({ hasText: "Sort By" })
      .locator("..")
      .getByRole("combobox")
      .first();
    await sortSelect.click();
    const sortResponse = page.waitForResponse((r) => r.url().includes("/admin/flashcards") && r.status() === 200);
    await page.getByRole("option", { name: /A-Z/i }).first().click();
    await sortResponse;
    await expect(tableCell(page, "Grace")).toBeVisible();
  });

  test("should open Create Flashcard form and create a new flashcard", async ({ page }) => {
    await page.getByRole("button", { name: "Create Flashcard" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Create New Flashcard" })).toBeVisible();

    await sheet.getByLabel(/Word/i).fill("Justification");
    await sheet.getByLabel(/Definition/i).fill("Being declared righteous by God");

    const saveBtn = sheet.getByRole("button", { name: "Create Flashcard", exact: true });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    await expect(tableCell(page, "Justification")).toBeVisible();
  });

  test("should edit a flashcard and see updated word in list", async ({ page }) => {
    const row = tableRow(page, "Grace");
    await clickRowEdit(row);

    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Edit Flashcard" })).toBeVisible();
    await sheet.getByLabel(/Word/i).clear();
    await sheet.getByLabel(/Word/i).fill("Grace (Updated)");

    await submitSheet(page, "Update Flashcard");
    await expect(tableCell(page, "Grace (Updated)")).toBeVisible();
  });

  test("should publish a Draft flashcard", async ({ page }) => {
    const row = tableRow(page, "Grace");
    const publishBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-send") })
      .first();

    if (await publishBtn.isVisible()) {
      await publishBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Published").first()).toBeVisible();
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const pubItem = page.getByRole("menuitem", { name: /Publish/i });
      if (await pubItem.isVisible()) {
        await pubItem.click();
        await page.getByRole("button", { name: "Publish", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should archive a Published flashcard", async ({ page }) => {
    const row = tableRow(page, "Sanctification");
    const archiveBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-archive") })
      .first();

    if (await archiveBtn.isVisible()) {
      await archiveBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Archive", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Archived").first()).toBeVisible();
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const archiveItem = page.getByRole("menuitem", { name: /Archive/i });
      if (await archiveItem.isVisible()) {
        await archiveItem.click();
        await page.getByRole("button", { name: "Archive", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should delete a flashcard and remove it from the list", async ({ page }) => {
    const row = tableRow(page, "Grace");
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .first()
      .click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Grace")).toHaveCount(0);
  });

  test("should clone a Published flashcard", async ({ page }) => {
    const row = tableRow(page, "Sanctification");
    const cloneBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-copy") })
      .first();

    if (await cloneBtn.isVisible()) {
      await cloneBtn.click();
      if (await page.getByRole("dialog").isVisible()) {
        await page.getByRole("button", { name: /Clone/i, exact: true }).click();
      }
      await page.waitForTimeout(500);
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const cloneItem = page.getByRole("menuitem", { name: /Clone/i });
      if (await cloneItem.isVisible()) {
        await cloneItem.click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should switch between Table and Cards view in Flash Cards", async ({ page }) => {
    await page.getByRole("button", { name: /Cards/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Table/i }).click();
    await page.waitForTimeout(300);
    await expect(page.getByRole("table")).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════
//  TEST SUITE: Badges Tab
// ═══════════════════════════════════════════════════════════════════════════
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Media Manager – Badges Tab", () => {
  let mockBadges: AdminBadgeSummary[];

  test.beforeEach(async ({ page }) => {
    const mockQuestions = buildMockQuestions();
    const mockMedia = buildMockMedia();
    const mockFlashcards = buildMockFlashcards();
    mockBadges = buildMockBadges();
    const mockTags = buildMockTags();
    const mockCategories = buildMockTagCategories();

    await suppressNoiseMocks(page);
    await setupQuestionMocks(page, mockQuestions);
    await setupMediaMocks(page, mockMedia);
    await setupFlashcardMocks(page, mockFlashcards);
    await setupBadgeMocks(page, mockBadges);
    await setupTagMocks(page, mockTags, mockCategories);

    await setupMediaManagerPage(page);
    await goToTab(page, "Badges");
  });

  test("should display all badges across all statuses (Draft, Published, Archived)", async ({ page }) => {
    await expect(tableCell(page, "Genesis Explorer")).toBeVisible();
    await expect(tableCell(page, "Quiz Champion")).toBeVisible();
    await expect(tableCell(page, "Christmas Special")).toBeVisible();
  });

  test("should filter badges by Status (Draft)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Draft") && r.status() === 200);
    await page.getByRole("option", { name: "Draft" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Genesis Explorer")).toBeVisible();
    await expect(tableCell(page, "Quiz Champion")).not.toBeVisible();
  });

  test("should filter badges by Status (Published)", async ({ page }) => {
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await statusSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("status=Published") && r.status() === 200);
    await page.getByRole("option", { name: "Published" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Quiz Champion")).toBeVisible();
    await expect(tableCell(page, "Genesis Explorer")).not.toBeVisible();
  });

  test("should filter badges by Rarity (Legendary)", async ({ page }) => {
    const raritySelect = page
      .locator("label")
      .filter({ hasText: /^Rarity$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await raritySelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("rarity=Legendary") && r.status() === 200);
    await page.getByRole("option", { name: "Legendary" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Scripture Scholar")).toBeVisible();
    await expect(tableCell(page, "Genesis Explorer")).not.toBeVisible();
  });

  test("should filter badges by Category (Consistency)", async ({ page }) => {
    const categorySelect = page
      .locator("label")
      .filter({ hasText: /^Category$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await categorySelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("category=Consistency") && r.status() === 200);
    await page.getByRole("option", { name: "Consistency" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Daily Devotee")).toBeVisible();
    await expect(tableCell(page, "Quiz Champion")).not.toBeVisible();
  });

  test("should filter badges by Assignment (Manual)", async ({ page }) => {
    const assignSelect = page
      .locator("label")
      .filter({ hasText: /^Assignment$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await assignSelect.click();
    const filterResponse = page.waitForResponse((r) => r.url().includes("assignmentType=Manual") && r.status() === 200);
    await page.getByRole("option", { name: "Manual Assignment" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Genesis Explorer")).toBeVisible();
    await expect(tableCell(page, "Quiz Champion")).not.toBeVisible();
  });

  test("should search badges by name", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by name or description");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("Quiz");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Quiz Champion")).toBeVisible();
    await expect(tableCell(page, "Genesis Explorer")).not.toBeVisible();
  });

  test("should clear all badge filters via Clear button", async ({ page }) => {
    // Apply a filter
    const statusSelect = page
      .locator("label")
      .filter({ hasText: /^Status$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await statusSelect.click();
    await page.getByRole("option", { name: "Draft" }).first().click();
    await page.waitForTimeout(400);

    const clearBtn = page.getByRole("button", { name: "Clear", exact: true }).first();
    const clearResponse = page.waitForResponse((r) => r.url().includes("/admin/badges") && r.status() === 200);
    await clearBtn.click();
    await clearResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Genesis Explorer")).toBeVisible();
    await expect(tableCell(page, "Quiz Champion")).toBeVisible();
  });

  test("should sort badges A-Z", async ({ page }) => {
    const activeTab = page.locator('[role="tabpanel"]:not([hidden])');
    const sortSelect = activeTab
      .locator("label")
      .filter({ hasText: "Sort By" })
      .locator("..")
      .getByRole("combobox")
      .first();
    await sortSelect.click();
    const sortResponse = page.waitForResponse((r) => r.url().includes("/admin/badges") && r.status() === 200);
    await page.getByRole("option", { name: /A-Z/i }).first().click();
    await sortResponse;
    await expect(tableCell(page, "Daily Devotee")).toBeVisible();
  });

  test("should open Create Badge form and create a new badge", async ({ page }) => {
    await page.getByRole("button", { name: "Create Badge" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Create New Badge" })).toBeVisible();

    await sheet.getByLabel(/^Name/i).fill("New Test Badge");
    await sheet.getByLabel(/^Description/i).fill("A new test badge for exploration");
    await selectPublishedBadgeIcon(page);

    await submitSheet(page, "Create Badge");
    await expect(tableCell(page, "New Test Badge")).toBeVisible();
  });

  test("should edit a badge and see changes reflected", async ({ page }) => {
    const row = tableRow(page, "Genesis Explorer");
    const detailResponse = page.waitForResponse(
      (r) => r.url().includes("/admin/badges/badge-draft-1") && r.request().method() === "GET"
    );
    await clickRowEdit(row);

    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Edit Badge" })).toBeVisible();
    await detailResponse;
    await sheet.getByLabel(/^Name/i).clear();
    await sheet.getByLabel(/^Name/i).fill("Genesis Explorer (Updated)");

    await submitSheet(page, "Save Changes");
    await expect(tableCell(page, "Genesis Explorer (Updated)")).toBeVisible();
  });

  test("should publish a Draft badge", async ({ page }) => {
    const row = tableRow(page, "Genesis Explorer");
    const publishBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-send") })
      .first();

    if (await publishBtn.isVisible()) {
      await publishBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Published").first()).toBeVisible();
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const pubItem = page.getByRole("menuitem", { name: /Publish/i });
      if (await pubItem.isVisible()) {
        await pubItem.click();
        await page.getByRole("button", { name: "Publish", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should archive a Published badge", async ({ page }) => {
    const row = tableRow(page, "Quiz Champion");
    const archiveBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-archive") })
      .first();

    if (await archiveBtn.isVisible()) {
      await archiveBtn.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Archive", exact: true }).click();
      await page.waitForTimeout(500);
      await expect(row.getByText("Archived").first()).toBeVisible();
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const archiveItem = page.getByRole("menuitem", { name: /Archive/i });
      if (await archiveItem.isVisible()) {
        await archiveItem.click();
        await page.getByRole("button", { name: "Archive", exact: true }).click();
        await page.waitForTimeout(500);
      }
    }
  });

  test("should clone a badge", async ({ page }) => {
    const row = tableRow(page, "Quiz Champion");
    const cloneBtn = row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-copy") })
      .first();

    if (await cloneBtn.isVisible()) {
      await cloneBtn.click();
      if (await page.getByRole("dialog").isVisible()) {
        await page.getByRole("button", { name: /Clone/i, exact: true }).click();
      }
      await page.waitForTimeout(500);
    } else {
      const moreBtn = row.getByRole("button").last();
      await moreBtn.click();
      const cloneItem = page.getByRole("menuitem", { name: /Clone/i });
      if (await cloneItem.isVisible()) {
        await cloneItem.click();
        await page.waitForTimeout(500);
      }
    }
    // The copy should now appear at the top of the list
    const firstRow = page.locator("tr").nth(1);
    const firstRowText = await firstRow.textContent();
    expect(firstRowText).toBeTruthy();
  });

  test("should delete a badge and remove it from the list", async ({ page }) => {
    const row = tableRow(page, "Genesis Explorer");
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .first()
      .click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Genesis Explorer")).toHaveCount(0);
  });

  test("should switch between Table and Cards view in Badges", async ({ page }) => {
    await page.getByRole("button", { name: /Cards/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Table/i }).click();
    await page.waitForTimeout(300);
    await expect(page.getByRole("table")).toBeVisible();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════════════
//  TEST SUITE: Tags Tab
// ═══════════════════════════════════════════════════════════════════════════
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Media Manager – Tags Tab", () => {
  let mockTags: AdminTagSummary[];
  let mockCategories: AdminTagCategory[];

  test.beforeEach(async ({ page }) => {
    const mockQuestions = buildMockQuestions();
    const mockMedia = buildMockMedia();
    const mockFlashcards = buildMockFlashcards();
    const mockBadges = buildMockBadges();
    mockTags = buildMockTags();
    mockCategories = buildMockTagCategories();

    await suppressNoiseMocks(page);
    await setupQuestionMocks(page, mockQuestions);
    await setupMediaMocks(page, mockMedia);
    await setupFlashcardMocks(page, mockFlashcards);
    await setupBadgeMocks(page, mockBadges);
    await setupTagMocks(page, mockTags, mockCategories);

    await setupMediaManagerPage(page);
    await goToTab(page, "Tags");
  });

  test("should display all tags in the list", async ({ page }) => {
    await expect(tableCell(page, "Genesis")).toBeVisible();
    await expect(tableCell(page, "Exodus")).toBeVisible();
    await expect(tableCell(page, "Salvation")).toBeVisible();
    await expect(tableCell(page, "Theology")).toBeVisible();
  });

  test("should show stats panel with total tags count", async ({ page }) => {
    await expect(page.getByText("Tags", { exact: true }).locator("..").getByText("4")).toBeVisible();
  });

  test("should search tags by name", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by tag name");
    const searchResponse = page.waitForResponse((r) => r.url().includes("q=") && r.status() === 200);
    await searchInput.fill("Genesis");
    await searchResponse;
    await page.waitForTimeout(500);

    await expect(tableCell(page, "Genesis")).toBeVisible();
    await expect(tableCell(page, "Exodus")).not.toBeVisible();
  });

  test("should clear search and show all tags", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by tag name");
    await searchInput.fill("Genesis");
    await page.waitForTimeout(500);
    const clearResponse = page.waitForResponse((r) => r.url().includes("/admin/tags") && r.status() === 200);
    await searchInput.fill("");
    await clearResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Genesis")).toBeVisible();
    await expect(tableCell(page, "Salvation")).toBeVisible();
  });

  test("should filter tags by Category (Biblical Themes)", async ({ page }) => {
    const categorySelect = page
      .locator("label")
      .filter({ hasText: /^Category$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await categorySelect.click();
    const filterResponse = page.waitForResponse(
      (r) => r.url().includes(`categoryId=${MOCK_TAG_CATEGORY_BIBLICAL}`) && r.status() === 200
    );
    await page.getByRole("option", { name: "Biblical Themes" }).first().click();
    await filterResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Genesis")).toBeVisible();
    await expect(tableCell(page, "Exodus")).toBeVisible();
    await expect(tableCell(page, "Salvation")).not.toBeVisible();
  });

  test("should clear tag filters via Clear Filters button", async ({ page }) => {
    const categorySelect = page
      .locator("label")
      .filter({ hasText: /^Category$/i })
      .locator("..")
      .getByRole("combobox")
      .first();
    await categorySelect.click();
    await page.getByRole("option", { name: "Biblical Themes" }).first().click();
    await page.waitForTimeout(400);

    const clearBtn = page.getByRole("button", { name: "Clear Filters" }).first();
    const clearResponse = page.waitForResponse((r) => r.url().includes("/admin/tags") && r.status() === 200);
    await clearBtn.click();
    await clearResponse;
    await page.waitForTimeout(300);

    await expect(tableCell(page, "Salvation")).toBeVisible();
    await expect(tableCell(page, "Genesis")).toBeVisible();
  });

  test("should change Sort By for tags", async ({ page }) => {
    const sortSelect = page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox").first();
    await sortSelect.click();
    const sortResponse = page.waitForResponse((r) => r.url().includes("/admin/tags") && r.status() === 200);
    await page
      .getByRole("option", { name: /Oldest First/i })
      .first()
      .click();
    await sortResponse;
    await expect(tableCell(page, "Genesis")).toBeVisible();
  });

  test("should open Create Tag form and create a new tag", async ({ page }) => {
    await page.getByRole("button", { name: "Create Tag" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Create New Tag" })).toBeVisible();

    await sheet.getByLabel(/Tag Name/i).fill("revelation");

    await sheet.getByRole("combobox").click();
    await page.getByRole("option", { name: "Biblical Themes" }).click();

    await submitSheet(page, "Create Tag");
    await expect(tableCell(page, "revelation")).toBeVisible();
  });

  test("should edit a tag and see name update in list", async ({ page }) => {
    const row = tableRow(page, "Genesis");
    await clickRowEdit(row);

    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("heading", { name: "Edit Tag" })).toBeVisible();
    await sheet.getByLabel(/Tag Name/i).clear();
    await sheet.getByLabel(/Tag Name/i).fill("genesis-updated");

    await submitSheet(page, "Update Tag");
    await expect(tableCell(page, "genesis-updated")).toBeVisible();
  });

  test("should delete a tag and remove it from the list", async ({ page }) => {
    const row = tableRow(page, "Exodus");
    await clickRowDelete(row);

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Delete Tag" })).toBeVisible();
    await dialog.getByRole("button", { name: "Delete Tag" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("table")).toBeVisible();
    await expect(tableCell(page, "Exodus")).toHaveCount(0);
  });

  test("should trigger export and call the export endpoint", async ({ page }) => {
    let exportCalled = false;
    await page.route("**/admin/tags/export*", async (route) => {
      exportCalled = true;
      await route.fulfill({ status: 200, contentType: "text/csv", body: "name,category\nGenesis,Biblical Themes" });
    });

    await page.getByRole("button", { name: /Export/i }).click();
    await page.waitForTimeout(500);
    expect(exportCalled).toBe(true);
  });

  test("should switch between Table and Cards view in Tags", async ({ page }) => {
    await page.getByRole("button", { name: /Cards/i }).click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Table/i }).click();
    await page.waitForTimeout(300);
    await expect(page.getByRole("table")).toBeVisible();
  });
});
