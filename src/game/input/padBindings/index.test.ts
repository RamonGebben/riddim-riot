import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAD_BINDINGS,
  PAD_BUTTONS,
  padActionFor,
  padButtonName,
  parsePadBindings,
  rebindPad,
} from '.';

describe('padActionFor', () => {
  it('fires on R2 and switches on the shoulders', () => {
    expect(padActionFor(DEFAULT_PAD_BINDINGS, PAD_BUTTONS.r2)).toBe('fire');
    expect(padActionFor(DEFAULT_PAD_BINDINGS, PAD_BUTTONS.r1)).toBe('next');
    expect(padActionFor(DEFAULT_PAD_BINDINGS, PAD_BUTTONS.l1)).toBe('previous');
  });

  it("switches on the d-pad's sides too", () => {
    expect(padActionFor(DEFAULT_PAD_BINDINGS, PAD_BUTTONS.right)).toBe('next');
    expect(padActionFor(DEFAULT_PAD_BINDINGS, PAD_BUTTONS.left)).toBe(
      'previous',
    );
  });

  it('lets a binding take a d-pad side over', () => {
    const bindings = rebindPad(DEFAULT_PAD_BINDINGS, 'dash', PAD_BUTTONS.left);
    expect(padActionFor(bindings, PAD_BUTTONS.left)).toBe('dash');
  });

  it('does nothing for an unbound button', () => {
    expect(padActionFor(DEFAULT_PAD_BINDINGS, PAD_BUTTONS.north)).toBeNull();
  });
});

describe('rebindPad', () => {
  it('moves an action to a free button', () => {
    const bindings = rebindPad(DEFAULT_PAD_BINDINGS, 'fire', 20);
    expect(bindings.fire).toBe(20);
    expect(bindings.next).toBe(PAD_BUTTONS.r1);
  });

  it('swaps with the action already on the button', () => {
    const bindings = rebindPad(DEFAULT_PAD_BINDINGS, 'fire', PAD_BUTTONS.r1);
    expect(bindings.fire).toBe(PAD_BUTTONS.r1);
    expect(bindings.next).toBe(PAD_BUTTONS.r2);
  });
});

describe('parsePadBindings', () => {
  it('reads back what was saved', () => {
    const bindings = rebindPad(DEFAULT_PAD_BINDINGS, 'dash', PAD_BUTTONS.south);
    expect(parsePadBindings(JSON.stringify(bindings))).toEqual(bindings);
  });

  it('falls back to the defaults for nothing or junk', () => {
    expect(parsePadBindings(null)).toEqual(DEFAULT_PAD_BINDINGS);
    expect(parsePadBindings('{')).toEqual(DEFAULT_PAD_BINDINGS);
    expect(parsePadBindings('3')).toEqual(DEFAULT_PAD_BINDINGS);
  });

  it('fills a missing or broken action with its default', () => {
    expect(parsePadBindings('{"fire": 0, "dash": "x"}')).toEqual({
      ...DEFAULT_PAD_BINDINGS,
      fire: 0,
    });
  });

  it('refuses two actions on one button', () => {
    expect(parsePadBindings('{"fire": 5}')).toEqual(DEFAULT_PAD_BINDINGS);
  });
});

describe('padButtonName', () => {
  it('names the standard buttons and numbers the rest', () => {
    expect(padButtonName(PAD_BUTTONS.r2)).toBe('R2');
    expect(padButtonName(PAD_BUTTONS.left)).toBe('D-pad left');
    expect(padButtonName(20)).toBe('Button 21');
  });
});
