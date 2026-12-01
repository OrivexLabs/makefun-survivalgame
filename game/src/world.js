// Emberfall Vale — the world: one survivor, a seeded vale to live off, and
// the wolves that come out after dark. Everything here is plain state and
// fixed-step rules; rendering lives in render.js, input in input.js.
//
// A day lasts DAY_SECONDS. Hunger drains steadily; at zero, health drains.
// Wood, stone, berries and fibre come from trees, rocks and bushes. A
// campfire (Q) lights the night, heals anyone near it and keeps wolves at
// bay; a shelter (T) heals faster. Wolves spawn after dark, chase the
// survivor, and drop meat when the axe fells them. Death ends the run.

import {
  BUSH,
  COST,
  DAY_SECONDS,
  FIELD,
  FIRE,
  FOOD,
  NIGHT_END,
  NIGHT_START,
  PLAYER,
  ROCK,
  SHELTER,
  TREE,
  WOLF,
} from './config.js';

export const EVENT_OVER = 1;
export const EVENT_BUILT = 2;
export const EVENT_KILL = 4;

const KIND_TREE = 'tree';
const KIND_ROCK = 'rock';
const KIND_BUSH = 'bush';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makeScatter(rng, count, margin, avoid) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard < count * 40) {
    guard += 1;
    const x = rng.range(margin, FIELD.width - margin);
    const y = rng.range(margin + 60, FIELD.height - margin);
    if (avoid && avoid(x, y)) continue;
    if (spots.some((s) => dist(s.x, s.y, x, y) < 74)) continue;
    spots.push({ x, y });
  }
  return spots;
}

