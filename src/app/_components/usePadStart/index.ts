import { useEffect, useState } from 'react';
import { getPadHub, padButtonName, type PadAction, type PadHub } from '~/game';

/** Has the page had a click, tap or key? Unknown (old browsers): assume so. */
const activated = () => navigator.userActivation?.hasBeenActive ?? true;

/** The start screen's list: the sticks, then the buttons as bound. */
const controlsOf = (pad: PadHub) => {
  const name = (action: PadAction) => padButtonName(pad.bindings()[action]);
  return [
    { keys: 'Left stick', does: 'move' },
    { keys: 'Right stick', does: 'aim' },
    { keys: name('fire'), does: 'hold to fire' },
    { keys: name('dash'), does: 'dash' },
    {
      keys: `${name('previous')} · ${name('next')}`,
      does: 'switch weapon (or the d-pad)',
    },
    { keys: name('bag'), does: 'loadout and loot' },
    { keys: name('pause'), does: 'pause: change the buttons there' },
  ];
};

/**
 * For the start screen: its controls while a controller is connected, and does the page still
 * need a click or key before it may play sound? A pad's press isn't one -
 * browsers only start audio after a click, a tap or a key.
 */
export const usePadStart = () => {
  const [controls, setControls] = useState<Array<{
    keys: string;
    does: string;
  }> | null>(null);
  const [needsPress, setNeedsPress] = useState(false);
  useEffect(() => {
    const pad = getPadHub();
    // A pad's presses don't activate the page, so only a pad coming or going
    // (or its bindings changing) and a click or key need a look.
    const syncPad = () => setControls(pad.connected() ? controlsOf(pad) : null);
    // Booleans: setting the same one again doesn't re-render the App.
    const syncPress = () => setNeedsPress(pad.connected() && !activated());
    const sync = () => {
      syncPad();
      syncPress();
    };
    sync();
    const offChange = pad.onChange(sync);
    // Listened after the press has counted (bubbling, not capture).
    window.addEventListener('pointerup', syncPress);
    window.addEventListener('keyup', syncPress);
    return () => {
      offChange();
      window.removeEventListener('pointerup', syncPress);
      window.removeEventListener('keyup', syncPress);
    };
  }, []);
  return { controls, needsPress };
};
