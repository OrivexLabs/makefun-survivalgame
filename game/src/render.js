// Emberfall Vale — everything the player sees, painted on one canvas.
// The logical field is 1280x720; the canvas is scaled to fit the window.
// Day and night are a sky gradient plus a darkness veil that campfires and
// the survivor's lantern cut through with warm light.

import { FIELD, FIRE, NIGHT_END, NIGHT_START, PALETTE, PLAYER, SHELTER, WOLF } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))}, ${Math.round(lerp(ca[1], cb[1], t))}, ${Math.round(lerp(ca[2], cb[2], t))})`;
}

/** 0 at noon, 1 in the deep night: how dark the world is. */
function darkness(tod) {
  if (tod < NIGHT_START) return 0;
  if (tod < NIGHT_START + 0.07) return (tod - NIGHT_START) / 0.07;
  if (tod < NIGHT_END - 0.07) return 1;
  if (tod < NIGHT_END) return 1 - (tod - (NIGHT_END - 0.07)) / 0.07;
  return 0;
}

function skyColour(tod) {
  if (tod < 0.12) return mixHex(PALETTE.skyDawn, PALETTE.skyDay, tod / 0.12);
  if (tod < 0.42) return PALETTE.skyDay;
  if (tod < NIGHT_START) return mixHex(PALETTE.skyDay, PALETTE.skyDusk, (tod - 0.42) / (NIGHT_START - 0.42));
  if (tod < NIGHT_START + 0.07) return mixHex(PALETTE.skyDusk, PALETTE.skyNight, (tod - NIGHT_START) / 0.07);
  if (tod < NIGHT_END - 0.07) return PALETTE.skyNight;
  return mixHex(PALETTE.skyNight, PALETTE.skyDawn, (tod - (NIGHT_END - 0.07)) / 0.07);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  }

  function drawWorld(s, tod) {
    const dark = darkness(tod);
    const night = tod >= NIGHT_START && tod < NIGHT_END;

    // Sky band above the ground line, then the grass field.
    const sky = ctx.createLinearGradient(0, 0, 0, 110);
    sky.addColorStop(0, skyColour(tod));
    sky.addColorStop(1, mixHex(skyColour(tod), PALETTE.grass, 0.55));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, 120);
    ctx.fillStyle = dark > 0.4 ? PALETTE.grassDark : PALETTE.grass;
    ctx.fillRect(0, 96, FIELD.width, FIELD.height - 96);
    // A dirt clearing where the survivor starts.
    ctx.fillStyle = PALETTE.dirt;
    ctx.beginPath();
    ctx.ellipse(FIELD.width / 2, 560, 120, 70, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sun by day, moon and stars by night.
    if (!night && tod < NIGHT_START) {
      const sx = 120 + tod * 1000;
      const sy = 86 - Math.sin((tod / NIGHT_START) * Math.PI) * 46;
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 63, 0.25)';
      ctx.beginPath();
      ctx.arc(sx, sy, 40, 0, Math.PI * 2);
      ctx.fill();
    }
    if (night) {
      ctx.fillStyle = '#e8e4d2';
      const mx = 1080 - ((tod - NIGHT_START) / (NIGHT_END - NIGHT_START)) * 700;
      ctx.beginPath();
      ctx.arc(mx, 62, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9c4b2';
      ctx.beginPath();
      ctx.arc(mx - 6, 56, 5, 0, Math.PI * 2);
      ctx.arc(mx + 7, 68, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(242, 240, 230, 0.85)';
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 173.3) % FIELD.width;
        const sy = (i * 97.7) % 90 + 6;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // Pond.
    ctx.fillStyle = PALETTE.pond;
    ctx.beginPath();
    ctx.ellipse(s.pond.x, s.pond.y, s.pond.rx, s.pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.pondDeep;
    ctx.beginPath();
    ctx.ellipse(s.pond.x, s.pond.y, s.pond.rx * 0.62, s.pond.ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 240, 230, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s.pond.x - 20, s.pond.y - 8, 60, 18, -0.2, 0.4, 2.2);
    ctx.stroke();

    // Grass tufts and flowers.
    ctx.strokeStyle = dark > 0.4 ? '#3d6130' : '#4c7539';
    ctx.lineWidth = 2;
    for (const g of s.grassTufts) {
      ctx.beginPath();
      ctx.moveTo(g.x - 4, g.y);
      ctx.lineTo(g.x - 5, g.y - 7);
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x, g.y - 9);
      ctx.moveTo(g.x + 4, g.y);
      ctx.lineTo(g.x + 5, g.y - 7);
      ctx.stroke();
    }
    for (const f of s.flowers) {
      ctx.fillStyle = f.colour;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shelters, then fires, so their light reads over the ground.
    for (const sh of s.shelters) drawShelter(sh);
    for (const f of s.fires) drawFire(f, s.time);

    // Resources, sorted by y so nearer things overlap farther ones.
    const props = [
      ...s.trees.map((t) => ({ y: t.y, draw: () => drawTree(t, s.time) })),
      ...s.rocks.map((r) => ({ y: r.y, draw: () => drawRock(r) })),
      ...s.bushes.map((b) => ({ y: b.y, draw: () => drawBush(b) })),
    ];
    props.sort((a, b) => a.y - b.y);
    for (const p of props) p.draw();

    // Wolves, then the survivor on top.
    for (const w of s.wolves) drawWolf(w);
    drawPlayer(s.player, s.time);

    // Night veil, then warm light pooled around fires and the survivor.
    if (dark > 0) {
      ctx.fillStyle = `rgba(8, 12, 28, ${0.55 * dark})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalCompositeOperation = 'lighter';
      for (const f of s.fires) {
        const glow = ctx.createRadialGradient(f.x, f.y - 8, 8, f.x, f.y - 8, FIRE.lightRadius);
        glow.addColorStop(0, 'rgba(255, 154, 46, 0.55)');
        glow.addColorStop(1, 'rgba(255, 154, 46, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 8, FIRE.lightRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      const lg = ctx.createRadialGradient(s.player.x, s.player.y, 6, s.player.x, s.player.y, 90);
      lg.addColorStop(0, 'rgba(255, 210, 120, 0.20)');
      lg.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(s.player.x, s.player.y, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function drawTree(t, time) {
    if (t.hits <= 0) {
      // A stump where the tree stood.
      ctx.fillStyle = PALETTE.trunk;
      ctx.beginPath();
      ctx.ellipse(t.x, t.y, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const sway = Math.sin(time * 0.8 + t.sway) * 2;
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(t.x - 4, t.y - 16, 8, 18);
    if (t.pine) {
      ctx.fillStyle = t.hits < t.maxHits ? PALETTE.pineDark : PALETTE.pine;
      for (let i = 0; i < 3; i += 1) {
        const w = 46 - i * 11;
        const y = t.y - 18 - i * 20;
        ctx.beginPath();
        ctx.moveTo(t.x - w / 2 + sway * (i + 1) * 0.3, y);
        ctx.lineTo(t.x + sway * (i + 1) * 0.3, y - 30);
        ctx.lineTo(t.x + w / 2 + sway * (i + 1) * 0.3, y);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = t.hits < t.maxHits ? '#5d8a35' : PALETTE.oak;
      ctx.beginPath();
      ctx.arc(t.x - 16 + sway, t.y - 34, 20, 0, Math.PI * 2);
      ctx.arc(t.x + 16 + sway, t.y - 34, 20, 0, Math.PI * 2);
      ctx.arc(t.x + sway, t.y - 52, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t.hits < t.maxHits) {
      ctx.fillStyle = '#f2f0e6';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${t.hits}/${t.maxHits}`, t.x, t.y - 78);
    }
  }

  function drawRock(r) {
    if (r.hits <= 0) {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.size * 0.7, r.size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(r.x - r.size, r.y);
    ctx.lineTo(r.x - r.size * 0.6, r.y - r.size);
    ctx.lineTo(r.x + r.size * 0.5, r.y - r.size * 0.9);
    ctx.lineTo(r.x + r.size, r.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.moveTo(r.x - r.size * 0.4, r.y - r.size * 0.7);
    ctx.lineTo(r.x + r.size * 0.3, r.y - r.size * 0.6);
    ctx.lineTo(r.x + r.size * 0.1, r.y - r.size * 0.2);
    ctx.closePath();
    ctx.fill();
    if (r.hits < r.maxHits) {
      ctx.fillStyle = '#f2f0e6';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${r.hits}/${r.maxHits}`, r.x, r.y - r.size - 8);
    }
  }

  function drawBush(b) {
    if (b.hits <= 0) {
      ctx.strokeStyle = '#4c7539';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x - 12, b.y);
      ctx.lineTo(b.x - 8, b.y - 10);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + 2, b.y - 12);
      ctx.moveTo(b.x + 12, b.y);
      ctx.lineTo(b.x + 8, b.y - 9);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = '#3f6b2f';
    ctx.beginPath();
    ctx.arc(b.x - 12, b.y - 6, 13, 0, Math.PI * 2);
    ctx.arc(b.x + 12, b.y - 6, 13, 0, Math.PI * 2);
    ctx.arc(b.x, b.y - 14, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.berry;
    ctx.beginPath();
    ctx.arc(b.x - 10, b.y - 12, 4, 0, Math.PI * 2);
    ctx.arc(b.x + 6, b.y - 18, 4, 0, Math.PI * 2);
    ctx.arc(b.x + 12, b.y - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFire(f, time) {
    const fl = Math.sin(time * 9 + f.flicker) * 3;
    ctx.fillStyle = '#5b4632';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2d1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(f.x - 14, f.y + 2);
    ctx.lineTo(f.x + 14, f.y - 6);
    ctx.moveTo(f.x - 14, f.y - 6);
    ctx.lineTo(f.x + 14, f.y + 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(f.x - 11, f.y - 4);
    ctx.quadraticCurveTo(f.x - 6, f.y - 30 - fl, f.x, f.y - 34 - fl);
    ctx.quadraticCurveTo(f.x + 6, f.y - 30 - fl, f.x + 11, f.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.moveTo(f.x - 6, f.y - 4);
    ctx.quadraticCurveTo(f.x - 3, f.y - 18 - fl, f.x, f.y - 20 - fl);
    ctx.quadraticCurveTo(f.x + 3, f.y - 18 - fl, f.x + 6, f.y - 4);
    ctx.closePath();
    ctx.fill();
  }

  function drawShelter(sh) {
    ctx.fillStyle = PALETTE.tent;
    ctx.beginPath();
    ctx.moveTo(sh.x - 34, sh.y + 10);
    ctx.lineTo(sh.x, sh.y - 34);
    ctx.lineTo(sh.x + 34, sh.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.tentDark;
    ctx.beginPath();
    ctx.moveTo(sh.x - 10, sh.y + 10);
    ctx.lineTo(sh.x, sh.y - 14);
    ctx.lineTo(sh.x + 10, sh.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b3418';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sh.x - 34, sh.y + 10);
    ctx.lineTo(sh.x + 34, sh.y + 10);
    ctx.stroke();
  }

  function drawWolf(w) {
    const bob = Math.sin(w.phase) * 2;
    ctx.fillStyle = w.flash > 0 ? '#e8e4d2' : PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + bob, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    const dir = w.x < FIELD.width / 2 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(w.x + dir * 22, w.y - 6 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x + dir * 16, w.y - 14 + bob);
    ctx.lineTo(w.x + dir * 20, w.y - 24 + bob);
    ctx.lineTo(w.x + dir * 24, w.y - 13 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.wolfDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w.x - dir * 22, w.y + 2 + bob);
    ctx.quadraticCurveTo(w.x - dir * 34, w.y - 6 + bob, w.x - dir * 30, w.y - 14 + bob);
    ctx.stroke();
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.arc(w.x + dir * 25, w.y - 8 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Health pips over a hurt wolf.
    if (w.hp < WOLF.hp) {
      ctx.fillStyle = 'rgba(12, 18, 28, 0.7)';
      ctx.fillRect(w.x - 18, w.y - 34 + bob, 36, 5);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(w.x - 18, w.y - 34 + bob, 36 * (w.hp / WOLF.hp), 5);
    }
  }

  function drawPlayer(p, time) {
    const bob = p.moving ? Math.sin(time * 12) * 2 : 0;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.hurt > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14 - bob, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body and head.
    ctx.fillStyle = PALETTE.playerShirt;
    ctx.beginPath();
    ctx.arc(0, 2, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath();
    ctx.arc(0, -6, 10, 0, Math.PI * 2);
    ctx.fill();
    // A wide-brimmed hat.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.ellipse(0, -10, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -13, 7, Math.PI, 0);
    ctx.fill();
    // The axe, swung when attacking.
    const swing = p.swing > 0 ? (1 - p.swing / PLAYER.swingSeconds) * 1.9 - 0.9 : -0.5;
    const ang = p.facing + swing;
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(p.facing) * 10, Math.sin(p.facing) * 10);
    ctx.lineTo(Math.cos(ang) * 30, Math.sin(ang) * 30);
    ctx.stroke();
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * 32, Math.sin(ang) * 32, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function bar(x, y, w, h, frac, colour, label) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, frac)), h - 2);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h - 4);
  }

  function drawHud(s, tod, best) {
    const p = s.player;
    // Top bar.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 52);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const clock = tod < 0.5 ? 'Day' : tod < NIGHT_START ? 'Dusk' : 'Night';
    ctx.fillText(`Emberfall Vale — Day ${s.day} · ${clock}`, 16, 24);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best: ${best} day${best === 1 ? '' : 's'} · Gathered ${s.stats.gathered} · Built ${s.stats.built} · Wolves ${s.stats.kills}`, 16, 43);

    bar(560, 10, 180, 16, p.health / PLAYER.maxHealth, p.health < 30 ? PALETTE.danger : PALETTE.good, `Health ${Math.ceil(p.health)}`);
    bar(560, 30, 180, 16, p.hunger / PLAYER.maxHunger, p.hunger < 30 ? PALETTE.danger : '#e8a34d', `Hunger ${Math.ceil(p.hunger)}`);

    // Day/night dial.
    ctx.strokeStyle = PALETTE.muted;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(800, 26, 17, 0, Math.PI * 2);
    ctx.stroke();
    const dialAng = tod * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = tod >= NIGHT_START && tod < NIGHT_END ? '#e8e4d2' : '#ffd23f';
    ctx.beginPath();
    ctx.arc(800 + Math.cos(dialAng) * 17, 26 + Math.sin(dialAng) * 17, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tod >= NIGHT_START && tod < NIGHT_END ? 'Night — wolves hunt' : 'Daylight — gather & build', 828, 30);

    // Inventory strip: resources on the top row, controls on the bottom row.
    const items = [
      ['🪵 Wood', s.inv.wood],
      ['🪨 Stone', s.inv.stone],
      ['🫐 Berry', s.inv.berry],
      ['🍖 Meat', s.inv.meat],
      ['🌾 Fibre', s.inv.fiber],
    ];
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, FIELD.height - 52, FIELD.width, 52);
    ctx.font = '15px system-ui, sans-serif';
    let ix = 16;
    for (const [label, count] of items) {
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'left';
      ctx.fillText(`${label} × ${count}`, ix, FIELD.height - 30);
      ix += 150;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WASD move · Click / E gather · Space attack · F eat · Q campfire (8 wood, 4 stone) · T shelter (12 wood, 6 fibre) · P pause', 16, FIELD.height - 11);

    // Toasts.
    ctx.textAlign = 'left';
    ctx.font = '15px system-ui, sans-serif';
    let my = 78;
    for (const m of s.messages) {
      ctx.fillStyle = 'rgba(12, 18, 28, 0.75)';
      const w = ctx.measureText(m.text).width + 20;
      ctx.fillRect(16, my - 18, w, 24);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(m.text, 26, my);
      my += 30;
    }
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = accent;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '19px system-ui, sans-serif';
    let y = 300;
    for (const line of lines) {
      ctx.fillText(line, FIELD.width / 2, y);
      y += 32;
    }
  }

  return {
    draw(state, screen, tod, best) {
      fit();
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      drawWorld(state, tod);
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, tod, best);
      if (screen === SCREEN_TITLE) {
        overlay('🔥 Emberfall Vale', [
          'A survival game: gather by day, build by firelight, endure the wolves by night.',
          'WASD / arrows to move · Click a tree, rock or bush (or press E) to gather',
          'Space to swing your axe · F to eat · Q campfire · T shelter · P to pause',
          '',
          'Click or press Enter to begin — survive as many days as you can.',
        ], '#ff9a2e');
      } else if (screen === SCREEN_PAUSED) {
        overlay('Paused', ['Press P or Esc to carry on.', 'The vale waits — the wolves do not.'], PALETTE.text);
      } else if (screen === SCREEN_OVER) {
        overlay('The vale claims you', [
          state.cause,
          `You survived ${state.day} day${state.day === 1 ? '' : 's'} · gathered ${state.stats.gathered} · built ${state.stats.built} · felled ${state.stats.kills} ${state.stats.kills === 1 ? 'wolf' : 'wolves'}.`,
          `Best run: ${best} day${best === 1 ? '' : 's'}.`,
          '',
          'Press R to try again.',
        ], PALETTE.danger);
      }
    },
  };
}
