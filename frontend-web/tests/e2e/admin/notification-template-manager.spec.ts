/**
 * ============================================================================
 *  Notification Template Manager – Playwright E2E Tests
 * ============================================================================
 *
 *  HOW E2E TESTS WORK (Plain English for first-timers)
 *  ─────────────────────────────────────────────────────
 *  Playwright launches a real Chromium browser and controls it exactly the way
 *  a human user would: it clicks buttons, fills text fields, reads what is on
 *  screen, and checks that the page shows the right content.
 *
 *  Because we don't have a live backend running when tests execute, every
 *  network request the browser makes is intercepted by page.route(). We return
 *  hand-crafted "mock" JSON responses that look exactly like what the real
 *  backend would send. The browser never knows the difference.
 *
 *  CAN YOU TRUST THESE TESTS?
 *  ─────────────────────────────────────────────────────
 *  Yes – with an important caveat. These tests verify that:
 *    ✔  The page renders the right header, tabs, and template cards.
 *    ✔  Clicking "Edit" on a card opens the correct Sheet/form with the
 *        correct title, pre-filled body, and (conditionally) subject field.
 *    ✔  Saving calls the right PUT endpoint with the updated content.
 *    ✔  Available placeholders are listed in the edit form and the Insert
 *        button appends them to the body textarea.
 *    ✔  The Save button is disabled when required fields are empty.
 *    ✔  Clicking Cancel closes the form without triggering a save.
 *    ✔  Tab switching between Auth Templates and Spirit Food Templates works.
 *    ✔  Empty state is rendered correctly when no auth templates are returned.
 *    ✔  API error does not crash the page (graceful degradation).
 *
 *  ────────────────────────────────────────────────────────────────────────
 *  SELECTOR STRATEGY
 *  ────────────────────────────────────────────────────────────────────────
 *  The Card component (src/components/ui/card.tsx) renders each card as:
 *    <div data-slot="card" data-variant="default" class="... rounded-xl ...">
 *
 *  We use data-slot="card" to find individual template cards. This avoids
 *  the [class*='rounded-xl'] pitfall where the outer rounded-2xl wrapper
 *  container also matches because it contains the "rounded-xl" substring.
 *
 *  The Sheet component (src/components/ui/sheet.tsx) renders as:
 *    <div data-slot="sheet-content" role="dialog" ...>
 *
 *  ────────────────────────────────────────────────────────────────────────
 *  EXACT ENDPOINT MAP (from src/constants/endpoints.ts)
 *  ────────────────────────────────────────────────────────────────────────
 *  Auth Templates
 *  GET  /admin/notification-templates               → list of all auth templates
 *  GET  /admin/notification-templates/placeholders  → placeholder metadata per key
 *  PUT  /admin/notification-templates/:key          → upsert template (save)
 *  POST /admin/notification-templates/:key/preview  → render preview
 *
 *  Spirit Food Templates
 *  GET  /admin/config/delivery-templates            → sms / email / inapp templates
 *  GET  /admin/config/template-placeholders         → placeholder metadata per channel
 *  POST /admin/config/preview-template              → render preview (liquid template)
 *  PUT  /admin/config/sms-template                  → upsert SMS body
 *  PUT  /admin/config/email-template                → upsert Email subject + html
 *  PUT  /admin/config/inapp-template                → upsert InApp title + body
 */

import { test, expect, Page } from "@playwright/test";
import { loginAsAdmin } from "../utils/auth";

// ─────────────────────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────────────────────

function mockEnvelope<T>(data: T) {
  return JSON.stringify({ success: true, data });
}

/**
 * Find a template card whose title text matches `cardTitle`.
 *
 * The Card component renders: <div data-slot="card" …>
 * CardTitle renders: <div data-slot="card-title" …>{title}</div>
 *
 * We find the card by looking for a [data-slot="card"] element that contains
 * a [data-slot="card-title"] child whose text is the expected title.
 */
function getCardByTitle(page: Page, cardTitle: string) {
  return page
    .locator('[data-slot="card"]')
    .filter({ has: page.locator('[data-slot="card-title"]', { hasText: cardTitle }) });
}

