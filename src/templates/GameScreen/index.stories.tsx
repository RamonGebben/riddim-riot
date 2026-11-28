import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import type { BagFilter } from '~/utils/bagFilter';
import { RunStanding } from '~/organisms/RunStanding';
import { GameScreen, type MenuWeapon, type SongPart } from '.';

const SONG = [
  { part: 'intro', bars: 16 },
  { part: 'breakdown', bars: 8 },
  { part: 'buildup', bars: 8 },
  { part: 'drop1', bars: 16 },
  { part: 'drop2', bars: 16 },
  { part: 'bridge', bars: 16 },
  { part: 'drop3', bars: 32 },
  { part: 'outro', bars: 16 },
] satisfies Array<{ part: SongPart; bars: number }>;

const meta = {
  component: GameScreen,
  args: {
    seed: 42,
    musicalKey: 'F minor',
    best: 5000,
    loadout: {
      slots: [
        {
          name: 'Vandal Wobble 1/8 Echo',
          oscillator: 'wobble',
          lfo: '1/8',
          fx: 'echo',
          blasts: false,
          ammo: 5,
          magazine: 8,
          reload: null,
        },
        {
          name: 'Lumen Laser 1/16 Crush',
          oscillator: 'laser',
          lfo: '1/16',
          fx: 'distortion',
          blasts: false,
          ammo: 0,
          magazine: 16,
          reload: { id: 3, seconds: 0.86 },
        },
        {
          name: 'Vandal Wobble 1/4',
          oscillator: 'wobble',
          lfo: '1/4',
          fx: null,
          blasts: true,
          ammo: 4,
          magazine: 4,
          reload: null,
        },
      ],
      active: 1,
    },
    run: {
      status: 'playing',
      level: 1,
      levels: 5,
      hp: 4,
      maxHp: 5,
      kills: 12,
      score: 1800,
      combo: 3,
      phase: 'song',
      part: 'drop1',
      secondsLeft: 42,
      song: SONG,
      songBar: 30,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 3,
      bagSize: 24,
    },
    onStop: fn(),
    onLeave: fn(),
    onRetry: fn(),
    onNewRun: fn(),
    onCopySeed: fn(() => Promise.resolve(true)),
    onNextLevel: fn(),
    onOpenMenu: fn(),
    onFireSlot: fn(),
    onReleaseSlot: fn(),
    onDash: fn(),
    paused: false,
    onPause: fn(),
    onResume: fn(),
    soundBlocked: false,
    onRetrySound: fn(),
  },
  parameters: { layout: 'fullscreen' },
  // The bag's engine filter is kept for the visit: each story starts on all.
  beforeEach: () => {
    sessionStorage.setItem(
      'bass-weapons:bag-filter',
      'all' satisfies BagFilter,
    );
  },
} satisfies Meta<typeof GameScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playing: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText(/drop 1 0:42/)).toBeVisible();
    await expect(
      canvas.getByRole('img', { name: 'Health 4 of 5' }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
    await expect(args.onPause).toHaveBeenCalled();
  },
};

export const SoundBlocked: Story = {
  args: { soundBlocked: true },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole('heading', { name: "Sound couldn't start" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Start sound' }));
    await expect(args.onRetrySound).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Quit' }));
    await expect(args.onStop).toHaveBeenCalled();
  },
};

export const Paused: Story = {
  args: { paused: true },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { name: 'Paused' })).toBeVisible();
    await expect(
      canvas.queryByRole('button', { name: 'Pause' }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Resume' }));
    await expect(args.onResume).toHaveBeenCalled();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Loadout and bag' }),
    );
    await expect(args.onOpenMenu).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', { name: 'Quit' }));
    await expect(args.onStop).toHaveBeenCalled();
  },
};

const controller = {
  bindings: [
    { action: 'fire', label: 'Fire', button: 'R2' },
    { action: 'next', label: 'Next weapon', button: 'R1' },
    { action: 'previous', label: 'Previous weapon', button: 'L1' },
    { action: 'dash', label: 'Dash', button: 'L2' },
    { action: 'pause', label: 'Pause', button: 'Start' },
    { action: 'bag', label: 'Open the bag', button: 'Select' },
  ],
  listening: null,
  onRebind: fn(),
  onCancel: fn(),
  onReset: fn(),
};

