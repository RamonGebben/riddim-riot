import type { Bus } from '../bus';
import type { Tick } from '../clock';
import type { GameEvents } from '../events';
import { hudOf, sameHud, type HudView } from '../hud';
import { nextGridTime, STEPS_PER_BEAT } from '../grid';
import {
  attachControls,
  attachTouchControls,
  attachTrigger,
  attachWeaponKeys,
  getPadHub,
  padActionFor,
  type TriggerHandlers,
  type WeaponAction,
} from '../input';
import {
  BURST_SECONDS,
  clampCamera,
  createStage,
  followCamera,
  screenToWorld,
  shakeOffset,
  type Burst,
  type Pulse,
} from '../render';
import { createRng, deriveSeed } from '../rng';
import type { Level } from '../level';
import {
  CHARGE_BARS,
  sectionFor,
  songPosition,
  type Section,
  type SongPart,
} from '../sim/survival';
import { AIM_ASSIST } from '../sim/aimAssist';
import { isPowered, POWERUP_BARS } from '../sim/powerup';
import { add, scale } from '../vec';
import type { WeaponRecipe } from '../weapons';
import {
  createWorld,
  onBar,
  onBeat,
  queueShot,
  setBag,
  takeExit,
  stepWorld,
  type View,
  type WaveRules,
} from '../sim/world';

export interface Pulses {
  kick: Pulse;
  beat: Pulse;
  shot: Pulse;
  kill: Pulse;
  hit: Pulse;
  /** A cleared wave's drop. */
  drop: Pulse;
}

export interface PlaySounds {
  /** A kill's impact, at an audio time on the grid. */
  impact: (time: number) => void;
  /** A crushed shot bursting, on the grid like a kill. */
  blast: (time: number) => void;
  /** Points landing, at the combo the latest kill made. */
  score: (time: number, combo: number) => void;
  /** The player got hit: duck the music right away. */
  duck: (time: number) => void;
  /** The run is over: muffle the music for good. */
  dead: (time: number) => void;
  /** The circle filling from `from`: a riser over `seconds`, held once full. */
  charge: (time: number, fill: { from: number; seconds: number }) => void;
  /** The circle let go of, or slammed: the riser stops (see `Arrangement`). */
  uncharge: (time: number, seconds: number) => void;
  /** A drop's crash and boom, for a drop that follows another. */
  dropHit: (time: number) => void;
  /** A heart picked up, or a weapon into the bag. */
  heal: (time: number) => void;
  /** The boss fires a ring of orbs. */
  volley: (time: number) => void;
  /** The chord powerup's third and fifth over a shot. */
  chord: (time: number) => void;
  /** Drums at half speed over these bars (the half-time powerup). */
  halfTime: (bars: { from: number; to: number }) => void;
  /** The fight is on: bring the drums in from this tick. */
  startDrums: (tick: Tick) => void;
  /** Every bar line: the section the track should play, and its song part. */
  section: (
    section: Section,
    at: { time: number; bar: number; part: SongPart | null },
  ) => void;
}

const SHAKE_PIXELS = 7;
/**
 * A spawn's marker pulses for a bar before it appears, so it lands on the
 * next bar line - long enough to see it coming and get out of the way.
 */
const TELEGRAPH_BEATS = 4;
/** The slam's shockwave, out from the circle across the arena. */
const SLAM_RADIUS = 900;
const KILL_SHAKE_PIXELS = 5;
const DROP_SHAKE_PIXELS = 14;
/** A dropped frame or a background tab shouldn't teleport the player. */
const MAX_FRAME_SECONDS = 1 / 20;
/** How far ahead of the player a stick's aim points: touch or controller. */
const STICK_AIM_PIXELS = 200;
/** Keeps enemy spawns their own random stream, apart from the drums'. */
const SPAWN_STREAM = 1;

/**
 * The frame loop: input → world sim → camera → render. Movement runs on
 * frames, but everything musical is read off the clock of what's being
 * heard (`heardNow`):
 * enemies hop on beat ticks, waves spawn on bar ticks, and each kill's
 * impact is scheduled on the next 1/16 slot.
 */
