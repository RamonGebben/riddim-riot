import { expect, test } from '@playwright/test';
import { gameAudioState, watchAudio } from '../support/audio';
import { dropIn, inTheSong, pageErrors, rig } from '../support/game';
import { holdPad, PAD, plugInPad, pressPad } from '../support/gamepad';

test('play with a controller: switch weapons, pause, rebind and resume', async ({
  page,
}) => {
  const errors = pageErrors(page);
  await watchAudio(page);
  await plugInPad(page);
  await page.goto('/?seed=42');
  await rig(page, { skipCircle: true, god: true });
  await dropIn(page);

  // The shoulders and the d-pad's sides switch weapons.
  const weapons = page.getByRole('list', { name: 'Weapons' });
  const active = weapons.locator('[aria-pressed="true"]');
  await expect(active).toHaveCount(1);
  const first = await active.getAttribute('aria-label');
  await pressPad(page, PAD.r1);
  await expect(active).not.toHaveAttribute('aria-label', first ?? '');
  await pressPad(page, PAD.left);
  await expect(active).toHaveAttribute('aria-label', first ?? '');

  // R2 fires the weapon in hand: its magazine empties.
  await inTheSong(page);
  const full = await active.getAttribute('aria-label');
  await holdPad(page, PAD.r2, 1500);
  await expect(active).not.toHaveAttribute('aria-label', full ?? '');

  // Select opens the bag, and B closes it.
  await pressPad(page, PAD.select);
  const menu = page.getByRole('dialog', { name: 'Loadout' });
  await expect(menu).toBeVisible();
  await pressPad(page, PAD.east);
  await expect(menu).toBeHidden();

  // Start pauses, and the pause lists the controller's buttons.
  await pressPad(page, PAD.start);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  const settings = page.getByRole('region', { name: 'Controller' });
  await expect(settings).toContainText('FireR2');

  // The d-pad walks the pause and A presses: Change Fire, then a button.
  await expect(page.getByRole('button', { name: 'Resume' })).toBeFocused();
  const change = page.getByRole('button', { name: 'Change Fire' });
  for (let step = 0; step < 8; step += 1) {
    if (await change.evaluate(element => element === document.activeElement))
      break;
    await pressPad(page, PAD.down);
  }
  await expect(change).toBeFocused();
  await pressPad(page, PAD.south);
  await expect(settings).toContainText('Press a button…');
  await pressPad(page, PAD.north);
  await expect(settings).toContainText('FireY / △');
  // Kept on the device for the next run.
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('bass-weapons:pad-bindings')),
    )
    .toContain('"fire":3');

  // B backs out of the pause, and the music starts again.
  await pressPad(page, PAD.east);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeHidden();
  await expect.poll(() => gameAudioState(page)).toBe('running');
  expect(errors).toEqual([]);
});
