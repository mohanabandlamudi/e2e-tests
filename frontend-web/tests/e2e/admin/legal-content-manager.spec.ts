import { test, expect, type Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";

// Mock helper to wrap responses in the ApiResponseEnvelope format
function mockEnvelope<T>(data: T) {
  return JSON.stringify({
    success: true,
    data,
  });
}

// Pre-defined mock data for the 4 legal content types
const MOCK_LEGAL_CONTENT = {
  terms: {
    id: "uuid-terms",
    type: "terms",
    title: "Terms & Conditions",
    content: "# Terms & Conditions\n\nThese are the mock terms.",
    updatedAt: "2024-01-01T12:00:00.000Z",
  },
  privacy: {
    id: "uuid-privacy",
    type: "privacy",
    title: "Privacy Policy",
    content: "## Privacy Policy\n\nWe care about your mock privacy.",
    updatedAt: "2024-02-01T12:00:00.000Z",
  },
  about: {
    id: "uuid-about",
    type: "about",
    title: "About",
    content: "**About** mock content.",
    updatedAt: "2024-03-01T12:00:00.000Z",
  },
  twilio: {
    id: "uuid-twilio",
    type: "twilio",
    title: "Phone consent",
    content: "Phone mock consent details.",
    updatedAt: "2024-04-01T12:00:00.000Z",
  },
};

test.describe("Legal Content Manager", () => {
  test.beforeEach(async ({ page }) => {
    // Intercept GET requests for legal content
    await page.route("**/admin/app-content/*", async (route) => {
      if (route.request().method() !== "GET") {
        await route.fallback();
        return;
      }

      const url = route.request().url();
      const type = url.split("/").pop(); // gets 'terms', 'privacy', etc.

      if (type && type in MOCK_LEGAL_CONTENT) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(MOCK_LEGAL_CONTENT[type as keyof typeof MOCK_LEGAL_CONTENT]),
        });
      } else {
        await route.fallback();
      }
    });

    // Navigate to the manager page
    await loginAsAdmin(page);
    await page.goto("/legal-content-manager");

    // Wait for the main heading to ensure the page has loaded
    await expect(page.getByRole("heading", { name: "Legal Content Manager" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page Load & Layout
  // ─────────────────────────────────────────────────────────────────────────

  test("should render the page heading and all 4 tabs", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Legal Content Manager" })).toBeVisible();

    await expect(page.getByRole("tab", { name: "Terms & Conditions" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Privacy Policy" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "About" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Phone consent" })).toBeVisible();
  });

  test("should default to Terms & Conditions tab on load", async ({ page }) => {
    const termsTab = page.getByRole("tab", { name: "Terms & Conditions" });
    await expect(termsTab).toHaveAttribute("aria-selected", "true");

    // Check if the mock content for terms is visible
    await expect(page.getByRole("heading", { name: "Terms & Conditions" })).toBeVisible();
    await expect(page.getByText("These are the mock terms.")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. Display Mode & Empty States
  // ─────────────────────────────────────────────────────────────────────────

  test("should display the empty state when no content is returned", async ({ page }) => {
    // Override route to return empty content for terms
    await page.route("**/admin/app-content/terms", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ title: "", content: "" }), // Empty state
        });
      } else {
        await route.fallback();
      }
    });

    await page.reload();
    await expect(page.getByRole("heading", { name: "Legal Content Manager" })).toBeVisible();

    await expect(page.getByText("No preview content yet.")).toBeVisible();
    await expect(page.getByText("No saved version yet")).toBeVisible();
  });

  test("should display the markdown preview and last updated date when content exists", async ({ page }) => {
    // Date formatting in UI is MM/DD/YYYY. 2024-01-01 -> 01/01/2024
    await expect(page.getByText("Last updated: 01/01/2024")).toBeVisible();

    // The markdown h1 is converted to an HTML heading
    await expect(page.getByRole("heading", { name: "Terms & Conditions" })).toBeVisible();

    // Paragraph content
    await expect(page.getByText("These are the mock terms.")).toBeVisible();

    // Ensure the textarea is NOT visible in preview mode
    await expect(page.getByPlaceholder("Write content in markdown...")).not.toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Edit Mode & Interactivity
  // ─────────────────────────────────────────────────────────────────────────

  test("should open the edit form with pre-filled markdown content when Update Content is clicked", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Update Content" }).click();

    // Verify textarea appears and has the mock content
    const textarea = page.getByPlaceholder("Write content in markdown...");
    await expect(textarea).toBeVisible();
    await expect(textarea).toHaveValue(MOCK_LEGAL_CONTENT.terms.content);

    // Verify action buttons
    await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();

    // The Update Content button should disappear
    await expect(page.getByRole("button", { name: "Update Content" })).not.toBeVisible();
  });

  test("should close the edit form without saving when Cancel is clicked", async ({ page }) => {
    let saveCalled = false;
    await page.route("**/admin/app-content/terms", async (route) => {
      if (route.request().method() === "PUT") saveCalled = true;
      await route.fallback();
    });

    await page.getByRole("button", { name: "Update Content" }).click();

    const textarea = page.getByPlaceholder("Write content in markdown...");
    await expect(textarea).toBeVisible();

    // Modify content slightly
    await textarea.fill("Some changed text");

    // Click Cancel
    await page.getByRole("button", { name: "Cancel" }).click();

    // Verify we are back in preview mode
    await expect(textarea).not.toBeVisible();
    await expect(page.getByRole("button", { name: "Update Content" })).toBeVisible();

    // Value should revert to original state
    await expect(page.getByText("These are the mock terms.")).toBeVisible();
    expect(saveCalled).toBe(false);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  4. Tab Navigation
  // ─────────────────────────────────────────────────────────────────────────

  test("should fetch and render the correct content when switching to the Privacy Policy tab", async ({ page }) => {
    await page.getByRole("tab", { name: "Privacy Policy" }).click();

    // Wait for the new content to appear
    await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
    await expect(page.getByText("We care about your mock privacy.")).toBeVisible();
    await expect(page.getByText("Last updated: 02/01/2024")).toBeVisible();
  });

  test("should discard edit mode state when switching tabs", async ({ page }) => {
    await page.getByRole("button", { name: "Update Content" }).click();
    await expect(page.getByPlaceholder("Write content in markdown...")).toBeVisible();

    // Switch tab
    await page.getByRole("tab", { name: "About" }).click();

    // Verify we are not in edit mode on the new tab
    await expect(page.getByPlaceholder("Write content in markdown...")).not.toBeVisible();
    await expect(page.getByRole("button", { name: "Update Content" })).toBeVisible();

    // Verify the correct new content loaded
    await expect(page.getByText("About mock content.")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  5. Error Handling
  // ─────────────────────────────────────────────────────────────────────────

  test("should display error state and a Retry button when the API returns a 500 status", async ({ page }) => {
    // Override terms endpoint to fail
    await page.route("**/admin/app-content/terms", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "Internal Server Error" }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.reload();
    await expect(page.getByRole("heading", { name: "Legal Content Manager" })).toBeVisible();

    await expect(page.getByText("Failed to load content. Please try again.")).toBeVisible();

    // Click retry (it will fail again since the route override persists for the test)
    const retryBtn = page.getByRole("button", { name: "Retry" });
    await expect(retryBtn).toBeVisible();
    await retryBtn.click();

    // Error message should remain
    await expect(page.getByText("Failed to load content. Please try again.")).toBeVisible();
  });
});
