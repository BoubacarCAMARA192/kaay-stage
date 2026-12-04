import { test, expect } from "@playwright/test";

test("CV creation works", async ({ page }) => {
  test.skip(!process.env.GEMINI_API_KEY, "GEMINI_API_KEY required");
  await page.goto("/fr/login");
  await page.fill('input[name="email"]', "fatou@example.com");
  await page.fill('input[name="password"]', "Student123!");
  await Promise.all([
    page.waitForURL(/\/(fr|en)\/(dashboard|profile|applications|ai)/, { timeout: 15000 }),
    page.click('button[type="submit"]'),
  ]).catch(() => {});

  await page.goto("/fr/ai");
  await expect(page).toHaveURL(/\/fr\/ai/, { timeout: 15000 });

  await page.fill("#cvgen-details", "Master informatique, stage React, projet IA, FR/EN");
  await page.getByRole("button", { name: /Créer mon CV|Create my CV/i }).click();

  await expect(page.locator("textarea.font-mono").last()).not.toBeEmpty({ timeout: 45000 });
});
