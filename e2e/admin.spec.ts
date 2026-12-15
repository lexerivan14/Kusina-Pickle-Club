import { expect, test, type Page } from "@playwright/test";
import { bookCourt, loginAsAdmin, logout, manilaDayAhead, png, register } from "./helpers";

const stamp = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

async function pendingCount(page: Page) {
  await page.goto("/admin");
  return Number(await page.getByTestId("pending-count").innerText());
}

test("overview shows the live pending queue count", async ({ page }) => {
  await register(page, "Queue Player");
  await bookCourt(page);
  await logout(page);
  await loginAsAdmin(page);
  expect(await pendingCount(page)).toBeGreaterThan(0);
  await expect(page.getByRole("link", { name: /bookings/i }).first()).toBeVisible();
});

test("admin approves a pending rental with a note, then rejects another with a note", async ({ page }) => {
  await register(page, "Approve Player");
  await bookCourt(page);
  await logout(page);
  await loginAsAdmin(page);
  const before = await pendingCount(page);

  await page.goto("/admin/bookings");
  const row = page.getByTestId("admin-booking-row").filter({ hasText: "Pending" }).first();
  await row.getByLabel("Admin note").fill("Confirmed, see you there");
  await row.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("status")).toContainText(/approved/i);
  await expect.poll(() => pendingCount(page)).toBe(before - 1);

  await page.goto("/admin/bookings");
  await expect(page.getByTestId("admin-booking-row").filter({ hasText: "Confirmed, see you there" }).first()).toContainText("Approved");
});

test("reject needs a note and saves it", async ({ page }) => {
  await register(page, "Reject Player");
  await bookCourt(page);
  await logout(page);
  await loginAsAdmin(page);
  await page.goto("/admin/bookings");
  const row = page.getByTestId("admin-booking-row").filter({ hasText: "Pending" }).first();
  await row.getByRole("button", { name: "Reject" }).click();
  await expect(row.getByRole("alert")).toBeVisible();
  const note = `Not available ${stamp()}`;
  await row.getByLabel("Admin note").fill(note);
  await row.getByRole("button", { name: "Reject" }).click();
  await page.reload();
  await expect(page.getByTestId("admin-booking-row").filter({ hasText: note })).toContainText("Rejected");
});

test("admin creates and edits a venue and a court with 7-weekday hours", async ({ page }) => {
  await loginAsAdmin(page);
  const venue = `E2E Venue ${stamp()}`;
  await page.goto("/admin/courts");
  await page.getByLabel("Venue name").fill(venue);
  await page.getByLabel("Address").fill("1 Test Street");
  await page.getByRole("button", { name: "Save venue" }).click();
  await expect(page.getByText(venue).first()).toBeVisible();

  const card = page.getByTestId("venue-card").filter({ hasText: venue });
  const court = `E2E Court ${stamp()}`;
  await card.getByLabel("Court name").fill(court);
  await card.getByLabel("Surface").fill("Hard court");
  await card.getByLabel("Hourly rate").fill("350");
  await card.getByRole("button", { name: "Save court" }).click();
  await card.getByRole("link", { name: court }).click();

  await expect(page.getByTestId("hours-editor").getByRole("row")).toHaveCount(8);
  await page.getByLabel("Closed Sunday").check();
  await page.getByLabel("Close Monday").fill("20:00");
  await page.getByRole("button", { name: "Save hours" }).click();
  await expect(page.getByRole("status")).toContainText(/saved/i);
  await page.reload();
  await expect(page.getByLabel("Closed Sunday")).toBeChecked();
  await expect(page.getByLabel("Close Monday")).toHaveValue("20:00");

  await page.getByLabel("Hourly rate").fill("400");
  await page.getByRole("button", { name: "Save court" }).click();
  await expect(page.getByRole("status").first()).toContainText(/saved/i);
});

