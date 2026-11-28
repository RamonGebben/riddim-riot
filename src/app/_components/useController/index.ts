import { useEffect, useRef, useState } from 'react';
import {
  getPadHub,
  PAD_ACTION_NAMES,
  PAD_ACTIONS,
  padActionFor,
  padButtonName,
  type PadAction,
  type PadBindings,
  type PadHub,
} from '~/game';
import type { PadSettingsProps } from '~/templates/GameScreen';
import { padBack } from '~/utils/padNavigation';
import { isMenuButton } from '../PadMenus';

const isAction = (action: string): action is PadAction =>
  (PAD_ACTIONS as Array<string>).includes(action);

export interface ControllerState {
  /** The level is live: the pad plays it (see `startPlay`). */
  fighting: boolean;
  paused: boolean;
  menuOpen: boolean;
  onPause: () => void;
  onResume: () => void;
  onOpenMenu: () => void;
}

/**
 * A controller on the game screen. In a fight its Pause and bag buttons
 * open those (the rest it plays with), and they close what they opened;
 * otherwise the pad walks the menus (see `PadMenus`). Returns the pause's
 * button settings while a pad is connected, null otherwise.
 */
export const useController = (state: ControllerState) => {
  const [hub, setHub] = useState<PadHub | null>(null);
  const [connected, setConnected] = useState(false);
  const [bindings, setBindings] = useState<PadBindings | null>(null);
  const [listening, setListening] = useState<PadAction | null>(null);
  // Read from the pad's listener, which outlives a render.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  useEffect(() => {
    const pad = getPadHub();
    const sync = () => {
      setConnected(pad.connected());
      setBindings(pad.bindings());
    };
    sync();
    setHub(pad);
    return pad.onChange(sync);
  }, []);

  const live = state.fighting && !state.paused && !state.menuOpen;
  useEffect(() => {
    if (!hub) return;
    hub.setFighting(live);
    return () => hub.setFighting(false);
  }, [hub, live]);

  useEffect(() => {
    if (!hub) return;
    return hub.onButton(({ button, pressed }) => {
      if (!pressed) return;
      const now = latest.current;
      const action = padActionFor(hub.bindings(), button);
      if (now.fighting && !now.paused && !now.menuOpen) {
        if (action === 'pause') now.onPause();
        else if (action === 'bag') now.onOpenMenu();
      } else if (isMenuButton(button)) {
        // `PadMenus` has it: rebound onto A, B or the d-pad, Pause and the
        // bag mustn't also resume or back out on top of the menu's press.
        return;
      } else if (action === 'pause' && now.paused && !now.menuOpen) {
        now.onResume();
      } else if (action === 'bag' && now.menuOpen) {
        padBack();
      }
    });
  }, [hub]);

  // Leaving the pause drops a change half made.
  const pausing = state.paused && !state.menuOpen;
  useEffect(() => {
    if (pausing || !hub) return;
    hub.capture(null);
    setListening(null);
  }, [pausing, hub]);

  if (!hub || !connected || !bindings) return null;
  return {
    bindings: PAD_ACTIONS.map(action => ({
      action,
      label: PAD_ACTION_NAMES[action],
      button: padButtonName(bindings[action]),
    })),
    listening,
    onRebind: action => {
      if (!isAction(action)) return;
      setListening(action);
      hub.capture(button => {
        hub.rebind(action, button);
        setListening(null);
      });
    },
    onCancel: () => {
      hub.capture(null);
      setListening(null);
    },
    onReset: () => {
      hub.capture(null);
      setListening(null);
      hub.resetBindings();
    },
  } satisfies PadSettingsProps;
};
