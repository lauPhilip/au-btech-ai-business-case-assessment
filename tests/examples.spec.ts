/* Example cases live in their own gallery, apart from the canvas: the landing page links to it, each card opens its case, and the canvas has no case menu. */
import { test, expect } from '@playwright/test';

test('the gallery lists every case and opens one on the canvas', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
  await page.goto('/');
  await page.click('#secondary');
  await expect(page).toHaveURL(/examples\.html$/);
  await expect(page.locator('.case')).toHaveCount(9);
  await expect(page.locator('.case.anti')).toContainText('Find the seven mistakes');
  await page.locator('.case', { hasText: 'Factory machine health' }).click();
  await expect(page).toHaveURL(/canvas\.html/);
  await expect(page.locator('.toast', { hasText: 'Loaded' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toContain('Factory');
  await expect(page.locator('#caseSelect')).toHaveCount(0);
});

test('a new blank board and the previous board are in Save and share', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
  await page.goto('/canvas.html?case=case_5_smart_factory');
  await expect(page.locator('.toast', { hasText: 'Loaded' })).toBeVisible();
  await page.click('[data-act=share]');
  await page.click('#shareDlg [data-act=blank]');
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toBe('Untitled AI business case');
  await page.click('[data-act=share]');
  await page.click('#shareDlg [data-act=previous]');
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toContain('Factory');
});
