/**
 * What a controller's buttons do in a level. Indexes follow the standard
 * gamepad mapping (https://w3c.github.io/gamepad/#remapping): the sticks
 * aren't bindable - the left moves, the right aims.
 */
export type PadAction = 'fire' | 'next' | 'previous' | 'dash' | 'pause' | 'bag';

/** One button per action; the d-pad's sides switch weapons too. */
export type PadBindings = Record<PadAction, number>;

export const PAD_ACTIONS: Array<PadAction> = [
  'fire',
  'next',
  'previous',
  'dash',
  'pause',
  'bag',
];

export const PAD_ACTION_NAMES = {
  fire: 'Fire',
  next: 'Next weapon',
  previous: 'Previous weapon',
  dash: 'Dash',
  pause: 'Pause',
  bag: 'Open the bag',
} satisfies Record<PadAction, string>;

/** Standard-mapping button indexes. */
export const PAD_BUTTONS = {
  south: 0,
  east: 1,
  west: 2,
  north: 3,
  l1: 4,
  r1: 5,
  l2: 6,
  r2: 7,
  select: 8,
  start: 9,
  l3: 10,
  r3: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
  home: 16,
} as const;

/** Thumbs stay on the sticks: everything in a fight is on the shoulders. */
export const DEFAULT_PAD_BINDINGS: PadBindings = {
  fire: PAD_BUTTONS.r2,
  next: PAD_BUTTONS.r1,
  previous: PAD_BUTTONS.l1,
  dash: PAD_BUTTONS.l2,
  pause: PAD_BUTTONS.start,
  bag: PAD_BUTTONS.select,
};

/** The d-pad's sides switch weapons unless bound to something else. */
const D_PAD: Partial<Record<number, PadAction>> = {
  [PAD_BUTTONS.left]: 'previous',
  [PAD_BUTTONS.right]: 'next',
};

const NAMES: Record<number, string> = {
  [PAD_BUTTONS.south]: 'A / ✕',
  [PAD_BUTTONS.east]: 'B / ○',
  [PAD_BUTTONS.west]: 'X / □',
  [PAD_BUTTONS.north]: 'Y / △',
  [PAD_BUTTONS.l1]: 'L1',
  [PAD_BUTTONS.r1]: 'R1',
  [PAD_BUTTONS.l2]: 'L2',
  [PAD_BUTTONS.r2]: 'R2',
  [PAD_BUTTONS.select]: 'Select',
  [PAD_BUTTONS.start]: 'Start',
  [PAD_BUTTONS.l3]: 'L3',
  [PAD_BUTTONS.r3]: 'R3',
  [PAD_BUTTONS.up]: 'D-pad up',
  [PAD_BUTTONS.down]: 'D-pad down',
  [PAD_BUTTONS.left]: 'D-pad left',
  [PAD_BUTTONS.right]: 'D-pad right',
  [PAD_BUTTONS.home]: 'Home',
};

/** The button as it's printed on the common pads. */
export const padButtonName = (button: number): string =>
  NAMES[button] ?? `Button ${button + 1}`;

/** What a press does in a level; null for a button that does nothing. */
export const padActionFor = (
  bindings: PadBindings,
  button: number,
): PadAction | null =>
  PAD_ACTIONS.find(action => bindings[action] === button) ??
  D_PAD[button] ??
  null;

/**
 * Put `action` on `button`. An action already there takes the old button
 * in exchange, so every action keeps one.
 */
export const rebindPad = (
  bindings: PadBindings,
  action: PadAction,
  button: number,
): PadBindings => {
  const holder = PAD_ACTIONS.find(
    other => other !== action && bindings[other] === button,
  );
  return {
    ...bindings,
    ...(holder ? { [holder]: bindings[action] } : {}),
    [action]: button,
  };
};

const isButton = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

/**
 * Bindings read back from storage: whatever's missing or broken is the
 * default, and two actions on one button go back to the defaults.
 */
export const parsePadBindings = (text: string | null): PadBindings => {
  if (!text) return DEFAULT_PAD_BINDINGS;
  let stored: unknown;
  try {
    stored = JSON.parse(text);
  } catch {
    return DEFAULT_PAD_BINDINGS;
  }
  if (typeof stored !== 'object' || stored === null) {
    return DEFAULT_PAD_BINDINGS;
  }
  const record = stored as Partial<Record<PadAction, unknown>>;
  const bindings = Object.fromEntries(
    PAD_ACTIONS.map(action => {
      const button = record[action];
      return [action, isButton(button) ? button : DEFAULT_PAD_BINDINGS[action]];
    }),
  ) as PadBindings;
  const buttons = new Set(Object.values(bindings));
  return buttons.size === PAD_ACTIONS.length ? bindings : DEFAULT_PAD_BINDINGS;
};
