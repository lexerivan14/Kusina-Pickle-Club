import { expect, test } from "@playwright/test";
import { bookCourt, register } from "./helpers";

test("view a receipt and print it", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __prints: number }).__prints = 0;
    window.print = () => {
      (window as unknown as { __prints: number }).__prints++;
    };
  });
  await register(page);
  await bookCourt(page);

  await page.goto("/receipts");
  await page.getByRole("link", { name: "View receipt" }).first().click();
  await expect(page.getByRole("heading", { name: "Receipt" })).toBeVisible();
  await expect(page.getByTestId("receipt-reference")).toHaveText(/^KPC-[A-Z0-9]{8}$/);

  await page.getByRole("button", { name: "Print receipt" }).click();
  expect(await page.evaluate(() => (window as unknown as { __prints: number }).__prints)).toBe(1);

  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print receipt" })).toBeHidden();
  await expect(page.getByTestId("receipt")).toBeVisible();

  await page.emulateMedia({ media: "screen" });
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Cancel booking" }).first().click();
});
