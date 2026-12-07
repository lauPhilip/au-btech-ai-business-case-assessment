/* Danish interface: the landing page and the canvas switch language, dynamic messages are translated, and the teams' own text and the 33A cards are left alone. */
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('au_btech_lang')) localStorage.setItem('au_btech_lang', 'da');
    localStorage.setItem('au_btech_canvas_v3_seen_help', '1');
  });
});

test('the landing page is in Danish and can switch back to English', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Byg en AI-business case i elleve klare trin');
  await expect(page.locator('#primary')).toContainText('Start et lærred');
  await page.click('[data-lang-switch]');
  await expect(page.locator('h1')).toHaveText('Build an AI business case in eleven clear steps');
});

test('the canvas, its messages and the report are in Danish, but cards and team text are not', async ({ page }) => {
  await page.goto('/canvas.html?case=case_9_antipattern_ai_magic');
  await expect(page.locator('.toast').last()).toContainText('Indlæst');
  await expect(page.locator('[data-z="1"] h3')).toHaveText('Nuværende manuel proces');
  await expect(page.locator('#score')).toHaveText(/^7 tips · LIX \d+$/);
  await expect(page.locator('#progress')).toHaveText(/af 11 trin$/);
  await expect(page.locator('#deckCards .card').first()).toContainText('AI finds and organizes information');
  await expect(page.locator('[data-z="1"] textarea').first()).toHaveValue(/Sales reps guess/);
  await page.click('#score');
  await expect(page.locator('#checkList')).toContainText('Tilføj de data');
  const report = await page.evaluate(() => (window as any).eval('markdown()'));
  expect(report).toContain('## Ledelsesresumé');
  expect(report).toContain('## Trin 1. Nuværende manuel proces');
});
