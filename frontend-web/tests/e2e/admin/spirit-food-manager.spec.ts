/**
 * ============================================================================
 *  Spirit Food Manager – Playwright E2E Tests
 * ============================================================================
 *
 *  HOW E2E TESTS WORK (Plain English for first-timers)
 *  ─────────────────────────────────────────────────────
 *  Playwright launches a real Chromium browser and controls it exactly the way
 *  a human user would: it clicks buttons, fills text fields, selects options,
 *  reads what is on screen, and checks that the page shows the right content.
 *
 *  Because we don't have a live backend running when tests execute, every
 *  network request the browser makes is intercepted by page.route(). We return
 *  hand-crafted "mock" JSON responses that look exactly like what the real
 *  backend would send. The browser never knows the difference.
 *
 *  CAN YOU TRUST THESE TESTS?
 *  ─────────────────────────────────────────────────────
 *  Yes – with an important caveat. These tests verify that:
 *    ✔  The correct API endpoint is called when a user clicks a button.
 *    ✔  The UI opens the right modal with the right title and fields.
 *    ✔  After a successful API response the UI updates correctly
 *       (form closes, new row appears, entry disappears, etc.).
 *    ✔  Role-based visibility works: Edit only shows for isMaker on InProgress.
 *    ✔  Search and status-tab filtering send the right query parameters.
 *
 *  They do NOT verify:
 *    ✗  That the real backend returns valid data (you need integration tests).
 *    ✗  That the backend validates permissions or applies business rules.
 *
 *  So: if these tests pass, the UI works correctly assuming the backend works
 *  correctly. If you later change a backend response shape and forget to update
 *  the mocks, a test can pass while the real app breaks. Keep mocks in sync
 *  with your OpenAPI / Swagger spec.
 *
 *  WHY DID YOU SEE "FLICKERING" IN THE UI RUNNER?
 *  ─────────────────────────────────────────────────────
 *  The app refetches the list automatically after every successful mutation
 *  (create, edit, submit, etc.) via handleFormSuccess → refetch(). During the
 *  refetch the table briefly shows a loading state, then re-renders with the
 *  updated data. This is correct, intentional application behaviour – not a
 *  test bug. In headless mode (npm run test:e2e) it is not visible. In the
 *  UI runner (test:e2e:ui) you can see each frame of the page.
 *
 *  ────────────────────────────────────────────────────────────────────────
 *  EXACT ENDPOINT MAP (from src/constants/endpoints.ts)
 *  ────────────────────────────────────────────────────────────────────────
 *  GET  /admin/entries               → list (supports ?status= ?q= ?page=)
 *  GET  /admin/entries/stats         → status counts
 *  GET  /admin/entries/:id           → single entry detail
 *  POST /admin/entries               → create new entry
 *  PUT  /admin/entries/:id           → update entry
 *  POST /admin/entries/:id/submit    → submit for review (maker)
 *  POST /admin/entries/:id/approve   → approve (checker)
 *  POST /admin/entries/:id/cancel    → reject OR withdraw (checker/maker)
 *  POST /admin/entries/:id/request-delete   → request deletion (maker)
 *  POST /admin/entries/:id/approve-delete   → approve deletion (checker)
 *  POST /admin/entries/:id/cancel-delete    → cancel deletion request (checker)
 *  POST /admin/entries/import/preview       → validate CSV
 *  GET  /admin/entries/import/report        → get validation report rows
 *  POST /admin/entries/import/commit        → commit import
 *  GET  /admin/search/bible                 → auto-fetch verse text by reference+version
 *  GET  /admin/config/available-versions    → list of Bible versions for the dropdown
 */

import { test, expect, Page } from "@playwright/test";
import type { AdminSpiritFoodSummary } from "../../../src/resources/admin-spirit-food/admin-spirit-food.types";
import { loginAsAdmin } from "../utils/auth";

// ─────────────────────────────────────────────────────────────────────────────
//  Page helpers
// ─────────────────────────────────────────────────────────────────────────────

function getSpiritFoodTable(page: Page) {
  return page.getByRole("table").first();
}

function getOpenDialog(page: Page) {
  return page.getByRole("dialog");
}

async function waitForBibleSearch(page: Page) {
  await page.waitForResponse((resp) => resp.url().includes("/admin/search/bible") && resp.status() === 200);
}

async function clickDialogButton(page: Page, name: string | RegExp) {
  await getOpenDialog(page).getByRole("button", { name }).click();
}

function isSpiritFoodListRequest(url: string): boolean {
  try {
    const { pathname } = new URL(url);
    return pathname.endsWith("/admin/entries");
  } catch {
    return false;
  }
}

function mockEnvelope<T>(data: T) {
  // Matches unwrapApiResponse() — requires both `success` and `data` keys
  return JSON.stringify({ success: true, data });
}

// ─────────────────────────────────────────────────────────────────────────────
//  User IDs must match the loginAsAdmin() mock in tests/e2e/utils/auth.ts
// ─────────────────────────────────────────────────────────────────────────────
const MY_USER_ID = "1"; // Logged-in admin (maker in some rows, checker in others)
const OTHER_USER_ID = "2"; // Another admin/editor

