/* Landing page: the ways in for first-time and returning students, and old invite links. */
import { test, expect } from '@playwright/test';

test('a first visit offers to start a canvas or see the examples', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#primary')).toContainText('Start a canvas');
  await expect(page.locator('#secondary')).toHaveText('See example cases');
  await page.click('#primary');
  await expect(page).toHaveURL(/canvas\.html$/);
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toBe('Untitled AI business case');
});

test('a returning student continues, and a new canvas keeps the previous board', async ({ page }) => {
  await page.goto('/canvas.html?case=case_5_smart_factory');
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toContain('Factory');
  await page.goto('/');
  await expect(page.locator('#primary')).toContainText('Continue');
  await page.click('#secondary');
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toBe('Untitled AI business case');
  const previous = await page.evaluate(() => JSON.parse(localStorage.getItem('au_btech_canvas_v3_before_room') || '{}').title);
  expect(previous).toContain('Factory');
});

test('an old invite link opens the room dialog on the canvas', async ({ page }) => {
  await page.goto('/?room=ABC12');
  await expect(page).toHaveURL(/canvas\.html\?room=ABC12/);
  await expect(page.locator('#liveDlg')).toBeVisible();
  await expect(page.locator('#roomIn')).toHaveValue('ABC12');
});
