import { expect, test } from "@playwright/test";

test("home page links to both sign-in pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "HEIAN Karate School" })).toBeVisible();
  // The footer's sign-in links show on every screen size; on phones the header's are in the menu.
  const signIn = page.getByRole("navigation", { name: "Sign in" });
  await expect(signIn.getByRole("link", { name: "Student portal" })).toHaveAttribute("href", "/login");
  await expect(signIn.getByRole("link", { name: "Admin portal" })).toHaveAttribute("href", "/staff/login");
});

test("public pages list the centres and open admissions", async ({ page }) => {
  await page.goto("/centres");
  await expect(page.getByRole("heading", { level: 1, name: "Find your dojo" })).toBeVisible();
  await page.goto("/admissions");
  await expect(page.getByRole("heading", { level: 1, name: "Apply for admission" })).toBeVisible();
});

test("unknown addresses show the school's not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page isn’t here" })).toBeVisible();
});

test("parent sign-in asks for a mobile number and rejects a short one", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveTitle(/Student portal sign in/);
  await page.getByLabel("Registered mobile").fill("12345");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Enter the 10-digit mobile number registered with the school.")).toBeVisible();
});

test("staff sign-in has email, password and a reset link", async ({ page }) => {
  await page.goto("/staff/login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByRole("link", { name: "Forgot your password?" })).toHaveAttribute(
    "href",
    "/staff/forgot-password",
  );
});

test("set-password checks the rules before calling the server", async ({ page }) => {
  await page.goto("/staff/set-password");
  await page.getByLabel("New password").fill("short");
  await page.getByLabel("Type it again").fill("short");
  await page.getByRole("button", { name: "Save password and continue" }).click();
  await expect(page.getByText("Use at least 12 characters.")).toBeVisible();
});

test("signed-out visitors are sent from the staff portal to staff sign-in", async ({ page }) => {
  await page.goto("/admin/batches");
  await expect(page).toHaveURL(/\/staff\/login\?next=%2Fadmin%2Fbatches$/);
});

test("signed-out visitors are sent from the Centre Manager pages to staff sign-in", async ({ page }) => {
  await page.goto("/manager");
  await expect(page).toHaveURL(/\/staff\/login\?next=%2Fmanager$/);
});

test("signed-out visitors are sent from the Student portal to parent sign-in", async ({ page }) => {
  await page.goto("/portal");
  await expect(page).toHaveURL(/\/login\?next=%2Fportal$/);
});

test("expired email links explain what to do", async ({ page }) => {
  await page.goto("/auth/error?reason=link");
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
});