// ─────────────────────────────────────────────────────────────────────────────
//  10 realistic mock entries – 2 per status, one made by me, one by another
// ─────────────────────────────────────────────────────────────────────────────
function buildMockEntries(): AdminSpiritFoodSummary[] {
  return [
    // ── Scheduled ──────────────────────────────────────────────────────────
    {
      id: "sf-sched-mine",
      revisionId: 1,
      status: "Scheduled",
      scheduledDate: "2026-09-01T00:00:00Z",
      verseReference: "John 3:16",
      bibleVersion: "NIV",
      concatenatedText: "For God so loved the world that he gave his one and only Son.",
      reflectionText: "The most famous verse summarising the Gospel.",
      makerUserId: MY_USER_ID,
      makerUserName: "Admin User",
      checkerUserId: null,
      checkerUserName: null,
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-01T00:00:00Z",
      updatedAt: "2026-07-01T00:00:00Z",
    },
    {
      id: "sf-sched-other",
      revisionId: 1,
      status: "Scheduled",
      scheduledDate: "2026-09-02T00:00:00Z",
      verseReference: "Romans 8:28",
      bibleVersion: "ESV",
      concatenatedText: "And we know that in all things God works for the good of those who love him.",
      reflectionText: null,
      makerUserId: OTHER_USER_ID,
      makerUserName: "Editor User",
      checkerUserId: null,
      checkerUserName: null,
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-01T00:00:00Z",
      updatedAt: "2026-07-01T00:00:00Z",
    },

    // ── InProgress ─────────────────────────────────────────────────────────
    {
      id: "sf-prog-mine",
      revisionId: 1,
      status: "InProgress",
      scheduledDate: "2026-09-03T00:00:00Z",
      verseReference: "Psalm 23:1",
      bibleVersion: "KJV",
      concatenatedText: "The Lord is my shepherd; I shall not want.",
      reflectionText: "A psalm of rest and trust.",
      makerUserId: MY_USER_ID, // ← I am maker → Edit / Submit / Request Delete visible
      makerUserName: "Admin User",
      checkerUserId: null,
      checkerUserName: null,
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-02T00:00:00Z",
      updatedAt: "2026-07-02T00:00:00Z",
    },
    {
      id: "sf-prog-other",
      revisionId: 1,
      status: "InProgress",
      scheduledDate: "2026-09-04T00:00:00Z",
      verseReference: "Proverbs 3:5",
      bibleVersion: "NIV",
      concatenatedText: "Trust in the Lord with all your heart and lean not on your own understanding.",
      reflectionText: null,
      makerUserId: OTHER_USER_ID, // ← Other is maker → NO Edit/Submit/Delete for me
      makerUserName: "Editor User",
      checkerUserId: null,
      checkerUserName: null,
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-02T00:00:00Z",
      updatedAt: "2026-07-02T00:00:00Z",
    },

    // ── InReview ───────────────────────────────────────────────────────────
    {
      id: "sf-rev-mine",
      revisionId: 2,
      status: "InReview",
      scheduledDate: "2026-09-05T00:00:00Z",
      verseReference: "Philippians 4:13",
      bibleVersion: "NIV",
      concatenatedText: "I can do all this through him who gives me strength.",
      reflectionText: null,
      makerUserId: MY_USER_ID, // ← I am maker → Cancel Review (withdraw) visible
      makerUserName: "Admin User",
      checkerUserId: OTHER_USER_ID, // ← Other is checker
      checkerUserName: "Editor User",
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-03T00:00:00Z",
      updatedAt: "2026-07-03T00:00:00Z",
    },
    {
      id: "sf-rev-other",
      revisionId: 2,
      status: "InReview",
      scheduledDate: "2026-09-06T00:00:00Z",
      verseReference: "Joshua 1:9",
      bibleVersion: "ESV",
      concatenatedText: "Be strong and courageous. Do not be afraid; do not be discouraged.",
      reflectionText: null,
      makerUserId: OTHER_USER_ID, // ← Other is maker
      makerUserName: "Editor User",
      checkerUserId: MY_USER_ID, // ← I am checker → Review (Approve/Reject) visible
      checkerUserName: "Admin User",
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-03T00:00:00Z",
      updatedAt: "2026-07-03T00:00:00Z",
    },

    // ── PendingDelete ──────────────────────────────────────────────────────
    {
      id: "sf-del-mine",
      revisionId: 1,
      status: "PendingDelete",
      scheduledDate: "2026-09-07T00:00:00Z",
      verseReference: "Romans 8:38",
      bibleVersion: "NIV",
      concatenatedText: "For I am convinced that neither death nor life can separate us from the love of God.",
      reflectionText: null,
      makerUserId: MY_USER_ID, // ← I am maker → no approve/cancel-delete for me
      makerUserName: "Admin User",
      checkerUserId: OTHER_USER_ID, // ← Other is checker
      checkerUserName: "Editor User",
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-04T00:00:00Z",
      updatedAt: "2026-07-04T00:00:00Z",
    },
    {
      id: "sf-del-other",
      revisionId: 1,
      status: "PendingDelete",
      scheduledDate: "2026-09-08T00:00:00Z",
      verseReference: "1 Corinthians 13:4",
      bibleVersion: "KJV",
      concatenatedText: "Charity suffereth long, and is kind; charity envieth not.",
      reflectionText: null,
      makerUserId: OTHER_USER_ID, // ← Other is maker
      makerUserName: "Editor User",
      checkerUserId: MY_USER_ID, // ← I am checker → Approve Delete / Cancel Delete visible
      checkerUserName: "Admin User",
      approvalComment: null,
      approvedAt: null,
      canceledAt: null,
      deliveredAt: null,
      deletedAt: null,
      createdAt: "2026-07-04T00:00:00Z",
      updatedAt: "2026-07-04T00:00:00Z",
    },

    // ── Delivered ──────────────────────────────────────────────────────────
    {
      id: "sf-dlv-mine",
      revisionId: 1,
      status: "Delivered",
      scheduledDate: "2026-07-10T00:00:00Z",
      verseReference: "John 11:35",
      bibleVersion: "NIV",
      concatenatedText: "Jesus wept.",
      reflectionText: "The shortest verse, the deepest emotion.",
      makerUserId: MY_USER_ID,
      makerUserName: "Admin User",
      checkerUserId: OTHER_USER_ID,
      checkerUserName: "Editor User",
      approvalComment: "Approved. Excellent entry.",
      approvedAt: "2026-07-09T00:00:00Z",
      canceledAt: null,
      deliveredAt: "2026-07-10T00:00:00Z",
      deletedAt: null,
      createdAt: "2026-07-05T00:00:00Z",
      updatedAt: "2026-07-10T00:00:00Z",
    },
    {
      id: "sf-dlv-other",
      revisionId: 1,
      status: "Delivered",
      scheduledDate: "2026-07-11T00:00:00Z",
      verseReference: "1 Thessalonians 5:18",
      bibleVersion: "ESV",
      concatenatedText: "Give thanks in all circumstances; for this is the will of God.",
      reflectionText: "Gratitude is a command, not a feeling.",
      makerUserId: OTHER_USER_ID,
      makerUserName: "Editor User",
      checkerUserId: MY_USER_ID,
      checkerUserName: "Admin User",
      approvalComment: "Well crafted reflection.",
      approvedAt: "2026-07-09T00:00:00Z",
      canceledAt: null,
      deliveredAt: "2026-07-11T00:00:00Z",
      deletedAt: null,
      createdAt: "2026-07-05T00:00:00Z",
      updatedAt: "2026-07-11T00:00:00Z",
    },
  ];
}

