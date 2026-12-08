/* The board: placing and moving cards, sticky notes, undo, validation of files, persistence and export. */
import { test, expect } from '@playwright/test';
import { openCanvas, board, zoneIds, drag } from './helpers';

test('tapping a deck card places it in the selected zone, and undo reverts it', async ({ page }) => {
  const errors = await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.locator('#deckCards .card').first().click();
  expect(await zoneIds(page, 4)).toEqual(['ai-1']);
  await page.click('[data-act=undo][data-d="-1"]');
  expect(await zoneIds(page, 4)).toEqual(['ai-6']);
  expect(errors).toEqual([]);
});

test('every card only fits its own step, and cards drag back to the deck', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse drag is desktop-only; touch drag is covered by tap-to-place');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await drag(page, '#deckCards .card >> nth=2', '[data-z="3"]');
  await expect(page.locator('.toast').last()).toContainText('belong in step 4');
  await drag(page, '[data-z="3"] .card >> nth=0', '[data-z="6"]');
  await expect(page.locator('.toast').last()).toContainText('Role cards belong in step 3');
  expect(await zoneIds(page, 6)).not.toContain('role-1');
  expect(await zoneIds(page, 3)).toContain('role-1');
  await page.click('#steps [data-z="3"]');
  await drag(page, '#deckCards .card >> nth=0', '[data-z="10"]');
  await expect(page.locator('.toast').last()).toContainText('Role cards belong in step 3');
  expect(await zoneIds(page, 10)).not.toContain('role-1');
  await drag(page, '[data-z="6"] .card >> nth=0', '#deckCards');
  expect(await zoneIds(page, 6)).not.toContain('res-1');
});

test('a sticky note can be written and promoted into a zone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'uses the N shortcut and mouse drag');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.keyboard.press('n');
  await page.keyboard.type('Ask the works council');
  await page.locator('#title').click();
  await drag(page, '.sticky .grip', '[data-z="3"] .items');
  expect((await board(page)).zones[3].map((c: any) => c.title)).toContain('Ask the works council');
  expect((await board(page)).stickies).toHaveLength(0);
});

test('a malformed board file is cleaned instead of crashing', async ({ page }) => {
  const errors = await openCanvas(page, '?case=blank');
  const bad = { title: 42, zones: { 1: [{ title: 'object line' }, 7], 3: ['plain', { desc: 'no title' }], 4: [{ title: 'x', color: 'red' }] }, stickies: [{ x: 'a' }] };
  await page.setInputFiles('#fileIn', { name: 'bad.aicanvas.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bad)) });
  await expect.poll(async () => (await board(page)).zones[1]).toEqual(['object line', '']);
  const state = await board(page);
  expect(state.zones[3].map((c: any) => c.title)).toEqual(['plain']);
  expect(state.zones[4][0].color).toBeUndefined();
  expect(state.stickies).toEqual([]);
  expect(errors).toEqual([]);
});

test('a saved board survives a reload', async ({ page }) => {
  const errors = await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.locator('#deckCards .card').first().click();
  await page.reload();
  await expect.poll(() => zoneIds(page, 4)).toEqual(['ai-1']);
  expect(errors).toEqual([]);
});

test('the worksheet exports as PNG and SVG from Save and share', async ({ page, isMobile }) => {
  test.skip(isMobile, 'export is covered once');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  for (const type of ['png', 'svg']) {
    await page.click('[data-act=share]');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click(`#shareDlg [data-type=${type}]`)]);
    expect(file.suggestedFilename()).toBe(`hr-candidate-screening-33a-sprint.${type}`);
  }
});

test('the keyboard can pan the canvas and remove a placed card', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard test');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  const before = await page.locator('#world').getAttribute('style');
  await page.keyboard.press('Shift+ArrowRight');
  expect(await page.locator('#world').getAttribute('style')).not.toBe(before);
  await page.locator('[data-z="3"] .card').first().focus();
  await page.keyboard.press('Delete');
  expect(await zoneIds(page, 3)).toEqual(['role-2']);
});

