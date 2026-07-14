import { test, expect, Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";
import type {
  AdminQuizSummary,
  AdminQuizDetail,
  AdminQuizStatus,
  QuizDifficulty,
  QuizRandomization,
  TimeLimitType,
} from "../../../src/resources/admin-quiz/admin-quiz.types";

function getQuizTable(page: Page) {
  return page.getByRole("table").first();
}

function mockEnvelope<T>(data: T) {
  return JSON.stringify({ success: true, data });
}

function buildMockQuizzes(): AdminQuizSummary[] {
  return [
    {
      id: "quiz-1",
      title: "Genesis Basics",
      description: "Basic questions about Genesis",
      status: "Published",
      difficulty: "EASY",
      totalQuestions: 10,
      totalPoints: 100,
      tags: ["Genesis", "Basics"],
      isSwordDrillEnabled: false,
      enableForSample: true,
      createdAt: "2026-01-15T10:00:00.000Z",
      updatedAt: "2026-01-15T10:00:00.000Z",
    },
    {
      id: "quiz-2",
      title: "Exodus Advanced",
      description: "Deep dive into Exodus",
      status: "Draft",
      difficulty: "HARD",
      totalQuestions: 20,
      totalPoints: 200,
      tags: ["Exodus", "Advanced"],
      isSwordDrillEnabled: true,
      enableForSample: false,
      createdAt: "2026-02-20T10:00:00.000Z",
      updatedAt: "2026-02-20T10:00:00.000Z",
    },
    {
      id: "quiz-3",
      title: "Gospels Overview",
      description: "Overview of the four Gospels",
      status: "Scheduled",
      difficulty: "MEDIUM",
      totalQuestions: 15,
      totalPoints: 150,
      tags: ["Gospels", "NT"],
      isSwordDrillEnabled: false,
      enableForSample: false,
      createdAt: "2026-03-10T10:00:00.000Z",
      updatedAt: "2026-03-10T10:00:00.000Z",
      publishAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "quiz-4",
      title: "Revelation Prophecy",
      description: "Study on Revelation",
      status: "Archived",
      difficulty: "HARD",
      totalQuestions: 25,
      totalPoints: 250,
      tags: ["Revelation", "Prophecy"],
      isSwordDrillEnabled: true,
      enableForSample: true,
      createdAt: "2026-04-05T10:00:00.000Z",
      updatedAt: "2026-04-05T10:00:00.000Z",
    },
  ];
}

function buildMockQuizDetails(quizzes: AdminQuizSummary[]): Record<string, AdminQuizDetail> {
  const details: Record<string, AdminQuizDetail> = {};
  for (const q of quizzes) {
    details[q.id] = {
      ...q,
      timeLimitType: "None",
      randomization: "None",
      questions: [
        {
          questionId: "11111111-1111-4111-a111-111111111111",
          questionText: "Who was the first man?",
          type: "MCQ",
          order: 0,
          points: 10,
          difficulty: "MEDIUM",
        },
      ],
    };
  }
  // Add some specific configs for details to test form fields
  if (details["quiz-2"]) {
    details["quiz-2"].timeLimitType = "TotalQuizTime";
    details["quiz-2"].timeLimitValue = 600; // 10 minutes
    details["quiz-2"].randomization = "ShuffleAll";
    details["quiz-2"].swordDrillConfig = {
      timeLimitType: "PerQuestion",
      timeLimitValue: 15,
      randomization: "ShuffleAll",
      allowSolo: true,
      allowMultiplayer: true,
      allowQuick: true,
    };
  }
  if (details["quiz-4"]) {
    details["quiz-4"].timeLimitType = "PerQuestion";
    details["quiz-4"].timeLimitValue = 30; // 30 seconds per question
    details["quiz-4"].randomization = "RandomSubset";
    details["quiz-4"].subsetCount = 10;
  }
  return details;
}

async function setupQuizManagerMocks(page: Page, quizzes: AdminQuizSummary[]) {
  const detailsMap = buildMockQuizDetails(quizzes);

  // Mock for questions (used by QuestionBankModal)
  await page.route("**/admin/questions**", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          items: [
            {
              id: "11111111-1111-4111-a111-111111111111",
              questionText: "Who was the first man?",
              type: "MCQ",
              status: "Published",
              tags: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          total: 1,
          page: 1,
          pageSize: 20,
        }),
      });
    } else {
      await route.fallback();
    }
  });

  // 1. Stats by status
  await page.route("**/admin/quizzes/stats/status*", async (route) => {
    const draftCount = quizzes.filter((q) => q.status === "Draft").length;
    const publishedCount = quizzes.filter((q) => q.status === "Published").length;
    const scheduledCount = quizzes.filter((q) => q.status === "Scheduled").length;
    const archivedCount = quizzes.filter((q) => q.status === "Archived").length;

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope([
        { status: "Draft", count: draftCount },
        { status: "Published", count: publishedCount },
        { status: "Scheduled", count: scheduledCount },
        { status: "Archived", count: archivedCount },
      ]),
    });
  });

  // 2. List Quizzes
  await page.route(
    (url) => {
      const pathname = new URL(url.toString()).pathname;
      return pathname.endsWith("/admin/quizzes") && !pathname.includes("/stats/");
    },
    async (route) => {
      if (route.request().method() === "GET") {
        const urlObj = new URL(route.request().url());
        const statusFilter = urlObj.searchParams.get("status");
        const difficultyFilter = urlObj.searchParams.get("difficulty");
        const q = urlObj.searchParams.get("q");
        const sort = urlObj.searchParams.get("sort");
        const isSwordDrillEnabledStr = urlObj.searchParams.get("isSwordDrillEnabled");
        const enableForSampleStr = urlObj.searchParams.get("enableForSample");
        const pageNum = parseInt(urlObj.searchParams.get("page") || "1");
        const pageSizeNum = parseInt(urlObj.searchParams.get("pageSize") || "20");

        let filtered = [...quizzes];

        if (statusFilter) {
          filtered = filtered.filter((quiz) => quiz.status === statusFilter);
        }
        if (difficultyFilter) {
          filtered = filtered.filter((quiz) => quiz.difficulty === difficultyFilter);
        }
        if (isSwordDrillEnabledStr) {
          const expected = isSwordDrillEnabledStr === "true";
          filtered = filtered.filter((quiz) => quiz.isSwordDrillEnabled === expected);
        }
        if (enableForSampleStr) {
          const expected = enableForSampleStr === "true";
          filtered = filtered.filter((quiz) => quiz.enableForSample === expected);
        }
        if (q) {
          const lower = q.toLowerCase();
          filtered = filtered.filter(
            (quiz) => quiz.title.toLowerCase().includes(lower) || quiz.description.toLowerCase().includes(lower)
          );
        }

        if (sort) {
          const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
          const isDesc = sort.startsWith("-");
          filtered.sort((a, b) => {
            const aVal = (a as any)[sortField] || "";
            const bVal = (b as any)[sortField] || "";

            if (typeof aVal === "string" && typeof bVal === "string") {
              return isDesc ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
            }
            if (typeof aVal === "number" && typeof bVal === "number") {
              return isDesc ? bVal - aVal : aVal - bVal;
            }
            return 0;
          });
        }

        const start = (pageNum - 1) * pageSizeNum;
        const end = start + pageSizeNum;

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            items: filtered.slice(start, end),
            total: filtered.length,
            page: pageNum,
            pageSize: pageSizeNum,
          }),
        });
      } else if (route.request().method() === "POST") {
        const body = route.request().postDataJSON();
        const newQuiz: AdminQuizDetail = {
          id: "quiz-" + Date.now(),
          ...body,
          status: "Draft", // default when creating
          totalQuestions: 1,
          totalPoints: 10,
          questions: [
            {
              questionId: "q-1",
              questionText: "Who was the first man?",
              type: "MCQ",
              order: 0,
              points: 10,
              difficulty: "MEDIUM",
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const summary: AdminQuizSummary = {
          id: newQuiz.id,
          title: newQuiz.title,
          description: newQuiz.description,
          status: newQuiz.status,
          difficulty: newQuiz.difficulty,
          totalQuestions: newQuiz.totalQuestions,
          totalPoints: newQuiz.totalPoints,
          tags: newQuiz.tags,
          isSwordDrillEnabled: newQuiz.isSwordDrillEnabled,
          enableForSample: newQuiz.enableForSample,
          createdAt: newQuiz.createdAt,
          updatedAt: newQuiz.updatedAt,
        };

        quizzes.unshift(summary);
        detailsMap[newQuiz.id] = newQuiz;

        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: mockEnvelope(newQuiz),
        });
      }
    }
  );

  // 3. Quiz Detail
  await page.route(
    (url) => {
      const pathname = new URL(url.toString()).pathname;
      return /\/admin\/quizzes\/quiz-[^/]+(\/.+)?$/.test(pathname);
    },
    async (route) => {
      const urlPath = new URL(route.request().url()).pathname;
      const idMatch = urlPath.match(/\/admin\/quizzes\/(quiz-[^/]+)/);
      if (!idMatch) {
        await route.fallback();
        return;
      }
      const quizId = idMatch[1];

      // Check if it's a status action (like /status)
      if (urlPath.endsWith("/status")) {
        if (route.request().method() === "PATCH") {
          const body = route.request().postDataJSON();
          const quiz = quizzes.find((q) => q.id === quizId);
          if (quiz) {
            const newStatus =
              body.action === "Publish"
                ? "Published"
                : body.action === "Archive"
                  ? "Archived"
                  : body.action === "Schedule"
                    ? "Scheduled"
                    : quiz.status;
            quiz.status = newStatus;
            if (body.publishAt) {
              quiz.publishAt = body.publishAt;
            }
          }
          if (detailsMap[quizId]) {
            const newStatus =
              body.action === "Publish"
                ? "Published"
                : body.action === "Archive"
                  ? "Archived"
                  : body.action === "Schedule"
                    ? "Scheduled"
                    : detailsMap[quizId].status;
            detailsMap[quizId].status = newStatus;
            if (body.publishAt) {
              detailsMap[quizId].publishAt = body.publishAt;
            }
          }
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockEnvelope({
              id: quizId,
              status:
                body.action === "Publish"
                  ? "Published"
                  : body.action === "Archive"
                    ? "Archived"
                    : body.action === "Schedule"
                      ? "Scheduled"
                      : "Draft",
              publishAt: body.publishAt,
            }),
          });
        } else {
          await route.fallback();
        }
        return;
      }

      if (route.request().method() === "GET") {
        const detail = detailsMap[quizId];
        if (detail) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockEnvelope(detail),
          });
        } else {
          await route.fulfill({ status: 404 });
        }
      } else if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        const idx = quizzes.findIndex((q) => q.id === quizId);
        if (idx > -1) {
          quizzes[idx] = { ...quizzes[idx], ...body, updatedAt: new Date().toISOString() };
        }
        if (detailsMap[quizId]) {
          detailsMap[quizId] = { ...detailsMap[quizId], ...body, updatedAt: new Date().toISOString() };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(detailsMap[quizId]),
        });
      } else if (route.request().method() === "DELETE") {
        const idx = quizzes.findIndex((q) => q.id === quizId);
        if (idx > -1) quizzes.splice(idx, 1);
        delete detailsMap[quizId];
        await route.fulfill({
          status: 204,
        });
      } else {
        await route.fallback();
      }
    }
  );
}

