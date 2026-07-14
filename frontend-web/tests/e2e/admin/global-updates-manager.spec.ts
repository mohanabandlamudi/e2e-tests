import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";

function mockEnvelope<T>(data: T) {
  return JSON.stringify({
    success: true,
    data,
  });
}

const MOCK_STATS = {
  total: 15,
  byStatus: { Draft: 5, Delivered: 5, Scheduled: 5 },
  byType: { Announcement: 3, NewFeature: 3, Maintenance: 3, Event: 3, AppUpdate: 3 },
};

const MOCK_UPDATES = {
  items: [
    {
      id: "gu-1",
      title: "Welcome to V2",
      message: "We have launched v2",
      type: "NewFeature",
      status: "Delivered",
      targetType: "AllUsers",
      readCount: 100,
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "gu-2",
      title: "Maintenance window",
      message: "We will be down for 2 hours.",
      type: "Maintenance",
      status: "Draft",
      targetType: "SpecificUsers",
      readCount: 0,
      createdAt: "2024-02-01T00:00:00Z",
      updatedAt: "2024-02-01T00:00:00Z",
    },
    {
      id: "gu-3",
      title: "New Feature Draft",
      message: "Draft text",
      type: "NewFeature",
      status: "Draft",
      targetType: "AllUsers",
      readCount: 0,
      createdAt: "2024-03-01T00:00:00Z",
      updatedAt: "2024-03-01T00:00:00Z",
    },
    {
      id: "gu-4",
      title: "Announcement 1",
      message: "Announce text",
      type: "Announcement",
      status: "Delivered",
      targetType: "AllUsers",
      readCount: 50,
      createdAt: "2024-03-02T00:00:00Z",
      updatedAt: "2024-03-02T00:00:00Z",
    },
    {
      id: "gu-5",
      title: "Announcement 2",
      message: "Announce text",
      type: "Announcement",
      status: "Scheduled",
      targetType: "AllUsers",
      readCount: 0,
      createdAt: "2024-03-03T00:00:00Z",
      updatedAt: "2024-03-03T00:00:00Z",
    },
    {
      id: "gu-6",
      title: "Maintenance 2",
      message: "Maintenance text",
      type: "Maintenance",
      status: "Scheduled",
      targetType: "UserGroup",
      readCount: 0,
      createdAt: "2024-03-04T00:00:00Z",
      updatedAt: "2024-03-04T00:00:00Z",
    },
    {
      id: "gu-7",
      title: "Event 1",
      message: "Event text",
      type: "Event",
      status: "Draft",
      targetType: "AllUsers",
      readCount: 0,
      createdAt: "2024-03-05T00:00:00Z",
      updatedAt: "2024-03-05T00:00:00Z",
    },
    {
      id: "gu-8",
      title: "Event 2",
      message: "Event text",
      type: "Event",
      status: "Delivered",
      targetType: "SpecificUsers",
      readCount: 10,
      createdAt: "2024-03-06T00:00:00Z",
      updatedAt: "2024-03-06T00:00:00Z",
    },
    {
      id: "gu-9",
      title: "App Update 1",
      message: "Update text",
      type: "AppUpdate",
      status: "Scheduled",
      targetType: "AllUsers",
      readCount: 0,
      createdAt: "2024-03-07T00:00:00Z",
      updatedAt: "2024-03-07T00:00:00Z",
    },
    {
      id: "gu-10",
      title: "App Update 2",
      message: "Update text",
      type: "AppUpdate",
      status: "Draft",
      targetType: "UserGroup",
      readCount: 0,
      createdAt: "2024-03-08T00:00:00Z",
      updatedAt: "2024-03-08T00:00:00Z",
    },
  ],
  total: 10,
  page: 1,
  pageSize: 10,
  totalPages: 1,
};