// ─────────────────────────────────────────────────────────────────────────────
//  Mock data – Auth Templates
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_AUTH_TEMPLATES = [
  {
    key: "email_verification",
    channel: "email",
    subject: "Verify your email address",
    body: "Hello {{name}}, please verify your email by clicking {{link}}.",
    updatedAt: "2026-06-01T10:00:00Z",
    updatedBy: "user-1",
    updatedByName: "Admin User",
    updatedByUsername: "admin",
  },
  {
    key: "password_reset_otp",
    channel: "email",
    subject: "Reset your password",
    body: "Your password reset OTP is {{otp}}. It expires in 10 minutes.",
    updatedAt: "2026-06-05T12:00:00Z",
    updatedBy: "user-1",
    updatedByName: "Admin User",
    updatedByUsername: "admin",
  },
  {
    key: "phone_verification_otp",
    channel: "sms",
    // No subject for SMS channel
    body: "Your phone verification code is {{otp}}.",
    updatedAt: "2026-06-10T09:00:00Z",
    updatedBy: "user-2",
    updatedByName: "Editor User",
    updatedByUsername: "editor",
  },
];

const MOCK_AUTH_PLACEHOLDERS = [
  {
    key: "email_verification",
    channel: "email",
    description: "Email sent to new users to verify their email address.",
    placeholders: [
      { name: "Name", token: "{{name}}", description: "The user's display name", example: "John", required: true },
      { name: "Link", token: "{{link}}", description: "The verification link", example: "https://...", required: true },
    ],
  },
  {
    key: "password_reset_otp",
    channel: "email",
    description: "Email sent when a user requests a password reset.",
    placeholders: [
      { name: "OTP", token: "{{otp}}", description: "The one-time password code", example: "123456", required: true },
    ],
  },
  {
    key: "phone_verification_otp",
    channel: "sms",
    description: "SMS sent to verify user phone number.",
    placeholders: [
      { name: "OTP", token: "{{otp}}", description: "The one-time password code", example: "654321", required: true },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
//  Mock data – Spirit Food Templates
// ─────────────────────────────────────────────────────────────────────────────

const MOCK_SPIRIT_FOOD_TEMPLATES = {
  sms: "Your daily verse: {{verse_text}} — {{verse_reference}} ({{bible_version}})",
  email: {
    subject: "Your Daily Spirit Food – {{date}}",
    html: "<h1>Daily Verse</h1><p>{{verse_text}}</p><p>— {{verse_reference}}</p>",
  },
  inapp: {
    title: "Daily Verse",
    body: "{{verse_reference}}: {{verse_text}}",
  },
  defaultVersion: "NIV",
  versions: [{ code: "NIV", enabled: true }],
};

const MOCK_SPIRIT_FOOD_PLACEHOLDERS = {
  items: [
    {
      channel: "sms",
      description: "SMS delivery template for Spirit Food",
      placeholders: [
        {
          name: "Verse Text",
          token: "{{verse_text}}",
          description: "The full verse text",
          example: "For God so loved the world",
          required: true,
        },
        {
          name: "Verse Reference",
          token: "{{verse_reference}}",
          description: "The verse reference (e.g. John 3:16)",
          example: "John 3:16",
          required: true,
        },
        {
          name: "Bible Version",
          token: "{{bible_version}}",
          description: "Abbreviated bible version (e.g. NIV)",
          example: "NIV",
          required: false,
        },
      ],
    },
    {
      channel: "email",
      description: "Email delivery template for Spirit Food",
      placeholders: [
        {
          name: "Date",
          token: "{{date}}",
          description: "The delivery date",
          example: "Monday, 1 July 2026",
          required: true,
        },
        {
          name: "Verse Text",
          token: "{{verse_text}}",
          description: "The full verse text",
          example: "For God so loved the world",
          required: true,
        },
        {
          name: "Verse Reference",
          token: "{{verse_reference}}",
          description: "The verse reference",
          example: "John 3:16",
          required: true,
        },
      ],
    },
    {
      channel: "inapp",
      description: "Push notification delivery template for Spirit Food",
      placeholders: [
        {
          name: "Verse Reference",
          token: "{{verse_reference}}",
          description: "The verse reference",
          example: "John 3:16",
          required: true,
        },
        {
          name: "Verse Text",
          token: "{{verse_text}}",
          description: "The full verse text",
          example: "For God so loved the world",
          required: true,
        },
      ],
    },
  ],
  sample: {
    verse_text: "For God so loved the world that he gave his one and only Son.",
    verse_reference: "John 3:16",
    bible_version: "NIV",
    date: "Monday, 1 July 2026",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
//  Shared route setup
// ─────────────────────────────────────────────────────────────────────────────

async function setupAuthTemplateMocks(page: Page) {
  // Register the more specific /placeholders route FIRST so Playwright (LIFO)
  // checks it before the general /notification-templates handler.
  await page.route("**/admin/notification-templates/placeholders", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({ items: MOCK_AUTH_PLACEHOLDERS }),
    });
  });

  // GET /admin/notification-templates (list)
  await page.route("**/admin/notification-templates", async (route) => {
    if (route.request().method() !== "GET") {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope({ items: MOCK_AUTH_TEMPLATES }),
    });
  });
}

async function setupSpiritFoodTemplateMocks(page: Page) {
  // GET /admin/config/delivery-templates
  await page.route("**/admin/config/delivery-templates", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(MOCK_SPIRIT_FOOD_TEMPLATES),
    });
  });

  // GET /admin/config/template-placeholders
  await page.route("**/admin/config/template-placeholders", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: mockEnvelope(MOCK_SPIRIT_FOOD_PLACEHOLDERS),
    });
  });
}

