import { test, expect } from "@playwright/test";

const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("student can upload photo on RECUT CONNECT", async ({ page }) => {
  await page.goto("/fr/login");
  await page.fill('input[name="email"]', "fatou@example.com");
  await page.fill('input[name="password"]', "Student123!");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/fr\/dashboard/, { timeout: 15000 });

  await page.goto("/fr/recut-connect");
  await expect(page).toHaveURL(/\/fr\/recut-connect/, { timeout: 15000 });

  const uploader = page.locator('input[type="file"][accept*="image"]').first();
  await uploader.setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: PNG_1x1 });

  await expect(page.locator("text=Échec du téléversement").first()).toHaveCount(0);
  await expect(page.locator('img[src^="data:image"], img[src*="/api/photo/"]').first()).toBeVisible({ timeout: 15000 });
});
