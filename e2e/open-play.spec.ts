import { expect, test } from "@playwright/test";
import { register } from "./helpers";

test("join an Open Play with 2 slots, then leave", async ({ page }) => {
  await register(page, "Open Joiner");
  await page.goto("/open-play");
  await page.getByRole("link", { name: "Evening Open Play" }).click();

  const before = await page.getByTestId("spots-left").innerText();
  await page.getByLabel("Slots").selectOption("2");
  await page.getByRole("button", { name: "Join Open Play" }).click();

  await expect(page.getByText("You joined")).toBeVisible();
  await expect(page.getByTestId("roster")).toContainText("Open");
  await expect(page.getByTestId("spots-left")).not.toHaveText(before);

  await page.getByRole("button", { name: "Leave Open Play" }).click();
  await expect(page.getByText("You joined")).toHaveCount(0);
  await expect(page.getByTestId("spots-left")).toHaveText(before);
});

test("slot choices are limited to 1-4", async ({ page }) => {
  await register(page);
  await page.goto("/open-play");
  await page.getByRole("link", { name: "Evening Open Play" }).click();
  const values = await page.getByLabel("Slots").locator("option").allInnerTexts();
  expect(values).toEqual(["1", "2", "3", "4"]);
});

test("anonymous visitors can read an Open Play but are asked to log in", async ({ page }) => {
  await page.goto("/open-play");
  await page.getByRole("link", { name: "Evening Open Play" }).click();
  await expect(page.getByRole("link", { name: /log in to join/i })).toBeVisible();
});