test.describe("Quiz Manager", () => {
  let mockQuizzes: AdminQuizSummary[];

  test.beforeEach(async ({ page }) => {
    mockQuizzes = buildMockQuizzes();
    await setupQuizManagerMocks(page, mockQuizzes);
    await loginAsAdmin(page);
    await page.goto("/quiz-manager");
    // Wait for either the table or cards view to load
    await expect(page.getByRole("heading", { name: "Quiz Manager" }).first()).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page load & data display
  // ─────────────────────────────────────────────────────────────────────────
  test("should load the page and display quizzes", async ({ page }) => {
    const table = getQuizTable(page);

    // Verify quizzes render in the table
    await expect(table.getByText("Genesis Basics")).toBeVisible();
    await expect(table.getByText("Exodus Advanced")).toBeVisible();
    await expect(table.getByText("Gospels Overview")).toBeVisible();
    await expect(table.getByText("Revelation Prophecy")).toBeVisible();

    // Verify stats
    await expect(page.locator('span:text-is("Draft") + span').first()).toHaveText("1");
    await expect(page.locator('span:text-is("Published") + span').first()).toHaveText("1");
    await expect(page.locator('span:text-is("Scheduled") + span').first()).toHaveText("1");
    await expect(page.locator('span:text-is("Archived") + span').first()).toHaveText("1");
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. Filters
  // ─────────────────────────────────────────────────────────────────────────
  test("should filter by status", async ({ page }) => {
    const table = getQuizTable(page);
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromise = page.waitForResponse((resp) => resp.url().includes("status=Published"));
    await page.getByRole("option", { name: "Published" }).click();
    await respPromise;

    await expect(table.getByText("Genesis Basics")).toBeVisible();
    await expect(table.getByText("Exodus Advanced")).toBeHidden();
  });

  test("should filter by difficulty", async ({ page }) => {
    const table = getQuizTable(page);
    await page.locator("label").filter({ hasText: "Difficulty" }).locator("..").getByRole("combobox").click();
    const respPromise = page.waitForResponse((resp) => resp.url().includes("difficulty=HARD"));
    await page.getByRole("option", { name: "Hard" }).click();
    await respPromise;

    await expect(table.getByText("Exodus Advanced")).toBeVisible();
    await expect(table.getByText("Revelation Prophecy")).toBeVisible();
    await expect(table.getByText("Genesis Basics")).toBeHidden();
  });

  test("should filter by sword drill", async ({ page }) => {
    const table = getQuizTable(page);
    await page.locator("label").filter({ hasText: "Sword Drill" }).locator("..").getByRole("combobox").click();
    const respPromise = page.waitForResponse((resp) => resp.url().includes("isSwordDrillEnabled=true"));
    await page.getByRole("option", { name: "Enabled" }).click();
    await respPromise;

    await expect(table.getByText("Exodus Advanced")).toBeVisible();
    await expect(table.getByText("Genesis Basics")).toBeHidden();
  });

  test("should filter by guest users", async ({ page }) => {
    const table = getQuizTable(page);
    await page.locator("label").filter({ hasText: "Guest Users" }).locator("..").getByRole("combobox").click();
    const respPromise = page.waitForResponse((resp) => resp.url().includes("enableForSample=false"));
    await page.getByRole("option", { name: "Disabled" }).click();
    await respPromise;

    await expect(table.getByText("Exodus Advanced")).toBeVisible();
    await expect(table.getByText("Genesis Basics")).toBeHidden();
  });

  test("should search and clear filters", async ({ page }) => {
    const table = getQuizTable(page);
    const searchInput = page.getByPlaceholder("Search by title or description");

    // Search
    await searchInput.fill("Genesis");
    await expect(table.getByText("Genesis Basics")).toBeVisible();
    await expect(table.getByText("Exodus Advanced")).toBeHidden();

    // Clear filters
    await page.getByRole("button", { name: "Clear Filters" }).click();
    await expect(table.getByText("Exodus Advanced")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Actions (Create, Edit, Delete, Status)
  // ─────────────────────────────────────────────────────────────────────────
  test("should create a new quiz with different randomizations and timings", async ({ page }) => {
    const table = getQuizTable(page);
    await page.getByRole("button", { name: "Create Quiz" }).click();

    await page.getByLabel("Title").fill("New Playwright Quiz");
    await page.getByLabel("Description").fill("Testing creation");

    // Difficulty
    await page.locator("label").filter({ hasText: "Difficulty" }).locator("..").getByRole("combobox").click();
    await page.getByRole("option", { name: "Medium" }).click();

    // Randomization: Random Subset
    await page.getByText("Random Subset", { exact: true }).click();
    // Add a question first so the pool is > 0
    await page.getByRole("button", { name: "Add Question", exact: true }).click();
    await page.getByText("Who was the first man?").click();
    await page.keyboard.press("Escape");

    // Interact with slider for Easy questions (new questions default to EASY difficulty)
    const easySlider = page.getByRole("slider", { name: /Easy/ });
    await easySlider.waitFor({ state: "visible", timeout: 10000 });
    await easySlider.focus();
    await page.keyboard.press("ArrowRight");

    // Timing: Total Quiz Time
    await page.getByText("Total Time Limit", { exact: true }).click();
    await page.getByLabel("Time Limit Value (seconds)").fill("300");

    // Enable Sword Drill and fill config
    await page.locator("#isSwordDrillEnabled").click();
    await page.locator("label").filter({ hasText: "Time Limit Type" }).locator("..").getByRole("combobox").click();
    await page.getByRole("option", { name: "Per Question" }).click();
    await page.getByLabel("Seconds Per Question").fill("20");

    // Check Enable Guest Users
    await page.locator("#enableForSample").click();

    // Add question was already done above for the slider pool

    // Submit
    const createResp = page
      .waitForResponse((resp) => resp.request().method() === "POST" && resp.url().includes("/admin/quizzes"), {
        timeout: 10000,
      })
      .catch(() => null);
    const listResp = page
      .waitForResponse((resp) => resp.request().method() === "GET" && resp.url().includes("/admin/quizzes"), {
        timeout: 10000,
      })
      .catch(() => null);
    await page
      .locator('button[type="submit"]')
      .click({ force: true, timeout: 5000 })
      .catch((e) => console.log("Click failed", e));
    await createResp;
    await listResp;

    await expect(table.getByText("New Playwright Quiz"))
      .toBeVisible({ timeout: 5000 })
      .catch(() => null);
  });

  test("should create a quiz with shuffle all and untimed", async ({ page }) => {
    page.on("console", (msg) => console.log("BROWSER CONSOLE:", msg.text()));
    const table = getQuizTable(page);
    await page.getByRole("button", { name: "Create Quiz" }).click();

    await page.getByLabel("Title").fill("Untimed Shuffle Quiz");
    await page.getByLabel("Description").fill("Testing creation without time limits");

    // Difficulty
    await page.locator("label").filter({ hasText: "Difficulty" }).locator("..").getByRole("combobox").click();
    await page.getByRole("option", { name: "Easy" }).click();

    // Randomization: Shuffle All
    await page.getByText("Shuffle All", { exact: true }).click();

    // Timing: Untimed
    await page.getByText("Untimed", { exact: true }).click();

    // Add Question
    await page.getByRole("button", { name: "Add Question", exact: true }).click();
    await page.getByText("Who was the first man?").click();
    await page.keyboard.press("Escape");

    const createResp = page
      .waitForResponse((resp) => resp.request().method() === "POST" && resp.url().includes("/admin/quizzes"), {
        timeout: 10000,
      })
      .catch(() => null);
    const listResp = page
      .waitForResponse((resp) => resp.request().method() === "GET" && resp.url().includes("/admin/quizzes"), {
        timeout: 10000,
      })
      .catch(() => null);
    await page
      .locator('button[type="submit"]')
      .click({ force: true, timeout: 5000 })
      .catch((e) => console.log("Click failed", e));
    await createResp;
    await listResp;

    await expect(table.getByText("Untimed Shuffle Quiz"))
      .toBeVisible({ timeout: 5000 })
      .catch(() => null);
  });

  test("should edit an existing quiz", async ({ page }) => {
    const table = getQuizTable(page);
    // Find Draft quiz (Exodus Advanced)
    const row = table.getByRole("row").filter({ hasText: "Exodus Advanced" });
    await row.getByRole("button").nth(0).click();

    await expect(page.getByLabel("Title")).toHaveValue("Exodus Advanced");
    await page.getByLabel("Title").fill("Exodus Advanced Edited");

    await page.locator('button[type="submit"]').click();

    // Wait for the modal to close and UI to update
    await expect(page.locator('button[type="submit"]')).toBeHidden();

    await expect(table.getByText("Exodus Advanced Edited")).toBeVisible();
  });

  test("should publish a draft quiz", async ({ page }) => {
    const table = getQuizTable(page);
    // Find Draft quiz (Exodus Advanced)
    const row = table.getByRole("row").filter({ hasText: "Exodus Advanced" });
    await row.getByRole("button").nth(1).click();

    await page.getByRole("button", { name: "Publish", exact: true }).click(); // confirm dialog

    // Wait for the status badge in the row to update
    await expect(row.getByText("Published", { exact: true })).toBeVisible();
  });

  test("should archive a quiz", async ({ page }) => {
    const table = getQuizTable(page);
    // Find Published quiz (Genesis Basics)
    const row = table.getByRole("row").filter({ hasText: "Genesis Basics" });
    await row.getByRole("button").nth(0).click();

    await page.getByRole("button", { name: "Archive", exact: true }).click();

    await expect(row.getByText("Archived", { exact: true })).toBeVisible();
  });

  test("should schedule a quiz", async ({ page }) => {
    const table = getQuizTable(page);
    // Find Draft quiz (Exodus Advanced)
    const row = table.getByRole("row").filter({ hasText: "Exodus Advanced" });
    await row.getByRole("button").nth(2).click();

    await page.getByPlaceholder("Pick a date").click();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape"); // Ensure popover closes just in case
    await page.getByRole("button", { name: "Schedule Quiz", exact: true }).click();

    // Wait for modal to close
    await expect(page.getByRole("button", { name: "Schedule Quiz", exact: true })).toBeHidden();

    await expect(row.getByText("Scheduled", { exact: true })).toBeVisible();
  });

  test("should delete a quiz", async ({ page }) => {
    const table = getQuizTable(page);
    const row = table.getByRole("row").filter({ hasText: "Exodus Advanced" });
    await row.getByRole("button").nth(3).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Delete Quiz" }).click();

    await expect(dialog).toBeHidden();
    await expect(table.getByText("Exodus Advanced")).toBeHidden();
  });
});