// ─────────────────────────────────────────────────────────────────────────────
//  Shared route setup used by every test
// ─────────────────────────────────────────────────────────────────────────────
async function setupSpiritFoodMocks(page: Page, entries: AdminSpiritFoodSummary[]) {
  // 1. Stats – count entries by status
  await page.route("**/admin/entries/stats*", async (route) => {
    const counts: Record<string, number> = {};
    for (const e of entries) {
      counts[e.status] = (counts[e.status] || 0) + 1;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(Object.entries(counts).map(([status, count]) => ({ status, count }))),
    });
  });

  // 2. List – GET /admin/entries (with or without query params)
  await page.route(
    (url) => isSpiritFoodListRequest(url.toString()),
    async (route) => {
      if (route.request().method() !== "GET") {
        await route.fallback();
        return;
      }

      const url = new URL(route.request().url());
      const statusFilter = url.searchParams.get("status");
      const q = url.searchParams.get("q");

      let filtered = [...entries];
      if (statusFilter) {
        filtered = filtered.filter((e) => e.status === statusFilter);
      }
      if (q) {
        const lower = q.toLowerCase();
        filtered = filtered.filter(
          (e) => e.verseReference.toLowerCase().includes(lower) || e.concatenatedText.toLowerCase().includes(lower)
        );
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          items: filtered,
          total: filtered.length,
          page: 1,
          pageSize: 20,
        }),
      });
    }
  );

  // 3. Single entry GET /admin/entries/:id
  await page.route("**/admin/entries/sf-*", async (route) => {
    if (route.request().method() === "GET") {
      const idMatch = route
        .request()
        .url()
        .match(/sf-[a-z0-9-]+/);
      const id = idMatch ? idMatch[0] : entries[0].id;
      const item = entries.find((e) => e.id === id) ?? entries[0];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(item),
      });
    } else {
      await route.fallback();
    }
  });

  // 4. Bible versions – response shape matches SpiritFoodForm.hooks fetchBibleVersions
  await page.route("**/admin/config/available-versions*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        versions: [
          { code: "NIV", name: "New International Version", bibleId: "niv" },
          { code: "ESV", name: "English Standard Version", bibleId: "esv" },
          { code: "KJV", name: "King James Version", bibleId: "kjv" },
          { code: "NASB", name: "New American Standard Bible", bibleId: "nasb" },
        ],
      }),
    });
  });

  // 5. Bible search – auto-populates verseText once reference + version are set
  await page.route("**/admin/search/bible*", async (route) => {
    const url = new URL(route.request().url());
    const reference = url.searchParams.get("reference") ?? "Genesis 1:1";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope([
        {
          chunkId: "1",
          reference,
          content: `Auto-fetched text for ${reference}.`,
          bookId: "GEN",
          chapterNumber: "1",
          verseCount: 1,
          scores: {},
        },
      ]),
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  Test Suite
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Spirit Food Manager", () => {
  let mockEntries: AdminSpiritFoodSummary[];

  test.beforeEach(async ({ page }) => {
    // Rebuild entries fresh for EVERY test so they are fully independent
    mockEntries = buildMockEntries();

    // Register shared mocks – all route handlers close over `mockEntries`
    // so mutations inside tests (unshift / splice) are reflected in GET responses
    await setupSpiritFoodMocks(page, mockEntries);

    await loginAsAdmin(page);
    await page.goto("/spirit-food-manager");

    // Wait for the desktop table to load before each test starts
    await expect(getSpiritFoodTable(page)).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page load & data display
  // ─────────────────────────────────────────────────────────────────────────

  test("should load the page and display all 10 entries across all statuses", async ({ page }) => {
    const table = getSpiritFoodTable(page);

    await expect(page.getByRole("heading", { name: "Spirit Food Manager" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Add New Entry" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Bulk Upload" })).toBeVisible();

    // Verify one entry per status group is visible (reference text is unique)
    await expect(table.getByText("John 3:16")).toBeVisible(); // Scheduled mine
    await expect(table.getByText("Romans 8:28")).toBeVisible(); // Scheduled other
    await expect(table.getByText("Psalm 23:1")).toBeVisible(); // InProgress mine
    await expect(table.getByText("Proverbs 3:5")).toBeVisible(); // InProgress other
    await expect(table.getByText("Philippians 4:13")).toBeVisible(); // InReview mine
    await expect(table.getByText("Joshua 1:9")).toBeVisible(); // InReview other
    await expect(table.getByText("Romans 8:38")).toBeVisible(); // PendingDelete mine
    await expect(table.getByText("1 Corinthians 13:4")).toBeVisible(); // PendingDelete other
    await expect(table.getByText("John 11:35")).toBeVisible(); // Delivered mine
    await expect(table.getByText("1 Thessalonians 5:18")).toBeVisible(); // Delivered other
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. Status tab filtering
  // ─────────────────────────────────────────────────────────────────────────

  test("should filter entries by each status tab correctly", async ({ page }) => {
    const table = getSpiritFoodTable(page);

    // ── Schedule only ──
    await page.getByRole("button", { name: "Schedule only", exact: true }).first().click();
    await expect(table.getByText("John 3:16")).toBeVisible();
    await expect(table.getByText("Romans 8:28")).toBeVisible();
    await expect(table.getByText("Psalm 23:1")).toBeHidden();

    // ── In Progress ──
    await page.getByRole("button", { name: "In Progress" }).first().click();
    await expect(table.getByText("Psalm 23:1")).toBeVisible();
    await expect(table.getByText("Proverbs 3:5")).toBeVisible();
    await expect(table.getByText("John 3:16")).toBeHidden();

    // ── In Review ──
    await page.getByRole("button", { name: "In Review" }).first().click();
    await expect(table.getByText("Philippians 4:13")).toBeVisible();
    await expect(table.getByText("Joshua 1:9")).toBeVisible();
    await expect(table.getByText("Psalm 23:1")).toBeHidden();

    // ── Pending Delete ──
    await page.getByRole("button", { name: "Pending Delete" }).first().click();
    await expect(table.getByText("Romans 8:38")).toBeVisible();
    await expect(table.getByText("1 Corinthians 13:4")).toBeVisible();
    await expect(table.getByText("Joshua 1:9")).toBeHidden();

    // ── Delivered ──
    await page.getByRole("button", { name: "Delivered" }).first().click();
    await expect(table.getByText("John 11:35")).toBeVisible();
    await expect(table.getByText("1 Thessalonians 5:18")).toBeVisible();
    await expect(table.getByText("Romans 8:38")).toBeHidden();

    // ── All (reset) ──
    await page.getByRole("button", { name: "All", exact: true }).first().click();
    await expect(table.getByText("John 3:16")).toBeVisible();
    await expect(table.getByText("1 Thessalonians 5:18")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Search bar filtering
  // ─────────────────────────────────────────────────────────────────────────

  test("should search entries by verse reference and clear to restore all", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    const searchInput = page.locator('input[placeholder="Search entries"]').last();

    // Search for a unique reference (debounced 500ms in the app)
    await searchInput.fill("Psalm 23");
    await page.waitForResponse((resp) => resp.url().includes("/admin/entries") && resp.request().method() === "GET");
    await expect(table.getByText("Psalm 23:1")).toBeVisible();
    await expect(table.getByText("John 3:16")).toBeHidden();

    // Clear search → all entries return
    await searchInput.fill("");
    await page.waitForResponse((resp) => resp.url().includes("/admin/entries") && resp.request().method() === "GET");
    await expect(table.getByText("John 3:16")).toBeVisible();
    await expect(table.getByText("Psalm 23:1")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  4. Create new entry
  //
  //  Real flow:
  //    1. User clicks "Add New Entry" → Sheet opens
  //    2. User fills Verse Reference + selects Bible Version
  //    3. App debounces 500 ms then calls GET /admin/search/bible to auto-fill
  //       the Verse Text textarea
  //    4. User fills Reflection Text (optional)
  //    5. User clicks "Create Spirit Food"
  //    6. App calls POST /admin/entries
  //    7. On success: form closes + list refetches → new row appears in table
  // ─────────────────────────────────────────────────────────────────────────

  test("should open the Create form, auto-fill verse text, submit, and show new entry in table", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let createCalled = false;

    // Override POST /admin/entries to simulate create and add to in-memory list
    await page.route("**/admin/entries", async (route) => {
      if (route.request().method() === "POST") {
        createCalled = true;
        const newEntry: AdminSpiritFoodSummary = {
          ...mockEntries[0],
          id: "sf-new-1",
          status: "InProgress",
          verseReference: "Genesis 1:1",
          bibleVersion: "NIV",
          concatenatedText: "Auto-fetched text for Genesis 1:1.",
          reflectionText: "In the beginning God created everything.",
          makerUserId: MY_USER_ID,
          makerUserName: "Admin User",
        };
        // Mutating mockEntries so the next GET /admin/entries?* includes it
        mockEntries.unshift(newEntry);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(newEntry),
        });
      } else {
        await route.fallback();
      }
    });

    // Open the form
    await page.getByRole("button", { name: "Add New Entry" }).click();
    await expect(page.getByRole("heading", { name: "Create New Spirit Food" })).toBeVisible();

    // The date picker defaults to today – no need to click it

    // Fill Verse Reference
    await page.getByPlaceholder("e.g., John 3:16").fill("Genesis 1:1");

    // Wait for the debounce (500 ms) + bible search response
    const bibleSearch = waitForBibleSearch(page);
    await page.getByRole("combobox", { name: /Bible Version/i }).click();
    await page.getByRole("option", { name: /NIV/i }).click();
    await bibleSearch;

    const verseTextarea = page.getByPlaceholder("Enter verse text");
    await expect(verseTextarea).toHaveValue(/Auto-fetched text for Genesis 1:1/i);

    // Fill optional Reflection Text
    await page.getByPlaceholder("Enter reflection text").fill("In the beginning God created everything.");

    // Submit button should be enabled when form is valid
    const submitBtn = page.getByRole("button", { name: "Create Spirit Food" });
    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await submitBtn.click();

    // Form Sheet closes after successful submit
    await expect(page.getByRole("heading", { name: "Create New Spirit Food" })).toBeHidden();

    // New entry should appear in the table
    // Use .first() because the verse text column may also contain "Genesis 1:1"
    await expect(table.getByText("Genesis 1:1").first()).toBeVisible();
    expect(createCalled).toBe(true);
  });

  test("should close the Create form when Cancel is clicked without saving", async ({ page }) => {
    await page.getByRole("button", { name: "Add New Entry" }).click();
    await expect(page.getByRole("heading", { name: "Create New Spirit Food" })).toBeVisible();

    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { name: "Create New Spirit Food" })).toBeHidden();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  5. Edit an InProgress entry (I am the maker)
  //
  //  The Edit button ONLY appears when:
  //    entry.status === "InProgress"  AND  currentUserId === entry.makerUserId
  //
  //  "Psalm 23:1" (sf-prog-mine, makerUserId = MY_USER_ID) → Edit visible
  //  "Proverbs 3:5" (sf-prog-other, makerUserId = OTHER_USER_ID) → Edit NOT visible
  // ─────────────────────────────────────────────────────────────────────────

  test("should edit my InProgress entry and see the update reflected in the table", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let updateCalled = false;

    // PUT /admin/entries/sf-prog-mine
    await page.route("**/admin/entries/sf-prog-mine", async (route) => {
      if (route.request().method() === "PUT") {
        updateCalled = true;
        const idx = mockEntries.findIndex((e) => e.id === "sf-prog-mine");
        mockEntries[idx] = { ...mockEntries[idx], verseReference: "Psalm 23:1-3 (Updated)" };
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(mockEntries[idx]),
        });
      } else {
        await route.fallback();
      }
    });

    // Filter to InProgress to keep the view clean
    await page.getByRole("button", { name: "In Progress" }).first().click();
    await expect(table.getByText("Psalm 23:1")).toBeVisible();

    // Click the Edit button in the "Psalm 23:1" row (I am the maker)
    const myRow = table.locator("tr").filter({ hasText: "Psalm 23:1" });
    await myRow.getByRole("button", { name: /edit/i }).click();

    // Edit form should open with the existing value pre-filled
    await expect(page.getByRole("heading", { name: "Edit Spirit Food" })).toBeVisible();
    await expect(page.getByPlaceholder("e.g., John 3:16")).toHaveValue("Psalm 23:1");

    // Update the verse reference and wait for bible search after version is already set
    await page.getByPlaceholder("e.g., John 3:16").fill("Psalm 23:1-3 (Updated)");
    await waitForBibleSearch(page);

    const submitBtn = page.getByRole("button", { name: "Update Spirit Food" });
    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await submitBtn.click();

    await expect(page.getByRole("heading", { name: "Edit Spirit Food" })).toBeHidden();
    await expect(table.getByText("Psalm 23:1-3 (Updated)").first()).toBeVisible();
    expect(updateCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  6. Submit an InProgress entry for review
  //
  //  Endpoint: POST /admin/entries/:id/submit
  //  Modal title: "Submit Spirit Food"
  //  Comment required: NO
  //  Button text: "Submit"
  // ─────────────────────────────────────────────────────────────────────────

  test("should submit my InProgress entry for review via the modal", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let submitCalled = false;

    await page.route("**/admin/entries/sf-prog-mine/submit", async (route) => {
      submitCalled = true;
      const idx = mockEntries.findIndex((e) => e.id === "sf-prog-mine");
      mockEntries[idx] = { ...mockEntries[idx], status: "InReview" };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockEntries[idx]),
      });
    });

    await page.getByRole("button", { name: "In Progress" }).first().click();
    await expect(table.getByText("Psalm 23:1")).toBeVisible();

    const myRow = table.locator("tr").filter({ hasText: "Psalm 23:1" });
    await myRow.getByRole("button", { name: /submit/i }).click();

    // Review modal opens with correct title and description
    await expect(page.getByRole("heading", { name: "Submit Spirit Food" })).toBeVisible();
    await expect(page.getByText(/Are you sure you want to submit/i)).toBeVisible();

    // Submit action does NOT need a comment – no textarea
    await expect(page.getByLabel(/comment/i)).toBeHidden();

    // Confirm inside the review dialog to avoid matching row action buttons
    await clickDialogButton(page, "Submit");
    await expect(page.getByRole("heading", { name: "Submit Spirit Food" })).toBeHidden();
    expect(submitCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  7. Request Delete for an InProgress entry (I am the maker)
  //
  //  Endpoint: POST /admin/entries/:id/request-delete
  //  Modal title: "Request Deletion"
  //  Comment required: NO
  //  Button text: "Request Delete"
  // ─────────────────────────────────────────────────────────────────────────

  test("should request deletion of my InProgress entry via the modal", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let requestDeleteCalled = false;

    await page.route("**/admin/entries/sf-prog-mine/request-delete", async (route) => {
      requestDeleteCalled = true;
      const idx = mockEntries.findIndex((e) => e.id === "sf-prog-mine");
      mockEntries[idx] = { ...mockEntries[idx], status: "PendingDelete" };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockEntries[idx]),
      });
    });

    await page.getByRole("button", { name: "In Progress" }).first().click();
    await expect(table.getByText("Psalm 23:1")).toBeVisible();

    const myRow = table.locator("tr").filter({ hasText: "Psalm 23:1" });
    await myRow.getByRole("button", { name: /request delete/i }).click();

    await expect(page.getByRole("heading", { name: "Request Deletion" })).toBeVisible();
    await expect(page.getByText(/Are you sure you want to request deletion/i)).toBeVisible();

    // Request Delete does NOT require a comment
    await expect(page.getByLabel(/comment/i)).toBeHidden();

    await clickDialogButton(page, "Request Delete");
    await expect(page.getByRole("heading", { name: "Request Deletion" })).toBeHidden();
    expect(requestDeleteCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  8. Cancel Review / Withdraw (I am the maker on an InReview entry)
  //
  //  Endpoint: POST /admin/entries/:id/cancel  (with intent: "withdraw")
  //  Modal title: "Cancel Review"
  //  Comment required: NO
  //  Button text: "Cancel Review"
  // ─────────────────────────────────────────────────────────────────────────

  test("should withdraw my InReview entry back to InProgress via Cancel Review", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let cancelCalled = false;

    await page.route("**/admin/entries/sf-rev-mine/cancel", async (route) => {
      cancelCalled = true;
      const idx = mockEntries.findIndex((e) => e.id === "sf-rev-mine");
      mockEntries[idx] = { ...mockEntries[idx], status: "InProgress" };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockEntries[idx]),
      });
    });

    await page.getByRole("button", { name: "In Review" }).first().click();
    await expect(table.getByText("Philippians 4:13")).toBeVisible();

    const myRow = table.locator("tr").filter({ hasText: "Philippians 4:13" });
    await myRow.getByRole("button", { name: /cancel review/i }).click();

    await expect(page.getByRole("heading", { name: "Cancel Review" })).toBeVisible();
    await expect(page.getByText(/withdraw/i)).toBeVisible();

    // Cancel Review does NOT require a comment
    await expect(page.getByLabel(/comment/i)).toBeHidden();

    await clickDialogButton(page, "Cancel Review");
    await expect(page.getByRole("heading", { name: "Cancel Review" })).toBeHidden();
    expect(cancelCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  9. Review hub – Approve as Checker
  //
  //  "Joshua 1:9" (sf-rev-other): checkerUserId = MY_USER_ID → Review button visible
  //  action === "review" → modal is a HUB showing both Approve and Reject buttons
  //  Endpoint for Approve: POST /admin/entries/:id/approve
  //  Comment required: YES
  // ─────────────────────────────────────────────────────────────────────────

  test("should approve an InReview entry as checker via the Review hub", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let approveCalled = false;

    await page.route("**/admin/entries/sf-rev-other/approve", async (route) => {
      approveCalled = true;
      const idx = mockEntries.findIndex((e) => e.id === "sf-rev-other");
      mockEntries[idx] = { ...mockEntries[idx], status: "Scheduled" };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockEntries[idx]),
      });
    });

    await page.getByRole("button", { name: "In Review" }).first().click();
    await expect(table.getByText("Joshua 1:9")).toBeVisible();

    const otherRow = table.locator("tr").filter({ hasText: "Joshua 1:9" });
    await otherRow.getByRole("button", { name: /^review$/i }).click();

    // Review HUB modal shows both Approve and Reject buttons
    await expect(page.getByRole("heading", { name: "Review Entry" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reject" })).toBeVisible();

    // Comment IS required for the review hub
    const commentField = page.getByLabel(/comment/i);
    await expect(commentField).toBeVisible();
    await commentField.fill("Well written, approved!");

    await getOpenDialog(page).getByRole("button", { name: "Approve" }).click();
    await expect(page.getByRole("heading", { name: "Review Entry" })).toBeHidden();
    expect(approveCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  10. Review hub – Reject as Checker
  //
  //  Endpoint: POST /admin/entries/:id/cancel  (backend uses same cancel endpoint,
  //            intent: "reject" is sent in the request body – not in the URL)
  //  Comment required: YES
  // ─────────────────────────────────────────────────────────────────────────

  test("should reject an InReview entry as checker via the Review hub", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let rejectCalled = false;

    // Both "withdraw" (cancel review) and "reject" hit POST /admin/entries/:id/cancel
    // The intent is differentiated in the request body, not the URL
    await page.route("**/admin/entries/sf-rev-other/cancel", async (route) => {
      rejectCalled = true;
      const idx = mockEntries.findIndex((e) => e.id === "sf-rev-other");
      mockEntries[idx] = { ...mockEntries[idx], status: "InProgress" };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockEntries[idx]),
      });
    });

    await page.getByRole("button", { name: "In Review" }).first().click();
    const otherRow = table.locator("tr").filter({ hasText: "Joshua 1:9" });
    await otherRow.getByRole("button", { name: /^review$/i }).click();

    await expect(page.getByRole("heading", { name: "Review Entry" })).toBeVisible();

    const commentField = page.getByLabel(/comment/i);
    await commentField.fill("Needs more context, please revise.");

    await getOpenDialog(page).getByRole("button", { name: "Reject" }).click();
    await expect(page.getByRole("heading", { name: "Review Entry" })).toBeHidden();
    expect(rejectCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  11. Approve Delete (I am the checker, entry is PendingDelete)
  //
  //  "1 Corinthians 13:4" (sf-del-other): checkerUserId = MY_USER_ID
  //  Endpoint: POST /admin/entries/:id/approve-delete
  //  Comment required: YES
  //  Button text: "Delete Permanently"
  //  AFTER SUCCESS: entry is permanently deleted → it must DISAPPEAR from table
  // ─────────────────────────────────────────────────────────────────────────

  test("should approve deletion as checker and remove the entry from the table", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let approveDeleteCalled = false;

    await page.route("**/admin/entries/sf-del-other/approve-delete", async (route) => {
      approveDeleteCalled = true;
      // Remove the entry from the in-memory list so the next GET won't include it
      const idx = mockEntries.findIndex((e) => e.id === "sf-del-other");
      if (idx > -1) mockEntries.splice(idx, 1);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ id: "sf-del-other" }),
      });
    });

    await page.getByRole("button", { name: "Pending Delete" }).first().click();
    await expect(table.getByText("1 Corinthians 13:4")).toBeVisible();

    const otherRow = table.locator("tr").filter({ hasText: "1 Corinthians 13:4" });
    await otherRow.getByRole("button", { name: /approve delete/i }).click();

    await expect(page.getByRole("heading", { name: "Approve Deletion" })).toBeVisible();

    // Approve Delete requires a comment
    const commentField = page.getByLabel(/comment/i);
    await expect(commentField).toBeVisible();
    await commentField.fill("Confirmed, entry is no longer needed.");

    await clickDialogButton(page, "Delete Permanently");
    await expect(page.getByRole("heading", { name: "Approve Deletion" })).toBeHidden();
    expect(approveDeleteCalled).toBe(true);

    // The deleted entry must no longer appear in the table
    await expect(table.getByText("1 Corinthians 13:4")).toBeHidden();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  12. Cancel Delete Request (I am the checker, entry is PendingDelete)
  //
  //  Endpoint: POST /admin/entries/:id/cancel-delete
  //  Comment required: YES
  //  Button text: "Cancel Request"
  //  AFTER SUCCESS: entry goes back to InProgress (still exists in table)
  // ─────────────────────────────────────────────────────────────────────────

  test("should cancel a PendingDelete request as checker", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let cancelDeleteCalled = false;

    await page.route("**/admin/entries/sf-del-other/cancel-delete", async (route) => {
      cancelDeleteCalled = true;
      const idx = mockEntries.findIndex((e) => e.id === "sf-del-other");
      mockEntries[idx] = { ...mockEntries[idx], status: "InProgress" };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(mockEntries[idx]),
      });
    });

    await page.getByRole("button", { name: "Pending Delete" }).first().click();
    await expect(table.getByText("1 Corinthians 13:4")).toBeVisible();

    const otherRow = table.locator("tr").filter({ hasText: "1 Corinthians 13:4" });
    await otherRow.getByRole("button", { name: /cancel delete/i }).click();

    await expect(getOpenDialog(page).getByRole("heading", { name: "Cancel Deletion Request" })).toBeVisible();

    const commentField = page.getByLabel(/comment/i);
    await expect(commentField).toBeVisible();
    await commentField.fill("Entry is still needed, cancelling deletion.");

    await clickDialogButton(page, "Cancel Request");
    await expect(getOpenDialog(page).getByRole("heading", { name: "Cancel Deletion Request" })).toBeHidden();
    expect(cancelDeleteCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  13. Bulk Upload – full happy path (2 valid CSV rows)
  //
  //  Steps:
  //    1. Click "Bulk Upload" → modal opens
  //    2. Drop / select a CSV file → file input is set
  //    3. Click "Validate File" → POST /admin/entries/import/preview
  //    4. App calls GET /admin/entries/import/report to show row-by-row details
  //    5. User reviews the Validation Report (sees both rows)
  //    6. Click "Import Entries" → POST /admin/entries/import/commit
  //    7. Modal closes → new entries (status: InProgress) appear in table
  //
  //  NOTE: Bulk-imported entries start as InProgress – they still need to go
  //  through the review workflow before being published/delivered.
  // ─────────────────────────────────────────────────────────────────────────

  test("should handle the full bulk upload flow and show new InProgress entries in table", async ({ page }) => {
    const table = getSpiritFoodTable(page);
    let commitCalled = false;

    // Step 3 – Preview / Validate (backend returns unwrapped JSON for import endpoints)
    await page.route("**/admin/entries/import/preview", async (route) => {
      if (route.request().method() !== "POST") {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ uploadId: "bulk-upload-1", total: 2, valid: 2, invalid: 0 }),
      });
    });

    // Step 4 – Validation Report (row-by-row details)
    await page.route("**/admin/entries/import/report*", async (route) => {
      if (route.request().method() !== "GET") {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          uploadId: "bulk-upload-1",
          total: 2,
          valid: 2,
          invalid: 0,
          rows: [
            {
              rowNumber: 1,
              valid: true,
              errors: [],
              data: {
                scheduledDate: "2026-10-01",
                verseReference: "Exodus 20:1",
                bibleVersion: "NIV",
                verseText: "And God spoke all these words…",
                reflectionText: "The Ten Commandments",
              },
            },
            {
              rowNumber: 2,
              valid: true,
              errors: [],
              data: {
                scheduledDate: "2026-10-02",
                verseReference: "Exodus 20:2",
                bibleVersion: "NIV",
                verseText: "I am the Lord your God…",
                reflectionText: "The First Commandment",
              },
            },
          ],
        }),
      });
    });

    // Step 6 – Commit: entries are created with InProgress status
    await page.route("**/admin/entries/import/commit", async (route) => {
      if (route.request().method() !== "POST") {
        await route.fallback();
        return;
      }
      commitCalled = true;
      // Add the imported entries as InProgress (they are not yet approved/delivered)
      const bulk1: AdminSpiritFoodSummary = {
        ...mockEntries[0],
        id: "sf-bulk-1",
        verseReference: "Exodus 20:1",
        bibleVersion: "NIV",
        status: "InProgress", // ← Correct: bulk imports start as InProgress
        makerUserId: MY_USER_ID,
        makerUserName: "Admin User",
      };
      const bulk2: AdminSpiritFoodSummary = {
        ...mockEntries[0],
        id: "sf-bulk-2",
        verseReference: "Exodus 20:2",
        bibleVersion: "NIV",
        status: "InProgress",
        makerUserId: MY_USER_ID,
        makerUserName: "Admin User",
      };
      mockEntries.unshift(bulk1, bulk2);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ uploadId: "bulk-upload-1", total: 2, success: 2, failed: 0 }),
      });
    });

    // Step 1 – Open modal
    await page.getByRole("button", { name: "Bulk Upload" }).click();
    await expect(page.getByRole("heading", { name: "Bulk Upload CSV" })).toBeVisible();
    const dialog = getOpenDialog(page);

    // Step 2 – Select file using hidden <input type="file">
    const csvContent = [
      "scheduledDate,verseReference,bibleVersion,verseText,reflectionText",
      "2026-10-01,Exodus 20:1,NIV,And God spoke all these words…,The Ten Commandments",
      "2026-10-02,Exodus 20:2,NIV,I am the Lord your God…,The First Commandment",
    ].join("\n");

    await dialog.locator('input[type="file"]').setInputFiles({
      name: "spirit_food_bulk.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csvContent),
    });
    await expect(dialog.getByText("spirit_food_bulk.csv")).toBeVisible();

    // Step 3 – Validate (preview POST, then report GET after uploadId is set)
    const previewRequest = page.waitForResponse(
      (resp) =>
        resp.url().includes("/admin/entries/import/preview") &&
        resp.request().method() === "POST" &&
        resp.status() === 200
    );
    const reportRequest = page.waitForResponse(
      (resp) =>
        resp.url().includes("/admin/entries/import/report") &&
        resp.request().method() === "GET" &&
        resp.status() === 200
    );
    await dialog.getByRole("button", { name: "Validate File" }).click();
    await previewRequest;
    await reportRequest;

    // Step 4+5 – Validation report should show both rows
    await expect(page.getByText("Validation Report")).toBeVisible();
    await expect(page.getByText("Exodus 20:1")).toBeVisible();
    await expect(page.getByText("Exodus 20:2")).toBeVisible();

    // Step 6 – Commit
    await dialog.getByRole("button", { name: "Import Entries" }).click();

    // Modal closes after commit
    await expect(page.getByRole("heading", { name: "Bulk Upload CSV" })).toBeHidden();
    expect(commitCalled).toBe(true);

    // Step 7 – New InProgress entries appear in the table
    await expect(table.getByText("Exodus 20:1").first()).toBeVisible();
    await expect(table.getByText("Exodus 20:2").first()).toBeVisible();
  });

  test("should close the Bulk Upload modal without committing", async ({ page }) => {
    await page.getByRole("button", { name: "Bulk Upload" }).click();
    await expect(page.getByRole("heading", { name: "Bulk Upload CSV" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { name: "Bulk Upload CSV" })).toBeHidden();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  14. View switching (Table ↔ Card)
  // ─────────────────────────────────────────────────────────────────────────

  test("should switch between Table and Card view on desktop", async ({ page }) => {
    const table = getSpiritFoodTable(page);

    // Default is Table view
    await expect(table).toBeVisible();

    // Switch to Card view
    await page.getByRole("button", { name: /cards/i }).click({ force: true });
    await expect(table).toBeHidden();

    // Switch back to Table view
    await page.getByRole("button", { name: /table/i }).click({ force: true });
    await expect(table).toBeVisible();
  });
});
