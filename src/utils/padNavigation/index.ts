/**
 * A controller walking the menus: the d-pad moves focus, A presses what's
 * focused and B backs out. It goes through the keyboard's own handling
 * where there is some (the loadout menu's arrows, Escape), so the pad
 * can't do anything a keyboard can't.
 */
export type PadDirection = 'up' | 'down' | 'left' | 'right';

const KEYS = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
} satisfies Record<PadDirection, string>;

const STEPS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} satisfies Record<PadDirection, { x: number; y: number }>;

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

const shown = (element: Element) => element.getClientRects().length > 0;

/** The menu on top: the last dialog showing, else the page. */
const topDialog = (): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('[role="dialog"]')]
    .filter(shown)
    .at(-1) ?? document.body;

const focusables = (scope: HTMLElement) =>
  [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(shown);

/** Focus as the keyboard's would look: browsers may not show a scripted one. */
const focus = (element: HTMLElement) =>
  element.focus({ focusVisible: true } as FocusOptions);

/** A key pressed and let go where focus is, as the keyboard would. */
export const tapKey = (key: string, code = key) => {
  const target = document.activeElement ?? document.body;
  const init = { key, code, bubbles: true, cancelable: true };
  target.dispatchEvent(new KeyboardEvent('keydown', init));
  target.dispatchEvent(new KeyboardEvent('keyup', init));
};

const centre = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/**
 * The nearest of `among` that way from `from`: the next row (or column)
 * first, then the closest in it.
 */
const nearest = (
  from: HTMLElement,
  among: Array<HTMLElement>,
  direction: PadDirection,
) => {
  const step = STEPS[direction];
  const here = centre(from);
  return among
    .filter(element => element !== from)
    .map(element => {
      const there = centre(element);
      const dx = there.x - here.x;
      const dy = there.y - here.y;
      const along = dx * step.x + dy * step.y;
      const across = Math.abs(dx * step.y + dy * step.x);
      return { element, along, score: along + across / 2 };
    })
    .filter(({ along }) => along > 1)
    .toSorted((a, b) => a.score - b.score)[0]?.element;
};

/** Move focus that way inside the menu on top. */
export const padNavigate = (direction: PadDirection) => {
  const scope = topDialog();
  const items = focusables(scope);
  const from = items.find(item => item === document.activeElement);
  if (!from) {
    const first = items[0];
    if (first) focus(first);
    return;
  }
  // The menu's own arrows first (the loadout's cards walk like a grid).
  tapKey(KEYS[direction]);
  if (document.activeElement !== from) return;
  // Nothing that way: on through the menu in reading order, round the end.
  const step = direction === 'up' || direction === 'left' ? -1 : 1;
  const next =
    nearest(from, items, direction) ??
    items[(items.indexOf(from) + step + items.length) % items.length];
  focus(next);
};

/** Press what's focused in the menu on top, or focus its first control. */
export const padConfirm = () => {
  const scope = topDialog();
  const active = document.activeElement;
  // Nothing focused is the body, which `contains` itself: focus instead.
  if (
    active instanceof HTMLElement &&
    active !== document.body &&
    scope.contains(active)
  ) {
    active.click();
    return;
  }
  const first = focusables(scope)[0];
  if (first) focus(first);
};

/** Back out, as Escape does. */
export const padBack = () => tapKey('Escape');