export const PausedWithController: Story = {
  args: { paused: true, controller },
  play: async ({ args, canvas, userEvent }) => {
    const settings = canvas.getByRole('region', { name: 'Controller' });
    await expect(settings).toHaveTextContent('Next weaponR1');
    await userEvent.click(canvas.getByRole('button', { name: 'Change Fire' }));
    await expect(args.controller?.onRebind).toHaveBeenCalledWith('fire');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Reset controller buttons' }),
    );
    await expect(args.controller?.onReset).toHaveBeenCalled();
  },
};

export const RebindingAButton: Story = {
  args: { paused: true, controller: { ...controller, listening: 'dash' } },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText('Press a button…')).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Cancel changing Dash' }),
    );
    await expect(args.controller?.onCancel).toHaveBeenCalled();
  },
};

export const RunEnded: Story = {
  args: {
    run: {
      status: 'dead',
      level: 2,
      levels: 5,
      hp: 0,
      maxHp: 5,
      kills: 31,
      score: 4650,
      combo: 0,
      phase: 'song',
      part: 'drop1',
      secondsLeft: 42,
      song: SONG,
      songBar: 30,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 0,
      bagSize: 24,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByText('Kills').nextElementSibling,
    ).toHaveTextContent('31');
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).toHaveBeenCalled();
    const copy = canvas.getByRole('button', { name: 'Copy seed link' });
    await userEvent.click(copy);
    await expect(args.onCopySeed).toHaveBeenCalled();
    // Relabelled in place: the same button, still focused.
    await expect(copy).toHaveTextContent('Link copied');
    await expect(copy).toHaveFocus();
  },
};

export const RunEndedSignedOut: Story = {
  args: {
    ...RunEnded.args,
    board: (
      <RunStanding
        boardHref="/leaderboard"
        standing={{
          kind: 'signedOut',
          score: 4650,
          isSubmitting: false,
          error: null,
          onEnter: fn(),
          onSkip: fn(),
        }}
      />
    ),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Save 4,650 points to the high scores?'),
    ).toBeVisible();
  },
};

export const RunEndedOnTheBoard: Story = {
  args: {
    ...RunEnded.args,
    board: (
      <RunStanding
        boardHref="/leaderboard"
        standing={{
          kind: 'saved',
          name: 'RIDDIMRAT',
          score: 4650,
          before: { rank: 4, best: 583_470 },
          after: { rank: 3, best: 588_120 },
          rows: [
            {
              rank: 1,
              name: 'WOBBLEKING',
              bestScore: 1_204_880,
              runsCount: 212,
            },
            { rank: 2, name: 'SUBLO', bestScore: 740_005, runsCount: 98 },
            { rank: 3, name: 'RIDDIMRAT', bestScore: 588_120, runsCount: 75 },
            {
              rank: 4,
              name: 'K_HALFTIME',
              bestScore: 587_300,
              runsCount: 121,
            },
          ],
          share: 'idle',
          onShare: fn(),
        }}
      />
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Up 1 place')).toBeVisible();
  },
};

export const LevelCleared: Story = {
  args: {
    run: {
      status: 'cleared',
      level: 1,
      levels: 5,
      hp: 3,
      maxHp: 5,
      kills: 24,
      score: 3600,
      combo: 0,
      phase: 'clear',
      part: 'outro',
      secondsLeft: null,
      song: SONG,
      songBar: 30,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 0,
      bagSize: 24,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByText('Bonus').nextElementSibling,
    ).toHaveTextContent('+10,000');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Start level 2' }),
    );
    await expect(args.onNextLevel).toHaveBeenCalled();
  },
};

export const LevelClearedWithLoot: Story = {
  args: {
    run: { ...meta.args.run, status: 'cleared', phase: 'clear', bag: 3 },
  },
  play: async ({ args, canvas, userEvent }) => {
    // Loot goes through the sort first; there's no way past it.
    await expect(
      canvas.queryByRole('button', { name: /Start level/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Sort your loot' }),
    );
    await expect(args.onOpenMenu).toHaveBeenCalled();
    await expect(args.onNextLevel).not.toHaveBeenCalled();
  },
};

export const RunQuit: Story = {
  args: {
    run: { ...meta.args.run, status: 'quit', bag: 0 },
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Run ended' }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Main menu' }));
    await expect(args.onLeave).toHaveBeenCalled();
  },
};

