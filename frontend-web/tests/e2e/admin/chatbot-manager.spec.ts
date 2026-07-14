import { test, expect, Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";

function mockEnvelope<T>(data: T) {
  return JSON.stringify({ success: true, data });
}

// ─────────────────────────────────────────────────────────────────────────────
//  Mock Data
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_CONFIG = {
  id: "cfg-1",
  name: "MyBibleIQ Bot",
  tagline: "Always here to help",
  welcomeMessage: "Hello! How can I help you today?",
  enabled: true,
  position: "BOTTOM_RIGHT",
  showOnPages: ["dashboard", "quizzes"],
  leftAvatar: "https://example.com/left.png",
  rightAvatar: "https://example.com/right.png",
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

const MOCK_QUICK_ACTIONS = [
  {
    id: "qa-1",
    label: "What is MyBibleIQ?",
    actionType: "SEND_MESSAGE",
    payload: "What is MyBibleIQ?",
    icon: "Info",
    displayOrder: 1,
    enabled: true,
  },
  {
    id: "qa-2",
    label: "Need Help",
    actionType: "OPEN_LINK",
    payload: "https://example.com/help",
    icon: "HelpCircle",
    displayOrder: 2,
    enabled: true,
  },
];

const MOCK_RESPONSES = {
  items: [
    {
      id: "resp-1",
      category: "GENERAL_HELP",
      question: "How do I reset my password?",
      answer: "Go to settings and click reset.",
      keywords: ["password", "reset"],
      enabled: true,
      createdAt: "2024-01-01T00:00:00Z",
      updatedAt: "2024-01-01T00:00:00Z",
    },
    {
      id: "resp-2",
      category: "ACCOUNT_SETTINGS",
      question: "App is crashing",
      answer: "Please reinstall the app.",
      keywords: ["crash", "bug"],
      enabled: false,
      createdAt: "2024-01-02T00:00:00Z",
      updatedAt: "2024-01-02T00:00:00Z",
    },
  ],
  total: 2,
  page: 1,
  pageSize: 20,
  totalPages: 1,
};

const MOCK_STATS = {
  totalConversations: 1500,
  activeUsers: 300,
  averageRating: 4.5,
  messagesSent: 4500,
  topCategories: [
    { category: "GENERAL_HELP", count: 800 },
    { category: "ACCOUNT_SETTINGS", count: 700 },
  ],
};

const MOCK_TOTAL_CONVERSATIONS = {
  total: 1500,
  trend: 12.5,
  history: [
    { date: "2024-01-01", count: 100 },
    { date: "2024-01-02", count: 150 },
  ],
};

const MOCK_AVG_RESPONSE_TIME = {
  averageSeconds: 2.5,
  trend: -0.5,
  history: [
    { date: "2024-01-01", time: 3.0 },
    { date: "2024-01-02", time: 2.0 },
  ],
};

const MOCK_MOST_ASKED = {
  items: [
    { question: "How do I reset my password?", count: 500, category: "GENERAL_HELP" },
    { question: "App is crashing", count: 300, category: "ACCOUNT_SETTINGS" },
  ],
};

const MOCK_CONVERSATIONS = {
  items: [
    {
      id: "conv-1",
      userId: "user-1",
      userName: "John Doe",
      status: "ACTIVE",
      messageCount: 5,
      startedAt: "2024-01-01T10:00:00Z",
      lastMessageAt: "2024-01-01T10:05:00Z",
    },
    {
      id: "conv-2",
      userId: "user-2",
      userName: "Jane Smith",
      status: "RESOLVED",
      messageCount: 12,
      startedAt: "2024-01-02T11:00:00Z",
      lastMessageAt: "2024-01-02T11:20:00Z",
    },
  ],
  total: 2,
  page: 1,
  pageSize: 20,
  totalPages: 1,
};

const MOCK_CONV_STATS = {
  total: 2,
  active: 1,
  resolved: 1,
  abandoned: 0,
};

// ─────────────────────────────────────────────────────────────────────────────
//  Setup Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function setupMocks(page: Page) {
  // Config
  await page.route("**/admin/chatbot-manager/config", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ config: MOCK_CONFIG }),
      });
    } else {
      await route.fallback();
    }
  });

  // Quick Actions
  await page.route("**/admin/chatbot-manager/quick-actions*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ quickActions: MOCK_QUICK_ACTIONS }),
      });
    } else {
      await route.fallback();
    }
  });

  // Responses
  await page.route("**/admin/chatbot-manager/responses*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_RESPONSES) });
    } else {
      await route.fallback();
    }
  });

  // Analytics
  await page.route("**/admin/chatbot-manager/stats", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_STATS) });
  });
  await page.route("**/admin/chatbot-manager/analytics/total-conversations", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_TOTAL_CONVERSATIONS) });
  });
  await page.route("**/admin/chatbot-manager/analytics/avg-response-time", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_AVG_RESPONSE_TIME) });
  });
  await page.route("**/admin/chatbot-manager/analytics/most-asked-questions", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_MOST_ASKED) });
  });

  // Conversations
  await page.route("**/admin/chatbot-manager/conversations*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_CONVERSATIONS) });
    } else {
      await route.fallback();
    }
  });
  await page.route("**/admin/chatbot-manager/conversation-stats", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope(MOCK_CONV_STATS) });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
