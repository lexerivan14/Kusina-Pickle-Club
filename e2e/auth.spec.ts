import { expect, test } from "@playwright/test";
import { login, logout, register, uniqueEmail, PASSWORD } from "./helpers";

test("register lands on the dashboard, log out via POST, log back in", async ({ page }) => {
  const email = await register(page, "Reg Tester", uniqueEmail("auth"));
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await logout(page);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);

  await login(page, email);
});

test("login rejects a wrong password", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("nobody@kusinapickle.test");
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  // Next injects its own role=alert route announcer, so filter by text.
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("profile name can be updated", async ({ page }) => {
  await register(page);
  await page.goto("/profile");
  await page.getByLabel("Full name").fill("Renamed Player");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
});
