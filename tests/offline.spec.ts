/* Offline classroom mode: after one visit, the landing page, the canvas and the cases load with no connection. */
import { test, expect } from '@playwright/test';

test('the canvas and its cases work offline after one visit', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
  await page.goto('/canvas.html?case=case_1_hr_cv_screening');
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    while (!(await caches.keys()).length || !navigator.serviceWorker.controller) await new Promise(r => setTimeout(r, 100));
    return registration.active?.state;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).length)).toBeGreaterThan(20);
  await context.setOffline(true);
  await page.goto('/canvas.html?case=case_5_smart_factory');
  await expect.poll(() => page.evaluate(() => (window as any).eval('S.title'))).toContain('Factory');
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await context.setOffline(false);
});

test('a new version of the app shows on the next visit and replaces the cached copy', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    while (!navigator.serviceWorker.controller || !(await caches.keys()).length) await new Promise(r => setTimeout(r, 100));
  });
  const stale = 'h1 { color: rgb(1, 2, 3); }';
  await page.evaluate(async css => {
    const cache = await caches.open((await caches.keys())[0]);
    await cache.put(new URL('landing.css', location.href).href, new Response(css, { headers: { 'Content-Type': 'text/css' } }));
  }, stale);
  await page.reload();
  await expect(page.locator('h1')).not.toHaveCSS('color', 'rgb(1, 2, 3)');
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open((await caches.keys())[0]);
    return (await cache.match(new URL('landing.css', location.href).href))!.text();
  })).not.toBe(stale);
});
