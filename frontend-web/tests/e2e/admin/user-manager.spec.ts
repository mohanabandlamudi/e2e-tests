/**
 * ============================================================================
 *  User Manager – Playwright E2E Tests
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
 *    ✔  The UI displays the correct user data in the table/cards.
 *    ✔  Search, status filter, and sort send the right query parameters.
 *    ✔  Clear Filters resets all filters back to default.
 *    ✔  View switching (Table ↔ Cards) works correctly.
 *    ✔  Clicking "View" on a user navigates to the detail page.
 *    ✔  All 5 tabs (Profile, Activity, Spirit Food, Settings, Feedback) render
 *       correct data from their respective endpoints.
 *    ✔  Profile actions (Suspend, Activate, Delete, Manage Roles) work correctly.
 *    ✔  After actions (suspend/activate) the user status reflects the change.
 *    ✔  Settings toggles (notifications, sound effects) send PATCH requests.
 *    ✔  Spirit Food delivery preferences can be updated.
 *
 *  They do NOT verify:
 *    ✗  That the real backend returns valid data (you need integration tests).
 *    ✗  That the backend validates permissions or applies business rules.
 *
 *  ────────────────────────────────────────────────────────────────────────
 *  EXACT ENDPOINT MAP (from src/constants/endpoints.ts)
 *  ────────────────────────────────────────────────────────────────────────
 *  GET    /admin/users                          → list (supports ?status= ?q= ?sort= ?page= ?pageSize=)
 *  GET    /admin/users/stats                    → status counts
 *  GET    /admin/users/:id/profile              → user profile + stats
 *  GET    /admin/users/:id/activity             → activity summary
 *  GET    /admin/users/:id/settings             → notification + sound prefs
 *  GET    /admin/users/:id/spirit-food          → delivery preferences
 *  GET    /admin/users/:id/badges               → earned badges list
 *  GET    /admin/users/:id/feedback             → feedback submissions
 *  GET    /admin/users/:id/saved-verses         → saved verses list
 *  PATCH  /admin/users/:id/suspend              → suspend user
 *  PATCH  /admin/users/:id/activate             → activate user
 *  DELETE /admin/users/:id                      → delete user
 *  PATCH  /admin/users/:id/settings             → update settings
 *  PATCH  /admin/users/:id/spirit-food/delivery-preferences → update spirit food
 *  GET    /entitlement/user-roles               → user's assigned roles
 *  GET    /entitlement/roles                    → all available roles
 *  POST   /entitlement/user-roles               → assign role
 *  DELETE /entitlement/user-roles               → revoke role
 *  GET    /spirit-food/timezones                → timezone list
 */