const weapon = (
  id: string,
  face: Omit<MenuWeapon, 'id' | 'stats' | 'bossLoot'> &
    Partial<Pick<MenuWeapon, 'bossLoot'>>,
  stats: MenuWeapon['stats'],
): MenuWeapon => ({ id, bossLoot: false, stats, ...face });

const MENU_WEAPONS = [
  weapon(
    's0',
    {
      name: 'Vandal Wobble 1/8 Echo',
      maker: 'Vandal',
      oscillator: 'wobble',
      lfo: '1/8',
      fx: 'echo',
      blasts: false,
    },
    { perBar: 144, hit: 12, shots: 8, reach: 7.6, area: 0 },
  ),
  weapon(
    's1',
    {
      name: 'Lumen Laser 1/16 Crush',
      maker: 'Lumen',
      oscillator: 'laser',
      lfo: '1/16',
      fx: 'distortion',
      blasts: false,
    },
    { perBar: 64, hit: 4, shots: 16, reach: 12.8, area: 1.5 },
  ),
  weapon(
    's2',
    {
      name: 'Vandal Wobble 1/4',
      maker: 'Vandal',
      oscillator: 'wobble',
      lfo: '1/4',
      fx: null,
      blasts: true,
    },
    { perBar: 96, hit: 24, shots: 4, reach: 7.6, area: 1.5 },
  ),
  weapon(
    'b0',
    {
      name: 'Lumen Beam 1/8',
      maker: 'Lumen',
      oscillator: 'beam',
      lfo: '1/8',
      fx: null,
      blasts: false,
    },
    { perBar: 48, hit: 3, shots: 16, reach: 9, area: 0 },
  ),
  weapon(
    'b1',
    {
      name: 'Vandal Laser 1/8 Echo',
      maker: 'Vandal',
      oscillator: 'laser',
      lfo: '1/8',
      fx: 'echo',
      blasts: false,
      fresh: true,
      bossLoot: true,
    },
    { perBar: 84, hit: 7, shots: 8, reach: 9.1, area: 0 },
  ),
  weapon(
    'b2',
    {
      name: 'Vandal Wobble 1/2 Crush',
      maker: 'Vandal',
      oscillator: 'wobble',
      lfo: '1/2',
      fx: 'distortion',
      blasts: true,
      fresh: true,
    },
    { perBar: 106, hit: 53, shots: 2, reach: 7.6, area: 3.1 },
  ),
];

const menu = () => ({
  heading: 'Loadout',
  slots: MENU_WEAPONS.slice(0, 3),
  bag: MENU_WEAPONS.slice(3),
  bagSize: 24,
  note: 'Your loadout is kept on your account.',
  doneLabel: 'Back',
  onPreview: fn(),
  onPreviewAB: fn(),
  onStopPreview: fn(),
  onDone: fn(),
});

export const RetryAsksForTheLoot: Story = {
  args: {
    run: { ...meta.args.run, status: 'dead', hp: 0 },
  },
  play: async ({ args, canvas, userEvent }) => {
    // A reflex retry with unseen loot asks once instead of losing it.
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(args.onRetry).not.toHaveBeenCalled();
    await expect(
      canvas.getByText(/3 weapons in your bag will be lost/),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Lose them: try again' }),
    );
    await expect(args.onRetry).toHaveBeenCalled();
  },
};

export const OpeningTheBag: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const bag = canvas.getByRole('button', {
      name: /Loadout and bag, 3 of 24/,
    });
    await userEvent.click(bag);
    await expect(args.onOpenMenu).toHaveBeenCalled();
  },
};

