/* Shared test helpers: open the canvas without the first-visit Help panel, read the board state, and collect page errors. */
import { expect, type Page } from '@playwright/test';

export async function openCanvas(page: Page, query = '') {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
  await page.goto(`/canvas.html${query}`);
  await expect(page.locator('#steps button').first()).toBeVisible();
  await page.waitForFunction(() => document.querySelectorAll('.zone .items > *').length > 0);
  if (query.includes('case=')) await expect(page.locator('.toast', { hasText: 'Loaded' })).toBeVisible();
  return errors;
}

export const board = (page: Page) => page.evaluate(() => JSON.parse(JSON.stringify((window as any).eval('S'))));
export const zoneIds = async (page: Page, z: number) => (await board(page)).zones[z].map((c: any) => c.id ?? c);

export async function drag(page: Page, from: string, to: string) {
  const a = await page.locator(from).first().boundingBox(), b = await page.locator(to).first().boundingBox();
  if (!a || !b) throw new Error(`Cannot drag from ${from} to ${to}`);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
}
