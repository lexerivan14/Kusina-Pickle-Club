import { expect, test } from "@playwright/test";
import { bookCourt, register } from "./helpers";

test("book a court slot as pending, then cancel it", async ({ page }) => {
  await register(page);
  await bookCourt(page);

  const row = page.getByTestId("booking-row").first();
  await expect(row).toContainText("Pending");

  await page.goto("/dashboard");
  await expect(page.getByTestId("booking-row").first()).toContainText("Pending");

  await page.goto("/bookings");
  await page.getByRole("button", { name: "Cancel booking" }).first().click();
  await expect(page.getByTestId("booking-row").first()).toContainText("Cancelled");
});

test("a booked slot shows as busy to others", async ({ page, browser }) => {
  await register(page);
  await bookCourt(page);
  const other = await browser.newPage();
  await other.goto("/venues");
  await other.getByRole("link", { name: /view courts/i }).first().click();
  await other.getByRole("link", { name: /Court 3/ }).first().click();
  const day = new Date(Date.now() + 2 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  await other.goto(other.url().split("?")[0] + `?date=${day}`);
  await expect(other.getByTestId("busy-grid").locator('button[data-slot-status="busy"], [data-slot-status="busy"]').first()).toBeVisible();
  await other.close();
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Cancel booking" }).first().click();
});

test("court page lists 7-day hours and the grid", async ({ page }) => {
  await page.goto("/venues");
  await page.getByRole("link", { name: /view courts/i }).first().click();
  await page.getByRole("link", { name: /Court 1/ }).first().click();
  await expect(page.getByTestId("operating-hours").getByRole("row")).toHaveCount(7);
  await expect(page.getByTestId("busy-grid")).toBeVisible();
});
