import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";

test.describe("Bible Manager", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/bible-manager");

    // Wait for the main heading to ensure the page has loaded
    await expect(page.getByRole("heading", { name: "Bible Manager" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page Load & Layout
  // ─────────────────────────────────────────────────────────────────────────

  test("should render the page headings and form fields", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Upload Translation" })).toBeVisible();

    // Check Format Radio Group
    await expect(page.getByText("Lockman (.txt)", { exact: true })).toBeVisible();
    await expect(page.getByText("CSV", { exact: true })).toBeVisible();

    // Default to Lockman format - meaning Lockman formatting rules alert should be visible
    await expect(page.getByText("Lockman Formatting Rules", { exact: true })).toBeVisible();

    // Inputs
    await expect(page.getByLabel("Bible ID")).toBeVisible();
    await expect(page.getByLabel("Language Code")).toBeVisible();
    await expect(page.getByLabel("Version Code")).toBeVisible();
    await expect(page.getByLabel("Version Name")).toBeVisible();

    // Submit button
    await expect(page.getByRole("button", { name: "Upload" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. Format Selection Interactivity
  // ─────────────────────────────────────────────────────────────────────────

  test("should toggle informational alerts based on selected format", async ({ page }) => {
    // Default is lockman
    await expect(page.getByText("Lockman Formatting Rules", { exact: true })).toBeVisible();
    await expect(page.getByText("Need a template?", { exact: true })).not.toBeVisible();

    // Switch to CSV
    await page.getByText("CSV", { exact: true }).click();
    await expect(page.getByText("Lockman Formatting Rules", { exact: true })).not.toBeVisible();
    await expect(page.getByText("Need a template?", { exact: true })).toBeVisible();

    // Switch back
    await page.getByText("Lockman (.txt)", { exact: true }).click();
    await expect(page.getByText("Lockman Formatting Rules", { exact: true })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Form Validation
  // ─────────────────────────────────────────────────────────────────────────

  test("should prevent submission if required fields are empty", async ({ page }) => {
    let apiCalled = false;
    await page.route("**/admin/bible/ingest", async (route) => {
      apiCalled = true;
      await route.fallback();
    });

    // Try submitting without filling out any data
    await page.getByRole("button", { name: "Upload" }).click();

    // Give it a moment to potentially fail validation
    await page.waitForTimeout(500);

    // Ensure the API was not called
    expect(apiCalled).toBe(false);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  4. Successful Submission
  // ─────────────────────────────────────────────────────────────────────────

  test("should successfully submit the form and show a success toast", async ({ page }) => {
    await page.route("**/admin/bible/ingest", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: {
              uploadedChunksCount: 1189,
            },
          }),
        });
      } else {
        await route.fallback();
      }
    });

    // Fill form
    await page.locator('input[type="file"]').setInputFiles({
      name: "dummy-bible.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("dummy lockman content"),
    });
    await page.getByLabel("Bible ID").fill("nasb-1995");
    await page.getByLabel("Version Code").fill("NASB");
    await page.getByLabel("Version Name").fill("New American Standard Bible");

    await page.getByRole("button", { name: "Upload" }).click();

    // Assert Toast
    await expect(
      page.getByText("Successfully processed 1189 chapters. The AI is now processing the verses in the background.")
    ).toBeVisible();

    // Button reverts back (isSubmitting false)
    await expect(page.getByRole("button", { name: "Upload" })).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  5. Error Handling
  // ─────────────────────────────────────────────────────────────────────────

  test("should handle API errors and show an error toast", async ({ page }) => {
    await page.route("**/admin/bible/ingest", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 400,
          contentType: "application/json",
          body: JSON.stringify({ message: "Invalid Lockman file format" }),
        });
      } else {
        await route.fallback();
      }
    });

    // Fill form
    await page.locator('input[type="file"]').setInputFiles({
      name: "dummy-bible.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("dummy lockman content"),
    });
    await page.getByLabel("Bible ID").fill("nasb-1995");
    await page.getByLabel("Version Code").fill("NASB");
    await page.getByLabel("Version Name").fill("New American Standard Bible");

    await page.getByRole("button", { name: "Upload" }).click();

    // Assert Toast
    await expect(page.getByText("Invalid Lockman file format")).toBeVisible();
  });
});
