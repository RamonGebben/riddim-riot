'use client';

import { useEffect } from 'react';
import { getPadHub, PAD_BUTTONS } from '~/game/input';
import {
  padBack,
  padConfirm,
  padNavigate,
  type PadDirection,
} from '~/utils/padNavigation';

const D_PAD: Partial<Record<number, PadDirection>> = {
  [PAD_BUTTONS.up]: 'up',
  [PAD_BUTTONS.down]: 'down',
  [PAD_BUTTONS.left]: 'left',
  [PAD_BUTTONS.right]: 'right',
};

/** The buttons that walk the menus, whatever a fight has them do. */
export const isMenuButton = (button: number) =>
  button in D_PAD ||
  button === PAD_BUTTONS.south ||
  button === PAD_BUTTONS.east;

/**
 * A controller walks every page's menus: the d-pad moves focus, A presses
 * and B backs out - unless a level is live, when the pad plays it. Shows
 * focus rings while the pad drives; a mouse, finger or key hands back.
 */
export const PadMenus = () => {
  useEffect(() => {
    const pad = getPadHub();
    const root = document.documentElement;
    const offButton = pad.onButton(({ button, pressed }) => {
      if (!pressed || pad.fighting()) return;
      root.dataset.input = 'pad';
      const direction = D_PAD[button];
      if (direction) padNavigate(direction);
      else if (button === PAD_BUTTONS.south) padConfirm();
      else if (button === PAD_BUTTONS.east) padBack();
    });
    const handBack = (event: Event) => {
      // The pad's own taps (see `tapKey`) aren't the keyboard taking over.
      if (event.isTrusted) delete root.dataset.input;
    };
    window.addEventListener('pointerdown', handBack, true);
    window.addEventListener('keydown', handBack, true);
    return () => {
      offButton();
      window.removeEventListener('pointerdown', handBack, true);
      window.removeEventListener('keydown', handBack, true);
    };
  }, []);
  return null;
};
