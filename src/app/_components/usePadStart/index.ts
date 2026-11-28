import { useEffect, useState } from 'react';
import { getPadHub, padButtonName, type PadHub } from '~/game';

/** Has the page had a click, tap or key? Unknown (old browsers): assume so. */
const activated = () => navigator.userActivation?.hasBeenActive ?? true;

/** The start screen's list: the sticks, then the buttons as bound. */
const controlsOf = (pad: PadHub) => {
  const name = (action: Parameters<PadHub['rebind']>[0]) =>
    padButtonName(pad.bindings()[action]);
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
  const [state, setState] = useState<{
    controls: Array<{ keys: string; does: string }> | null;
    needsPress: boolean;
  }>({ controls: null, needsPress: false });
  useEffect(() => {
    const pad = getPadHub();
    const sync = () =>
      setState({
        controls: pad.connected() ? controlsOf(pad) : null,
        needsPress: pad.connected() && !activated(),
      });
    sync();
    const offChange = pad.onChange(sync);
    const offButton = pad.onButton(sync);
    // Listened after the press has counted (bubbling, not capture).
    window.addEventListener('pointerup', sync);
    window.addEventListener('keyup', sync);
    return () => {
      offChange();
      offButton();
      window.removeEventListener('pointerup', sync);
      window.removeEventListener('keyup', sync);
    };
  }, []);
  return state;
};