async function setupAllMocks(page: Page) {
  await setupAuthTemplateMocks(page);
  await setupSpiritFoodTemplateMocks(page);
}

// ─────────────────────────────────────────────────────────────────────────────
//  Test Suite
// ─────────────────────────────────────────────────────────────────────────────

test.describe("Notification Template Manager", () => {
  test.beforeEach(async ({ page }) => {
    await setupAllMocks(page);
    await loginAsAdmin(page);
    await page.goto("/notification-template-manager");
    // Wait for the page heading AND at least one template card to confirm full render
    await expect(page.getByRole("heading", { name: "Notification Template Manager" })).toBeVisible();
    // Wait for auth templates to load (3 cards should appear before tests run)
    await expect(page.locator('[data-slot="card"]')).toHaveCount(3, { timeout: 10000 });
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  1. Page Load & Layout
  // ─────────────────────────────────────────────────────────────────────────

  test("should render the page heading and both tabs", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Notification Template Manager" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Auth Templates" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Spirit Food Templates" })).toBeVisible();
  });

  test("should default to Auth Templates tab on load", async ({ page }) => {
    // Verify auth tab is default by checking its content is visible.
    // Use getCardByTitle (scoped to data-slot="card-title") to avoid strict-mode
    // violations from partial-text matches hitting other elements on the page.
    await expect(getCardByTitle(page, "Email Verification")).toBeVisible();
    await expect(getCardByTitle(page, "Password Reset OTP")).toBeVisible();
    await expect(getCardByTitle(page, "Phone Verification OTP")).toBeVisible();

    // Spirit food card content should NOT be visible in the default state
    await expect(getCardByTitle(page, "SMS Template")).not.toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  2. Auth Templates Tab – Display
  // ─────────────────────────────────────────────────────────────────────────

  test("should display all 3 auth template cards with correct content", async ({ page }) => {
    // Scope all assertions to the specific card element to avoid strict-mode
    // violations from partial text matching sibling card content.

    // Email Verification card
    const emailVerCard = getCardByTitle(page, "Email Verification");
    await expect(emailVerCard).toBeVisible();
    await expect(emailVerCard.getByText("Verify your email address", { exact: true })).toBeVisible();
    await expect(emailVerCard.getByText("please verify your email by clicking")).toBeVisible();

    // Password Reset OTP card
    const passwordResetCard = getCardByTitle(page, "Password Reset OTP");
    await expect(passwordResetCard).toBeVisible();
    await expect(passwordResetCard.getByText("Reset your password", { exact: true })).toBeVisible();
    // Body: "Your password reset OTP is {{otp}}. It expires in 10 minutes."
    // Use a substring that doesn't also match the title text
    await expect(passwordResetCard.getByText("expires in 10 minutes")).toBeVisible();

    // Phone Verification OTP card – SMS channel has NO subject shown
    const phoneVerCard = getCardByTitle(page, "Phone Verification OTP");
    await expect(phoneVerCard).toBeVisible();
    await expect(phoneVerCard.getByText("Your phone verification code is")).toBeVisible();
  });

  test("should show Edit button on every auth template card", async ({ page }) => {
    // There should be 3 Edit buttons – one per card
    const editButtons = page.getByRole("button", { name: "Edit" });
    await expect(editButtons).toHaveCount(3);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  3. Auth Templates – Empty State
  // ─────────────────────────────────────────────────────────────────────────

  test("should display the empty state when no auth templates are returned", async ({ page }) => {
    // Override templates route to return empty list
    await page.route("**/admin/notification-templates", async (route) => {
      if (route.request().method() !== "GET") {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: mockEnvelope({ items: [] }),
      });
    });

    await page.reload();
    await expect(page.getByText("No Auth Templates")).toBeVisible();
    await expect(page.getByText("There are currently no authentication templates to display.")).toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  4. Auth Templates – Edit Form
  // ─────────────────────────────────────────────────────────────────────────

  test("should open the edit form for an email-channel auth template with Subject field", async ({ page }) => {
    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();

    const sheet = page.locator('[data-slot="sheet-content"]');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    // Subject field must be present for email-channel templates
    // Placeholder is the default "Subject" value from AdminTemplateEditForm
    await expect(sheet.getByPlaceholder("Subject")).toHaveValue("Verify your email address");

    // Body textarea must be pre-filled
    await expect(sheet.getByPlaceholder("Template body...")).toHaveValue(
      "Hello {{name}}, please verify your email by clicking {{link}}."
    );

    // Placeholders section must list {{name}} and {{link}}
    await expect(sheet.getByText("Available Placeholders")).toBeVisible();
    await expect(sheet.getByText("{{name}}", { exact: true })).toBeVisible();
    await expect(sheet.getByText("{{link}}", { exact: true })).toBeVisible();
  });

  test("should open the edit form for an SMS-channel auth template WITHOUT Subject field", async ({ page }) => {
    await getCardByTitle(page, "Phone Verification OTP").getByRole("button", { name: "Edit" }).click();

    const sheet = page.locator('[data-slot="sheet-content"]');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("heading", { name: "Edit Phone Verification OTP" })).toBeVisible();

    // No subject field for SMS channel
    await expect(sheet.getByPlaceholder("Subject")).not.toBeVisible();

    // Body is pre-filled
    await expect(sheet.getByPlaceholder("Template body...")).toHaveValue("Your phone verification code is {{otp}}.");
  });

  test("should close the edit form when Cancel is clicked without saving", async ({ page }) => {
    let saveCalled = false;
    await page.route("**/admin/notification-templates/email_verification", async (route) => {
      if (route.request().method() === "PUT") saveCalled = true;
      await route.fallback();
    });

    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    await page.getByRole("button", { name: "Cancel" }).click();

    // Sheet should be gone
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).not.toBeVisible();
    expect(saveCalled).toBe(false);
  });

  test("should save the auth template after editing body and clicking Save", async ({ page }) => {
    let saveCalled = false;
    let savedPayload: unknown = null;
    const localMockTemplates = [...MOCK_AUTH_TEMPLATES];

    // Override the GET intercept so it serves our dynamic list
    await page.route("**/admin/notification-templates", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({ items: localMockTemplates }),
        });
      } else {
        await route.fallback();
      }
    });

    await page.route("**/admin/notification-templates/email_verification", async (route) => {
      if (route.request().method() === "PUT") {
        saveCalled = true;
        savedPayload = JSON.parse(route.request().postData() ?? "{}");

        // Update the mock item
        const itemIndex = localMockTemplates.findIndex((t) => t.key === "email_verification");
        if (itemIndex > -1) {
          localMockTemplates[itemIndex] = { ...localMockTemplates[itemIndex], ...(savedPayload as any) };
        }

        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(localMockTemplates[itemIndex]),
        });
      } else {
        await route.fallback();
      }
    });

    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    // Update the body
    const bodyTextarea = page.getByPlaceholder("Template body...");
    await bodyTextarea.clear();
    await bodyTextarea.fill("New body text with {{link}}.");

    const saveBtn = page.getByRole("button", { name: "Save" });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    // Sheet closes on success
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).not.toBeVisible();
    expect(saveCalled).toBe(true);
    expect((savedPayload as { body: string }).body).toBe("New body text with {{link}}.");

    // Verify the newly updated text is now visible in the card
    await expect(getCardByTitle(page, "Email Verification").getByText("New body text with {{link}}.")).toBeVisible();
  });

  test("should disable Save button when body is cleared (required)", async ({ page }) => {
    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    await page.getByPlaceholder("Template body...").clear();

    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  test("should disable Save button when Subject is required but empty (email channel)", async ({ page }) => {
    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    // Clear the subject (required for email-channel templates)
    await page.getByPlaceholder("Subject").clear();

    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  test("should insert a placeholder token into the body textarea when Insert is clicked", async ({ page }) => {
    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    const bodyTextarea = page.getByPlaceholder("Template body...");
    await bodyTextarea.clear();

    const sheet = page.locator('[data-slot="sheet-content"]');

    // Navigate up from the exact token span to the flex row containing the Insert button
    const insertBtn = sheet
      .getByText("{{name}}", { exact: true })
      .locator("..") // Parent .flex-wrap div
      .locator("..") // Grandparent .justify-between div
      .getByRole("button", { name: "Insert" });

    await insertBtn.click();

    await expect(bodyTextarea).toHaveValue("{{name}}");
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  5. Auth Templates – Save verifies PUT endpoint called
  // ─────────────────────────────────────────────────────────────────────────

  test("should call the PUT endpoint when saving an auth template", async ({ page }) => {
    let upsertCalled = false;

    await page.route("**/admin/notification-templates/email_verification", async (route) => {
      if (route.request().method() === "PUT") {
        upsertCalled = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope(MOCK_AUTH_TEMPLATES[0]),
        });
      } else {
        await route.fallback();
      }
    });

    await getCardByTitle(page, "Email Verification").getByRole("button", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).toBeVisible();

    const saveBtn = page.getByRole("button", { name: "Save" });
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    await expect(page.getByRole("heading", { name: "Edit Email Verification" })).not.toBeVisible();
    expect(upsertCalled).toBe(true);
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  6. Tab Switching
  // ─────────────────────────────────────────────────────────────────────────

  test("should switch to Spirit Food Templates tab and display all 3 cards", async ({ page }) => {
    await page.getByRole("tab", { name: "Spirit Food Templates" }).click();

    // Wait for the spirit food cards to appear (they load after delivery-templates API)
    await expect(getCardByTitle(page, "SMS Template")).toBeVisible({ timeout: 10000 });
    await expect(getCardByTitle(page, "Email Template")).toBeVisible();
    await expect(getCardByTitle(page, "Push Notification Template")).toBeVisible();
  });

  test("should persist tab state when switching between Auth and Spirit Food tabs", async ({ page }) => {
    // Switch to Spirit Food tab
    await page.getByRole("tab", { name: "Spirit Food Templates" }).click();
    await expect(getCardByTitle(page, "SMS Template")).toBeVisible({ timeout: 10000 });

    // Switch back to Auth Templates tab
    await page.getByRole("tab", { name: "Auth Templates" }).click();
    await expect(getCardByTitle(page, "Email Verification")).toBeVisible();

    // Spirit food cards should now be hidden (tab is inactive)
    await expect(getCardByTitle(page, "SMS Template")).not.toBeVisible();
  });

  // ─────────────────────────────────────────────────────────────────────────
  //  7. Spirit Food Templates Tab
  // ─────────────────────────────────────────────────────────────────────────

  test.describe("Spirit Food Templates tab", () => {
    test.beforeEach(async ({ page }) => {
      await page.getByRole("tab", { name: "Spirit Food Templates" }).click();
      // Wait for the delivery-templates API response to complete and cards to render
      await expect(getCardByTitle(page, "SMS Template")).toBeVisible({ timeout: 10000 });
    });

    test("should display SMS, Email and Push Notification template cards with correct content", async ({ page }) => {
      // SMS card – no Subject row
      const smsCard = getCardByTitle(page, "SMS Template");
      await expect(smsCard).toBeVisible();
      await expect(smsCard.getByText("Body")).toBeVisible();
      await expect(smsCard.getByText("Your daily verse:")).toBeVisible();

      // Email card – Subject row visible
      const emailCard = getCardByTitle(page, "Email Template");
      await expect(emailCard).toBeVisible();
      await expect(emailCard.getByText("Subject")).toBeVisible();
      await expect(emailCard.getByText("Your Daily Spirit Food")).toBeVisible();

      // Push Notification card – Subject (title) row visible
      const pushCard = getCardByTitle(page, "Push Notification Template");
      await expect(pushCard).toBeVisible();
      await expect(pushCard.getByText("Subject")).toBeVisible();
      await expect(pushCard.getByText("Daily Verse")).toBeVisible();
    });

    test("should show Edit button on each Spirit Food template card", async ({ page }) => {
      const editButtons = page.getByRole("button", { name: "Edit" });
      await expect(editButtons).toHaveCount(3);
    });

    // ─────────────────────────────────────────────────────────────────────
    //  8. Spirit Food – Edit SMS Template
    // ─────────────────────────────────────────────────────────────────────

    test("should open the SMS edit form without a Subject field", async ({ page }) => {
      await getCardByTitle(page, "SMS Template").getByRole("button", { name: "Edit" }).click();

      const sheet = page.locator('[data-slot="sheet-content"]');
      await expect(sheet).toBeVisible();
      await expect(sheet.getByRole("heading", { name: "Edit SMS Template" })).toBeVisible();

      // SMS templates have no subject field
      await expect(sheet.getByPlaceholder("Subject")).not.toBeVisible();
      await expect(sheet.getByPlaceholder("Enter email subject...")).not.toBeVisible();
      await expect(sheet.getByPlaceholder("Enter notification title...")).not.toBeVisible();

      // Body pre-filled with mock data
      await expect(sheet.getByPlaceholder("Template body...")).toHaveValue(MOCK_SPIRIT_FOOD_TEMPLATES.sms);

      // SMS placeholders are listed
      await expect(sheet.getByText("{{verse_text}}", { exact: true })).toBeVisible();
      await expect(sheet.getByText("{{verse_reference}}", { exact: true })).toBeVisible();
      await expect(sheet.getByText("{{bible_version}}", { exact: true })).toBeVisible();
    });

    test("should save the SMS template and close the form", async ({ page }) => {
      let smsSaveCalled = false;

      await page.route("**/admin/config/sms-template", async (route) => {
        if (route.request().method() === "PUT") {
          smsSaveCalled = true;
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockEnvelope(null),
          });
        } else {
          await route.fallback();
        }
      });

      await getCardByTitle(page, "SMS Template").getByRole("button", { name: "Edit" }).click();
      const sheet = page.locator('[data-slot="sheet-content"]');
      await expect(sheet.getByRole("heading", { name: "Edit SMS Template" })).toBeVisible();

      const bodyTextarea = sheet.getByPlaceholder("Template body...");
      await bodyTextarea.clear();
      await bodyTextarea.fill("Updated SMS: {{verse_text}}");

      await sheet.getByRole("button", { name: "Save" }).click();

      await expect(sheet.getByRole("heading", { name: "Edit SMS Template" })).not.toBeVisible();
      expect(smsSaveCalled).toBe(true);
    });

    test("should close the SMS edit form without saving when Cancel is clicked", async ({ page }) => {
      let smsSaveCalled = false;
      await page.route("**/admin/config/sms-template", async (route) => {
        if (route.request().method() === "PUT") smsSaveCalled = true;
        await route.fallback();
      });

      await getCardByTitle(page, "SMS Template").getByRole("button", { name: "Edit" }).click();
      await page.getByRole("button", { name: "Cancel" }).click();

      await expect(page.getByRole("heading", { name: "Edit SMS Template" })).not.toBeVisible();
      expect(smsSaveCalled).toBe(false);
    });

    // ─────────────────────────────────────────────────────────────────────
    //  9. Spirit Food – Edit Email Template
    // ─────────────────────────────────────────────────────────────────────

    test("should open the Email edit form WITH Subject field pre-filled", async ({ page }) => {
      await getCardByTitle(page, "Email Template").getByRole("button", { name: "Edit" }).click();
      const sheet = page.locator('[data-slot="sheet-content"]');
      await expect(sheet.getByRole("heading", { name: "Edit Email Template" })).toBeVisible();

      // Email template uses placeholder "Enter email subject..." (set in hooks.ts)
      await expect(sheet.getByPlaceholder("Enter email subject...")).toHaveValue(
        MOCK_SPIRIT_FOOD_TEMPLATES.email.subject
      );

      // Body is the full HTML template
      await expect(sheet.getByPlaceholder("Template body...")).toHaveValue(MOCK_SPIRIT_FOOD_TEMPLATES.email.html);

      // Email placeholders listed
      await expect(sheet.getByText("{{date}}", { exact: true })).toBeVisible();
      await expect(sheet.getByText("{{verse_text}}", { exact: true })).toBeVisible();
    });

    test("should save the email template with updated subject and body", async ({ page }) => {
      let emailSaveCalled = false;
      let savedEmailPayload: unknown = null;

      await page.route("**/admin/config/email-template", async (route) => {
        if (route.request().method() === "PUT") {
          emailSaveCalled = true;
          savedEmailPayload = JSON.parse(route.request().postData() ?? "{}");
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockEnvelope(null),
          });
        } else {
          await route.fallback();
        }
      });

      await getCardByTitle(page, "Email Template").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit Email Template" })).toBeVisible();

      // Update subject
      const subjectInput = page.getByPlaceholder("Enter email subject...");
      await subjectInput.clear();
      await subjectInput.fill("New Subject – {{date}}");

      // Update body
      const bodyTextarea = page.getByPlaceholder("Template body...");
      await bodyTextarea.clear();
      await bodyTextarea.fill("<h1>New Body</h1><p>{{verse_text}}</p>");

      await page.getByRole("button", { name: "Save" }).click();

      await expect(page.getByRole("heading", { name: "Edit Email Template" })).not.toBeVisible();
      expect(emailSaveCalled).toBe(true);

      const payload = savedEmailPayload as { subject: string; html: string };
      expect(payload.subject).toBe("New Subject – {{date}}");
      expect(payload.html).toBe("<h1>New Body</h1><p>{{verse_text}}</p>");
    });

    test("should disable Save for email template when subject is cleared", async ({ page }) => {
      await getCardByTitle(page, "Email Template").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit Email Template" })).toBeVisible();

      await page.getByPlaceholder("Enter email subject...").clear();

      await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    // ─────────────────────────────────────────────────────────────────────
    //  10. Spirit Food – Edit Push Notification (InApp) Template
    // ─────────────────────────────────────────────────────────────────────

    test("should open the Push Notification edit form WITH Title field pre-filled", async ({ page }) => {
      await getCardByTitle(page, "Push Notification Template").getByRole("button", { name: "Edit" }).click();

      const sheet = page.locator('[data-slot="sheet-content"]');
      await expect(sheet.getByRole("heading", { name: "Edit Push Notification Template" })).toBeVisible();

      // InApp template uses placeholder "Enter notification title..." (set in hooks.ts)
      await expect(sheet.getByPlaceholder("Enter notification title...")).toHaveValue(
        MOCK_SPIRIT_FOOD_TEMPLATES.inapp.title
      );

      // Body pre-filled
      await expect(sheet.getByPlaceholder("Template body...")).toHaveValue(MOCK_SPIRIT_FOOD_TEMPLATES.inapp.body);

      // InApp placeholders listed
      await expect(sheet.getByText("{{verse_reference}}", { exact: true })).toBeVisible();
      await expect(sheet.getByText("{{verse_text}}", { exact: true })).toBeVisible();
    });

    test("should save the Push Notification template calling the inapp endpoint", async ({ page }) => {
      let inappSaveCalled = false;
      let savedInAppPayload: unknown = null;

      await page.route("**/admin/config/inapp-template", async (route) => {
        if (route.request().method() === "PUT") {
          inappSaveCalled = true;
          savedInAppPayload = JSON.parse(route.request().postData() ?? "{}");
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: mockEnvelope(null),
          });
        } else {
          await route.fallback();
        }
      });

      await getCardByTitle(page, "Push Notification Template").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit Push Notification Template" })).toBeVisible();

      const titleInput = page.getByPlaceholder("Enter notification title...");
      await titleInput.clear();
      await titleInput.fill("New Push Title");

      const bodyTextarea = page.getByPlaceholder("Template body...");
      await bodyTextarea.clear();
      await bodyTextarea.fill("{{verse_reference}}: {{verse_text}}");

      await page.getByRole("button", { name: "Save" }).click();

      await expect(page.getByRole("heading", { name: "Edit Push Notification Template" })).not.toBeVisible();
      expect(inappSaveCalled).toBe(true);

      const payload = savedInAppPayload as { title: string; body: string };
      expect(payload.title).toBe("New Push Title");
      expect(payload.body).toBe("{{verse_reference}}: {{verse_text}}");
    });

    test("should disable Save for push notification when title is cleared", async ({ page }) => {
      await getCardByTitle(page, "Push Notification Template").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit Push Notification Template" })).toBeVisible();

      await page.getByPlaceholder("Enter notification title...").clear();

      await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    // ─────────────────────────────────────────────────────────────────────
    //  11. Spirit Food – Placeholder Insert
    // ─────────────────────────────────────────────────────────────────────

    test("should insert a placeholder token into the SMS body when Insert is clicked", async ({ page }) => {
      await getCardByTitle(page, "SMS Template").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit SMS Template" })).toBeVisible();

      const bodyTextarea = page.getByPlaceholder("Template body...");
      await bodyTextarea.clear();

      const sheet = page.locator('[data-slot="sheet-content"]');

      const insertBtn = sheet
        .getByText("{{verse_text}}", { exact: true })
        .locator("..")
        .locator("..")
        .getByRole("button", { name: "Insert" });

      await insertBtn.click();

      await expect(bodyTextarea).toHaveValue("{{verse_text}}");
    });

    test("should show 'No placeholders available' when no placeholders are returned", async ({ page }) => {
      // Override the spirit food placeholders to return empty arrays
      await page.route("**/admin/config/template-placeholders", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: mockEnvelope({
            items: [
              { channel: "sms", description: "SMS", placeholders: [] },
              { channel: "email", description: "Email", placeholders: [] },
              { channel: "inapp", description: "InApp", placeholders: [] },
            ],
            sample: {},
          }),
        });
      });

      await page.reload();
      await page.getByRole("tab", { name: "Spirit Food Templates" }).click();
      await expect(getCardByTitle(page, "SMS Template")).toBeVisible({ timeout: 10000 });

      await getCardByTitle(page, "SMS Template").getByRole("button", { name: "Edit" }).click();
      await expect(page.getByRole("heading", { name: "Edit SMS Template" })).toBeVisible();

      await expect(page.getByText("No placeholders available.")).toBeVisible();
    });
  }); // end Spirit Food describe

  // ─────────────────────────────────────────────────────────────────────────
  //  12. Error Handling
  // ─────────────────────────────────────────────────────────────────────────

  test("should not crash the page when the auth templates API returns 500", async ({ page }) => {
    await page.route("**/admin/notification-templates", async (route) => {
      if (route.request().method() !== "GET") {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Internal Server Error" }),
      });
    });

    await page.reload();

    // Page heading should still be visible (no crash)
    await expect(page.getByRole("heading", { name: "Notification Template Manager" })).toBeVisible();
    // Tabs should still render
    await expect(page.getByRole("tab", { name: "Auth Templates" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Spirit Food Templates" })).toBeVisible();
  });

  test("should not crash when spirit food delivery templates API returns 500", async ({ page }) => {
    await page.route("**/admin/config/delivery-templates", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ message: "Internal Server Error" }),
      });
    });

    await page.reload();

    await page.getByRole("tab", { name: "Spirit Food Templates" }).click();

    // Tab should still be accessible even though delivery templates failed
    await expect(page.getByRole("tab", { name: "Spirit Food Templates" })).toBeVisible();
  });
});
