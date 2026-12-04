import { test, expect } from "@playwright/test";

const SIZES = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

const PAGES = ["/fr", "/fr/offers", "/fr/companies", "/fr/recut-connect", "/fr/sunu-liguey", "/en"];

for (const pagePath of PAGES) {
  test(`no horizontal overflow + screenshots: ${pagePath}`, async ({ page }) => {
    await page.goto(pagePath);
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${pagePath} @ ${size.width}x${size.height}`).toBeLessThanOrEqual(1);
      const name = `${pagePath.replace(/\//g, "_") || "_root"}__${size.width}x${size.height}.png`;
      await page.screenshot({ path: `test-results/responsive/${name}`, fullPage: true });
    }
  });
}
