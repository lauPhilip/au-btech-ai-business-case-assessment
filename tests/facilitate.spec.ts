/* Facilitation: the step timer reaches everyone in a room, present mode hides the tools, and votes on sticky notes are kept. */
import { test, expect } from '@playwright/test';
import { openCanvas, board } from './helpers';

test('present mode hides the tools and Esc brings them back', async ({ page }) => {
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await expect(page.locator('.present-exit')).toBeHidden();
  await page.click('[data-act=facilitate]');
  await page.click('#facDlg [data-act=present]');
  await expect(page.locator('.present-exit')).toBeVisible();
  await expect(page.locator('.board-bar')).toBeHidden();
  await expect(page.locator('#deck')).toBeHidden();
  await expect(page.locator('#steps [aria-current]')).toHaveText('1');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#steps [aria-current]')).toHaveText('2');
  await page.keyboard.press('Escape');
  await expect(page.locator('.board-bar')).toBeVisible();
  await expect(page.locator('.present-exit')).toBeHidden();
});

test('votes on sticky notes are counted and kept', async ({ page }) => {
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.keyboard.press('n');
  await page.keyboard.type('Pilot in one team');
  await page.click('[data-act=facilitate]');
  await page.click('#facDlg [data-act=voting]');
  await page.click('.sticky .vote');
  await page.click('.sticky .vote');
  await expect(page.locator('.sticky .vote')).toHaveText('+1 · 2');
  await page.reload();
  expect((await board(page)).stickies[0].v).toBe(2);
});

test('a timer started by the host shows for the whole room', async ({ browser }) => {
  const join = async (name: string) => {
    const page = await (await browser.newContext()).newPage();
    await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
    await page.goto('/canvas.html?broker=127.0.0.1:9000&room=TIMER1');
    await page.fill('#nameIn', name);
    await page.click('#liveDlg .primary');
    return page;
  };
  const host = await join('Teacher');
  await expect(host.locator('#liveBtn span')).toHaveText('Hosting TIMER1');
  const student = await join('Student');
  await expect(host.locator('#liveBtn span')).toHaveText('2 live · TIMER1');
  await host.click('[data-act=facilitate]');
  await host.click('#facDlg [data-min="5"]');
  await expect(student.locator('#timer')).toHaveText(/^(5:00|4:5\d)$/);
  await host.click('#timer');
  await expect(student.locator('#timer')).toBeHidden();
});
