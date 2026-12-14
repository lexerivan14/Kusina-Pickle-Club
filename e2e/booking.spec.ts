import { expect, test } from "@playwright/test";
import { bookCourt, manilaDayAhead, openCourt, register } from "./helpers";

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
  await openCourt(other, /Court 3/, manilaDayAhead(2));
  await expect(other.getByTestId("busy-grid").locator('[data-slot-status="busy"]').first()).toBeVisible();
  await other.close();
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Cancel booking" }).first().click();
});

test("court page lists 7-day hours and the grid", async ({ page }) => {
  await openCourt(page, /Court 1/);
  await expect(page.getByTestId("operating-hours").getByRole("row")).toHaveCount(7);
});