test('the team edits its own cards in place, but official cards stay locked', async ({ page }) => {
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.click('#steps [data-z="3"]');
  await page.click('#deckCards .own');
  await page.fill('#customIn', 'Works council');
  await page.click('#custom .primary');
  const title = page.locator('[data-z="3"] .card [data-edit]');
  await title.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' representative');
  await page.keyboard.press('Enter');
  expect((await board(page)).zones[3].map((c: any) => c.title)).toContain('Works council representative');
  await expect(page.locator('[data-z="3"] .card').first().locator('[data-edit]')).toHaveCount(0);
  await title.click();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  await page.locator('#title').click();
  expect((await board(page)).zones[3].map((c: any) => c.title)).not.toContain('');
  expect(await zoneIds(page, 3)).toHaveLength(2);
});

test('the fitted board never hides under the card deck', async ({ page, isMobile }) => {
  test.skip(isMobile, 'on phones the deck is a bottom sheet and the board opens on one step');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.click('[data-act=fit]');
  const frame = await page.locator('#frame').boundingBox(), deck = await page.locator('#deck').boundingBox();
  expect(frame!.x + frame!.width).toBeLessThanOrEqual(deck!.x);
});

test('process lines can be reordered by dragging their number or with Alt + arrows', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse and keyboard reordering');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.click('#steps [data-z="1"]');
  const lines = async () => (await board(page)).zones[1].map((l: string) => l.slice(0, 12));
  const before = await lines();
  await drag(page, '[data-z="1"] .handle >> nth=2', '[data-z="1"] .step-row >> nth=0');
  expect(await lines()).toEqual([before[2], before[0], before[1]]);
  await page.locator('[data-z="1"] textarea').nth(0).focus();
  await page.keyboard.press('Alt+ArrowDown');
  expect(await lines()).toEqual([before[0], before[2], before[1]]);
  await expect(page.locator('[data-z="1"] textarea').nth(1)).toBeFocused();
});

test('on phones the deck steps aside while typing on the board, but not in the custom-card form', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout only');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await page.click('#steps [data-z="1"]');
  await expect(page.locator('#deck')).toBeVisible();
  await page.locator('[data-z="1"] textarea').first().focus();
  await expect(page.locator('#deck')).toBeHidden();
  await page.locator('[data-z="1"] textarea').first().blur();
  await expect(page.locator('#deck')).toBeVisible();
  await page.click('#steps [data-z="2"]');
  await page.click('#deckCards .own');
  await expect(page.locator('#customIn')).toBeFocused();
  await expect(page.locator('#deck')).toBeVisible();
});

test('process steps and guardrails are written steps with no card deck', async ({ page }) => {
  await openCanvas(page, '?case=blank');
  for (const z of ['1', '5', '7', '11']) {
    await page.click(`#steps [data-z="${z}"]`);
    await expect(page.locator('#deckWrite')).toBeVisible();
    await expect(page.locator('#deckCards')).toBeHidden();
  }
  await page.click('#deckWrite button');
  await expect(page.locator('[data-z="11"] textarea')).toBeFocused();
  await page.keyboard.type('A human approves every email');
  await page.locator('[data-z="11"] textarea').blur();
  await page.click('#steps [data-z="2"]');
  await expect(page.locator('#deckCards')).toBeVisible();
  expect((await board(page)).zones[11]).toEqual(['A human approves every email']);
});

test('the guardrails sit in the lower-left box', async ({ page }) => {
  await openCanvas(page, '?case=blank');
  const left = async (z: string) => (await page.locator(`.zone[data-z="${z}"]`).boundingBox())!.x;
  expect(await left('11')).toBeLessThan(await left('10'));
});

test('with the deck closed, a compact bar still names the step and moves between steps', async ({ page }) => {
  await openCanvas(page, '?case=blank');
  await page.click('[data-act="deck"]');
  await expect(page.locator('#stepLabel')).toBeVisible();
  await expect(page.locator('#stepLabel')).toHaveText('Step 4 of 11 · AI capability card');
  await page.click('.stepper [data-d="1"]');
  await expect(page.locator('#stepLabel')).toHaveText('Step 5 of 11 · The AI intervention');
});

