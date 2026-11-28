import GamepadSDK from '@pindakaasman/gamepad-sdk';
import { ZERO, type Vec } from '../../vec';
import {
  DEFAULT_PAD_BINDINGS,
  parsePadBindings,
  rebindPad,
  type PadAction,
  type PadBindings,
} from '../padBindings';
import { padAim, readPadStick } from '../padStick';

const KEY = 'bass-weapons:pad-bindings';

/** Standard mapping: the left stick's axes, then the right's. */
const AXES = { moveX: 0, moveY: 1, aimX: 2, aimY: 3 };

export interface PadButton {
  button: number;
  pressed: boolean;
}

/**
 * Controllers, through the Gamepad SDK: the sticks read on demand, presses
 * told as they come, and the bindings the pause menu edits. One per page:
 * the SDK polls every frame, and a pad only shows up once a button is
 * pressed with the page open, so it has to be listening from the start.
 */
export interface PadHub {
  /** A pad has been seen and not unplugged. */
  connected: () => boolean;
  /** Called when a pad comes or goes, or the bindings change; returns off. */
  onChange: (listener: () => void) => () => void;
  onButton: (listener: (press: PadButton) => void) => () => void;
  /**
   * The next press goes to `listener` alone, then the pad goes back to
   * normal: rebinding. Null cancels a capture waiting.
   */
  capture: (listener: ((button: number) => void) | null) => void;
  /** A level is live: the pad plays it, so the menus leave it alone. */
  fighting: () => boolean;
  setFighting: (fighting: boolean) => void;
  bindings: () => PadBindings;
  rebind: (action: PadAction, button: number) => void;
  resetBindings: () => void;
  /** The left stick, past its dead zone. */
  move: () => Vec;
  /** The way the right stick last pointed; null until it's used again. */
  aim: () => Vec | null;
  /** The mouse or a finger took over aiming. */
  dropAim: () => void;
}

const readStored = (): PadBindings => {
  try {
    return parsePadBindings(window.localStorage.getItem(KEY));
  } catch {
    return DEFAULT_PAD_BINDINGS;
  }
};

const store = (bindings: PadBindings) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(bindings));
  } catch {
    // Private window or storage blocked: kept until the page closes.
  }
};

const createPadHub = (): PadHub => {
  const sdk = new GamepadSDK();
  const pads = new Set<number>();
  const changeListeners = new Set<() => void>();
  const buttonListeners = new Set<(press: PadButton) => void>();
  let bindings = readStored();
  /** Each pad's axes: two pads mustn't mix their sticks. */
  const axesByPad = new Map<number, Array<number>>();
  /** The pad whose sticks were last moved: the one being played. */
  let activePad: number | null = null;
  /** Buttons held, so an unplugged pad lets go of them. */
  const held = new Map<number, Set<number>>();
  let aim: Vec | null = null;
  let captor: ((button: number) => void) | null = null;
  let fighting = false;

  const changed = () => changeListeners.forEach(listener => listener());
  const seen = (gamepad: Gamepad) => {
    if (pads.has(gamepad.index)) return;
    pads.add(gamepad.index);
    changed();
  };
  const setBindings = (next: PadBindings) => {
    bindings = next;
    store(next);
    changed();
  };

  sdk.addEventListener('connect', ({ gamepad }) => seen(gamepad));
  const emit = (press: PadButton) =>
    buttonListeners.forEach(listener => listener(press));
  sdk.addEventListener('disconnect', ({ gamepad }) => {
    pads.delete(gamepad.index);
    // An unplugged pad mustn't leave the player walking, aiming or firing.
    axesByPad.delete(gamepad.index);
    if (activePad === gamepad.index) {
      activePad = null;
      aim = null;
    }
    const down = held.get(gamepad.index);
    held.delete(gamepad.index);
    down?.forEach(button => emit({ button, pressed: false }));
    changed();
  });
  // A pad plugged in before the page loaded is only met by its presses.
  const press =
    (pressed: boolean) =>
    ({ gamepad, buttonIndex }: { gamepad: Gamepad; buttonIndex: number }) => {
      seen(gamepad);
      const down = held.get(gamepad.index) ?? new Set<number>();
      held.set(gamepad.index, down);
      if (pressed) down.add(buttonIndex);
      else down.delete(buttonIndex);
      if (pressed && captor) {
        const take = captor;
        captor = null;
        take(buttonIndex);
        return;
      }
      emit({ button: buttonIndex, pressed });
    };
  sdk.addEventListener('buttonpress', press(true));
  sdk.addEventListener('buttonrelease', press(false));
  sdk.addEventListener('axischange', ({ gamepad, axisIndex, axisValue }) => {
    seen(gamepad);
    const axes = Object.assign([...(axesByPad.get(gamepad.index) ?? [])], {
      [axisIndex]: axisValue,
    });
    axesByPad.set(gamepad.index, axes);
    const moved = readPadStick(axes[AXES.moveX] ?? 0, axes[AXES.moveY] ?? 0);
    const aimed = padAim(axes[AXES.aimX] ?? 0, axes[AXES.aimY] ?? 0);
    // A stick pushed past its dead zone takes over; another pad's drift doesn't.
    const pushed = moved.x !== 0 || moved.y !== 0 || aimed !== null;
    if (activePad === null || pushed) activePad = gamepad.index;
    if (activePad !== gamepad.index) return;
    if (axisIndex !== AXES.aimX && axisIndex !== AXES.aimY) return;
    aim = aimed ?? aim;
  });

  return {
    connected: () => pads.size > 0,
    onChange: listener => {
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },
    onButton: listener => {
      buttonListeners.add(listener);
      return () => buttonListeners.delete(listener);
    },
    capture: listener => {
      captor = listener;
    },
    fighting: () => fighting,
    setFighting: next => {
      fighting = next;
    },
    bindings: () => bindings,
    rebind: (action, button) =>
      setBindings(rebindPad(bindings, action, button)),
    resetBindings: () => setBindings(DEFAULT_PAD_BINDINGS),
    move: () => {
      const axes = activePad === null ? undefined : axesByPad.get(activePad);
      return axes
        ? readPadStick(axes[AXES.moveX] ?? 0, axes[AXES.moveY] ?? 0)
        : ZERO;
    },
    aim: () => aim,
    dropAim: () => {
      aim = null;
    },
  };
};

let hub: PadHub | null = null;

/** The page's controllers; made on first use, in the browser. */
export const getPadHub = (): PadHub => {
  hub ??= createPadHub();
  return hub;
};