//  Test Suite
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Chatbot Manager", () => {
  test.beforeEach(async ({ page }) => {
    await setupMocks(page);
    await loginAsAdmin(page);
    await page.goto("/chatbot-manager");
    await expect(page.getByRole("heading", { name: "Chatbot Manager" })).toBeVisible();
  });

  test("should render the page heading and all tabs", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "Configuration" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Quick Actions" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Response Library" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Conversation Logs" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Analytics" })).toBeVisible();

    // Verify content on each tab
    await expect(page.getByRole("heading", { name: "Basic Settings" })).toBeVisible();

    await page.getByRole("tab", { name: "Quick Actions" }).click();
    await expect(page.getByRole("heading", { name: "Manage Quick Actions" })).toBeVisible();

    await page.getByRole("tab", { name: "Response Library" }).click();
    await expect(page.getByRole("heading", { name: "Response Library", exact: true })).toBeVisible();

    await page.getByRole("tab", { name: "Conversation Logs" }).click();
    await expect(page.getByPlaceholder("Search by name or username")).toBeVisible();

    await page.getByRole("tab", { name: "Analytics" }).click();
    await expect(page.getByRole("heading", { name: "Most Asked Questions" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Configuration Tab
  // ─────────────────────────────────────────────────────────────────────────

  test("should load Configuration tab with pre-filled mock data and allow save", async ({ page }) => {
    // We are on Configuration by default.
    await expect(page.getByPlaceholder("Enter chatbot name")).toHaveValue("MyBibleIQ Bot");
    await expect(page.getByPlaceholder("Enter tagline")).toHaveValue("Always here to help");
    await expect(page.getByPlaceholder("Welcome message")).toHaveValue("Hello! How can I help you today?");

    // Verify position is Bottom Right (the button for Bottom Right should be highlighted)
    // Based on ChatbotConfigurationTab, it renders button with text "Bottom Right"
    await expect(page.getByRole("button", { name: "Bottom Right" })).toBeVisible();

    let saveCalled = false;
    await page.route("**/admin/chatbot-manager/config", async (route) => {
      if (route.request().method() === "PUT") {
        saveCalled = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ config: MOCK_CONFIG }),
        });
      } else {
        await route.fallback();
      }
    });

    // Make a change to enable the save button
    await page.getByPlaceholder("Enter chatbot name").fill("MyBibleIQ Bot Updated");

    // Save button should now be visible/enabled
    const saveBtn = page.getByRole("button", { name: "Save Changes" });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();

    expect(saveCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. Quick Actions Tab
  // ─────────────────────────────────────────────────────────────────────────

  test("should load Quick Actions and allow saving", async ({ page }) => {
    await page.getByRole("tab", { name: "Quick Actions" }).click();

    // The inputs for the quick actions should be rendered
    // QA-1
    await expect(page.locator('input[value="What is MyBibleIQ?"]')).toBeVisible();
    // QA-2
    await expect(page.locator('input[value="Need Help"]')).toBeVisible();

    let qaSaveCalled = false;
    await page.route("**/admin/chatbot-manager/quick-actions", async (route) => {
      if (route.request().method() === "PUT") {
        qaSaveCalled = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ quickActions: MOCK_QUICK_ACTIONS }),
        });
      } else {
        await route.fallback();
      }
    });

    // Make a change
    await page.locator('input[value="Need Help"]').fill("Help Needed");

    // Change order by drag and drop
    const dragHandle1 = page.locator(".cursor-grab").nth(0);
    const dragHandle2 = page.locator(".cursor-grab").nth(1);
    await dragHandle1.dragTo(dragHandle2);

    const saveBtn = page.getByRole("button", { name: "Save Changes" });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();

    expect(qaSaveCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Response Library Tab
  // ─────────────────────────────────────────────────────────────────────────

  test("should search entries and filter by category", async ({ page }) => {
    const localMockItems = [...MOCK_RESPONSES.items];

    await page.route("**/admin/chatbot-manager/responses*", async (route) => {
      if (route.request().method() === "GET") {
        const url = new URL(route.request().url());
        const search = url.searchParams.get("q")?.toLowerCase() || "";
        const category = url.searchParams.get("category");

        let filtered = localMockItems;
        if (search) {
          filtered = filtered.filter((i) => i.question.toLowerCase().includes(search));
        }
        if (category) {
          filtered = filtered.filter((i) => i.category === category);
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_RESPONSES, items: filtered, total: filtered.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.getByRole("tab", { name: "Response Library" }).click();

    // Initial load
    await expect(page.getByText("How do I reset my password?").first()).toBeVisible();
    await expect(page.getByText("App is crashing").first()).toBeVisible();

    // Search
    await page.getByPlaceholder("Search by question or keyword").fill("reset");
    await expect(page.getByText("How do I reset my password?").first()).toBeVisible();
    await expect(page.getByText("App is crashing").first()).not.toBeVisible();

    // Filter by Category
    await page.getByPlaceholder("Search by question or keyword").fill("");
    await page.getByRole("combobox").first().click();
    await page.getByRole("option", { name: "Account Settings" }).click();

    await expect(page.getByText("How do I reset my password?").first()).not.toBeVisible();
    await expect(page.getByText("App is crashing").first()).toBeVisible();
  });

  test("should load Response Library and create a new response", async ({ page }) => {
    let localMockItems = [...MOCK_RESPONSES.items];

    // Override the GET intercept so it serves our dynamic list
    await page.route("**/admin/chatbot-manager/responses*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_RESPONSES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.getByRole("tab", { name: "Response Library" }).click();

    // Check table has "How do I reset my password?"
    await expect(page.getByText("How do I reset my password?").first()).toBeVisible();

    let createCalled = false;
    await page.route("**/admin/chatbot-manager/responses", async (route) => {
      if (route.request().method() === "POST") {
        createCalled = true;
        const reqData = JSON.parse(route.request().postData() || "{}");
        const newResponse = {
          id: "resp-new",
          ...reqData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        localMockItems = [newResponse, ...localMockItems];

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(newResponse),
        });
      } else {
        await route.fallback();
      }
    });

    // Click "Add Response"
    await page.getByRole("button", { name: "Add Response" }).click();

    // Fill form
    await expect(page.getByRole("heading", { name: "Create New Response" })).toBeVisible();
    await page.getByPlaceholder("Enter question or trigger phrase").fill("Where is the church?");
    await page.getByPlaceholder("Enter answer text").fill("It is located downtown.");

    // Select category
    await page.getByRole("combobox", { name: /Category/i }).click();
    await page.getByRole("option", { name: "General Help" }).click();

    // Add keyword
    await page.getByPlaceholder("Type a keyword and press enter").fill("location");
    await page.getByPlaceholder("Type a keyword and press enter").press("Enter");

    await page.getByRole("button", { name: "Create Response" }).click();

    // Form should close
    await expect(page.getByRole("heading", { name: "Create New Response" })).not.toBeVisible();

    expect(createCalled).toBe(true);

    // Verify it is visible in the table
    await expect(page.getByText("Where is the church?").first()).toBeVisible();
  });

  test("should edit an existing response", async ({ page }) => {
    const localMockItems = [...MOCK_RESPONSES.items];

    // Override the GET intercept
    await page.route("**/admin/chatbot-manager/responses*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_RESPONSES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.getByRole("tab", { name: "Response Library" }).click();

    let editCalled = false;
    await page.route("**/admin/chatbot-manager/responses/resp-1", async (route) => {
      if (route.request().method() === "PUT") {
        editCalled = true;
        const reqData = JSON.parse(route.request().postData() || "{}");
        const itemIndex = localMockItems.findIndex((i) => i.id === "resp-1");
        if (itemIndex > -1) {
          localMockItems[itemIndex] = { ...localMockItems[itemIndex], ...reqData };
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(localMockItems[itemIndex]),
        });
      } else {
        await route.fallback();
      }
    });

    // Click edit on the first row
    const row = page.getByRole("row", { name: /How do I reset my password\?/ });
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-pencil") })
      .click();

    await expect(page.getByRole("heading", { name: "Edit Response" })).toBeVisible();

    await page.getByPlaceholder("Enter question or trigger phrase").fill("How do I reset my password? - Updated");
    await page.getByRole("button", { name: "Update Response" }).click();

    await expect(page.getByRole("heading", { name: "Edit Response" })).not.toBeVisible();

    expect(editCalled).toBe(true);
    await expect(page.getByText("How do I reset my password? - Updated").first()).toBeVisible();
  });

  test("should open delete confirmation and handle deletion", async ({ page }) => {
    let localMockItems = [...MOCK_RESPONSES.items];

    await page.route("**/admin/chatbot-manager/responses*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_RESPONSES, items: localMockItems, total: localMockItems.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.getByRole("tab", { name: "Response Library" }).click();

    let deleteCalled = false;
    await page.route("**/admin/chatbot-manager/responses/resp-1", async (route) => {
      if (route.request().method() === "DELETE") {
        deleteCalled = true;
        localMockItems = localMockItems.filter((i) => i.id !== "resp-1");
        await route.fulfill({ status: 200, contentType: "application/json", body: mockEnvelope({ success: true }) });
      } else {
        await route.fallback();
      }
    });

    const row = page.getByRole("row", { name: /How do I reset my password\?/ });
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-trash-2") })
      .click();

    // Confirm dialog
    await expect(
      page.getByRole("heading", { name: "Delete this response" }).or(page.getByRole("heading", { name: /Delete/ }))
    ).toBeVisible();

    // Check specific shadcn button
    await page.getByRole("button", { name: "Delete" }).click();

    expect(deleteCalled).toBe(true);
    await expect(page.getByText("How do I reset my password?").first()).not.toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  4. Conversation Logs Tab
  // ─────────────────────────────────────────────────────────────────────────

  test("should render conversation logs", async ({ page }) => {
    await page.getByRole("tab", { name: "Conversation Logs" }).click();

    // Check for the mock data in the logs table
    await expect(page.getByText("John Doe").first()).toBeVisible();
    await expect(page.getByText("Jane Smith").first()).toBeVisible();
  });

  test("should search conversation logs and filter by status", async ({ page }) => {
    const localMockItems = [...MOCK_CONVERSATIONS.items];

    await page.route("**/admin/chatbot-manager/conversations*", async (route) => {
      if (route.request().method() === "GET") {
        const url = new URL(route.request().url());
        const search = url.searchParams.get("q")?.toLowerCase() || "";
        const status = url.searchParams.get("status");

        let filtered = localMockItems;
        if (search) {
          filtered = filtered.filter((i) => i.userName.toLowerCase().includes(search));
        }
        if (status) {
          filtered = filtered.filter((i) => i.status === status);
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ ...MOCK_CONVERSATIONS, items: filtered, total: filtered.length }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.getByRole("tab", { name: "Conversation Logs" }).click();

    // Initial load
    await expect(page.getByText("John Doe").first()).toBeVisible();
    await expect(page.getByText("Jane Smith").first()).toBeVisible();

    // Search
    await page.getByPlaceholder("Search by name or username").fill("John");
    await expect(page.getByText("John Doe").first()).toBeVisible();
    await expect(page.getByText("Jane Smith").first()).not.toBeVisible();

    // Filter by status
    await page.getByPlaceholder("Search by name or username").fill("");
    await page.getByRole("combobox").first().click();
    await page.getByRole("option", { name: "Resolved", exact: true }).click();

    await expect(page.getByText("John Doe").first()).not.toBeVisible();
    await expect(page.getByText("Jane Smith").first()).toBeVisible();
  });

  test("should view a conversation log details", async ({ page }) => {
    await page.getByRole("tab", { name: "Conversation Logs" }).click();

    let detailsCalled = false;
    await page.route("**/admin/chatbot-manager/conversations/conv-1*", async (route) => {
      if (route.request().method() === "GET") {
        detailsCalled = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            ...MOCK_CONVERSATIONS.items[0],
            messages: {
              items: [
                { id: "msg-1", role: "USER", content: "Hello", createdAt: "2024-01-01T10:00:00Z" },
                { id: "msg-2", role: "ASSISTANT", content: "Hi there!", createdAt: "2024-01-01T10:01:00Z" },
              ],
              total: 2,
              page: 1,
              pageSize: 20,
            },
          }),
        });
      } else {
        await route.fallback();
      }
    });

    // Click on row eye button
    const row = page.getByRole("row", { name: /John Doe/ });
    await row
      .getByRole("button")
      .filter({ has: page.locator("svg.lucide-eye") })
      .click();

    await expect(page.getByText("Hi there!")).toBeVisible();
    expect(detailsCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  5. Analytics Tab
  // ─────────────────────────────────────────────────────────────────────────

  test("should render analytics stats", async ({ page }) => {
    await page.getByRole("tab", { name: "Analytics" }).click();

    // The main stats charts should render data based on the API responses
    // Check that some specific titles or data from MOCK_STATS is visible
    await expect(page.getByText("Total Conversations", { exact: true }).first()).toBeVisible();

    // Based on MOCK_TOTAL_CONVERSATIONS, trend is 12.5%
    // Let's just check for the presence of the number
    await expect(page.getByText("1,500").first()).toBeVisible();
  });
});
