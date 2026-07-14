import { test, expect, Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";
import type {
  AdminQuestDetail,
  StageDetail,
  AdminQuestSummary,
  StageSummary,
} from "../../../src/resources/admin-quest/admin-quest.types";

// ─────────────────────────────────────────────────────────────────────────────
//  Mock Data
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_QUEST: AdminQuestDetail = {
  id: "q-1",
  title: "The Genesis Journey",
  description: "Learn about the beginnings.",
  status: "Draft",
  tags: ["Genesis", "Old Testament"],
  theme: "forest",
  welcome: {
    title: "Welcome to Genesis",
    description: "Start your journey.",
    startQuestButtonText: "Begin Quest",
  },
  introduction: {
    title: "Intro",
    dialogue: "In the beginning...",
    startStageButtonText: "Start Stage 1",
  },
  completion: {
    mascotMessage: "Great job!",
    totalPoints: 100,
  },
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

const MOCK_QUESTS = {
  items: [
    { ...MOCK_QUEST, totalStages: 1 } as AdminQuestSummary,
    {
      id: "q-2",
      title: "Exodus Escape",
      description: "Follow Moses.",
      status: "Published",
      tags: ["Exodus"],
      totalStages: 5,
      createdAt: "2024-01-02T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    } as AdminQuestSummary,
  ],
  total: 2,
  page: 1,
  pageSize: 20,
};

const MOCK_STATS = [
  { status: "Draft", count: 1 },
  { status: "Published", count: 1 },
  { status: "Archived", count: 0 },
  { status: "Scheduled", count: 0 },
];

const MOCK_STAGE: StageDetail = {
  id: "stg-1",
  questId: "q-1",
  order: 1,
  title: "Creation",
  description: "Day 1 to 7",
  tags: ["Creation"],
  verse: {
    verseText: "In the beginning God created the heavens and the earth.",
    verseReference: "Genesis 1:1",
    commentary: "The foundation of everything.",
    startButtonText: "Start",
  },
  content: {},
  successCompletion: {
    passingPoints: 10,
    mascotMessage: "Well done!",
    reflectionPrompt: "What did you learn?",
    nextButtonText: "Next Stage",
  },
  failureCompletion: {
    failureMessage: "Try again.",
    mascotEncouragement: "You can do it!",
    retryButtonText: "Retry",
  },
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

const MOCK_STAGES = {
  items: [{ ...MOCK_STAGE } as StageSummary],
  total: 1,
  page: 1,
  pageSize: 20,
};

function mockEnvelope(data: any) {
  return JSON.stringify({ success: true, data });
}

async function setupMocks(page: Page) {
  let mockQuests = [...MOCK_QUESTS.items];
  let mockStages = [...MOCK_STAGES.items];

  // Bible Search Mock
  await page.route("**/admin/search/bible*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope([
          {
            chunkId: "mock-chunk",
            reference: "Mock 1:1",
            content: "Mocked verse content",
            bookId: "mock",
            chapterNumber: "1",
            verseCount: 1,
            scores: {},
          },
        ]),
      });
    } else {
      await route.fallback();
    }
  });

  // Stats
  await page.route("**/admin/quests/stats/status", async (route) => {
    const stats = [
      { status: "Draft", count: mockQuests.filter((q) => q.status === "Draft").length },
      { status: "Published", count: mockQuests.filter((q) => q.status === "Published").length },
      { status: "Archived", count: mockQuests.filter((q) => q.status === "Archived").length },
      { status: "Scheduled", count: mockQuests.filter((q) => q.status === "Scheduled").length },
    ];
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(stats) });
  });

  // Stages List
  await page.route("**/admin/quests/*/stages*", async (route) => {
    const url = route.request().url();
    const match = url.match(/\/admin\/quests\/([^/]+)\/stages/);
    const questId = match ? match[1] : null;

    if (route.request().method() === "GET") {
      const filteredStages = mockStages.filter((s) => (s as any).questId === questId);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: filteredStages, total: filteredStages.length, page: 1, pageSize: 20 }),
      });
    } else if (route.request().method() === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const newStage = { ...MOCK_STAGE, ...body, id: `stg-${Date.now()}`, questId };
      mockStages.push(newStage);

      const qIndex = mockQuests.findIndex((q) => q.id === questId);
      if (qIndex !== -1)
        mockQuests[qIndex] = { ...mockQuests[qIndex], totalStages: mockQuests[qIndex].totalStages + 1 };

      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(newStage) });
    } else {
      await route.fallback();
    }
  });

  // Single Stage
  await page.route("**/admin/quests/*/stages/*", async (route) => {
    const url = route.request().url();
    const match = url.match(/\/admin\/quests\/([^/]+)\/stages\/([^/?]+)/);
    const questId = match ? match[1] : null;
    const stageId = match ? match[2] : null;

    if (route.request().method() === "GET") {
      const stage = mockStages.find((s) => s.id === stageId);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(stage || MOCK_STAGE) });
    } else if (route.request().method() === "PUT") {
      const body = JSON.parse(route.request().postData() || "{}");
      const index = mockStages.findIndex((s) => s.id === stageId);
      if (index !== -1) mockStages[index] = { ...mockStages[index], ...body };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockStages[index] || MOCK_STAGE),
      });
    } else if (route.request().method() === "DELETE") {
      mockStages = mockStages.filter((s) => s.id !== stageId);

      const qIndex = mockQuests.findIndex((q) => q.id === questId);
      if (qIndex !== -1)
        mockQuests[qIndex] = { ...mockQuests[qIndex], totalStages: Math.max(0, mockQuests[qIndex].totalStages - 1) };

      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // Status Action (Publish, Archive, Schedule)
  await page.route("**/admin/quests/*/status", async (route) => {
    if (route.request().method() === "PATCH") {
      const url = route.request().url();
      const match = url.match(/\/admin\/quests\/([^/]+)\/status/);
      const questId = match ? match[1] : null;
      const body = JSON.parse(route.request().postData() || "{}");
      const newStatus = body.action === "Publish" ? "Published" : body.action === "Archive" ? "Archived" : "Scheduled";

      const index = mockQuests.findIndex((q) => q.id === questId);
      if (index !== -1) mockQuests[index] = { ...mockQuests[index], status: newStatus };

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ id: questId, status: newStatus }),
      });
    } else {
      await route.fallback();
    }
  });

  // Single Quest
  await page.route("**/admin/quests/*", async (route) => {
    const url = route.request().url();
    if (url.includes("stats") || url.includes("stages") || url.includes("status")) {
      return route.fallback();
    }
    const match = url.match(/\/admin\/quests\/([^/?]+)/);
    const questId = match ? match[1] : null;

    if (route.request().method() === "GET") {
      const quest = mockQuests.find((q) => q.id === questId);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...MOCK_QUEST, ...quest }),
      });
    } else if (route.request().method() === "PUT") {
      const body = JSON.parse(route.request().postData() || "{}");
      const index = mockQuests.findIndex((q) => q.id === questId);
      if (index !== -1) mockQuests[index] = { ...mockQuests[index], ...body };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockQuests[index] || MOCK_QUEST),
      });
    } else if (route.request().method() === "DELETE") {
      mockQuests = mockQuests.filter((q) => q.id !== questId);
      await route.fulfill({ status: 204 });
    } else {
      await route.fallback();
    }
  });

  // List & Create Quests
  await page.route("**/admin/quests*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("stats") || url.pathname.includes("stages") || url.pathname.includes("status")) {
      return route.fallback();
    }

    if (route.request().method() === "GET") {
      let filtered = [...mockQuests];

      const search = url.searchParams.get("q");
      if (search) {
        filtered = filtered.filter((q) => q.title.toLowerCase().includes(search.toLowerCase()));
      }

      const status = url.searchParams.get("status");
      if (status) {
        filtered = filtered.filter((q) => q.status === status);
      }

      const sort = url.searchParams.get("sort");
      const sortDir = url.searchParams.get("sortDir");
      if (sort) {
        filtered.sort((a, b) => {
          const valA = (a as any)[sort] || "";
          const valB = (b as any)[sort] || "";
          const res = valA > valB ? 1 : valA < valB ? -1 : 0;
          return sortDir === "desc" ? -res : res;
        });
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: filtered, total: filtered.length, page: 1, pageSize: 20 }),
      });
    } else if (route.request().method() === "POST") {
      const body = JSON.parse(route.request().postData() || "{}");
      const newQuest = { ...MOCK_QUEST, ...body, id: `q-${Date.now()}`, totalStages: 0, status: "Draft" };
      mockQuests.unshift(newQuest);
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(newQuest) });
    } else {
      await route.fallback();
    }
  });

  // Mock quizzes for content tab
  await page.route("**/admin/quizzes*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          items: [{ id: "quiz-1", title: "Sample Quiz", status: "Published" }],
          total: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        }),
      });
    } else {
      await route.fallback();
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  Test Suite
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Quest Manager", () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page);
    await loginAsAdmin(page);
    await page.goto("/quest-manager");
    await expect(page.getByRole("heading", { name: "Quest Manager", exact: true })).toBeVisible();
  });

  test("should render the page headings and list", async ({ page }) => {
    // Stats
    await expect(page.getByText("Total Quests")).toBeVisible();
    await expect(page.getByText("Published").first()).toBeVisible();

    // List
    await expect(page.getByText("The Genesis Journey").first()).toBeVisible();
    await expect(page.getByText("Exodus Escape").first()).toBeVisible();
  });

  test("should open the create quest form and successfully create", async ({ page }) => {
    await page.getByRole("button", { name: "Create Quest" }).click();
    await expect(page.getByRole("heading", { name: "Create New Quest" })).toBeVisible();

    // Fill Title Tab
    await page.getByLabel("Quest Title").fill("New Created Quest");
    await page.getByLabel("Description").fill("A new quest description.");
    await page.getByRole("button", { name: "Next" }).click();

    // Fill Welcome Tab
    await page.getByLabel("Welcome Title").fill("Welcome");
    await page.getByLabel("Welcome Description").fill("Welcome desc");
    await page.getByLabel("Start Button Text").fill("Start");
    await page.getByRole("button", { name: "Next" }).click();

    // Fill Introduction Tab
    await page.getByLabel("Introduction Title").fill("Intro");
    await page.getByLabel("Dialogue").fill("Hello!");
    await page.getByLabel("Start Stage Button Text").fill("Start Stage");
    await page.getByRole("button", { name: "Next" }).click();

    // Fill Completion Tab
    await page.getByLabel("Mascot Message").fill("Good job");

    // Submit
    await page.getByRole("button", { name: "Create Quest" }).click();
    await expect(page.getByText("Quest created successfully")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Create New Quest" })).not.toBeVisible();

    // Assert it appears in the table
    const tableRow = page.getByRole("row", { name: /New Created Quest/i }).first();
    await expect(tableRow).toBeVisible();
  });

  test("should open edit quest form and successfully edit", async ({ page }) => {
    const row = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-pencil") })
      .first()
      .click();

    await expect(page.getByRole("heading", { name: "Edit Quest" })).toBeVisible();
    await expect(page.getByLabel("Quest Title")).toHaveValue("The Genesis Journey");

    await page.getByLabel("Quest Title").fill("The Genesis Journey Updated");
    // Click through steps
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByRole("button", { name: "Update Quest" }).click();

    await expect(page.getByText("Quest updated successfully")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Edit Quest" })).not.toBeVisible();

    // Assert table is updated with new name
    const updatedRow = page.getByRole("row", { name: /The Genesis Journey Updated/i }).first();
    await expect(updatedRow).toBeVisible();
  });

  test("should publish a quest", async ({ page }) => {
    const row = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-send") })
      .first()
      .click();

    await expect(page.getByRole("heading", { name: "Publish Quest" })).toBeVisible();
    await page.getByRole("button", { name: "Publish", exact: true }).click();

    await expect(page.getByText("Quest status updated successfully")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Publish Quest" })).not.toBeVisible();

    // Assert table row status is updated
    const updatedRow = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await expect(updatedRow.getByText("Published").first()).toBeVisible();
  });

  test("should delete a quest", async ({ page }) => {
    const row = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .first()
      .click();

    await expect(page.getByRole("heading", { name: "Delete Quest" })).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();

    await expect(page.getByText("Quest deleted successfully")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Delete Quest" })).not.toBeVisible();

    // Assert delete modal closes and quest is no longer in table
    const tableRow = page.getByRole("row", { name: /The Genesis Journey/i });
    await expect(tableRow).toHaveCount(0);
  });

  test("should manage quest stages and create a stage", async ({ page }) => {
    const row = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await row.getByRole("button", { name: "Manage Stages" }).first().click();

    await expect(page.getByRole("heading", { name: "Quest Stages" })).toBeVisible();
    await expect(page.getByText("Creation")).toBeVisible();

    await page.getByRole("button", { name: "Add Stage" }).click();
    await expect(page.getByRole("heading", { name: "Create New Stage" })).toBeVisible();

    // Title Tab
    await page.getByLabel("Stage Title").fill("New Stage");
    await page.getByLabel("Description").fill("Desc");
    // No Order field based on schema
    await page.getByRole("button", { name: "Next" }).click();

    // Verse Tab
    await page.getByLabel("Verse Reference").fill("Ref");
    await page.getByLabel("Verse Text").fill("Verse");
    await page.getByLabel("Commentary").fill("Com");
    await page.getByLabel("Start Button Text").fill("Start");
    await page.getByRole("button", { name: "Next" }).click();

    // Content Tab
    await page.getByRole("button", { name: "Add Quiz" }).click();
    await page.getByText("Sample Quiz").click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Next" }).click();

    // Success Tab
    await page.getByLabel("Mascot Message").fill("Yay");
    await page.getByLabel("Reflection Prompt").fill("Think");
    await page.getByLabel("Next Button Text").fill("Next");
    await page.getByRole("button", { name: "Next" }).click();

    // Failure Tab
    await page.getByLabel("Failure Message").fill("Fail");
    await page.getByLabel("Mascot Encouragement").fill("Encourage");
    await page.getByLabel("Retry Button Text").fill("Retry");

    await page.getByRole("button", { name: "Create Stage" }).click();
    await expect(page.getByText("Stage created successfully")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Create New Stage" })).not.toBeVisible();

    // Assert new stage is visible in the list
    await expect(page.getByText("New Stage").first()).toBeVisible();

    // Assert main table updates stages count
    // The Genesis Journey starts with 1 stage, adding one makes it 2.
    // Close the drawer
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("heading", { name: "Quest Stages" })).not.toBeVisible();

    const updatedRow = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await expect(updatedRow.getByText("2", { exact: true })).toBeVisible();
  });

  test("should manage quest stages and delete a stage", async ({ page }) => {
    const row = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await row.getByRole("button", { name: "Manage Stages" }).first().click();

    await expect(page.getByRole("heading", { name: "Quest Stages" })).toBeVisible();

    // In stage list, find delete button. The stage title is "Creation"
    const stageRow = page.locator("div").filter({ hasText: "Creation" }).first();
    await stageRow
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .first()
      .click();

    // Deleting a stage happens immediately without a confirmation modal
    await expect(page.getByText("Stage deleted successfully")).toBeVisible();

    // Assert stage is removed from list
    await expect(page.getByText("Creation").first()).not.toBeVisible();

    // Assert main table updates stages count
    // The Genesis Journey starts with 1 stages, deleting one makes it 0.
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("heading", { name: "Quest Stages" })).not.toBeVisible();

    const updatedRow = page.getByRole("row", { name: /The Genesis Journey/i }).first();
    await expect(updatedRow.getByText("0", { exact: true })).toBeVisible();
  });

  test("should search, sort by and filter by status", async ({ page }) => {
    // Check initial state
    await expect(page.getByText("The Genesis Journey").first()).toBeVisible();
    await expect(page.getByText("Exodus Escape").first()).toBeVisible();

    // Search
    const searchPromise = page.waitForResponse(
      (response) => response.url().includes("q=") && response.status() === 200
    );
    await page.getByPlaceholder("Search by title or description").fill("Exodus");
    await searchPromise;
    await page.waitForTimeout(500); // Wait for debounce
    await expect(page.getByText("Exodus Escape").first()).toBeVisible();
    await expect(page.getByText("The Genesis Journey").first()).not.toBeVisible();

    // Clear search
    const clearPromise = page.waitForResponse(
      (response) => response.url().includes("/admin/quests") && response.status() === 200
    );
    await page.getByPlaceholder("Search by title or description").fill("");
    await clearPromise;
    await page.waitForTimeout(500);
    await expect(page.getByText("The Genesis Journey").first()).toBeVisible();

    // Filter by Status (Published)
    // The select box placeholder is "All Statuses"
    await page.getByRole("combobox").filter({ hasText: "All Statuses" }).click();
    const filterPromise = page.waitForResponse(
      (response) => response.url().includes("status=Published") && response.status() === 200
    );
    await page.getByRole("option", { name: "Published" }).click();
    await filterPromise;
    await page.waitForTimeout(500);

    await expect(page.getByText("Exodus Escape").first()).toBeVisible();
    await expect(page.getByText("The Genesis Journey").first()).not.toBeVisible();
  });
});