test.describe("Global Updates Manager", () => {
  test.beforeEach(async ({ page }) => {
    // Intercept stats
    await page.route("**/admin/global-updates/stats", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(MOCK_STATS),
      });
    });

    // Intercept list (making sure not to intercept /stats or specific detail fetches like /gu-2)
    await page.route("**/admin/global-updates*", async (route) => {
      const url = route.request().url();
      if (route.request().method() === "GET" && !url.includes("/stats") && !url.match(/\/gu-\d+/)) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(MOCK_UPDATES),
        });
      } else {
        await route.fallback();
      }
    });

    await loginAsAdmin(page);
    await page.goto("/global-updates");

    await expect(page.getByRole("heading", { name: "Global Updates" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page Load & Layout
  // ─────────────────────────────────────────────────────────────────────────

  test("should render stats and default to table view", async ({ page }) => {
    // Stats check
    await expect(page.getByText("Total Updates: 10")).toBeVisible();

    // Table content check
    await expect(page.getByText("Welcome to V2").first()).toBeVisible();
    await expect(page.getByText("Maintenance window").first()).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. View Mode Switching
  // ─────────────────────────────────────────────────────────────────────────

  test("should switch between table and card views", async ({ page }) => {
    // Wait for the buttons to be visible
    const tableBtn = page.getByRole("button", { name: "Table" });
    const cardsBtn = page.getByRole("button", { name: "Cards" });

    // Switch to Card view
    await cardsBtn.click();

    // In card view, we still see titles but layout is different
    await expect(page.getByText("Welcome to V2").first()).toBeVisible();

    // Switch back to Table view
    await tableBtn.click();
    await expect(page.getByText("Welcome to V2").first()).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Create Global Update
  // ─────────────────────────────────────────────────────────────────────────

  test("should open the Create Update form, fill it, and successfully create", async ({ page }) => {
    let apiCalled = false;
    let localMockItems = [...MOCK_UPDATES.items];

    // Override the GET intercept for this specific test so it serves our dynamic list
    await page.route("**/admin/global-updates*", async (route) => {
      const url = route.request().url();
      if (route.request().method() === "GET" && !url.includes("/stats") && !url.match(/\/gu-\d+/)) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_UPDATES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.route("**/admin/global-updates", async (route) => {
      if (route.request().method() === "POST") {
        apiCalled = true;
        const reqData = JSON.parse(route.request().postData() || "{}");
        const newUpdate = {
          id: "new-gu",
          ...reqData,
          status: "Draft",
          readCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Push to our local mock array so the subsequent GET refetch sees it
        localMockItems = [newUpdate, ...localMockItems];

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ update: newUpdate }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.getByRole("button", { name: "Create Update" }).first().click();

    // The sheet should open
    await expect(page.getByRole("heading", { name: "New Global Update" })).toBeVisible();

    // Fill form
    await page.getByLabel("Update Title").fill("My Shiny New Notification");
    await page.getByLabel("Message").fill("Test Message");

    // Selects
    await page.getByRole("combobox", { name: /Update Type/i }).click();
    await page.getByRole("option", { name: "New Feature" }).click();

    await page.getByRole("combobox", { name: /Target Audience/i }).click();
    await page.getByRole("option", { name: "All Users" }).click();

    // Submit
    await page.getByRole("button", { name: "Create Notification" }).click();

    // The sheet should close
    await expect(page.getByRole("heading", { name: "New Global Update" })).not.toBeVisible();

    // Assert the API was intercepted
    expect(apiCalled).toBe(true);

    // Verify the newly created item is now visible in the table!
    await expect(page.getByText("My Shiny New Notification").first()).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  4. Edit Global Update
  // ─────────────────────────────────────────────────────────────────────────

  test("should open the Edit Update form, modify it, and successfully save", async ({ page }) => {
    let apiCalled = false;
    const localMockItems = [...MOCK_UPDATES.items];

    // Override the GET intercept for this specific test so it serves our dynamic list
    await page.route("**/admin/global-updates*", async (route) => {
      const url = route.request().url();
      if (route.request().method() === "GET" && !url.includes("/stats") && !url.match(/\/gu-\d+/)) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_UPDATES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    // Need to mock the GET detail endpoint for editing and PUT for saving
    await page.route("**/admin/global-updates/gu-2", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ update: MOCK_UPDATES.items.find((i) => i.id === "gu-2") }),
        });
      } else if (route.request().method() === "PUT") {
        apiCalled = true;
        const reqData = JSON.parse(route.request().postData() || "{}");

        // Update the mock item in our local array so the table refetch sees the new title
        const itemIndex = localMockItems.findIndex((i) => i.id === "gu-2");
        if (itemIndex > -1) {
          localMockItems[itemIndex] = { ...localMockItems[itemIndex], ...reqData };
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ success: true }),
        });
      } else {
        await route.fallback();
      }
    });

    // Find the edit button for "Maintenance window" row (Draft status)
    const row = page.getByRole("row", { name: /Maintenance window/ });
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-pencil") })
      .click();

    // The sheet should open
    await expect(page.getByRole("heading", { name: "Edit Global Update" })).toBeVisible();

    // Verify it prefilled
    await expect(page.getByLabel("Update Title")).toHaveValue("Maintenance window");

    // Modify it
    await page.getByLabel("Update Title").fill("Maintenance window - Updated");

    // Submit
    await page.getByRole("button", { name: "Update Notification" }).click();

    // The sheet should close
    await expect(page.getByRole("heading", { name: "Edit Global Update" })).not.toBeVisible();

    // Assert the API was intercepted
    expect(apiCalled).toBe(true);

    // Verify the newly edited item is now visible in the table!
    await expect(page.getByText("Maintenance window - Updated").first()).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  5. Search Global Updates
  // ─────────────────────────────────────────────────────────────────────────

  test("should search entries by title", async ({ page }) => {
    let searchIntercepted = false;

    await page.route("**/admin/global-updates?search=Maintenance*", async (route) => {
      searchIntercepted = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...MOCK_UPDATES, items: [MOCK_UPDATES.items[1]], total: 1 }),
      });
    });

    const searchInput = page.getByPlaceholder("Search by title");
    await searchInput.fill("Maintenance");

    // Debounce wait (usually 300-500ms) - Playwright will naturally wait for the new elements or we can check the request
    await expect(page.getByText("Welcome to V2").first()).not.toBeVisible();
    await expect(page.getByText("Maintenance window").first()).toBeVisible();

    expect(searchIntercepted).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  6. Filter Global Updates
  // ─────────────────────────────────────────────────────────────────────────

  test("should filter entries by type and status", async ({ page }) => {
    let typeFilterIntercepted = false;
    let statusFilterIntercepted = false;

    await page.route("**/admin/global-updates?type=Announcement*", async (route) => {
      typeFilterIntercepted = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...MOCK_UPDATES, items: [MOCK_UPDATES.items[3], MOCK_UPDATES.items[4]], total: 2 }),
      });
    });

    await page.route("**/admin/global-updates?type=Announcement&status=Scheduled*", async (route) => {
      statusFilterIntercepted = true;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ ...MOCK_UPDATES, items: [MOCK_UPDATES.items[4]], total: 1 }),
      });
    });

    // 1. Filter by Type
    await page.locator('button[role="combobox"]').filter({ hasText: "All Types" }).click();
    await page.getByRole("option", { name: "Announcement" }).click();

    // Verify it updates (by checking length of table rows - minus header)
    await expect(page.getByRole("row", { name: /Announcement/ })).toHaveCount(2);
    expect(typeFilterIntercepted).toBe(true);

    // 2. Filter by Status
    await page.locator('button[role="combobox"]').filter({ hasText: "All Statuses" }).click();
    await page.getByRole("option", { name: "Scheduled" }).click();

    // Verify it updates
    await expect(page.getByRole("row", { name: /Announcement/ })).toHaveCount(1);
    expect(statusFilterIntercepted).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  7. Delete Global Update
  // ─────────────────────────────────────────────────────────────────────────

  test("should open confirmation modal and handle deletion", async ({ page }) => {
    let apiCalled = false;
    let localMockItems = [...MOCK_UPDATES.items];

    // Override the GET intercept for this specific test so it serves our dynamic list
    await page.route("**/admin/global-updates*", async (route) => {
      const url = route.request().url();
      if (route.request().method() === "GET" && !url.includes("/stats") && !url.match(/\/gu-\d+/)) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_UPDATES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.route("**/admin/global-updates/gu-2", async (route) => {
      if (route.request().method() === "DELETE") {
        apiCalled = true;

        // Remove the item from our mock array
        localMockItems = localMockItems.filter((i) => i.id !== "gu-2");

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ success: true }),
        });
      } else {
        await route.fallback();
      }
    });

    // Find the row with "Maintenance window" and click its delete button
    const row = page.getByRole("row", { name: /Maintenance window/ });
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .click();

    // Confirm Modal shows up
    await expect(
      page
        .getByRole("heading", { name: "Delete this update" })
        .or(page.getByRole("heading", { name: "Delete Maintenance window" }))
    ).toBeVisible();

    // Click Delete
    await page.getByRole("button", { name: "Delete" }).click();

    // The modal should close
    await expect(page.getByRole("heading", { name: "Delete Maintenance window" })).not.toBeVisible();

    expect(apiCalled).toBe(true);

    // Verify the deleted item is no longer visible in the table
    await expect(page.getByText("Maintenance window").first()).not.toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  8. Deliver Global Update
  // ─────────────────────────────────────────────────────────────────────────

  test("should open confirmation modal and handle delivery", async ({ page }) => {
    let apiCalled = false;
    const localMockItems = [...MOCK_UPDATES.items];

    // Override the GET intercept for this specific test so it serves our dynamic list
    await page.route("**/admin/global-updates*", async (route) => {
      const url = route.request().url();
      if (route.request().method() === "GET" && !url.includes("/stats") && !url.match(/\/gu-\d+/)) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_UPDATES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.route("**/admin/global-updates/gu-2/deliver", async (route) => {
      if (route.request().method() === "POST") {
        apiCalled = true;

        // Update the mock item to Delivered
        const itemIndex = localMockItems.findIndex((i) => i.id === "gu-2");
        if (itemIndex > -1) {
          localMockItems[itemIndex] = { ...localMockItems[itemIndex], status: "Delivered" };
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ success: true }),
        });
      } else {
        await route.fallback();
      }
    });

    // Find the deliver button for "Maintenance window" row
    const row = page.getByRole("row", { name: /Maintenance window/ });
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-send") })
      .click();

    // Confirm Modal shows up
    await expect(
      page
        .getByRole("heading", { name: "Deliver this update" })
        .or(page.getByRole("heading", { name: "Deliver Maintenance window" }))
    ).toBeVisible();

    // Click Deliver Now
    await page.getByRole("button", { name: "Deliver Now" }).click();

    // The modal should close
    await expect(page.getByRole("heading", { name: "Deliver Maintenance window" })).not.toBeVisible();

    expect(apiCalled).toBe(true);

    // Verify the delivered item now shows the Delivered status badge
    // We expect the row with "Maintenance window" to now contain the text "Delivered" instead of "Draft"
    await expect(page.getByRole("row", { name: /Maintenance window/ }).getByText("Delivered")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  9. Preview Global Update
  // ─────────────────────────────────────────────────────────────────────────

  test("should open preview modal and display global update details", async ({ page }) => {
    // Need to mock the GET detail endpoint for previewing
    await page.route("**/admin/global-updates/gu-1", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ update: MOCK_UPDATES.items.find((i) => i.id === "gu-1") }),
        });
      } else {
        await route.fallback();
      }
    });

    // Find the view (Eye) button for "Welcome to V2" row (which is Delivered)
    const row = page.getByRole("row", { name: /Welcome to V2/ });
    // There are two Eye icons (one for readCount, one for the action button).
    // The action button is interactive, so we look for the button containing the lucide-eye svg.
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-eye") })
      .click();

    // The preview modal should open
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Check that it displays the title from the mock
    await expect(dialog.getByText("Welcome to V2", { exact: true })).toBeVisible();

    // The message is expandable, so it's not visible initially.
    // Click the preview to expand it
    await dialog.getByText("Welcome to V2", { exact: true }).click();

    // Now the message should be visible
    await expect(dialog.getByText("We have launched v2", { exact: true })).toBeVisible();

    // Close the preview modal
    // Note: The UI might use a specific close button or clicking outside, or "Close" button
    // The generic Shadcn dialog has an X close button with name "Close"
    const closeBtn = dialog.getByRole("button", { name: "Close" });
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press("Escape");
    }

    // Modal should close
    await expect(dialog).not.toBeVisible();
  });
});