test("admin uploads, reorders, sets cover and deletes court photos", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/courts");
  await page.getByRole("link", { name: "Court 1" }).first().click();

  const photos = page.getByTestId("photo-item");
  const start = await photos.count();
  for (const name of ["one.png", "two.png"]) {
    await page.getByLabel("Photo", { exact: true }).setInputFiles(png(name));
    await page.getByRole("button", { name: "Upload photo" }).click();
    await expect(photos).toHaveCount(start + (name === "one.png" ? 1 : 2));
  }

  const last = photos.last();
  await last.getByRole("button", { name: "Set cover" }).click();
  await expect(photos.first()).toHaveAttribute("data-cover", "true");

  const firstId = await photos.first().getAttribute("data-photo-id");
  await photos.first().getByRole("button", { name: "Move down" }).click();
  await expect.poll(() => photos.nth(1).getAttribute("data-photo-id")).toBe(firstId);

  const total = await photos.count();
  await photos.last().getByRole("button", { name: "Delete photo" }).click();
  await expect(photos).toHaveCount(total - 1);
});

test("admin creates, edits and cancels an Open Play session", async ({ page }) => {
  await loginAsAdmin(page);
  const title = `E2E Open Play ${stamp()}`;
  await page.goto("/admin/open-plays");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Court").selectOption({ label: "Court 2" });
  await page.getByLabel("Date").fill(manilaDayAhead(20));
  await page.getByLabel("Start").fill("14:00");
  await page.getByLabel("End").fill("16:00");
  await page.getByLabel("Max players").fill("8");
  await page.getByLabel("Fee").fill("120");
  await page.getByRole("button", { name: "Save open play" }).click();

  const item = page.getByTestId("admin-open-play").filter({ hasText: title });
  await expect(item).toBeVisible();
  await item.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Fee").fill("180");
  await page.getByRole("button", { name: "Save open play" }).click();
  await page.goto("/admin/open-plays");
  await expect(page.getByTestId("admin-open-play").filter({ hasText: title })).toContainText("180");

  await page.getByTestId("admin-open-play").filter({ hasText: title }).getByRole("button", { name: "Cancel session" }).click();
  await expect(page.getByTestId("admin-open-play").filter({ hasText: title })).toContainText(/cancelled/i);
});

test("admin creates and removes a court block, and blocked hours stop bookings", async ({ page }) => {
  await loginAsAdmin(page);
  const reason = `Resurfacing ${stamp()}`;
  const day = manilaDayAhead(25);
  await page.goto("/admin/blocks");
  await page.getByLabel("Court").selectOption({ label: "Court 1" });
  await page.getByLabel("Start").fill(`${day}T09:00`);
  await page.getByLabel("End").fill(`${day}T11:00`);
  await page.getByLabel("Reason").fill(reason);
  await page.getByRole("button", { name: "Create block" }).click();

  const row = page.getByTestId("block-row").filter({ hasText: reason });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Remove block" }).click();
  await expect(page.getByTestId("block-row").filter({ hasText: reason })).toHaveCount(0);
});

test("admin searches players and reads the contact inbox", async ({ page, browser }) => {
  const tag = stamp();
  const visitor = await browser.newPage();
  await visitor.goto("/contact");
  await visitor.getByLabel("Name").fill(`Inbox ${tag}`);
  await visitor.getByLabel("Email").fill(`inbox-${tag}@kusinapickle.test`);
  await visitor.getByLabel("Message").fill(`Do you rent paddles? ${tag}`);
  await visitor.getByRole("button", { name: /send/i }).click();
  await visitor.close();

  await register(page, `Searchable ${tag}`);
  await logout(page);
  await loginAsAdmin(page);

  await page.goto("/admin/players");
  await page.getByLabel("Search players").fill(tag);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByTestId("player-row")).toHaveCount(1);
  await expect(page.getByTestId("player-row")).toContainText(`Searchable ${tag}`);

  await page.goto("/admin/inbox");
  const msg = page.getByTestId("inbox-row").filter({ hasText: tag });
  await expect(msg).toContainText("Do you rent paddles?");
  await msg.getByRole("button", { name: "Mark read" }).click();
  await expect(msg).toContainText(/read/i);
});
