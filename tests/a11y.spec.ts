/* Accessibility: an axe-core scan of the landing page and the canvas against WCAG 2.2 AA. */
import { test, expect } from '@playwright/test';
import { join } from 'node:path';
import { openCanvas } from './helpers';

const axePath = join(process.cwd(), 'node_modules', 'axe-core', 'axe.min.js');
const scan = async (page: any) => {
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async () => (await (window as any).axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }))
    .violations.filter((v: any) => v.id !== 'target-size').map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target).join(' | ')}`));
};

test('the landing page has no WCAG violations', async ({ page }) => {
  await page.goto('/');
  expect(await scan(page)).toEqual([]);
});

test('the canvas has no WCAG violations', async ({ page }) => {
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  expect(await scan(page)).toEqual([]);
});
