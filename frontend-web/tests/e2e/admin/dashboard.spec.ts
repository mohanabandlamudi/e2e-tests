import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";

test.describe("Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    // ----------------------------------------------------
    // DEFAULT: MOCK ALL DASHBOARD ENDPOINTS (Last 30 days)
    // ----------------------------------------------------

    // User Activity Mocks
    await page.route("**/admin/analytics/user-activity/summary*", async (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.get("timePeriod") === "last_7_days") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: {
              totalRegisteredUsers: 900, // Different number for 7 days
              newUsersInPeriod: 10,
              growthRate: 1.2,
              growthPeriodLabel: "vs Last week",
              quizCompletions: { count: 50 },
              questCompletions: { count: 20 },
              feedback: { totalFeedback: 15, averageRating: 4.8, negativeFeedbackInPeriod: 1 },
            },
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            totalRegisteredUsers: 15432,
            newUsersInPeriod: 42,
            growthRate: 5.2,
            growthPeriodLabel: "vs Last month",
            quizCompletions: { count: 320 },
            questCompletions: { count: 180 },
            feedback: { totalFeedback: 95, averageRating: 4.2, negativeFeedbackInPeriod: 8 },
          },
        }),
      });
    });

    await page.route("**/admin/analytics/user-activity/registrations-and-growth*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            newRegistrations: 42,
            growthRate: 12.5,
            currentPeriodNewUsers: 42,
            previousPeriodNewUsers: 37,
            periodLabel: "Last 30 days",
          },
        }),
      });
    });

    await page.route("**/admin/analytics/user-activity/top-scorers*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            topScorers: [
              { rank: 1, userId: "user-1", name: "Alice Johnson", username: "alice", bibleIQScore: 980 },
              { rank: 2, userId: "user-2", name: "Bob Smith", username: "bob", bibleIQScore: 920 },
            ],
          },
        }),
      });
    });

    await page.route("**/admin/analytics/user-activity/users-by-location*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            locations: [
              { location: "United States", userCount: 500, percentage: 50 },
              { location: "United Kingdom", userCount: 200, percentage: 20 },
            ],
            totalUsers: 1000,
          },
        }),
      });
    });

    // Group Engagement Mocks
    await page.route("**/admin/analytics/group-engagement/most-active-groups*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            items: [
              {
                groupId: "grp-1",
                groupName: "Youth Group Alpha",
                memberCount: 25,
                activityScore: 98,
                quizCompletions: 150,
                questCompletions: 80,
                assignmentParticipationRate: 78,
              },
            ],
            total: 1,
            page: 1,
            pageSize: 5,
          },
        }),
      });
    });

    // Content Performance Mocks
    await page.route("**/admin/analytics/content-performance/most-popular-quizzes*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            items: [{ quizTypeId: "quiz-1", title: "Old Testament Trivia", completions: 210, averageScore: 85 }],
            total: 1,
            page: 1,
            pageSize: 5,
          },
        }),
      });
    });

    await page.route("**/admin/analytics/content-performance/most-popular-quests*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            items: [
              {
                questTypeId: "quest-1",
                title: "Psalms Journey",
                completions: 120,
                dropOffPercentage: 12,
                averageProgress: 88,
              },
            ],
            total: 1,
            page: 1,
            pageSize: 5,
          },
        }),
      });
    });

    await page.route("**/admin/analytics/content-performance/high-abandon-rate*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            items: [{ questTypeId: "quest-2", title: "Revelation Deep Dive", dropOffPercentage: 45 }],
            total: 1,
            page: 1,
            pageSize: 5,
          },
        }),
      });
    });

    // Feedback Sentiments Mocks
    await page.route("**/admin/analytics/feedback/summary*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            totalFeedback: 95,
            averageRating: 4.2,
            bugReportsCount: 12,
            negativeFeedbackCount: 8,
            timePeriod: "last_30_days",
          },
        }),
      });
    });

    await page.route("**/admin/analytics/feedback/category-breakdown*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { categories: [{ category: "general", label: "General Feedback", count: 45 }] },
        }),
      });
    });

    await page.route("**/admin/analytics/feedback/recent*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            items: [
              {
                feedbackId: "fb-1",
                userId: "user-1",
                userName: "Alice Johnson",
                date: "2026-06-01T10:00:00.000Z",
                category: "general",
                categoryLabel: "General Feedback",
                rating: 5,
                message: "Great app experience!",
              },
            ],
            total: 1,
            page: 1,
            pageSize: 5,
          },
        }),
      });
    });

    // Perform Login
    await loginAsAdmin(page);
  });

  test("should load the dashboard and verify all tabs and components", async ({ page }) => {
    // Verify Dashboard header
    await expect(page.getByRole("heading", { name: "Dashboard", exact: true }).first()).toBeVisible();

    // ----------------------------------------------------
    // TAB 1: USER ACTIVITY (Default Tab)
    // ----------------------------------------------------
    await expect(page.getByText("15,432")).toBeVisible(); // Metric card

    // Check Top Scorers component
    await expect(page.getByText("Alice Johnson")).toBeVisible();
    await expect(page.getByText("980")).toBeVisible();

    // Check Users by Location component
    await expect(page.getByText("United States")).toBeVisible();

    // ----------------------------------------------------
    // TAB 2: GROUP ENGAGEMENT
    // ----------------------------------------------------
    await page.getByRole("tab", { name: /Group Engagement/i }).click();
    await expect(page.getByText("Youth Group Alpha")).toBeVisible();

    // ----------------------------------------------------
    // TAB 3: CONTENT PERFORMANCE
    // ----------------------------------------------------
    await page.getByRole("tab", { name: /Content Performance/i }).click();
    await expect(page.getByText("Old Testament Trivia")).toBeVisible();
    await expect(page.getByText("Psalms Journey")).toBeVisible();
    await expect(page.getByText("Revelation Deep Dive")).toBeVisible();

    // ----------------------------------------------------
    // TAB 4: FEEDBACK SENTIMENTS
    // ----------------------------------------------------
    await page.getByRole("tab", { name: /Feedback Sentiments/i }).click();

    // There are two "General Feedback" texts (one in the breakdown chart, one in the recent feedback list)
    // We use .first() to prevent Playwright's strict mode from crashing the test.
    await expect(page.getByText("General Feedback").first()).toBeVisible();
    await expect(page.getByText("Great app experience!")).toBeVisible();
  });

  test("should update data when time period is changed", async ({ page }) => {
    // Wait for the dashboard to load initially
    await expect(page.getByText("15,432")).toBeVisible();

    // Open the Time Period select dropdown (placeholder or current value is usually accessible)
    // In shadcn, the select trigger has role="combobox"
    await page.getByRole("combobox").first().click();

    // Select "Last 7 days" from the dropdown options
    await page.getByRole("option", { name: "Last 7 days" }).click();

    // Verify the UI updates to reflect the new mocked data (total users = 900)
    await expect(page.getByText("900")).toBeVisible();

    // Verify that the old data is no longer visible
    await expect(page.getByText("15,432")).not.toBeVisible();
  });

  test("should display empty states gracefully", async ({ page }) => {
    // Override the default mocks with empty data arrays for the lists
    await page.route("**/admin/analytics/group-engagement/most-active-groups*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { items: [], total: 0, page: 1, pageSize: 5 } }),
      });
    });
    await page.route("**/admin/analytics/content-performance/most-popular-quizzes*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { items: [], total: 0, page: 1, pageSize: 5 } }),
      });
    });
    await page.route("**/admin/analytics/content-performance/most-popular-quests*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { items: [], total: 0, page: 1, pageSize: 5 } }),
      });
    });
    await page.route("**/admin/analytics/content-performance/high-abandon-rate*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { items: [], total: 0, page: 1, pageSize: 5 } }),
      });
    });

    // Reload the page to ensure the new overridden mocks take effect for the initial mount
    await page.reload();

    // Check Group Engagement Tab
    await page.getByRole("tab", { name: /Group Engagement/i }).click();
    // The "No items found" text should be visible because the list is empty
    await expect(page.getByText("No items found")).toBeVisible();

    // Check Content Performance Tab
    await page.getByRole("tab", { name: /Content Performance/i }).click();
    // Since there are 3 widgets here that are empty, we expect "No items found" to appear multiple times
    await expect(page.getByText("No items found").first()).toBeVisible();
  });

  test("should not crash completely on API 500 error", async ({ page }) => {
    // Override the summary endpoint to return a 500 error
    await page.route("**/admin/analytics/user-activity/summary*", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Internal Server Error" }),
      });
    });

    await page.reload();

    // Even though the summary stats failed, the page header should still render
    await expect(page.getByRole("heading", { name: "Dashboard", exact: true }).first()).toBeVisible();

    // The other components that did NOT fail (like Top Scorers) should still render their data
    await expect(page.getByText("Alice Johnson")).toBeVisible();
  });

  test("should navigate to user profile when a top scorer is clicked", async ({ page }) => {
    // Top scorers is on the default User Activity tab
    await expect(page.getByText("Alice Johnson")).toBeVisible();

    // Click on the user's name or row
    await page.getByText("Alice Johnson").click();

    // Verify the URL changes to the user manager profile page
    await expect(page).toHaveURL(/\/user-manager\/user\?userId=user-1/);
  });
});
