import type { Locator, Page } from '@playwright/test';

interface FakePad {
  axes: Array<number>;
  buttons: Array<{ pressed: boolean; touched: boolean; value: number }>;
}

/**
 * A standard-mapping controller the page reads through
 * `navigator.getGamepads()`, driven from the test: no real pad in CI.
 */
export const plugInPad = (page: Page) =>
  page.addInitScript(() => {
    const pad = {
      id: 'Test pad (STANDARD GAMEPAD)',
      index: 0,
      connected: true,
      mapping: 'standard',
      timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({
        pressed: false,
        touched: false,
        value: 0,
      })),
    };
    Object.assign(window, { testPad: pad });
    navigator.getGamepads = () => [pad as unknown as Gamepad];
  });

const frames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );

const setButton = (page: Page, button: number, pressed: boolean) =>
  page.evaluate(
    ([index, down]) => {
      const pad = (window as unknown as { testPad: FakePad }).testPad;
      pad.buttons[index] = {
        pressed: down,
        touched: down,
        value: down ? 1 : 0,
      };
    },
    [button, pressed] as const,
  );

/** Press and let go of a button, a few frames apart so the poll sees both. */
export const pressPad = async (page: Page, button: number) => {
  await setButton(page, button, true);
  await frames(page);
  await setButton(page, button, false);
  await frames(page);
};

/** Hold a button down for `ms`, as a trigger held to keep firing. */
export const holdPad = async (page: Page, button: number, ms: number) => {
  await setButton(page, button, true);
  await page.waitForTimeout(ms);
  await setButton(page, button, false);
  await frames(page);
};

/** Standard-mapping indexes, as `PAD_BUTTONS` in the game. */
export const PAD = {
  south: 0,
  east: 1,
  north: 3,
  l1: 4,
  r1: 5,
  r2: 7,
  select: 8,
  start: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};

/**
 * Walk the d-pad until `target` has focus: down, then right, up and left,
 * as a player would look for it. Fails if it's never reached.
 */
export const padFocus = async (page: Page, target: Locator) => {
  const directions = [PAD.down, PAD.right, PAD.up, PAD.left];
  for (const direction of directions) {
    for (let step = 0; step < 24; step += 1) {
      if (await target.evaluate(element => element === document.activeElement))
        return;
      await pressPad(page, direction);
    }
  }
  throw new Error(`The d-pad never reached ${target.toString()}`);
};
