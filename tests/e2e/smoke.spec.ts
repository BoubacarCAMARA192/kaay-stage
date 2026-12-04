import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, email: string, password: string) {
  await page.goto("/fr/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/fr\/dashboard/);
}

test("public pages render seeded offers", async ({ page }) => {
  await page.goto("/fr");
  await expect(page.getByText("Développeur Web Full-Stack").first()).toBeVisible();
  await page.goto("/fr/offers");
  await expect(page.getByText("Développeur Web Full-Stack").first()).toBeVisible();
  await page.goto("/fr/offers/developpeur-web-full-stack-dakar-tech");
  await expect(page.getByText("Dakar Tech").first()).toBeVisible();
});

test("anonymous users are redirected from protected pages", async ({ page }) => {
  await page.goto("/fr/dashboard");
  await expect(page).toHaveURL(/\/fr\/login/);
});

test("student can log in and browse their applications", async ({ page }) => {
  await login(page, "fatou@example.com", "Student123!");
  await page.goto("/fr/applications");
  await expect(page.getByText("Développeur Web Full-Stack").first()).toBeVisible();
  await page.goto("/fr/favorites");
  await expect(page.getByText("Ingénieur DevOps Junior").first()).toBeVisible();
});

test("student can report an offer", async ({ page }) => {
  await login(page, "fatou@example.com", "Student123!");
  await page.goto("/fr/offers/data-analyst-dakar-tech");
  await page.getByText("Signaler cette offre").click();
  await page.locator('details textarea[name="reason"]').fill("Annonce incomplète");
  await page.locator('details textarea[name="details"]').fill(
    "Les missions et la durée ne sont pas assez détaillées.",
  );
  await page.locator("details form button[type=submit]").click();
  await expect(page.getByText("Merci, votre signalement a bien été transmis.")).toBeVisible();
});

test("company can log in and see candidates", async ({ page }) => {
  await login(page, "contact@dakartech.example", "Company123!");
  await page.goto("/fr/company/candidates");
  await expect(page.getByText("Fatou").first()).toBeVisible();
});

test("admin can log in and moderate users", async ({ page }) => {
  await login(page, "admin@kaaystage.test", "Admin123!");
  await page.goto("/fr/admin/users");
  await expect(page.getByText("fatou@example.com").first()).toBeVisible();
});