export const ComparingLoot: Story = {
  args: { menu: menu() },
  play: async ({ args, canvas, userEvent }) => {
    const sheet = canvas.getByRole('dialog', { name: 'Loadout' });
    await expect(sheet).toBeVisible();
    // The level waits behind it: no pause button, no prompt.
    await expect(
      canvas.queryByRole('button', { name: 'Pause' }),
    ).not.toBeInTheDocument();
    await expect(canvas.getByText('Bag 3/24')).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'New · 2' }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', {
        name: 'Vandal Laser 1/8 Echo, boss loot, new, stronger than slot 2',
      }),
    );
    // Laid against the slot with the same engine, with what changes.
    const compare = canvas.getByRole('region', { name: 'Compare' });
    await expect(compare).toHaveTextContent('Replaces slot 2');
    await expect(compare).toHaveTextContent('every shot echoes');
    // A verdict on damage a bar, its echoes counted, before the details.
    await expect(compare).toHaveTextContent('Stronger');
    await expect(
      canvas.getByRole('definition', { name: 'better by 20' }),
    ).toHaveTextContent('+20');
    await expect(
      canvas.getByRole('definition', { name: 'better by 3' }),
    ).toHaveTextContent('+3');
    // One toggle hears the pick, then what it would replace, a bar each.
    await userEvent.click(
      canvas.getByRole('button', {
        name: 'A/B: hear the pick, then slot 2, a bar each',
      }),
    );
    await expect(args.menu?.onPreviewAB).toHaveBeenCalledWith('b1', 's1');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Equip in slot 2' }),
    );
    await expect(
      canvas.getByRole('button', { name: /^Slot 2: Vandal Laser 1\/8 Echo/ }),
    ).toBeInTheDocument();
    // The weapon it replaced is back in the bag, marked where it came from
    // and never as new, and the swap is said out loud.
    await expect(
      canvas.getByRole('button', {
        name: /^Lumen Laser 1\/16 Crush, back from slot 2/,
      }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole('heading', { name: 'New · 1' }),
    ).toBeVisible();
    await expect(
      canvas.getByText(
        'Vandal Laser 1/8 Echo into slot 2; Lumen Laser 1/16 Crush back to the bag.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(args.menu?.onDone).toHaveBeenCalledWith({
      slots: ['s0', 'b1', 's2'],
      bag: ['b0', 's1', 'b2'],
    });
  },
};

export const FilteringTheBag: Story = {
  args: { menu: menu() },
  play: async ({ canvas, userEvent }) => {
    const bag = () =>
      canvas
        .getAllByRole('button')
        .filter(button => button.hasAttribute('data-card'))
        .filter(
          button => !/^Slot/.test(button.getAttribute('aria-label') ?? ''),
        );
    await expect(bag()).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: /^Wobble 1/ }));
    await expect(bag()).toHaveLength(1);
    await expect(
      canvas.getByRole('button', { name: /^Vandal Wobble 1\/2 Crush/ }),
    ).toBeInTheDocument();
    // A pick the filter hides is let go, so nothing unseen is held.
    await userEvent.click(
      canvas.getByRole('button', { name: /^Vandal Wobble 1\/2 Crush/ }),
    );
    await userEvent.click(canvas.getByRole('button', { name: /^Beam 1/ }));
    await expect(
      canvas.getByRole('region', { name: 'Compare' }),
    ).toHaveTextContent('Pick a weapon');
    // A swap that sends a weapon out of view brings every engine back.
    await userEvent.click(
      canvas.getByRole('button', { name: 'Lumen Beam 1/8' }),
    );
    await userEvent.keyboard('1');
    await expect(
      canvas.getByRole('button', { name: /^All 3/, pressed: true }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', {
        name: /^Vandal Wobble 1\/8 Echo, back from slot 1/,
      }),
    ).toBeInTheDocument();
  },
};

export const BagOverThePause: Story = {
  args: { paused: true, menu: menu() },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('dialog', { name: 'Loadout' })).toBeVisible();
    // The pause waits underneath, for when the bag closes.
    await expect(
      canvas.queryByRole('heading', { name: 'Paused' }),
    ).not.toBeInTheDocument();
  },
};