export function createWorld(rng) {
  const world = {
    state: null,
    rng,
    reset() {
      // The pond sits in the north-west; nothing spawns in it or on the
      // survivor's starting clearing at the centre-south.
      const pond = { x: 300, y: 150, rx: 190, ry: 95 };
      const inPond = (x, y) => {
        const dx = (x - pond.x) / pond.rx;
        const dy = (y - pond.y) / pond.ry;
        return dx * dx + dy * dy < 1.15;
      };
      const inClearing = (x, y) => dist(x, y, FIELD.width / 2, 560) < 130;
      const avoid = (x, y) => inPond(x, y) || inClearing(x, y);

      const trees = makeScatter(rng, 15, 50, avoid).map((s) => ({
        kind: KIND_TREE,
        pine: rng.next() < 0.55,
        x: s.x,
        y: s.y,
        hits: TREE.hits,
        maxHits: TREE.hits,
        sway: rng.range(0, Math.PI * 2),
      }));
      const rocks = makeScatter(rng, 9, 50, avoid).map((s) => ({
        kind: KIND_ROCK,
        x: s.x,
        y: s.y,
        hits: ROCK.hits,
        maxHits: ROCK.hits,
        size: rng.range(15, 24),
      }));
      const bushes = makeScatter(rng, 9, 50, avoid).map((s) => ({
        kind: KIND_BUSH,
        x: s.x,
        y: s.y,
        hits: BUSH.hits,
        maxHits: BUSH.hits,
      }));
      const flowers = makeScatter(rng, 40, 30, (x, y) => inPond(x, y)).map((s) => ({
        x: s.x,
        y: s.y,
        colour: rng.pick(['#e8d44d', '#e88bb0', '#f2f0e6', '#c98ae8']),
      }));
      const grassTufts = makeScatter(rng, 90, 20, (x, y) => inPond(x, y)).map((s) => ({
        x: s.x,
        y: s.y,
      }));

      world.state = {
        time: 0,
        day: 1,
        player: {
          x: FIELD.width / 2,
          y: 560,
          vx: 0,
          vy: 0,
          facing: -Math.PI / 2,
          health: PLAYER.maxHealth,
          hunger: PLAYER.maxHunger,
          swing: 0,
          gatherAt: 0,
          hurt: 0,
          moving: false,
        },
        inv: { wood: 0, stone: 0, berry: 0, meat: 0, fiber: 0 },
        pond,
        trees,
        rocks,
        bushes,
        flowers,
        grassTufts,
        fires: [],
        shelters: [],
        wolves: [],
        messages: [],
        stats: { gathered: 0, built: 0, kills: 0, eaten: 0 },
        over: false,
        cause: '',
        spawnedTonight: 0,
        nightAnnounced: false,
        dawnAnnounced: true,
      };
    },
    step(dt, input, quiet) {
      const s = world.state;
      if (s.over) return EVENT_OVER;
      let events = 0;
      const p = s.player;

      s.time += dt;
      const tod = (s.time % DAY_SECONDS) / DAY_SECONDS;
      const day = Math.floor(s.time / DAY_SECONDS) + 1;
      if (day !== s.day) {
        s.day = day;
        s.spawnedTonight = 0;
        // Dawn regrows what was stripped: stumps sprout, bushes fruit again.
        for (const t of [...s.trees, ...s.rocks, ...s.bushes]) t.hits = t.maxHits;
        if (!quiet) world.say(`Day ${day} dawns — the vale regrows.`);
      }
      const night = tod >= NIGHT_START && tod < NIGHT_END;
      if (night && !s.nightAnnounced) {
        s.nightAnnounced = true;
        s.dawnAnnounced = false;
        if (!quiet) world.say('Night falls — something stirs in the dark…');
      }
      if (!night && !s.dawnAnnounced) {
        s.dawnAnnounced = true;
        s.nightAnnounced = false;
      }

      // --- movement -------------------------------------------------------
      const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      const len = Math.hypot(mx, my);
      p.moving = len > 0;
      if (len > 0) {
        p.x += (mx / len) * PLAYER.speed * dt;
        p.y += (my / len) * PLAYER.speed * dt;
        p.facing = Math.atan2(my, mx);
      }
      p.x = Math.min(FIELD.width - 24, Math.max(24, p.x));
      p.y = Math.min(FIELD.height - 24, Math.max(70, p.y));
      // The pond pushes the survivor out of its water.
      const pdx = (p.x - s.pond.x) / s.pond.rx;
      const pdy = (p.y - s.pond.y) / s.pond.ry;
      const pd = pdx * pdx + pdy * pdy;
      if (pd < 1) {
        const push = 1 - Math.sqrt(pd || 0.0001);
        p.x += pdx * push * s.pond.rx * 0.5 + (pdx >= 0 ? 2 : -2);
        p.y += pdy * push * s.pond.ry * 0.5 + (pdy >= 0 ? 2 : -2);
      }
      if (p.swing > 0) p.swing -= dt;
      if (p.hurt > 0) p.hurt -= dt;

      // --- hunger and health ----------------------------------------------
      p.hunger = Math.max(0, p.hunger - (PLAYER.maxHunger / PLAYER.hungerSeconds) * dt);
      if (p.hunger <= 0) {
        p.health -= 2 * dt;
      } else if (p.hunger > 60) {
        p.health = Math.min(PLAYER.maxHealth, p.health + 0.4 * dt);
      }
      const nearFire = s.fires.some((f) => dist(p.x, p.y, f.x, f.y) < FIRE.lightRadius * 0.8);
      const nearShelter = s.shelters.some((f) => dist(p.x, p.y, f.x, f.y) < SHELTER.healRadius);
      if (nearFire) p.health = Math.min(PLAYER.maxHealth, p.health + FIRE.healPerSecond * dt);
      if (nearShelter) p.health = Math.min(PLAYER.maxHealth, p.health + SHELTER.healPerSecond * dt);

      // --- gathering: E, or a click on a resource --------------------------
      if (input.gather) {
        const target = nearestResource(s, p.x, p.y, PLAYER.reach);
        if (target) gather(world, target, quiet);
      }
      if (input.click) {
        const target = resourceAt(s, input.click.x, input.click.y, PLAYER.reach, p.x, p.y);
        if (target) gather(world, target, quiet);
      }

      // --- axe swing: Space, or a click on open ground / a wolf ------------
      if (input.attack && p.swing <= 0) {
        p.swing = PLAYER.swingSeconds;
        const ax = p.x + Math.cos(p.facing) * 40;
        const ay = p.y + Math.sin(p.facing) * 40;
        for (const w of s.wolves) {
          if (w.hp > 0 && dist(ax, ay, w.x, w.y) < PLAYER.swingRange) {
            w.hp -= PLAYER.swingDamage;
            const kd = dist(p.x, p.y, w.x, w.y) || 1;
            w.x += ((w.x - p.x) / kd) * 26;
            w.y += ((w.y - p.y) / kd) * 26;
            w.flash = 0.25;
            if (w.hp <= 0) {
              s.stats.kills += 1;
              s.inv.meat += 2;
              events |= EVENT_KILL;
              if (!quiet) world.say('Wolf down! +2 meat.');
            }
          }
        }
      }

      // --- building ---------------------------------------------------------
      if (input.buildFire) {
        if (canAfford(s.inv, COST.campfire)) {
          pay(s.inv, COST.campfire);
          s.fires.push({ x: p.x + Math.cos(p.facing) * 46, y: p.y + Math.sin(p.facing) * 46, flicker: rng.next() * 10 });
          s.stats.built += 1;
          events |= EVENT_BUILT;
          if (!quiet) world.say('Campfire built — its light holds the night back.');
        } else if (!quiet) world.say('Need 8 wood and 4 stone for a campfire.');
      }
      if (input.buildShelter) {
        if (canAfford(s.inv, COST.shelter)) {
          pay(s.inv, COST.shelter);
          s.shelters.push({ x: p.x + Math.cos(p.facing) * 52, y: p.y + Math.sin(p.facing) * 52 });
          s.stats.built += 1;
          events |= EVENT_BUILT;
          if (!quiet) world.say('Shelter raised — rest here to mend.');
        } else if (!quiet) world.say('Need 12 wood and 6 fibre for a shelter.');
      }

      // --- eating -----------------------------------------------------------
      if (input.eat) {
        if (s.inv.berry > 0) {
          s.inv.berry -= 1;
          p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FOOD.berry.hunger);
          s.stats.eaten += 1;
          if (!quiet) world.say('Ate a berry. (+22 hunger)');
        } else if (s.inv.meat > 0) {
          s.inv.meat -= 1;
          p.hunger = Math.min(PLAYER.maxHunger, p.hunger + FOOD.meat.hunger);
          p.health = Math.min(PLAYER.maxHealth, p.health + FOOD.meat.health);
          s.stats.eaten += 1;
          if (!quiet) world.say('Ate cooked meat. (+35 hunger, +6 health)');
        } else if (!quiet) world.say('Nothing to eat — gather berries or hunt.');
      }

      // --- wolves -----------------------------------------------------------
      if (night && s.spawnedTonight < 1 + s.day) {
        const edge = rng.pick(['n', 's', 'e', 'w']);
        const spawn = edge === 'n' ? { x: rng.range(80, FIELD.width - 80), y: 80 }
          : edge === 's' ? { x: rng.range(80, FIELD.width - 80), y: FIELD.height - 80 }
          : edge === 'e' ? { x: FIELD.width - 80, y: rng.range(100, FIELD.height - 80) }
          : { x: 80, y: rng.range(100, FIELD.height - 80) };
        if (dist(spawn.x, spawn.y, p.x, p.y) > 260) {
          s.wolves.push({ ...spawn, hp: WOLF.hp, biteAt: 0, flash: 0, phase: rng.range(0, Math.PI * 2) });
          s.spawnedTonight += 1;
        }
      }
      for (const w of s.wolves) {
        if (w.hp <= 0) continue;
        if (w.flash > 0) w.flash -= dt;
        const d = dist(w.x, w.y, p.x, p.y);
        // A survivor standing in a campfire's light is safe: wolves circle
        // the firelight at keep-out distance and never close in.
        const guardFire = s.fires.find((f) => dist(p.x, p.y, f.x, f.y) < FIRE.lightRadius * 0.8);
        let tx = p.x;
        let ty = p.y;
        if (guardFire) {
          const ang = Math.atan2(w.y - guardFire.y, w.x - guardFire.x) + dt * 0.7;
          tx = guardFire.x + Math.cos(ang) * (WOLF.fireKeepOut + 20);
          ty = guardFire.y + Math.sin(ang) * (WOLF.fireKeepOut + 20);
        }
        const active = night || d < WOLF.chaseRange;
        if (active && d > 4) {
          const stepLen = WOLF.speed * dt;
          w.x += ((tx - w.x) / d) * stepLen;
          w.y += ((ty - w.y) / d) * stepLen;
          w.phase += dt * 9;
        }
        if (d < WOLF.biteRange && s.time >= w.biteAt && p.hurt <= 0) {
          w.biteAt = s.time + WOLF.biteCooldown;
          p.health -= WOLF.biteDamage;
          p.hurt = PLAYER.hurtSeconds;
          if (!quiet) world.say('A wolf bites! (−8 health)');
        }
      }
      s.wolves = s.wolves.filter((w) => w.hp > 0);

      // --- messages age out --------------------------------------------------
      for (const m of s.messages) m.ttl -= dt;
      s.messages = s.messages.filter((m) => m.ttl > 0);

      if (p.health <= 0) {
        p.health = 0;
        s.over = true;
        s.cause = night
          ? `Taken by wolves on the night of day ${s.day}.`
          : `Starved on day ${s.day}.`;
        return events | EVENT_OVER;
      }
      return events;
    },
    say(text) {
      const s = world.state;
      s.messages.push({ text, ttl: 4 });
      if (s.messages.length > 3) s.messages.shift();
    },
    timeOfDay() {
      return (world.state.time % DAY_SECONDS) / DAY_SECONDS;
    },
    isNight() {
      const tod = world.timeOfDay();
      return tod >= NIGHT_START && tod < NIGHT_END;
    },
  };
  world.reset();
  return world;
}

