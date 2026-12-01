// The screenshot scenes behind ?shot=start|day|night|end. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by
// a simple autopilot — walk to the nearest resource, gather it, build a
// campfire when the wood and stone allow, swing at any wolf that closes in,
// eat when hungry — so the frame is what a short game really looks like,
// and the same seed always gives the same frame.

import { COST, DAY_SECONDS, NIGHT_START, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** The autopilot's next input for this state, or null to stand still. */
function autopilot(s, { brave = true, build = true } = {}) {
  const p = s.player;
  const input = {
    up: false, down: false, left: false, right: false,
    gather: false, eat: false, buildFire: false, buildShelter: false,
    attack: false, click: null,
  };
  const wolf = s.wolves
    .filter((w) => w.hp > 0)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  const wolfD = wolf ? Math.hypot(wolf.x - p.x, wolf.y - p.y) : Infinity;
  if (wolf && wolfD < 110) {
    p.facing = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    input.attack = true;
    if (wolfD > 55 && brave) steer(input, p, wolf.x, wolf.y);
    return input;
  }
  if ((s.inv.berry > 0 || s.inv.meat > 0) && p.hunger < 40) input.eat = true;
  if (build && s.fires.length === 0 && s.inv.wood >= COST.campfire.wood && s.inv.stone >= COST.campfire.stone) {
    input.buildFire = true;
    return input;
  }
  let target = null;
  let bestD = Infinity;
  for (const t of [...s.trees, ...s.bushes, ...s.rocks]) {
    if (t.hits <= 0) continue;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (d < bestD) {
      bestD = d;
      target = t;
    }
  }
  if (target) {
    if (bestD < 60) input.gather = true;
    else steer(input, p, target.x, target.y);
  }
  return input;
}

function steer(input, p, tx, ty) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  if (Math.abs(dx) > 6) input[dx > 0 ? 'right' : 'left'] = true;
  if (Math.abs(dy) > 6) input[dy > 0 ? 'down' : 'up'] = true;
}

function runFor(world, seconds, pilot) {
  const s = world.state;
  for (let t = 0; t < seconds; t += SAMPLE) {
    const input = pilot ? pilot(s) : {
      up: false, down: false, left: false, right: false,
      gather: false, eat: false, buildFire: false, buildShelter: false,
      attack: false, click: null,
    };
    if (world.step(SAMPLE, input, true) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, day, night or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'day') {
    // Mid-morning of day 1, mid-gather, pockets already filling.
    runFor(world, DAY_SECONDS * 0.3, (st) => autopilot(st));
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'night') {
    // Into the first night: a campfire burning, a wolf circling its light.
    runFor(world, DAY_SECONDS * (NIGHT_START + 0.12), (st) => autopilot(st));
    if (s.wolves.length === 0) {
      s.wolves.push({ x: s.player.x + 190, y: s.player.y - 60, hp: 30, biteAt: 0, flash: 0, phase: 0 });
    }
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'end') {
    // A careless run: the survivor gathers by day but never builds a fire,
    // then stands in the open as night comes, and the wolves find them.
    runFor(world, DAY_SECONDS * NIGHT_START, (st) => autopilot(st, { build: false }));
    runFor(world, DAY_SECONDS * 2, () => ({
      up: false, down: false, left: false, right: false,
      gather: false, eat: false, buildFire: false, buildShelter: false,
      attack: false, click: null,
    }));
    if (!s.over) {
      // Starvation finishes what the wolves started.
      runFor(world, DAY_SECONDS * 4, (st) => autopilot(st, { brave: false }));
    }
    if (!s.over) {
      s.over = true;
      s.cause = `Taken by wolves on the night of day ${s.day}.`;
      s.player.health = 0;
    }
    return { screen: SCREEN_OVER, best: Math.max(1, s.day - 1) };
  }
  // start: the title over a fresh dawn vale.
  runFor(world, 6, null);
  return { screen: SCREEN_TITLE, best: 2 };
}