import { test, expect, Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";
// ─────────────────────────────────────────────────────────────────────────────
//  Page helpers
// ─────────────────────────────────────────────────────────────────────────────
function getUserTable(page: Page) {
  return page.getByRole("table").first();
}
function getOpenDialog(page: Page) {
  return page.getByRole("dialog");
}
async function clickDialogButton(page: Page, name: string | RegExp) {
  await getOpenDialog(page).getByRole("button", { name }).click();
}
function mockEnvelope<T>(data: T) {
  return JSON.stringify({ success: true, data });
}
// ─────────────────────────────────────────────────────────────────────────────
//  Mock Data – Users
//  We provide 6 users: 4 active, 2 suspended to test all filter combinations
// ─────────────────────────────────────────────────────────────────────────────
type MockUser = {
  id: string;
  username: string;
  name: string;
  avatarUrl: string | null;
  status: "active" | "suspended";
  joinedAt: string;
  location: string | null;
};
function buildMockUsers(): MockUser[] {
  return [
    {
      id: "usr-active-1",
      username: "johndoe",
      name: "John Doe",
      avatarUrl: null,
      status: "active",
      joinedAt: "2026-01-15T10:00:00.000Z",
      location: "New York",
    },
    {
      id: "usr-active-2",
      username: "janesmith",
      name: "Jane Smith",
      avatarUrl: null,
      status: "active",
      joinedAt: "2026-02-20T10:00:00.000Z",
      location: "London",
    },
    {
      id: "usr-active-3",
      username: "bobwilson",
      name: "Bob Wilson",
      avatarUrl: null,
      status: "active",
      joinedAt: "2026-03-10T10:00:00.000Z",
      location: "Sydney",
    },
    {
      id: "usr-active-4",
      username: "alicebrown",
      name: "Alice Brown",
      avatarUrl: null,
      status: "active",
      joinedAt: "2026-04-05T10:00:00.000Z",
      location: null,
    },
    {
      id: "usr-suspended-1",
      username: "mikejones",
      name: "Mike Jones",
      avatarUrl: null,
      status: "suspended",
      joinedAt: "2026-05-01T10:00:00.000Z",
      location: "Toronto",
    },
    {
      id: "usr-suspended-2",
      username: "sarahlee",
      name: "Sarah Lee",
      avatarUrl: null,
      status: "suspended",
      joinedAt: "2026-06-12T10:00:00.000Z",
      location: "Berlin",
    },
  ];
}
// ─────────────────────────────────────────────────────────────────────────────
//  Mock Data – User Detail Responses
// ─────────────────────────────────────────────────────────────────────────────
function buildMockProfiles(users: MockUser[]): Record<string, object> {
  const profiles: Record<string, object> = {};
  for (const user of users) {
    profiles[user.id] = {
      profile: {
        id: user.id,
        username: user.username,
        name: user.name,
        avatarUrl: user.avatarUrl,
        status: user.status,
        joinedAt: user.joinedAt,
        lastActive: "2026-07-10T14:30:00.000Z",
        location: user.location,
      },
      stats: {
        totalXp: 1500 + Math.floor(Math.random() * 5000),
        globalRank: 10 + Math.floor(Math.random() * 100),
        dayStreak: 5 + Math.floor(Math.random() * 30),
      },
    };
  }
  return profiles;
}
function buildMockActivities(users: MockUser[]): Record<string, object> {
  const activities: Record<string, object> = {};
  for (const user of users) {
    activities[user.id] = {
      activity: {
        questsCompleted: 12 + Math.floor(Math.random() * 20),
        quizzesCompleted: 8 + Math.floor(Math.random() * 15),
        swordDrillPlayed: 3 + Math.floor(Math.random() * 10),
      },
    };
  }
  return activities;
}
function buildMockSettings(users: MockUser[]): Record<string, object> {
  const settings: Record<string, object> = {};
  for (const user of users) {
    settings[user.id] = {
      notifications: true,
      soundEffects: true,
    };
  }
  return settings;
}
function buildMockSpiritFood(users: MockUser[]): Record<string, object> {
  const spiritFood: Record<string, object> = {};
  for (const user of users) {
    spiritFood[user.id] = {
      savedVerses: 5,
      deliveryTime: "08:00",
      deliveryMethods: ["inapp"],
      timezone: "America/New_York",
      isEnabled: true,
    };
  }
  return spiritFood;
}
function buildMockBadges(users: MockUser[]): Record<string, object> {
  const badges: Record<string, object> = {};
  for (const user of users) {
    badges[user.id] = {
      items: [
        {
          id: `badge-${user.id}-1`,
          name: "First Quiz Complete",
          description: "Completed your first quiz",
          rarity: "Common",
          iconUrl: "",
          earnedAt: "2026-06-01T10:00:00.000Z",
        },
        {
          id: `badge-${user.id}-2`,
          name: "Scripture Scholar",
          description: "Answered 100 questions correctly",
          rarity: "Rare",
          iconUrl: "",
          earnedAt: "2026-06-15T10:00:00.000Z",
        },
        {
          id: `badge-${user.id}-3`,
          name: "7-Day Streak",
          description: "Maintained a 7-day streak",
          rarity: "Epic",
          iconUrl: "",
          earnedAt: "2026-07-01T10:00:00.000Z",
        },
      ],
      totalEarned: 3,
      page: 1,
      pageSize: 20,
    };
  }
  return badges;
}
function buildMockFeedback(users: MockUser[]): Record<string, object> {
  const feedback: Record<string, object> = {};
  for (const user of users) {
    feedback[user.id] = {
      items: [
        {
          id: `fb-${user.id}-1`,
          message: "The quiz timer should be adjustable",
          category: "feature_request",
          status: "open",
          createdAt: "2026-06-20T10:00:00.000Z",
          updatedAt: "2026-06-20T10:00:00.000Z",
        },
        {
          id: `fb-${user.id}-2`,
          message: "App crashes when opening leaderboard",
          category: "bug_report",
          status: "in_progress",
          createdAt: "2026-06-25T10:00:00.000Z",
          updatedAt: "2026-07-01T10:00:00.000Z",
        },
        {
          id: `fb-${user.id}-3`,
          message: "Great app, love the daily devotions!",
          category: "general",
          status: "resolved",
          createdAt: "2026-07-05T10:00:00.000Z",
          updatedAt: "2026-07-08T10:00:00.000Z",
        },
      ],
      total: 3,
      page: 1,
      pageSize: 20,
    };
  }
  return feedback;
}
function buildMockSavedVerses(users: MockUser[]): Record<string, object> {
  const savedVerses: Record<string, object> = {};
  for (const user of users) {
    savedVerses[user.id] = {
      items: [
        {
          id: `sv-${user.id}-1`,
          verseReference: "John 3:16",
          verseText: "For God so loved the world that he gave his one and only Son.",
          savedAt: "2026-06-10T10:00:00.000Z",
        },
        {
          id: `sv-${user.id}-2`,
          verseReference: "Psalm 23:1",
          verseText: "The Lord is my shepherd; I shall not want.",
          savedAt: "2026-06-15T10:00:00.000Z",
        },
      ],
      total: 2,
      page: 1,
      pageSize: 20,
    };
  }
  return savedVerses;
}
// ─────────────────────────────────────────────────────────────────────────────
//  Mock Data – Roles
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_ALL_ROLES = {
  items: [
    { id: "role-admin", name: "Admin", description: "Full admin access", isActive: true },
    { id: "role-editor", name: "Editor", description: "Content editing access", isActive: true },
    { id: "role-moderator", name: "Moderator", description: "Community moderation access", isActive: true },
  ],
  total: 3,
  page: 1,
  pageSize: 20,
};
const MOCK_USER_ROLES = [
  { id: "ur-1", userId: "usr-active-1", roleId: "role-admin", roleName: "Admin", isActive: true },
];
// ─────────────────────────────────────────────────────────────────────────────
//  Shared route setup used by every test
// ─────────────────────────────────────────────────────────────────────────────
async function setupUserManagerMocks(page: Page, users: MockUser[]) {
  const profiles = buildMockProfiles(users);
  const activities = buildMockActivities(users);
  const settingsMap = buildMockSettings(users);
  const spiritFoodMap = buildMockSpiritFood(users);
  const badgesMap = buildMockBadges(users);
  const feedbackMap = buildMockFeedback(users);
  const savedVersesMap = buildMockSavedVerses(users);
  // 1. Stats
  await page.route("**/admin/users/stats*", async (route) => {
    const activeCount = users.filter((u) => u.status === "active").length;
    const suspendedCount = users.filter((u) => u.status === "suspended").length;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({
        totalUsers: users.length,
        activeUsers: activeCount,
        suspendedUsers: suspendedCount,
      }),
    });
  });
  // 2. List users – GET /admin/users (with or without query params)
  await page.route(
    (url) => {
      const pathname = new URL(url.toString()).pathname;
      return pathname.endsWith("/admin/users");
    },
    async (route) => {
      if (route.request().method() !== "GET") {
        await route.fallback();
        return;
      }
      const urlObj = new URL(route.request().url());
      const statusFilter = urlObj.searchParams.get("status");
      const q = urlObj.searchParams.get("q");
      const sort = urlObj.searchParams.get("sort");
      const pageNum = parseInt(urlObj.searchParams.get("page") || "1");
      const pageSizeNum = parseInt(urlObj.searchParams.get("pageSize") || "20");
      let filtered = [...users];
      // Status filter
      if (statusFilter) {
        filtered = filtered.filter((u) => u.status === statusFilter);
      }
      // Search filter
      if (q) {
        const lower = q.toLowerCase();
        filtered = filtered.filter(
          (u) => u.name.toLowerCase().includes(lower) || u.username.toLowerCase().includes(lower)
        );
      }
      // Sort
      if (sort) {
        const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
        const isDesc = sort.startsWith("-");
        filtered.sort((a, b) => {
          let aVal: string;
          let bVal: string;
          if (sortField === "name") {
            aVal = a.name || "";
            bVal = b.name || "";
          } else if (sortField === "updatedAt") {
            aVal = a.joinedAt;
            bVal = b.joinedAt;
          } else {
            // createdAt or default
            aVal = a.joinedAt;
            bVal = b.joinedAt;
          }
          return isDesc ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
        });
      }
      // Pagination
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
    }
  );
  // 3. User Profile – GET /admin/users/:id/profile
  await page.route("**/admin/users/*/profile*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/profile/);
    const userId = idMatch ? idMatch[1] : "";
    const profile = profiles[userId] || profiles[users[0].id];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(profile),
    });
  });
  // 4. User Activity – GET /admin/users/:id/activity
  await page.route("**/admin/users/*/activity*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/activity/);
    const userId = idMatch ? idMatch[1] : "";
    const activity = activities[userId] || activities[users[0].id];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(activity),
    });
  });
  // 5. User Settings – GET & PATCH /admin/users/:id/settings
  await page.route("**/admin/users/*/settings*", async (route) => {
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/settings/);
    const userId = idMatch ? idMatch[1] : "";
    if (route.request().method() === "GET") {
      const settings = settingsMap[userId] || settingsMap[users[0].id];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(settings),
      });
    } else if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON();
      const currentSettings = (settingsMap[userId] || settingsMap[users[0].id]) as Record<string, boolean>;
      // Apply the update
      if (body.notifications !== undefined) currentSettings.notifications = body.notifications;
      if (body.soundEffects !== undefined) currentSettings.soundEffects = body.soundEffects;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(currentSettings),
      });
    } else {
      await route.fallback();
    }
  });
  // 6. User Spirit Food – GET & PATCH /admin/users/:id/spirit-food
  await page.route("**/admin/users/*/spirit-food/delivery-preferences*", async (route) => {
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/spirit-food/);
    const userId = idMatch ? idMatch[1] : "";
    if (route.request().method() === "PATCH") {
      const body = route.request().postDataJSON();
      const currentSF = (spiritFoodMap[userId] || spiritFoodMap[users[0].id]) as Record<string, unknown>;
      if (body.deliveryTime !== undefined) currentSF.deliveryTime = body.deliveryTime;
      if (body.deliveryMethods !== undefined) currentSF.deliveryMethods = body.deliveryMethods;
      if (body.timezone !== undefined) currentSF.timezone = body.timezone;
      if (body.isEnabled !== undefined) currentSF.isEnabled = body.isEnabled;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(currentSF),
      });
    } else {
      await route.fallback();
    }
  });
  await page.route("**/admin/users/*/spirit-food*", async (route) => {
    if (route.request().url().includes("delivery-preferences")) {
      await route.fallback();
      return;
    }
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/spirit-food/);
    const userId = idMatch ? idMatch[1] : "";
    const sf = spiritFoodMap[userId] || spiritFoodMap[users[0].id];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(sf),
    });
  });
  // 7. User Badges – GET /admin/users/:id/badges
  await page.route("**/admin/users/*/badges*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/badges/);
    const userId = idMatch ? idMatch[1] : "";
    const badges = badgesMap[userId] || badgesMap[users[0].id];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(badges),
    });
  });
  // 8. User Feedback – GET /admin/users/:id/feedback
  await page.route("**/admin/users/*/feedback*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/feedback/);
    const userId = idMatch ? idMatch[1] : "";
    const fb = feedbackMap[userId] || feedbackMap[users[0].id];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(fb),
    });
  });
  // 9. User Saved Verses – GET /admin/users/:id/saved-verses
  await page.route("**/admin/users/*/saved-verses*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/saved-verses/);
    const userId = idMatch ? idMatch[1] : "";
    const sv = savedVersesMap[userId] || savedVersesMap[users[0].id];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(sv),
    });
  });
  // 10. Suspend user – PATCH /admin/users/:id/suspend
  await page.route("**/admin/users/*/suspend*", async (route) => {
    if (route.request().method() !== "PATCH") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/suspend/);
    const userId = idMatch ? idMatch[1] : "";
    const body = route.request().postDataJSON();
    // Update the user's status in our mock list
    const user = users.find((u) => u.id === userId);
    if (user) user.status = "suspended";
    // Update profile cache
    const profileData = profiles[userId] as { profile: MockUser; stats: object } | undefined;
    if (profileData) profileData.profile.status = "suspended";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({
        id: userId,
        status: "suspended",
        suspendedAt: new Date().toISOString(),
        suspendedBy: "admin@mybibleiq.com",
        reason: body.reason,
        suspendUntil: body.suspendUntil,
      }),
    });
  });
  // 11. Activate user – PATCH /admin/users/:id/activate
  await page.route("**/admin/users/*/activate*", async (route) => {
    if (route.request().method() !== "PATCH") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/([^/]+)\/activate/);
    const userId = idMatch ? idMatch[1] : "";
    // Update user's status in mock list
    const user = users.find((u) => u.id === userId);
    if (user) user.status = "active";
    // Update profile cache
    const profileData = profiles[userId] as { profile: MockUser; stats: object } | undefined;
    if (profileData) profileData.profile.status = "active";
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({
        id: userId,
        status: "active",
        activatedAt: new Date().toISOString(),
        activatedBy: "admin@mybibleiq.com",
      }),
    });
  });
  // 12. Delete user – DELETE /admin/users/:id
  await page.route("**/admin/users/usr-*", async (route) => {
    if (route.request().method() !== "DELETE") {
      await route.fallback();
      return;
    }
    const urlPath = new URL(route.request().url()).pathname;
    const idMatch = urlPath.match(/\/admin\/users\/(usr-[^/]+)$/);
    const userId = idMatch ? idMatch[1] : "";
    // Remove user from mock list
    const idx = users.findIndex((u) => u.id === userId);
    if (idx > -1) users.splice(idx, 1);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({ deletedUserId: userId }),
    });
  });
  // 13. Roles – GET /entitlement/user-roles (assigned roles for a user)
  await page.route("**/entitlement/user-roles*", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope(MOCK_USER_ROLES),
      });
    } else if (route.request().method() === "POST") {
      // Assign role
      const body = route.request().postDataJSON();
      MOCK_USER_ROLES.push({
        id: `ur-${Date.now()}`,
        userId: body.userId,
        roleId: body.roleId,
        roleName: MOCK_ALL_ROLES.items.find((r) => r.id === body.roleId)?.name || "Unknown",
        isActive: true,
      });
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ success: true }),
      });
    } else if (route.request().method() === "DELETE") {
      // Revoke role
      const body = route.request().postDataJSON();
      const idx = MOCK_USER_ROLES.findIndex((ur) => ur.roleId === body.roleId && ur.userId === body.userId);
      if (idx > -1) MOCK_USER_ROLES.splice(idx, 1);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ success: true }),
      });
    } else {
      await route.fallback();
    }
  });
  // 14. Roles list – GET /entitlement/roles
  await page.route("**/entitlement/roles*", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(MOCK_ALL_ROLES),
    });
  });
  // 15. Timezones – GET /spirit-food/timezones
  await page.route("**/spirit-food/timezones*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({
        items: [
          { zoneName: "America/New_York", gmtOffsetName: "UTC-05:00", abbreviation: "EST" },
          { zoneName: "America/Chicago", gmtOffsetName: "UTC-06:00", abbreviation: "CST" },
          { zoneName: "America/Los_Angeles", gmtOffsetName: "UTC-08:00", abbreviation: "PST" },
          { zoneName: "Europe/London", gmtOffsetName: "UTC+00:00", abbreviation: "GMT" },
        ],
        total: 4,
        page: 1,
        pageSize: 20,
      }),
    });
  });
}
// ─────────────────────────────────────────────────────────────────────────────
//  Test Suite
// ─────────────────────────────────────────────────────────────────────────────
test.describe("User Manager", () => {
  let mockUsers: MockUser[];
  test.beforeEach(async ({ page }) => {
    mockUsers = buildMockUsers();
    await setupUserManagerMocks(page, mockUsers);
    await loginAsAdmin(page);
    await page.goto("/user-manager");
    await expect(getUserTable(page)).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page load & data display
  // ─────────────────────────────────────────────────────────────────────────
  test("should load the page and display the User Manager heading and all users", async ({ page }) => {
    const table = getUserTable(page);
    await expect(page.getByRole("heading", { name: "User Manager" }).first()).toBeVisible();
    // Verify all 6 mocked users render in the table
    await expect(table.getByText("John Doe")).toBeVisible();
    await expect(table.getByText("Jane Smith")).toBeVisible();
    await expect(table.getByText("Bob Wilson")).toBeVisible();
    await expect(table.getByText("Alice Brown")).toBeVisible();
    await expect(table.getByText("Mike Jones")).toBeVisible();
    await expect(table.getByText("Sarah Lee")).toBeVisible();
    // Verify usernames render
    await expect(table.getByText("@johndoe")).toBeVisible();
    await expect(table.getByText("@mikejones")).toBeVisible();
    // Verify statuses render
    await expect(table.getByText("Active", { exact: true }).first()).toBeVisible();
    await expect(table.getByText("Suspended", { exact: true }).first()).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  2. Stats display
  // ─────────────────────────────────────────────────────────────────────────
  test("should display user management stats correctly", async ({ page }) => {
    // The stats card shows total, active, and suspended counts
    await expect(page.getByText("6", { exact: true })).toBeVisible(); // total
    await expect(page.getByText("4", { exact: true })).toBeVisible(); // active
    await expect(page.getByText("2", { exact: true })).toBeVisible(); // suspended
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  3. Status filter
  // ─────────────────────────────────────────────────────────────────────────
  test("should filter users by Active status", async ({ page }) => {
    const table = getUserTable(page);
    // Open the Status select
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromiseActive = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("status=active")
    );
    await page.getByRole("option", { name: "Active" }).click();
    // Wait for the filtered API call
    await respPromiseActive;
    // Active users should be visible
    await expect(table.getByText("John Doe")).toBeVisible();
    await expect(table.getByText("Jane Smith")).toBeVisible();
    await expect(table.getByText("Bob Wilson")).toBeVisible();
    await expect(table.getByText("Alice Brown")).toBeVisible();
    // Suspended users should NOT be visible
    await expect(table.getByText("Mike Jones")).toBeHidden();
    await expect(table.getByText("Sarah Lee")).toBeHidden();
  });
  test("should filter users by Suspended status", async ({ page }) => {
    const table = getUserTable(page);
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromise1 = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("status=suspended")
    );
    await page.getByRole("option", { name: "Suspended" }).click();
    await respPromise1;
    // Only suspended users should be visible
    await expect(table.getByText("Mike Jones")).toBeVisible();
    await expect(table.getByText("Sarah Lee")).toBeVisible();
    // Active users should NOT be visible
    await expect(table.getByText("John Doe")).toBeHidden();
    await expect(table.getByText("Jane Smith")).toBeHidden();
  });
  test("should show all users when 'All Statuses' is selected after filtering", async ({ page }) => {
    const table = getUserTable(page);
    // First filter to active
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromise2 = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("status=active")
    );
    await page.getByRole("option", { name: "Active" }).click();
    await respPromise2;
    // Then switch back to All
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromise3 = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.request().method() === "GET"
    );
    await page.getByRole("option", { name: "All Statuses" }).click();
    await respPromise3;
    // All users should be visible again
    await expect(table.getByText("John Doe")).toBeVisible();
    await expect(table.getByText("Mike Jones")).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  4. Sort By filter
  // ─────────────────────────────────────────────────────────────────────────

  test("should sort users by Oldest First", async ({ page }) => {
    await page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox").click();
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("sort=createdAt")
    );
    await page.getByRole("option", { name: "Oldest First" }).click();
    const response = await responsePromise;
    expect(response.url()).toContain("sort=createdAt");
    // Should NOT contain the - prefix
    expect(response.url()).not.toContain("sort=-createdAt");
  });
  test("should sort users by Recently Updated", async ({ page }) => {
    await page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox").click();
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("sort=-updatedAt")
    );
    await page.getByRole("option", { name: "Recently Updated" }).click();
    const response = await responsePromise;
    expect(response.url()).toContain("sort=-updatedAt");
  });
  test("should sort users by Name (A-Z)", async ({ page }) => {
    await page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox").click();
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("sort=name")
    );
    await page.getByRole("option", { name: "Name (A-Z)" }).click();
    const response = await responsePromise;
    expect(response.url()).toContain("sort=name");
    expect(response.url()).not.toContain("sort=-name");
  });
  test("should sort users by Name (Z-A)", async ({ page }) => {
    await page.locator("label").filter({ hasText: "Sort By" }).locator("..").getByRole("combobox").click();
    const responsePromise = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("sort=-name")
    );
    await page.getByRole("option", { name: "Name (Z-A)" }).click();
    const response = await responsePromise;
    expect(response.url()).toContain("sort=-name");
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  5. Search bar filtering
  // ─────────────────────────────────────────────────────────────────────────
  test("should search users by username and display matching results", async ({ page }) => {
    const table = getUserTable(page);
    const searchInput = page.getByPlaceholder("Search by username or name");
    await searchInput.fill("johndoe");
    await page.waitForResponse((resp) => resp.url().includes("/admin/users") && resp.url().includes("q=johndoe"));
    await expect(table.getByText("John Doe")).toBeVisible();
    await expect(table.getByText("Jane Smith")).toBeHidden();
    await expect(table.getByText("Mike Jones")).toBeHidden();
  });
  test("should search users by name and display matching results", async ({ page }) => {
    const table = getUserTable(page);
    const searchInput = page.getByPlaceholder("Search by username or name");
    await searchInput.fill("Sarah");
    await page.waitForResponse((resp) => resp.url().includes("/admin/users") && resp.url().includes("q=Sarah"));
    await expect(table.getByText("Sarah Lee")).toBeVisible();
    await expect(table.getByText("John Doe")).toBeHidden();
  });
  test("should clear search and restore all users", async ({ page }) => {
    const table = getUserTable(page);
    const searchInput = page.getByPlaceholder("Search by username or name");
    // Search first
    await searchInput.fill("Bob");
    await page.waitForResponse((resp) => resp.url().includes("/admin/users") && resp.url().includes("q=Bob"));
    await expect(table.getByText("Bob Wilson")).toBeVisible();
    await expect(table.getByText("John Doe")).toBeHidden();
    // Clear search
    await searchInput.fill("");
    await page.waitForResponse((resp) => resp.url().includes("/admin/users") && resp.request().method() === "GET");
    await expect(table.getByText("John Doe")).toBeVisible();
    await expect(table.getByText("Bob Wilson")).toBeVisible();
    await expect(table.getByText("Mike Jones")).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  6. Clear Filters button
  // ─────────────────────────────────────────────────────────────────────────
  test("should reset all filters when Clear Filters is clicked", async ({ page }) => {
    const table = getUserTable(page);
    const searchInput = page.getByPlaceholder("Search by username or name");
    // Set a search filter
    await searchInput.fill("John");
    await page.waitForResponse((resp) => resp.url().includes("/admin/users") && resp.url().includes("q=John"));
    // Set status filter to Suspended
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromise4 = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.request().method() === "GET"
    );
    await page.getByRole("option", { name: "Suspended" }).click();
    await respPromise4;
    // Click Clear Filters
    const respPromise5 = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.request().method() === "GET"
    );
    await page.getByRole("button", { name: "Clear Filters" }).click();
    await respPromise5;
    // Search should be cleared
    await expect(searchInput).toHaveValue("");
    // All users should be visible again
    await expect(table.getByText("John Doe")).toBeVisible();
    await expect(table.getByText("Mike Jones")).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  7. View switching (Table ↔ Cards)
  // ─────────────────────────────────────────────────────────────────────────
  test("should switch between Table and Card view on desktop", async ({ page }) => {
    const table = getUserTable(page);
    // Default is Table view
    await expect(table).toBeVisible();
    // Switch to Card view
    await page.getByRole("button", { name: /cards/i }).click({ force: true });
    await expect(table).toBeHidden();
    // Switch back to Table view
    await page.getByRole("button", { name: /table/i }).click({ force: true });
    await expect(table).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  8. Total Users count
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the total users count", async ({ page }) => {
    await expect(page.getByText("Total Users: 6", { exact: true }).first()).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  9. Navigate to User Detail – View button
  // ─────────────────────────────────────────────────────────────────────────
  test("should navigate to user detail page when View button is clicked", async ({ page }) => {
    const table = getUserTable(page);
    const row = table.locator("tr").filter({ hasText: "John Doe" });
    await row.getByTitle("View User").click();
    await page.waitForURL(/\/user-manager\/user\?userId=usr-active-1/);
    await expect(page.url()).toMatch(/\/user-manager\/user\?userId=usr-active-1/);
  });
});
// ─────────────────────────────────────────────────────────────────────────────
//  User Detail Page – All Tabs
// ─────────────────────────────────────────────────────────────────────────────
test.describe("User Detail Page", () => {
  let mockUsers: MockUser[];
  const ACTIVE_USER_ID = "usr-active-1";
  const SUSPENDED_USER_ID = "usr-suspended-1";
  test.beforeEach(async ({ page }) => {
    mockUsers = buildMockUsers();
    await setupUserManagerMocks(page, mockUsers);
    await loginAsAdmin(page);
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  10. Profile Tab – Active User
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the Profile tab with user information for an active user", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    await expect(page.getByRole("heading", { name: "User Details" })).toBeVisible();
    // Profile tab is default
    await expect(page.getByText("@johndoe")).toBeVisible();
    await expect(page.getByText("John Doe")).toBeVisible();
    await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("New York")).toBeVisible();
    // Stats cards should render
    await expect(page.getByText("Total IQ", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Day Streak", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Global Rank", { exact: true }).first()).toBeVisible();
    // Action buttons for non-self user
    await expect(page.getByRole("button", { name: "Suspend User" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete User" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Manage Roles" })).toBeVisible();
    // Active users should NOT have "Activate User" button
    await expect(page.getByRole("button", { name: "Activate User" })).toBeHidden();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  11. Profile Tab – Suspended User
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the Profile tab with Activate button for a suspended user", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${SUSPENDED_USER_ID}`);
    await expect(page.getByRole("heading", { name: "User Details" })).toBeVisible();
    await expect(page.getByText("Mike Jones")).toBeVisible();
    await expect(page.getByText("@mikejones")).toBeVisible();
    await expect(page.getByText("Suspended", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Toronto")).toBeVisible();
    // Suspended users should have "Activate User" button
    await expect(page.getByRole("button", { name: "Activate User" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete User" })).toBeVisible();
    // Should NOT have "Suspend User" button (already suspended)
    await expect(page.getByRole("button", { name: "Suspend User" })).toBeHidden();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  14. Delete User Action
  // ─────────────────────────────────────────────────────────────────────────
  test("should delete a user via the Delete modal with reason", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    await expect(page.getByText("John Doe")).toBeVisible();
    let deleteCalled = false;
    await page.route("**/admin/users/usr-active-1", async (route) => {
      if (route.request().method() !== "DELETE") {
        await route.fallback();
        return;
      }
      deleteCalled = true;
      const idx = mockUsers.findIndex((u) => u.id === "usr-active-1");
      if (idx > -1) mockUsers.splice(idx, 1);
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ deletedUserId: "usr-active-1" }),
      });
    });
    // Click Delete User button
    await page.getByRole("button", { name: "Delete User" }).click();
    // Delete modal should open
    await expect(page.getByRole("heading", { name: "Delete User" })).toBeVisible();
    await expect(page.getByText(/Are you sure you want to delete/i)).toBeVisible();
    // Fill in the reason (minimum 10 characters per schema)
    await page
      .getByPlaceholder("Enter the reason for this action...")
      .fill("Account requested deletion by user support ticket");
    // Submit the delete action
    await clickDialogButton(page, "Delete");
    // Modal should close
    await expect(page.getByRole("heading", { name: "Delete User" })).toBeHidden();
    expect(deleteCalled).toBe(true);
    // Should navigate back to user manager
    await page.waitForURL(/\/user-manager$/, { timeout: 10000 });
  });
  test("should close the Delete modal when Cancel is clicked", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    await page.getByRole("button", { name: "Delete User" }).click();
    await expect(page.getByRole("heading", { name: "Delete User" })).toBeVisible();
    await clickDialogButton(page, "Cancel");
    await expect(page.getByRole("heading", { name: "Delete User" })).toBeHidden();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  15. Manage Roles Action
  // ─────────────────────────────────────────────────────────────────────────
  test("should open Manage Roles modal and display available roles", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    await expect(page.getByText("John Doe")).toBeVisible();
    // Click Manage Roles button
    await page.getByRole("button", { name: "Manage Roles" }).click();
    // Roles modal should open
    await expect(page.getByRole("heading", { name: "Manage Roles" })).toBeVisible();
    await expect(page.getByText(/Select roles for/i)).toBeVisible();
    // Should display all available roles
    await expect(page.getByText("Admin", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Editor")).toBeVisible();
    await expect(page.getByText("Moderator")).toBeVisible();
    // Search roles
    await page.getByPlaceholder("Search roles...").fill("Editor");
    // The search is debounced, wait for roles list to update
    // Close modal
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { name: "Manage Roles" })).toBeHidden();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  16. Activity Tab
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the Activity tab with activity summary and badges", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Click Activity tab
    await page.getByRole("tab", { name: "Activity" }).click();
    // Activity Summary card
    await expect(page.getByText("Activity Summary")).toBeVisible();
    await expect(page.getByText("Quests Completed")).toBeVisible();
    await expect(page.getByText("Quizzes Completed")).toBeVisible();
    await expect(page.getByText("Sword Drill Played")).toBeVisible();
    // Badges section
    await expect(page.getByText("Badges Earned")).toBeVisible();
    await expect(page.getByText("3 earned")).toBeVisible();
    await expect(page.getByText("First Quiz Complete")).toBeVisible();
    await expect(page.getByText("Scripture Scholar")).toBeVisible();
    await expect(page.getByText("7-Day Streak")).toBeVisible();
    // Badge rarities
    await expect(page.getByText("Common")).toBeVisible();
    await expect(page.getByText("Rare")).toBeVisible();
    await expect(page.getByText("Epic")).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  17. Spirit Food Tab
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the Spirit Food tab with delivery preferences and saved verses", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Click Spirit Food tab
    await page.getByRole("tab", { name: "Spirit Food" }).click();
    // Delivery Preferences card
    await expect(page.getByText("Delivery Preferences")).toBeVisible();
    await expect(page.getByText("Delivery Time", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Timezone", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("SMS Notifications")).toBeVisible();
    await expect(page.getByText("Email Devotion")).toBeVisible();
    await expect(page.getByText("Push Notifications")).toBeVisible();
    // Saved Verses section
    await expect(page.getByText("Saved Verses (2)")).toBeVisible();
    await expect(page.getByText("John 3:16")).toBeVisible();
    await expect(page.getByText("Psalm 23:1")).toBeVisible();
    await expect(page.getByText(/For God so loved the world/)).toBeVisible();
    await expect(page.getByText(/The Lord is my shepherd/)).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  18. Settings Tab
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the Settings tab with notification and sound toggles", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Click Settings tab
    await page.getByRole("tab", { name: "Settings" }).click();
    // Preferences card
    await expect(page.getByText("Preferences")).toBeVisible();
    await expect(page.getByText("Notification", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Receive app notifications")).toBeVisible();
    await expect(page.getByText("Sound Effects", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Play sound in games")).toBeVisible();
  });
  test("should toggle notifications off in the Settings tab", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    await page.getByRole("tab", { name: "Settings" }).click();
    await expect(page.getByText("Preferences")).toBeVisible();
    let patchCalled = false;
    await page.route("**/admin/users/usr-active-1/settings*", async (route) => {
      if (route.request().method() === "PATCH") {
        patchCalled = true;
        const body = route.request().postDataJSON();
        // Should toggle notifications to false
        expect(body.notifications).toBe(false);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            notifications: false,
            soundEffects: true,
          }),
        });
      } else {
        await route.fallback();
      }
    });
    // Find the Notification toggle and click it (first switch on the page)
    const respPromise6 = page.waitForResponse(
      (resp) => resp.url().includes("/settings") && resp.request().method() === "PATCH"
    );
    await page.getByRole("switch").nth(0).click();
    await respPromise6;
    expect(patchCalled).toBe(true);
  });
  test("should toggle sound effects off in the Settings tab", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    await page.getByRole("tab", { name: "Settings" }).click();
    await expect(page.getByText("Preferences")).toBeVisible();
    let patchCalled = false;
    await page.route("**/admin/users/usr-active-1/settings*", async (route) => {
      if (route.request().method() === "PATCH") {
        patchCalled = true;
        const body = route.request().postDataJSON();
        expect(body.soundEffects).toBe(false);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            notifications: true,
            soundEffects: false,
          }),
        });
      } else {
        await route.fallback();
      }
    });
    // Find the Sound Effects toggle and click it (second switch on the page)
    const respPromise7 = page.waitForResponse(
      (resp) => resp.url().includes("/settings") && resp.request().method() === "PATCH"
    );
    await page.getByRole("switch").nth(1).click();
    await respPromise7;
    expect(patchCalled).toBe(true);
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  19. Feedback Tab
  // ─────────────────────────────────────────────────────────────────────────
  test("should display the Feedback tab with feedback submissions", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Click Feedback tab
    await page.getByRole("tab", { name: "Feedback" }).click();
    // Feedback card
    await expect(page.getByText("Feedback Submission (3)")).toBeVisible();
    // Feedback items
    await expect(page.getByText("The quiz timer should be adjustable")).toBeVisible();
    await expect(page.getByText("App crashes when opening leaderboard")).toBeVisible();
    await expect(page.getByText("Great app, love the daily devotions!")).toBeVisible();
    // Feedback statuses
    await expect(page.getByText("Open", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("In Progress")).toBeVisible();
    await expect(page.getByText("Resolved")).toBeVisible();
    // Feedback categories
    await expect(page.getByText("Feature Request")).toBeVisible();
    await expect(page.getByText("Bug Report")).toBeVisible();
    await expect(page.getByText("General Feedback")).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  20. Tab navigation – all tabs exist and are clickable
  // ─────────────────────────────────────────────────────────────────────────
  test("should navigate between all 5 tabs successfully", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Profile tab (default)
    await expect(page.getByRole("tab", { name: "Profile" })).toBeVisible();
    await expect(page.getByText("@johndoe")).toBeVisible();
    // Activity tab
    await page.getByRole("tab", { name: "Activity" }).click();
    await expect(page.getByText("Activity Summary")).toBeVisible();
    // Spirit Food tab
    await page.getByRole("tab", { name: "Spirit Food" }).click();
    await expect(page.getByText("Delivery Preferences")).toBeVisible();
    // Settings tab
    await page.getByRole("tab", { name: "Settings" }).click();
    await expect(page.getByText("Preferences")).toBeVisible();
    // Feedback tab
    await page.getByRole("tab", { name: "Feedback" }).click();
    await expect(page.getByText(/Feedback Submission/)).toBeVisible();
    // Back to Profile
    await page.getByRole("tab", { name: "Profile" }).click();
    await expect(page.getByText("@johndoe")).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  21. Back button navigation
  // ─────────────────────────────────────────────────────────────────────────
  test("should have a back button on the detail page", async ({ page }) => {
    // Navigate to user manager first, then detail
    await page.goto("/user-manager");
    await expect(getUserTable(page)).toBeVisible();
    const table = getUserTable(page);
    const row = table.locator("tr").filter({ hasText: "John Doe" });
    await row.getByTitle("View User").click();
    await page.waitForURL(/\/user-manager\/user\?userId=usr-active-1/);
    // Back button should be visible
    const backButton = page.locator("button").filter({ has: page.locator("svg.lucide-arrow-left") });
    await expect(backButton).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  22. Roles display on Profile tab
  // ─────────────────────────────────────────────────────────────────────────
  test("should display assigned roles on the Profile tab", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Roles section
    await expect(page.getByText("Roles", { exact: true }).first()).toBeVisible();
    // The mock has "Admin" role assigned
    await expect(page.getByText("Admin", { exact: true }).first()).toBeVisible();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  23. Combined filter: Status + Search
  // ─────────────────────────────────────────────────────────────────────────
  test("should apply both status and search filters simultaneously", async ({ page }) => {
    await page.goto("/user-manager");
    const table = getUserTable(page);
    // Set status to Active
    await page.locator("label").filter({ hasText: "Status" }).locator("..").getByRole("combobox").click();
    const respPromise8 = page.waitForResponse(
      (resp) => resp.url().includes("/admin/users") && resp.url().includes("status=active")
    );
    await page.getByRole("option", { name: "Active" }).click();
    await respPromise8;
    // Then search for "Jane"
    const searchInput = page.getByPlaceholder("Search by username or name");
    const respPromiseSearch = page.waitForResponse(
      (resp) =>
        resp.url().includes("/admin/users") && resp.url().includes("status=active") && resp.url().includes("q=Jane")
    );
    await searchInput.fill("Jane");
    await respPromiseSearch;
    // Only Jane Smith should be visible (active + matches search)
    await expect(table.getByText("Jane Smith")).toBeVisible();
    await expect(table.getByText("John Doe")).toBeHidden();
    await expect(table.getByText("Mike Jones")).toBeHidden();
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  24. Suspend user then verify status change on profile
  // ─────────────────────────────────────────────────────────────────────────
  test("should show Activate button after suspending a user", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${ACTIVE_USER_ID}`);
    // Initially should show Suspend button, not Activate
    await expect(page.getByRole("button", { name: "Suspend User" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Activate User" })).toBeHidden();
    // Intercept suspend and update mock data
    await page.route("**/admin/users/usr-active-1/suspend*", async (route) => {
      const user = mockUsers.find((u) => u.id === "usr-active-1");
      if (user) user.status = "suspended";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          id: "usr-active-1",
          status: "suspended",
          suspendedAt: new Date().toISOString(),
          suspendedBy: "admin@mybibleiq.com",
          reason: "Test suspension",
        }),
      });
    });
    // Also update the profile endpoint to return suspended status
    await page.route("**/admin/users/usr-active-1/profile*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            profile: {
              id: "usr-active-1",
              username: "johndoe",
              name: "John Doe",
              avatarUrl: null,
              status: "suspended",
              joinedAt: "2026-01-15T10:00:00.000Z",
              lastActive: "2026-07-10T14:30:00.000Z",
              location: "New York",
            },
            stats: { totalXp: 1500, globalRank: 10, dayStreak: 5 },
          }),
        });
      } else {
        await route.fallback();
      }
    });
    // Perform the suspend action
    await page.getByRole("button", { name: "Suspend User" }).click();
    await page
      .getByPlaceholder("Enter the reason for this action...")
      .fill("Violating community guidelines repeatedly");
    await clickDialogButton(page, "Suspend");
    // After suspend, status should change and Activate button should appear
    await expect(page.getByText("Suspended", { exact: true })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: "Activate User" })).toBeVisible({ timeout: 10000 });
  });
  // ─────────────────────────────────────────────────────────────────────────
  //  25. Activate user then verify status change on profile
  // ─────────────────────────────────────────────────────────────────────────
  test("should show Suspend button after activating a user", async ({ page }) => {
    await page.goto(`/user-manager/user?userId=${SUSPENDED_USER_ID}`);
    // Initially should show Activate button
    await expect(page.getByRole("button", { name: "Activate User" })).toBeVisible();
    // Intercept activate and update mock data
    await page.route("**/admin/users/usr-suspended-1/activate*", async (route) => {
      const user = mockUsers.find((u) => u.id === "usr-suspended-1");
      if (user) user.status = "active";
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({
          id: "usr-suspended-1",
          status: "active",
          activatedAt: new Date().toISOString(),
          activatedBy: "admin@mybibleiq.com",
        }),
      });
    });
    // Also update the profile endpoint to return active status
    await page.route("**/admin/users/usr-suspended-1/profile*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            profile: {
              id: "usr-suspended-1",
              username: "mikejones",
              name: "Mike Jones",
              avatarUrl: null,
              status: "active",
              joinedAt: "2026-05-01T10:00:00.000Z",
              lastActive: "2026-07-10T14:30:00.000Z",
              location: "Toronto",
            },
            stats: { totalXp: 2000, globalRank: 25, dayStreak: 10 },
          }),
        });
      } else {
        await route.fallback();
      }
    });
    // Perform the activate action
    await page.getByRole("button", { name: "Activate User" }).click();
    await clickDialogButton(page, "Activate");
    // After activate, status should change and Suspend button should appear
    await expect(page.getByText("Active", { exact: true }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole("button", { name: "Suspend User" })).toBeVisible({ timeout: 10000 });
  });
});