export interface Play {
  /** The weapons picked up this run, oldest first. */
  bag: () => Array<WeaponRecipe>;
  /** The bag as the loadout menu left it. */
  setBag: (bag: Array<WeaponRecipe>) => void;
  /** Play-testing: take the exit on the next frame (see `takeExit`). */
  skip: () => void;
  /** Dash on the next frame - the touch screen's button for Space. */
  dash: () => void;
  detach: () => void;
}

export const startPlay = async ({
  element,
  level,
  rules,
  carry,
  seed,
  bus,
  trigger,
  onHud,
  onWeaponAction,
  isPaused,
  pulses,
  sounds,
  stepSeconds,
  audioNow,
  heardNow,
}: {
  element: HTMLElement;
  level: Level;
  rules: WaveRules;
  /** Health, kills, score and the bag carried in from the run. */
  carry: {
    hp: number;
    kills: number;
    score: number;
    bag: Array<WeaponRecipe>;
  };
  seed: number;
  bus: Bus<GameEvents>;
  trigger: TriggerHandlers;
  /** Called with the HUD whenever it changes. */
  onHud: (hud: HudView) => void;
  onWeaponAction: (action: WeaponAction) => void;
  /** Paused: the stage holds its last frame. */
  isPaused: () => boolean;
  pulses: Pulses;
  sounds: PlaySounds;
  stepSeconds: number;
  /** Where the audio thread is: schedule new sounds from here. */
  audioNow: () => number;
  /** What's coming out of the speakers: draw and simulate at this. */
  heardNow: () => number;
}): Promise<Play> => {
  const stage = await createStage(element, level);
  const controls = attachControls(element);
  const detachTrigger = attachTrigger(element, trigger);
  const detachWeaponKeys = attachWeaponKeys(element, onWeaponAction);
  const touch = attachTouchControls(element, { trigger });
  let dashPressed = false;
  const pad = getPadHub();
  /** The button holding the trigger, so a rebind can't leave it stuck. */
  let padFiring: number | null = null;
  const offPad = pad.onButton(({ button, pressed }) => {
    if (!pressed) {
      if (button !== padFiring) return;
      padFiring = null;
      trigger.release();
      return;
    }
    // Paused, the pad drives the menus instead (see the app's controller).
    if (isPaused()) return;
    const action = padActionFor(pad.bindings(), button);
    if (action === 'fire') {
      padFiring = button;
      trigger.press();
    } else if (action === 'next' || action === 'previous') {
      onWeaponAction({ type: 'cycle', direction: action === 'next' ? 1 : -1 });
    } else if (action === 'dash') {
      dashPressed = true;
    }
  });
  // The mouse or a finger takes aiming back from the right stick.
  const onPointer = () => pad.dropAim();
  element.addEventListener('pointermove', onPointer);
  element.addEventListener('pointerdown', onPointer);

  let world = createWorld(level, rules, carry);
  let camera = world.player.position;
  /** What's on screen, for spawning where it can be seen. */
  let view: View = { center: camera, size: stage.view().size };
  let bursts: Array<Burst> = [];
  let lastTick: Tick | null = null;
  let lastSection: Section = 'calm';
  let drumsIn = false;
  /** The circle's riser is climbing, or held full. */
  let rising = false;
  /** The last shot the chord rang over, so a beam doesn't ring every 1/16. */
  let chordAt = -Infinity;
  /** The bars the drums play at half speed, once a half-time is picked up. */
  let halfBars: { from: number; to: number } | null = null;
  const beatSeconds = stepSeconds * STEPS_PER_BEAT;
  const barSeconds = beatSeconds * 4;
  let hud = hudOf(world);
  onHud(hud);

  const onTick = (tick: Tick) => {
    lastTick = tick;
    if (tick.sixteenth === 0 && world.status === 'playing') {
      const orbs = world.hostiles.length;
      world = onBeat(world, {
        time: tick.time,
        beat: tick.beat,
        bar: tick.bar,
        beatSeconds,
      });
      if (world.hostiles.length > orbs) sounds.volley(tick.time);
    }
    if (tick.stepInBar !== 0) return;
    const rng = createRng(deriveSeed(seed, tick.bar, SPAWN_STREAM));
    const before = world.survival;
    world = onBar(world, {
      bar: tick.bar,
      time: tick.time,
      rng,
      telegraphSeconds: TELEGRAPH_BEATS * beatSeconds,
      view,
    });
    if (world.status !== 'playing') return;
    const { survival } = world;
    if (before.phase === 'charging' && survival.phase === 'song') {
      // Held full until now; the song's first bar takes the filter.
      sounds.uncharge(tick.time, 0);
      rising = false;
      bursts = [
        ...bursts,
        { position: level.pad, time: tick.time, radius: SLAM_RADIUS },
      ];
    }
    const fighting =
      survival.phase !== 'waiting' && survival.phase !== 'charging';
    if (fighting && !drumsIn) {
      drumsIn = true;
      sounds.startDrums(tick);
    }
    const song = { bar: tick.bar, song: rules.song };
    // A pellet throws the track into a drop for as long as it runs.
    const pellet = fighting && isPowered(world.powered, 'pellet', tick.time);
    const section = pellet ? 'drop' : sectionFor(survival, song);
    const at = songPosition(survival, song);
    const newDrop = section === 'drop' && at?.bar === 0;
    if (section === 'drop' && (lastSection !== 'drop' || newDrop)) {
      pulses.drop.hit(tick.time);
    }
    // Drop into drop: the arrangement only hits on entering one.
    if (newDrop && lastSection === 'drop') sounds.dropHit(tick.time);
    sounds.section(section, {
      time: tick.time,
      bar: tick.bar,
      part: at?.part ?? null,
    });
    lastSection = section;
  };

  const unsubscribe = [
    bus.on('tick', onTick),
    bus.on('shot', shot => {
      world = queueShot(world, shot);
      const ringing = isPowered(world.powered, 'chord', shot.time);
      // At most an 1/8 apart: a beam's 1/16 ticks would blur it.
      if (ringing && shot.time - chordAt >= stepSeconds * 1.5) {
        chordAt = shot.time;
        sounds.chord(shot.time);
      }
    }),
  ];

  const nextSlot = (now: number) =>
    lastTick
      ? nextGridTime({ now, anchor: lastTick.time, stepSeconds })
      : now + stepSeconds;

  stage.onFrame(elapsed => {
    if (isPaused()) return;
    const dt = Math.min(elapsed, MAX_FRAME_SECONDS);
    const now = heardNow();
    // The beat being heard, from the last tick (which runs ahead of it).
    const beat = lastTick
      ? Math.floor(
          (lastTick.step + Math.floor((now - lastTick.time) / stepSeconds)) /
            STEPS_PER_BEAT,
        )
      : 0;
    const padAim = pad.aim();
    const stickAim = padAim ?? (touch.active() ? touch.aim() : null);
    const { zoom, size } = stage.view();
    const aimAt = stickAim
      ? add(world.player.position, scale(stickAim, STICK_AIM_PIXELS))
      : screenToWorld(scale(controls.pointer(), 1 / zoom), camera, size);
    const padMove = pad.move();
    const move =
      padMove.x !== 0 || padMove.y !== 0
        ? padMove
        : touch.active()
          ? touch.move()
          : controls.move();
    const dash = controls.takeDash() || dashPressed;
    dashPressed = false;
    const dashedAt = world.dash.until;
    const before = world;
    const result = stepWorld(world, {
      input: {
        move,
        aimAt,
        dash,
        assist: padAim
          ? AIM_ASSIST.pad
          : stickAim
            ? AIM_ASSIST.touch
            : AIM_ASSIST.mouse,
      },
      dt,
      now,
      beat,
      beatSeconds,
    });
    world = result.world;
    // The riser follows the circle: up while it fills, cut once it drains.
    const { charge: from } = before.survival;
    const { charge } = world.survival;
    if (charge > from && !rising) {
      rising = true;
      sounds.charge(audioNow(), {
        from,
        seconds: (1 - from) * CHARGE_BARS * barSeconds,
      });
    } else if (charge < from && rising) {
      rising = false;
      sounds.uncharge(audioNow(), from * CHARGE_BARS * barSeconds);
    }
    camera = clampCamera(
      followCamera(camera, world.player.position, dt),
      size,
      level,
    );
    view = { center: camera, size };

    const killed = result.kills.map(position => ({
      position,
      time: nextSlot(audioNow()),
    }));
    killed.forEach(({ time }) => {
      sounds.impact(time);
      pulses.kill.hit(time);
    });
    const blasts = result.blasts.map(({ position, splash }) => ({
      position,
      radius: splash.radius,
      time: nextSlot(audioNow()),
    }));
    blasts.forEach(({ time }) => {
      sounds.blast(time);
      pulses.kill.hit(time, 0.6);
    });
    // Kills in one frame share a slot: one note for where the combo got to.
    if (killed.length > 0) sounds.score(killed[0].time, world.combo.count);
    const picked = [
      ...result.healed,
      ...result.collected,
      ...result.powered.map(({ position }) => position),
    ];
    // Half-time's drums slow from the next bar line, for its bars.
    if (lastTick && result.powered.some(({ kind }) => kind === 'halfTime')) {
      const next = lastTick.bar + 1;
      const running = halfBars !== null && lastTick.bar < halfBars.to;
      halfBars = {
        from: running && halfBars ? halfBars.from : next,
        to: next + POWERUP_BARS.halfTime,
      };
      sounds.halfTime(halfBars);
    }
    if (picked.length > 0) {
      const time = nextSlot(audioNow());
      sounds.heal(time);
      bursts = [...bursts, ...picked.map(position => ({ position, time }))];
    }
    if (result.playerHit) {
      sounds.duck(audioNow());
      pulses.hit.hit(now);
    }
    const ended = world.status !== 'playing' && hud.status === 'playing';
    if (ended) trigger.release();
    // Dead or out the exit, the music closes down behind the screen.
    if (ended) sounds.dead(audioNow());
    if (ended && rising) {
      rising = false;
      sounds.uncharge(audioNow(), 0);
    }
    if (world.dash.until !== dashedAt) {
      bursts = [...bursts, { position: world.player.position, time: now }];
    }
    const nextHud = hudOf(world, beat, beatSeconds, now);
    if (!sameHud(hud, nextHud)) {
      hud = nextHud;
      onHud(hud);
    }
    bursts = [...bursts, ...killed, ...blasts].filter(
      burst => now - burst.time < BURST_SECONDS,
    );

    const kick = pulses.kick.valueAt(now);
    const drop = pulses.drop.valueAt(now);
    const shake =
      kick * SHAKE_PIXELS +
      pulses.kill.valueAt(now) * KILL_SHAKE_PIXELS +
      drop * DROP_SHAKE_PIXELS;
    stage.render({
      world,
      bursts,
      now,
      camera,
      shake: shakeOffset(now, shake),
      kick,
      beat: pulses.beat.valueAt(now),
      shot: pulses.shot.valueAt(now),
      hit: pulses.hit.valueAt(now),
      drop,
      barSeconds,
    });
  });

  return {
    bag: () => world.bag,
    setBag: bag => {
      world = setBag(world, bag);
    },
    skip: () => {
      world = takeExit(world);
    },
    dash: () => {
      dashPressed = true;
    },
    detach: () => {
      unsubscribe.forEach(off => off());
      offPad();
      element.removeEventListener('pointermove', onPointer);
      element.removeEventListener('pointerdown', onPointer);
      detachTrigger();
      detachWeaponKeys();
      touch.detach();
      controls.detach();
      stage.destroy();
    },
  };
};
