import { expect, type Page } from "@playwright/test";

export const PASSWORD = "E2ePass123!";

// Local Supabase accepts any domain. A hosted project may reject domains with no
// mail server (like .test): set E2E_EMAIL_DOMAIN to one that has MX records.
const EMAIL_DOMAIN = process.env.E2E_EMAIL_DOMAIN ?? "kusinapickle.test";

export function uniqueEmail(tag: string) {
  return `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@${EMAIL_DOMAIN}`;
}

export async function register(page: Page, name = "E2E Player", email = uniqueEmail("p")) {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return email;
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export async function logout(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

/** Opens a court page from the venue list, optionally on a given Manila day. */
export async function openCourt(page: Page, courtName: RegExp, day?: string) {
  await page.goto("/venues");
  await page.getByRole("link", { name: /view courts/i }).first().click();
  await page.getByRole("link", { name: courtName }).first().click();
  await page.waitForURL(/\/courts\//); // wait for navigation before reading the URL
  if (day) {
    const url = new URL(page.url());
    url.searchParams.set("date", day);
    await page.goto(url.toString());
  }
  await expect(page.getByTestId("busy-grid")).toBeVisible();
}

/** Manila calendar date `days` from now. */
export function manilaDayAhead(days: number) {
  return new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

/** Books the last free slot two days out on Court 3. Ends on /bookings. */
export async function bookCourt(page: Page) {
  await openCourt(page, /Court 3/, manilaDayAhead(2));
  const free = page.getByTestId("busy-grid").locator('button[data-slot-status="free"]');
  await expect(free.first()).toBeVisible();
  await free.last().click();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(page).toHaveURL(/\/bookings/);
}