export const PreviewPlaying: Story = {
  args: {
    menu: { ...menu(), preview: { ids: ['s1'], sounding: 's1', turn: 1 } },
  },
  play: async ({ args, canvas, userEvent }) => {
    const stop = canvas.getByRole('button', {
      name: 'Stop Lumen Laser 1/16 Crush',
    });
    await userEvent.click(stop);
    await expect(args.menu?.onStopPreview).toHaveBeenCalledTimes(1);
    // Picking a weapon stops what's being heard: it was about the last pick.
    await userEvent.click(canvas.getByRole('button', { name: /^Slot 1:/ }));
    await expect(args.menu?.onStopPreview).toHaveBeenCalledTimes(2);
  },
};

export const DiscardingLoot: Story = {
  args: { menu: menu() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Lumen Beam 1/8' }),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Discard' }));
    await expect(canvas.getByText('Bag 2/24')).toBeVisible();
    // Marked, not gone: it can be kept again until the menu closes.
    await expect(
      canvas.getByRole('button', {
        name: 'Lumen Beam 1/8, marked to discard',
      }),
    ).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Keep it' })).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Back · discard 1' }),
    ).toBeVisible();
    // Esc asks once before it throws anything away, then closes.
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('alert')).toHaveTextContent(
      'Press Esc again to throw away 1 weapon',
    );
    await expect(args.menu?.onDone).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await expect(args.menu?.onDone).toHaveBeenCalledWith({
      slots: ['s0', 's1', 's2'],
      bag: ['b1', 'b2'],
    });
  },
};

export const DiscardingFromTheBag: Story = {
  args: { menu: menu() },
  play: async ({ args, canvas, userEvent }) => {
    // The bin beside a card marks it without picking it.
    await userEvent.click(
      canvas.getByRole('button', { name: 'Discard Lumen Beam 1/8' }),
    );
    await expect(canvas.getByText('Bag 2/24')).toBeVisible();
    await expect(
      canvas.getByRole('button', {
        name: 'Lumen Beam 1/8, marked to discard',
        pressed: false,
      }),
    ).toBeVisible();
    // Marked, the bin turns into the way back.
    await userEvent.click(
      canvas.getByRole('button', { name: 'Keep Lumen Beam 1/8' }),
    );
    await expect(canvas.getByText('Bag 3/24')).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Discard Lumen Beam 1/8' }),
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Back · discard 1' }),
    );
    await expect(args.menu?.onDone).toHaveBeenCalledWith({
      slots: ['s0', 's1', 's2'],
      bag: ['b1', 'b2'],
    });
  },
};

