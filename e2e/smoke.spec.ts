import { expect, test } from "@playwright/test";

test("home page links to all three sign-in pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "HEIAN Karate School" })).toBeVisible();
  // The footer's sign-in links show on every screen size; on phones the header's are in the menu.
  const signIn = page.getByRole("navigation", { name: "Sign in" });
  await expect(signIn.getByRole("link", { name: "Student portal" })).toHaveAttribute("href", "/login");
  await expect(signIn.getByRole("link", { name: "Attendance portal" })).toHaveAttribute("href", "/attendance/login");
  await expect(signIn.getByRole("link", { name: "Admin portal" })).toHaveAttribute("href", "/staff/login");
});

test("public pages list the centres and open admissions", async ({ page }) => {
  await page.goto("/centres");
  await expect(page.getByRole("heading", { level: 1, name: "Find your dojo" })).toBeVisible();
  await page.goto("/admissions");
  await expect(page.getByRole("heading", { level: 1, name: "Apply for admission" })).toBeVisible();
});

test("the class timetable filters by centre, batch and day", async ({ page }) => {
  await page.goto("/classes");
  const batch = page.getByLabel("Batch");
  await expect(page.getByLabel("Centre")).toBeVisible();
  await expect(page.getByLabel("Day")).toBeVisible();
  // With every centre shown, each batch is named with its centre: "Dum Dum · Foundation".
  const first = batch.locator("option").nth(1);
  const [centreName, batchName] = (await first.innerText()).split(" · ");
  const value = (await first.getAttribute("value"))!;
  await batch.selectOption(value);
  await expect(page).toHaveURL(new RegExp(`batch=${value}`));
  const rows = page.getByRole("table").locator("tbody tr");
  await expect(rows.first()).toBeVisible();
  for (const row of await rows.all()) {
    await expect(row).toContainText(centreName);
    await expect(row).toContainText(batchName.replace(/ \(inactive\)$/, ""));
  }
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

test("Attendance portal sign-in asks for the centre, then its password", async ({ page }) => {
  await page.goto("/attendance/login");
  await expect(page).toHaveTitle(/Attendance portal sign in/);
  await expect(page.getByRole("heading", { level: 1, name: "Attendance portal sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveCount(0);
  const centre = page.getByLabel("Centre", { exact: true });
  await expect(centre.locator("option:not([disabled])")).toHaveText(["Dum Dum", "Lake Town", "Salt Lake"]);
  // Both are checked in the browser before anything is sent.
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Choose your centre.", { exact: true })).toBeVisible();
  await expect(page.getByText("Enter the centre password.", { exact: true })).toBeVisible();
  await centre.selectOption({ label: "Dum Dum" });
  await expect(page.getByLabel("Password for Dum Dum")).toBeVisible();
  await expect(page.getByText("Hall 2, 41 Nagerbazar Road")).toBeVisible();
});

test("centre sign-in is checked on the server", async ({ request }) => {
  const send = (data: unknown, headers: Record<string, string> = { "content-type": "application/json" }) =>
    request.post("/api/attendance/sign-in", { headers, data });
  expect((await send({ centre_id: "not-a-centre", password: "x" })).status()).toBe(422);
  expect((await send({ centre_id: "00000000-0000-4000-8000-000000000000", password: "x" })).status()).toBe(404);
  expect((await send("centre_id=1", { "content-type": "application/x-www-form-urlencoded" })).status()).toBe(415);
});

test("set-password checks the rules before calling the server", async ({ page }) => {
  await page.goto("/staff/set-password");
  await page.getByLabel("New password").fill("short");
  await page.getByLabel("Type it again").fill("short");
  await page.getByRole("button", { name: "Save password and continue" }).click();
  await expect(page.getByText("Use at least 12 characters.")).toBeVisible();
});

test("signed-out visitors are sent from the Admin portal to its sign-in", async ({ page }) => {
  await page.goto("/admin/batches");
  await expect(page).toHaveURL(/\/staff\/login\?next=%2Fadmin%2Fbatches$/);
});

test("the profile page and its save are only for a signed-in Super Admin", async ({ page, request }) => {
  await page.goto("/admin/profile");
  await expect(page).toHaveURL(/\/staff\/login/);
  const response = await request.patch("/api/admin/profile", {
    headers: { "content-type": "application/json" },
    data: { full_name: "Someone else", phone: "" },
  });
  expect(response.status()).toBe(401);
});

test("the gallery is in the main menu after Events", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    // A tap before the page has hydrated does nothing, so tap until the menu is open.
    const sheet = page.getByRole("dialog");
    await expect(async () => {
      if (!(await sheet.isVisible())) await page.getByRole("button", { name: "Menu" }).click();
      await expect(sheet).toBeVisible({ timeout: 1000 });
    }).toPass();
  }
  const menu = page.getByRole("navigation", { name: "Main" }).filter({ visible: true });
  await expect(menu.getByRole("link", { name: "Gallery" })).toBeVisible();
  const labels = await menu.getByRole("link").allInnerTexts();
  expect(labels.indexOf("Gallery")).toBe(labels.indexOf("Events") + 1);
  await menu.getByRole("link", { name: "Gallery" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "From the training floor" })).toBeVisible();
});

test("gallery uploads and removals are only for a signed-in Super Admin", async ({ page, request }) => {
  await page.goto("/admin/content");
  await expect(page).toHaveURL(/\/staff\/login/);
  const json = { "content-type": "application/json" };
  const link = await request.post("/api/admin/gallery/uploads", { headers: json, data: { content_type: "image/jpeg", size: 1000 } });
  expect(link.status()).toBe(401);
  const save = await request.post("/api/admin/gallery", {
    headers: json,
    data: { title: "Not mine", album: "class", consent: true, path: "00000000-0000-4000-8000-000000000000/00000000-0000-4000-8000-000000000001.jpg" },
  });
  expect(save.status()).toBe(401);
  const remove = await request.delete("/api/admin/gallery/00000000-0000-4000-8000-000000000001", { headers: json });
  expect(remove.status()).toBe(401);
});

test("report exports are only for a signed-in Super Admin", async ({ request }) => {
  for (const path of ["reports", "overdue", "invoices", "receipts", "students"]) {
    const response = await request.get(`/admin/${path}/export?format=csv`, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toMatch(new RegExp(`/staff/login\\?next=%2Fadmin%2F${path}%2Fexport`));
  }
});

test("signed-out visitors are sent from the Centre Manager pages to Attendance portal sign-in", async ({ page }) => {
  await page.goto("/manager/registers");
  await expect(page).toHaveURL(/\/attendance\/login\?next=%2Fmanager%2Fregisters$/);
});

test("signed-out visitors are sent from the Student portal to parent sign-in", async ({ page }) => {
  await page.goto("/portal");
  await expect(page).toHaveURL(/\/login\?next=%2Fportal$/);
});

test("expired email links explain what to do", async ({ page }) => {
  await page.goto("/auth/error?reason=link");
  await expect(page.getByRole("heading", { name: "This link no longer works" })).toBeVisible();
});
