/* Live rooms: two devices join the same room through the local broker and see each other's edits, undo and cursor. */
import { test, expect, devices } from '@playwright/test';

test('two devices edit one board in real time', async ({ browser }) => {
  const join = async (name: string, options = {}) => {
    const context = await browser.newContext(options), page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
    await page.goto(`/canvas.html?broker=127.0.0.1:9000&room=TEST1${name === 'Mette' ? '&case=case_1_hr_cv_screening' : ''}`);
    await page.fill('#nameIn', name);
    await page.click('#liveDlg .primary');
    return page;
  };
  const state = (page: any, expr: string) => page.evaluate((e: string) => (window as any).eval(e), expr);
  const host = await join('Mette');
  await expect(host.locator('#liveBtn span')).toHaveText('Hosting TEST1');
  const guest = await join('Anders', devices['Pixel 7']);
  await expect(host.locator('#liveBtn span')).toHaveText('2 live · TEST1');
  await expect(host.locator('#liveBtn .who')).toHaveText('M A');
  await expect(guest.locator('#liveBtn .who')).toHaveText('M A');
  await expect(guest.locator('#liveBtn')).toHaveAttribute('title', 'Mette, Anders');
  await expect.poll(() => state(guest, 'S.title')).toContain('HR Candidate');
  await host.locator('#deckCards .card').first().click();
  await expect.poll(() => state(guest, 'S.zones[4][0].id')).toBe('ai-1');
  await guest.evaluate(() => { const t = document.querySelector('[data-z="7"] textarea') as HTMLTextAreaElement; t.focus(); });
  await guest.keyboard.type('Guest edit. ');
  await expect.poll(() => state(host, 'S.zones[7][0]')).toContain('Guest edit.');
  await host.mouse.move(600, 400);
  await host.mouse.move(650, 420, { steps: 5 });
  await expect(guest.locator('.cursor')).toHaveText('Mette');
  await host.keyboard.press('Control+z');
  await expect.poll(() => state(guest, 'S.zones[4][0].id')).toBe('ai-6');
});

test('a room password keeps strangers out', async ({ browser }) => {
  const open = async (name: string, password: string) => {
    const page = await (await browser.newContext()).newPage();
    await page.addInitScript(() => localStorage.setItem('au_btech_canvas_v3_seen_help', '1'));
    await page.goto('/canvas.html?broker=127.0.0.1:9000&room=LOCKED1');
    await page.fill('#nameIn', name);
    await page.fill('#passIn', password);
    await page.click('#liveDlg .primary');
    return page;
  };
  const host = await open('Teacher', 'tulip');
  await expect(host.locator('#liveBtn span')).toHaveText('Hosting LOCKED1');
  const stranger = await open('Stranger', 'wrong');
  await expect(stranger.locator('.toast', { hasText: 'Wrong room password' })).toBeVisible();
  await host.waitForTimeout(800);
  await expect(host.locator('#liveBtn span')).toHaveText('Hosting LOCKED1');
  const student = await open('Student', 'tulip');
  await expect(host.locator('#liveBtn span')).toHaveText('2 live · LOCKED1');
  await expect(student.locator('#liveBtn span')).toHaveText('Live · LOCKED1');
});