export const DiscardingWeakerLoot: Story = {
  args: {
    menu: {
      ...menu(),
      bag: [
        ...MENU_WEAPONS.slice(3),
        weapon(
          'b3',
          {
            name: 'Lumen Laser 1/8',
            maker: 'Lumen',
            oscillator: 'laser',
            lfo: '1/8',
            fx: null,
            blasts: false,
          },
          { perBar: 40, hit: 5, shots: 8, reach: 9.1, area: 0 },
        ),
      ],
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    // Upgrades are marked on the card itself, no pick needed. Asked of the
    // card, not its looks: new loot rises in from transparent, and a busy
    // runner can stall that animation well past any wait.
    await expect(
      canvas.getByRole('button', { name: /stronger than slot 2$/ }),
    ).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Discard weaker (1)' }),
    );
    await expect(
      canvas.getByRole('button', {
        name: 'Lumen Laser 1/8, marked to discard',
      }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Back · discard 1' }),
    );
    await expect(args.menu?.onDone).toHaveBeenCalledWith({
      slots: ['s0', 's1', 's2'],
      bag: ['b0', 'b1', 'b2'],
    });
  },
};

export const EmptyBag: Story = {
  args: { menu: { ...menu(), bag: [] } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Bag 0/24')).toBeVisible();
    await expect(canvas.getByText(/Nothing in the bag yet/)).toBeVisible();
  },
};

const ENGINES = ['wobble', 'laser', 'beam'] as const;
const RATES = ['1/2', '1/4', '1/8', '1/16'] as const;

export const FullBag: Story = {
  args: {
    menu: {
      ...menu(),
      bag: Array.from({ length: 24 }, (_, i) =>
        weapon(
          `f${i}`,
          {
            name: `Lumen ${ENGINES[i % 3]} ${RATES[i % 4]}`,
            maker: i % 2 ? 'Lumen' : 'Vandal',
            oscillator: ENGINES[i % 3],
            lfo: RATES[i % 4],
            fx: i % 5 === 0 ? 'echo' : i % 7 === 0 ? 'distortion' : null,
            blasts: RATES[i % 4] === '1/2' || RATES[i % 4] === '1/4',
            fresh: i > 20,
          },
          {
            perBar: 40 + ((i * 37) % 90),
            hit: 4 + (i % 9),
            shots: 16 / 2 ** (3 - (i % 4)),
            reach: 8 + (i % 5),
            area: i % 4 < 2 ? 1.5 : 0,
          },
        ),
      ),
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Bag 24/24')).toBeVisible();
    await expect(canvas.getByText(/Bag full: new drops wait/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Best' })).toBeVisible();
  },
};

export const PlacingWithNumberKeys: Story = {
  args: { menu: menu() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Vandal Wobble 1/2 Crush, new' }),
    );
    await userEvent.keyboard('1');
    await expect(
      canvas.getByRole('button', { name: /^Slot 1: Vandal Wobble 1\/2 Crush/ }),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(args.menu?.onDone).toHaveBeenCalledWith({
      slots: ['b2', 's1', 's2'],
      bag: ['b0', 'b1', 's0'],
    });
  },
};

export const UndoingChanges: Story = {
  args: { menu: menu() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Slot 1:/ }));
    await userEvent.click(
      canvas.getByRole('button', { name: 'Move to slot 3' }),
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Undo changes' }));
    await expect(
      canvas.queryByRole('button', { name: 'Undo changes' }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard('b');
    await expect(args.menu?.onDone).toHaveBeenCalledWith({
      slots: ['s0', 's1', 's2'],
      bag: ['b0', 'b1', 'b2'],
    });
  },
};

export const SortingLootBetweenLevels: Story = {
  args: {
    run: { ...meta.args.run, status: 'cleared', phase: 'clear' },
    menu: {
      ...menu(),
      heading: 'Sort your loot',
      doneLabel: 'Start level 2',
      scrapsBag: true,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    // The bag goes with the button, so it says so; Esc doesn't press it.
    await userEvent.keyboard('{Escape}');
    await expect(args.menu?.onDone).not.toHaveBeenCalled();
    await expect(
      canvas.queryByRole('button', { name: /^Discard/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Scrap 3 weapons · start level 2' }),
    );
    await expect(args.menu?.onDone).toHaveBeenCalled();
  },
};

export const KeepingTheBest: Story = {
  args: { menu: menu() },
  play: async ({ args, canvas, userEvent }) => {
    // One press upgrades each slot within its engine, and then there's
    // nothing left to upgrade.
    await userEvent.click(canvas.getByRole('button', { name: 'Keep best' }));
    await expect(
      canvas.queryByRole('button', { name: 'Keep best' }),
    ).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    // The laser slot (64 a bar) takes the bag's laser (84), and the second
    // wobble (96) the bag's 1/2 wobble (106); the best wobble stays.
    await expect(args.menu?.onDone).toHaveBeenCalledWith(
      expect.objectContaining({ slots: ['s0', 'b1', 'b2'] }),
    );
  },
};

export const SortingLootAtTheEnd: Story = {
  args: {
    run: { ...meta.args.run, status: 'dead', hp: 0 },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Keep loot (3)' }),
    );
    await expect(args.onOpenMenu).toHaveBeenCalled();
  },
};

export const AtTheCircle: Story = {
  args: {
    run: {
      status: 'playing',
      level: 1,
      levels: 5,
      hp: 5,
      maxHp: 5,
      kills: 0,
      score: 0,
      combo: 0,
      phase: 'waiting',
      part: null,
      secondsLeft: null,
      song: SONG,
      songBar: 30,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 0,
      bagSize: 24,
    },
  },
  play: async ({ canvas }) => {
    // The walkthrough has been seen: nothing to say before the run.
    await expect(canvas.queryByRole('status')).not.toBeInTheDocument();
    await expect(canvas.queryByText(/aim and fire/)).not.toBeInTheDocument();
  },
};

export const ControlsAtTheCircle: Story = {
  args: { ...AtTheCircle.args, tutorial: true },
  play: async ({ canvas }) => {
    const card = canvas.getByRole('region', { name: 'Move' });
    await expect(card).toHaveTextContent('1/7');
    await expect(card).toHaveTextContent(/WASD/);
    // Nothing to press: clicks go through to the game behind it.
    await expect(card).toHaveStyle({ pointerEvents: 'none' });
  },
};

export const FiringASlot: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const slot = canvas.getByRole('button', { name: /Vandal Wobble 1\/4/ });
    await userEvent.pointer({ keys: '[MouseLeft>]', target: slot });
    await expect(args.onFireSlot).toHaveBeenCalledWith(2);
    await userEvent.pointer({ keys: '[/MouseLeft]', target: slot });
    await expect(args.onReleaseSlot).toHaveBeenCalledWith(2);
  },
};

export const Dashing: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.pointer({
      keys: '[MouseLeft]',
      target: canvas.getByRole('button', { name: 'Dash' }),
    });
    await expect(args.onDash).toHaveBeenCalled();
  },
};

export const BonusHeartsAndBoss: Story = {
  args: {
    run: {
      status: 'playing',
      level: 5,
      levels: 5,
      hp: 8,
      maxHp: 5,
      kills: 140,
      score: 31_000,
      combo: 4,
      phase: 'song',
      part: 'drop3',
      secondsLeft: 50,
      song: SONG,
      songBar: 90,
      boss: 0.4,
      dashCooldown: 0.86,
      dashKey: 12,
      moving: false,
      bag: 0,
      bagSize: 24,
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('img', { name: 'Health 5 of 5, plus 3 bonus' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('meter', { name: 'Boss health' }),
    ).toHaveAttribute('aria-valuenow', '40');
    await expect(
      canvas.getByRole('button', { name: 'Dash, cooling down' }),
    ).toBeVisible();
  },
};

export const PowerupsRunning: Story = {
  args: {
    run: {
      status: 'playing',
      level: 2,
      levels: 5,
      hp: 4,
      maxHp: 5,
      kills: 40,
      score: 9_000,
      combo: 0,
      phase: 'song',
      part: 'drop1',
      secondsLeft: 20,
      song: SONG,
      songBar: 36,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 2,
      bagSize: 24,
      pellet: 5,
      halfTime: null,
      chord: 2,
    },
  },
  play: async ({ canvas }) => {
    const powerups = canvas.getByRole('list', { name: 'Powerups' });
    await expect(powerups).toBeVisible();
    await expect(canvas.getByLabelText('Pellet, 5 s left')).toBeVisible();
    await expect(canvas.getByLabelText('Chord, 2 s left')).toBeVisible();
  },
};

export const RunWon: Story = {
  args: {
    run: {
      status: 'cleared',
      level: 5,
      levels: 5,
      hp: 2,
      maxHp: 5,
      kills: 300,
      score: 64_000,
      combo: 0,
      phase: 'clear',
      part: 'outro',
      secondsLeft: null,
      song: SONG,
      songBar: 150,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 0,
      bagSize: 24,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Run complete' }),
    ).toBeVisible();
    await expect(canvas.getByText('New best!')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'New run' }));
    await expect(args.onNewRun).toHaveBeenCalled();
  },
};

export const RiggedRunWon: Story = {
  args: { ...RunWon.args, best: null },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Run complete' }),
    ).toBeVisible();
    // A rigged run beats no best and is held to none.
    await expect(canvas.queryByText('New best!')).toBeNull();
    await expect(canvas.queryByText('Best')).toBeNull();
  },
};

export const ExitOpen: Story = {
  args: {
    run: {
      status: 'playing',
      level: 2,
      levels: 5,
      hp: 2,
      maxHp: 5,
      kills: 60,
      score: 9100,
      combo: 0,
      phase: 'clear',
      part: 'outro',
      secondsLeft: null,
      song: SONG,
      songBar: 30,
      boss: null,
      dashCooldown: null,
      dashKey: 0,
      moving: false,
      bag: 0,
      bagSize: 24,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/exit open/)).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Stand in the circle until it fills to leave',
    );
  },
};