function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => inv[k] >= v);
}

function pay(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

function nearestResource(s, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const t of [...s.trees, ...s.rocks, ...s.bushes]) {
    if (t.hits <= 0) continue;
    const d = dist(x, y, t.x, t.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function resourceAt(s, cx, cy, reach, px, py) {
  let best = null;
  let bestD = 46;
  for (const t of [...s.trees, ...s.rocks, ...s.bushes]) {
    if (t.hits <= 0) continue;
    const dClick = dist(cx, cy, t.x, t.y);
    const dPlayer = dist(px, py, t.x, t.y);
    if (dClick < bestD && dPlayer < reach) {
      bestD = dClick;
      best = t;
    }
  }
  return best;
}

function gather(world, target, quiet) {
  const s = world.state;
  const p = s.player;
  if (p.swing > 0.12 || s.time < p.gatherAt) return; // one swing at a time
  p.swing = PLAYER.swingSeconds;
  p.gatherAt = s.time + 0.55; // a chop, a pause to heft the axe again
  p.facing = Math.atan2(target.y - p.y, target.x - p.x);
  target.hits -= 1;
  if (target.kind === KIND_TREE) {
    s.inv.wood += TREE.wood;
    s.inv.fiber += TREE.fiber;
    s.stats.gathered += TREE.wood + TREE.fiber;
    if (!quiet) world.say(`Chopped wood. (+${TREE.wood} wood, +${TREE.fiber} fibre)`);
  } else if (target.kind === KIND_ROCK) {
    s.inv.stone += ROCK.stone;
    s.stats.gathered += ROCK.stone;
    if (!quiet) world.say(`Mined stone. (+${ROCK.stone} stone)`);
  } else {
    s.inv.berry += BUSH.berry;
    s.inv.fiber += BUSH.fiber;
    s.stats.gathered += BUSH.berry + BUSH.fiber;
    if (!quiet) world.say(`Picked berries. (+${BUSH.berry} berries, +${BUSH.fiber} fibre)`);
  }
}
