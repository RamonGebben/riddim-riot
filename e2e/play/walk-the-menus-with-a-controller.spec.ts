import { expect, test } from '@playwright/test';
import { pageErrors, riot, rig } from '../support/game';
import { PAD, padFocus, plugInPad, pressPad } from '../support/gamepad';

test('walk every menu of a run with only a controller', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = pageErrors(page);
  await plugInPad(page);
  await page.goto('/?seed=42');
  await rig(page, { skipCircle: true, god: true });

  // A first press makes the pad known; the start screen offers A.
  await pressPad(page, PAD.down);
  await expect(page.getByText('or press Enter or A')).toBeVisible();
  await padFocus(page, page.getByRole('button', { name: 'Drop in' }));
  await pressPad(page, PAD.south);
  const playArea = page.getByRole('main', { name: 'Play area' });
  await expect(playArea.locator('canvas')).toBeVisible();

  // A level cleared with loot: A presses Sort your loot, and the d-pad
  // walks the menu to its way on.
  await riot(page, 'loot', 2);
  await riot(page, 'skip');
  await expect(
    page.getByRole('heading', { name: 'Level 1 cleared' }),
  ).toBeVisible();
  await pressPad(page, PAD.south);
  await pressPad(page, PAD.south);
  const menu = page.getByRole('dialog', { name: 'Sort your loot' });
  await expect(menu).toBeVisible();
  await padFocus(page, menu.getByRole('button', { name: /start level 2$/ }));
  await pressPad(page, PAD.south);
  await expect(page.getByText('2/5')).toBeVisible();

  // Pause, quit, and from the end back to the start screen.
  await pressPad(page, PAD.start);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await padFocus(page, page.getByRole('button', { name: 'Quit' }));
  await pressPad(page, PAD.south);
  await expect(page.getByRole('heading', { name: 'Run ended' })).toBeVisible();
  await padFocus(page, page.getByRole('button', { name: 'Main menu' }));
  await pressPad(page, PAD.south);
  await expect(page.getByRole('button', { name: 'Drop in' })).toBeVisible();
  expect(errors).toEqual([]);
});
