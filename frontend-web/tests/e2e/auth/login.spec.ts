import { test, expect } from "@playwright/test";
import { fillLoginForm, loginAsAdmin, setupLoginMock, submitLoginForm } from "../utils/auth";

test.describe("Authentication - Login", () => {
  test("should successfully log in with mock data and reach the dashboard", async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByRole("heading", { name: "Dashboard", exact: true }).first()).toBeVisible();
  });

  test("should show an error when login credentials are invalid", async ({ page }) => {
    await setupLoginMock(page, { status: 401, message: "Invalid credentials" });

    await page.goto("/auth/login");
    await fillLoginForm(page, "wrong@mybibleiq.com", "WrongPassword!");
    await submitLoginForm(page);

    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(page.getByText(/failed to login|invalid credentials/i)).toBeVisible();
  });

  test("should show access denied for a non-admin user", async ({ page }) => {
    await setupLoginMock(page, {
      user: {
        id: "2",
        email: "user@mybibleiq.com",
        role: "user",
        roles: ["user"],
        firstName: "Regular",
        lastName: "User",
      },
    });

    await page.goto("/auth/login");
    await fillLoginForm(page, "user@mybibleiq.com", "Password123!");
    await submitLoginForm(page);

    await expect(page.getByText("Access Denied")).toBeVisible();
    await expect(page.getByText(/not allowed to view admin features/i)).toBeVisible();
  });

  test("should redirect unauthenticated users away from admin routes", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});
