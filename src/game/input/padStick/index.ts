import { length, scale, ZERO, type Vec } from '../../vec';

/** Under this a stick is resting: worn sticks drift a little off centre. */
export const PAD_DEAD_ZONE = 0.2;
/** The aim stick only turns the player once it's clearly pushed. */
export const PAD_AIM_ZONE = 0.4;

/**
 * A stick's axes as a direction and how far it's pushed: nothing inside
 * `deadZone`, then 0 at its edge up to 1 at the rim, so the player can
 * creep. A square-gated pad's corners reach past 1; they're capped.
 */
export const readPadStick = (
  x: number,
  y: number,
  deadZone = PAD_DEAD_ZONE,
): Vec => {
  const raw = { x, y };
  const distance = length(raw);
  if (distance <= deadZone) return ZERO;
  const speed = Math.min(1, (distance - deadZone) / (1 - deadZone));
  return scale(raw, speed / distance);
};

/** Where the aim stick points, or null while it's resting. */
export const padAim = (x: number, y: number): Vec | null => {
  const raw = { x, y };
  const distance = length(raw);
  return distance < PAD_AIM_ZONE ? null : scale(raw, 1 / distance);
};