test('a team can add its own role card from the deck', async ({ page }) => {
  await openCanvas(page, '?case=blank');
  await page.click('#steps [data-z="3"]');
  await page.click('#deckCards .own');
  await expect(page.locator('#customIn')).toBeFocused();
  await expect(page.locator('#customIn')).toHaveAttribute('placeholder', 'Write your own role card…');
  await page.keyboard.type('Union representative');
  await page.keyboard.press('Enter');
  await expect(page.locator('.zone[data-z="3"] .card[data-cat="role"]')).toContainText('Union representative');
});

test('the deck can be searched across sectors and AI cards read as cards', async ({ page }) => {
  await openCanvas(page, '?case=blank');
  await page.click('#steps [data-z="3"]');
  await page.fill('#deckSearch', 'nurse');
  await expect(page.locator('#deckCards .card')).toHaveCount(1);
  await expect(page.locator('#deckCards .card')).toContainText('Nurse');
  await page.fill('#deckSearch', 'healthcare');
  expect(await page.locator('#deckCards .card').count()).toBeGreaterThan(3);
  await page.click('#steps [data-z="4"]');
  await expect(page.locator('#deckSearch')).toHaveValue('');
  const ai = page.locator('#deckCards .card.cap').first();
  await expect(ai.locator('.cat')).toContainText('#1');
  await expect(ai.locator('p')).toBeVisible();
});

test('dragging across the board never selects its text', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse drag');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  const zone = (await page.locator('.zone[data-z="9"] h3').boundingBox())!;
  const line = (await page.locator('.zone[data-z="5"] .step-row').first().boundingBox())!;
  await page.mouse.move(zone.x + 2, zone.y + 5);
  await page.mouse.down();
  await page.mouse.move(line.x + 40, line.y + 10, { steps: 8 });
  await page.mouse.up();
  expect(await page.evaluate(() => String(getSelection()))).toBe('');
});

test('cards, notes and lines are deleted with the Delete key, with no delete icons', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have no Delete key; they use the bin');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await expect(page.locator('#world .x')).toHaveCount(0);
  const roles = (await board(page)).zones[3].length;
  await page.locator('.zone[data-z="3"] .card').first().click();
  await page.keyboard.press('Delete');
  expect((await board(page)).zones[3]).toHaveLength(roles - 1);
  await page.click('[data-act=undo][data-d="-1"]');
  expect((await board(page)).zones[3]).toHaveLength(roles);
  await page.click('[data-act="sticky"]');
  await page.locator('.sticky textarea').blur();
  await page.locator('.sticky .grip').click();
  await page.keyboard.press('Delete');
  expect((await board(page)).stickies).toHaveLength(0);
  const line = page.locator('.zone[data-z="1"] .step-row textarea').nth(1);
  await line.fill('');
  await line.press('Backspace');
  expect((await board(page)).zones[1]).toHaveLength(2);
});

test('dragging a card, note or line onto the bin deletes it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse drag');
  await openCanvas(page, '?case=case_1_hr_cv_screening');
  await expect(page.locator('#bin')).toBeHidden();
  const toBin = async (from: string) => {
    const a = (await page.locator(from).first().boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 20, { steps: 3 });
    await expect(page.locator('#bin')).toBeVisible();
    const b = (await page.locator('#bin').boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
    await page.mouse.up();
  };
  const roles = (await board(page)).zones[3].length;
  await toBin('.zone[data-z="3"] .card');
  expect((await board(page)).zones[3]).toHaveLength(roles - 1);
  await expect(page.locator('#bin')).toBeHidden();
  await toBin('.zone[data-z="1"] .handle');
  expect((await board(page)).zones[1]).toHaveLength(2);
  await page.click('[data-act="sticky"]');
  await page.locator('.sticky textarea').blur();
  await toBin('.sticky .grip');
  expect((await board(page)).stickies).toHaveLength(0);
});
