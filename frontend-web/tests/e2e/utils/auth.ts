import { Page } from "@playwright/test";

export const ADMIN_USER = {
  id: "1",
  email: "admin@mybibleiq.com",
  role: "admin",
  roles: ["admin"],
  firstName: "Test",
  lastName: "Admin",
} as const;

export const REGULAR_USER = {
  id: "2",
  email: "user@mybibleiq.com",
  role: "user",
  roles: ["user"],
  firstName: "Test",
  lastName: "User",
} as const;

type MockUser = {
  id: string;
  email: string;
  role: string;
  roles: string[];
  firstName: string;
  lastName: string;
};

type SetupLoginMockOptions = {
  user?: MockUser;
  status?: number;
  message?: string;
};

/**
 * Mocks POST /auth/local/login — matches endpoints.auth.login in the app.
 */
export async function setupLoginMock(page: Page, options: SetupLoginMockOptions = {}) {
  const { user = ADMIN_USER, status = 200, message = "Invalid credentials" } = options;

  await page.route("**/auth/local/login", async (route) => {
    if (route.request().method() !== "POST") {
      await route.fallback();
      return;
    }

    if (status !== 200) {
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify({ message }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          user,
        },
      }),
    });
  });
}

export async function fillLoginForm(page: Page, email: string, password: string) {
  await page.getByPlaceholder(/email/i).fill(email);
  await page.getByPlaceholder(/password/i).fill(password);
}

export async function submitLoginForm(page: Page) {
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
}

/**
 * Logs in as admin via the UI using a mocked login endpoint.
 * The app navigates login -> HOME -> /dashboard for admins; under parallel
 * load the client redirect can lag, so we fall back to a direct navigation.
 */
export async function loginAsAdmin(page: Page) {
  await setupLoginMock(page);
  await page.goto("/auth/login");
  await fillLoginForm(page, ADMIN_USER.email, "Password123!");
  await submitLoginForm(page);

  await page.waitForURL(/\/dashboard|\//, { timeout: 15000 });

  if (!page.url().includes("/dashboard")) {
    await page.goto("/dashboard");
  }

  await page.waitForURL(/\/dashboard/, { timeout: 15000 });
}
