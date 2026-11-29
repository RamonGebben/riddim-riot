import { describe, expect, it } from 'vitest';
import { padAim, readPadStick } from '.';

describe('readPadStick', () => {
  it('ignores drift inside the dead zone', () => {
    expect(readPadStick(0.1, -0.1)).toEqual({ x: 0, y: 0 });
  });

  it('ramps from the dead zone to full at the rim', () => {
    expect(readPadStick(0.6, 0).x).toBeCloseTo(0.5);
    expect(readPadStick(0, 1).y).toBeCloseTo(1);
  });

  it("caps a square gate's corners at full speed", () => {
    const { x, y } = readPadStick(1, 1);
    expect(Math.hypot(x, y)).toBeCloseTo(1);
  });
});

describe('padAim', () => {
  it('is null while the stick rests', () => {
    expect(padAim(0.2, 0.1)).toBeNull();
  });

  it('points where the stick is pushed, at unit length', () => {
    const aim = padAim(0, -0.8);
    expect(aim?.x).toBeCloseTo(0);
    expect(aim?.y).toBeCloseTo(-1);
  });
});
