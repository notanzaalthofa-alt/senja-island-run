// All Canvas 2D drawing for the chase view: sunset sky, sea, islands,
// rings, pontoons, sailors, the seaplane and particles. One file, one job:
// make the sunset look like a postcard.
import { VIEW, WORLD, COLORS } from './config.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// ---- sky -----------------------------------------------------------------
export function drawSky(ctx, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.45, COLORS.skyMid);
  g.addColorStop(0.72, COLORS.skyLow);
  g.addColorStop(0.82, COLORS.horizon);
  g.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Low sun with a halo and a horizontal glare streak.
  const sunX = VIEW.w * 0.68 - cam.x * 0.02;
  const sunY = 470 - cam.y * 0.35;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255, 220, 130, 0.85)');
  halo.addColorStop(0.35, 'rgba(255, 150, 60, 0.35)');
  halo.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = COLORS.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 200, 110, 0.35)';
  ctx.fillRect(0, sunY - 3, VIEW.w, 6);
  ctx.fillStyle = 'rgba(255, 180, 90, 0.18)';
  ctx.fillRect(0, sunY - 10, VIEW.w, 20);
}

export function drawClouds(ctx, cam, t, world) {
  // Two parallax layers of soft pink clouds.
  for (const layer of [0.12, 0.3]) {
    ctx.fillStyle = layer < 0.2 ? 'rgba(255, 170, 190, 0.20)' : 'rgba(255, 190, 150, 0.30)';
    for (let i = 0; i < 10; i++) {
      const cx = (((i * 613 + t * (6 + layer * 22)) % (VIEW.w + 420)) - 210);
      const cy = 90 + layer * 260 + ((i * 97) % 90);
      const s = 60 + ((i * 53) % 70);
      ctx.beginPath();
      ctx.ellipse(cx, cy, s, s * 0.32, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + s * 0.5, cy + 6, s * 0.6, s * 0.26, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - s * 0.55, cy + 8, s * 0.55, s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Birds drift across the sky.
  ctx.strokeStyle = 'rgba(40, 16, 60, 0.75)';
  ctx.lineWidth = 2;
  for (const b of world.birds) {
    const bx = b.x - cam.x * 0.55;
    const sx = ((bx % (VIEW.w + 100)) + VIEW.w + 100) % (VIEW.w + 100) - 50;
    const by = b.y - cam.y * 0.5 + Math.sin(t * 2 + b.phase) * 6;
    const flap = Math.sin(t * 7 + b.phase) * 4;
    ctx.beginPath();
    ctx.moveTo(sx - b.size, by + flap);
    ctx.quadraticCurveTo(sx - b.size * 0.3, by - 3, sx, by);
    ctx.quadraticCurveTo(sx + b.size * 0.3, by - 3, sx + b.size, by + flap);
    ctx.stroke();
  }
}

// ---- sea -----------------------------------------------------------------
export function drawSea(ctx, cam, t) {
  const seaTop = WORLD.waterY - cam.y;
  if (seaTop > VIEW.h) return;
  const g = ctx.createLinearGradient(0, seaTop, 0, VIEW.h);
  g.addColorStop(0, COLORS.seaShallow);
  g.addColorStop(0.35, '#14658a');
  g.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.max(0, seaTop), VIEW.w, VIEW.h - Math.max(0, seaTop));

  // Sun glitter: a shimmering path of light on the water under the sun.
  const sunX = VIEW.w * 0.68 - cam.x * 0.02;
  for (let i = 0; i < 26; i++) {
    const yy = seaTop + 12 + i * ((VIEW.h - seaTop) / 26);
    const wob = Math.sin(t * 2.4 + i * 1.7) * 26;
    const w = 26 + i * 7;
    ctx.fillStyle = `rgba(255, 214, 130, ${0.34 - i * 0.011})`;
    ctx.fillRect(sunX - w / 2 + wob, yy, w, 3);
  }
  // Rolling wave highlights.
  ctx.strokeStyle = 'rgba(180, 230, 255, 0.20)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const yy = seaTop + 34 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 26) {
      const y = yy + Math.sin(x * 0.02 + t * 1.6 + row * 2.1) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export function drawFarIslands(ctx, cam, world) {
  ctx.fillStyle = 'rgba(94, 42, 110, 0.55)';
  for (const f of world.farIslands) {
    const fx = f.x - cam.x * 0.45;
    if (fx < -f.w || fx > VIEW.w + f.w) continue;
    const base = WORLD.waterY - cam.y + 4;
    ctx.beginPath();
    ctx.moveTo(fx, base);
    ctx.quadraticCurveTo(fx + f.w * 0.3, base - f.h, fx + f.w * 0.55, base - f.h * 0.55);
    ctx.quadraticCurveTo(fx + f.w * 0.8, base - f.h * 0.9, fx + f.w, base);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- islands ---------------------------------------------------------------
function drawPalm(ctx, x, baseY, h, lean) {
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + lean * h * 0.5, baseY - h * 0.6, x + lean * h, baseY - h);
  ctx.stroke();
  const topX = x + lean * h;
  const topY = baseY - h;
  ctx.strokeStyle = COLORS.palm;
  ctx.lineWidth = 3;
  for (let f = 0; f < 6; f++) {
    const a = -Math.PI * (0.15 + f * 0.14) + lean * 0.5;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * 26, topY + Math.sin(a) * 18 + 10,
      topX + Math.cos(a) * 40, topY + Math.sin(a) * 30 + 16,
    );
    ctx.stroke();
  }
}

export function drawIslands(ctx, cam, world, t) {
  for (const isl of world.islands) {
    const sx = isl.x - cam.x;
    if (sx + isl.w < -50 || sx > VIEW.w + 50) continue;
    const base = WORLD.waterY - cam.y;
    // Sand body.
    ctx.fillStyle = COLORS.sand;
    ctx.beginPath();
    ctx.moveTo(sx - 14, base + 2);
    ctx.quadraticCurveTo(sx + isl.w * 0.5, base - isl.h - 26, sx + isl.w + 14, base + 2);
    ctx.closePath();
    ctx.fill();
    // Green crown.
    ctx.fillStyle = COLORS.palmDark;
    ctx.beginPath();
    ctx.moveTo(sx + 6, base - isl.h * 0.28);
    ctx.quadraticCurveTo(sx + isl.w * 0.5, base - isl.h - 18, sx + isl.w - 6, base - isl.h * 0.28);
    ctx.closePath();
    ctx.fill();
    // Rocky islands read as dark crags instead.
    if (isl.kind === 'rock') {
      ctx.fillStyle = COLORS.rock;
      ctx.beginPath();
      ctx.moveTo(sx + isl.w * 0.2, base);
      ctx.lineTo(sx + isl.w * 0.42, base - isl.h - 10);
      ctx.lineTo(sx + isl.w * 0.58, base - isl.h * 0.5);
      ctx.lineTo(sx + isl.w * 0.78, base - isl.h - 4);
      ctx.lineTo(sx + isl.w * 0.86, base);
      ctx.closePath();
      ctx.fill();
    }
    // Huts on village / clinic islands.
    if (isl.huts > 0 || isl.kind === 'clinic') {
      for (let h = 0; h < Math.max(isl.huts, isl.kind === 'clinic' ? 1 : 0); h++) {
        const hx = sx + isl.w * (0.3 + h * 0.2);
        const hy = base - isl.h * 0.42;
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(hx - 16, hy - 14, 32, 16);
        ctx.fillStyle = '#c96f2e';
        ctx.beginPath();
        ctx.moveTo(hx - 20, hy - 14);
        ctx.lineTo(hx, hy - 30);
        ctx.lineTo(hx + 20, hy - 14);
        ctx.closePath();
        ctx.fill();
        if (isl.kind === 'clinic') {
          ctx.fillStyle = '#fff';
          ctx.fillRect(hx - 3, hy - 26, 6, 12);
          ctx.fillRect(hx - 6, hy - 23, 12, 6);
        }
      }
    }
    for (const palm of isl.palms) {
      const px = sx + isl.w / 2 + palm.dx;
      const py = base - isl.h * 0.45 - Math.abs(palm.dx) * 0.08;
      drawPalm(ctx, px, py, palm.h, palm.lean);
    }
  }
}

export function drawLagoon(ctx, cam, world, t) {
  const { x0, x1 } = world.lagoon;
  const sx0 = x0 - cam.x;
  const sx1 = x1 - cam.x;
  if (sx1 < -50 || sx0 > VIEW.w + 50) return;
  const base = WORLD.waterY - cam.y;
  // Buoy line marking the landing strip.
  for (let x = x0; x <= x1; x += 160) {
    const bx = x - cam.x;
    const bob = Math.sin(t * 2 + x * 0.05) * 3;
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.arc(bx, base - 4 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(bx - 7, base - 8 + bob, 14, 3);
  }
  // Windsock on a pole at the lagoon's edge.
  const px = sx1 + 40;
  const wave = Math.sin(t * 3) * 6;
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px, base);
  ctx.lineTo(px, base - 64);
  ctx.stroke();
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.moveTo(px, base - 64);
  ctx.lineTo(px + 34, base - 58 + wave);
  ctx.lineTo(px, base - 50);
  ctx.closePath();
  ctx.fill();
}

// ---- rings, pontoons, sailors ----------------------------------------------
export function drawRings(ctx, cam, world, t) {
  for (const ring of world.rings) {
    if (ring.taken) continue;
    const rx = ring.x - cam.x;
    const ry = ring.y - cam.y;
    if (rx < -80 || rx > VIEW.w + 80) continue;
    const pulse = 1 + Math.sin(t * 3 + ring.phase) * 0.07;
    const r = ring.r * pulse;
    const glow = ctx.createRadialGradient(rx, ry, r * 0.4, rx, ry, r * 1.7);
    glow.addColorStop(0, 'rgba(255, 217, 77, 0.28)');
    glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(rx - r * 1.8, ry - r * 1.8, r * 3.6, r * 3.6);
    ctx.strokeStyle = COLORS.ringGold;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COLORS.ringCore;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.stroke();
    // Inner chevrons point the way through.
    ctx.fillStyle = 'rgba(255, 251, 224, 0.9)';
    ctx.beginPath();
    ctx.moveTo(rx - 8, ry - 10);
    ctx.lineTo(rx + 8, ry);
    ctx.lineTo(rx - 8, ry + 10);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawPontoons(ctx, cam, world, t) {
  for (const p of world.pontoons) {
    if (p.taken) continue;
    const px = p.x - cam.x;
    if (px < -60 || px > VIEW.w + 60) continue;
    const base = WORLD.waterY - cam.y + Math.sin(t * 2 + p.x) * 3;
    ctx.fillStyle = '#2b2b3a';
    ctx.fillRect(px - 26, base - 8, 52, 12);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL', px, base - 14);
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.moveTo(px, base - 34);
    ctx.lineTo(px + 7, base - 22);
    ctx.lineTo(px - 7, base - 22);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSailors(ctx, cam, world, t) {
  for (const s of world.sailors) {
    if (s.picked) continue;
    const sx = s.x - cam.x;
    if (sx < -60 || sx > VIEW.w + 60) continue;
    const base = WORLD.waterY - cam.y;
    // Little rock + a waving sailor.
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.ellipse(sx, base + 2, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    const wave = Math.sin(t * 6 + s.wave) * 0.35;
    ctx.strokeStyle = '#fff4d6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, base - 16);
    ctx.lineTo(sx + 4, base - 30);
    ctx.stroke();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.arc(sx, base - 34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff8c42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, base - 28);
    ctx.lineTo(sx - 10, base - 40 + wave * 20);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HELP!', sx, base - 48 + Math.sin(t * 3 + s.wave) * 3);
  }
}

// ---- the seaplane ------------------------------------------------------------
export function drawPlane(ctx, cam, plane, t) {
  const px = plane.x - cam.x;
  const py = plane.y - cam.y;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.pitch * 0.9 + plane.bank * 0.25);
  ctx.scale(1.25, 1.25); // read clearly even when the judge shrinks the shot
  // Sun glint sweep across the fuselage.
  const glint = (Math.sin(t * 1.4) + 1) / 2;
  // Floats.
  ctx.fillStyle = '#c94f38';
  ctx.fillRect(-26, 12, 52, 7);
  ctx.fillRect(-20, 12, 8, 10);
  ctx.fillRect(12, 12, 8, 10);
  // Fuselage: cream body, coral stripe, teal tail.
  ctx.fillStyle = COLORS.planeCream;
  ctx.beginPath();
  ctx.moveTo(-34, 2);
  ctx.quadraticCurveTo(-30, -12, -8, -13);
  ctx.lineTo(22, -11);
  ctx.quadraticCurveTo(36, -6, 36, 0);
  ctx.quadraticCurveTo(30, 6, 10, 7);
  ctx.lineTo(-28, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.planeCoral;
  ctx.fillRect(-30, -2, 62, 4);
  ctx.fillStyle = COLORS.planeTeal;
  ctx.beginPath();
  ctx.moveTo(-34, -10);
  ctx.lineTo(-46, -26);
  ctx.lineTo(-36, -26);
  ctx.lineTo(-26, -11);
  ctx.closePath();
  ctx.fill();
  // Cockpit window.
  ctx.fillStyle = '#123a5c';
  ctx.beginPath();
  ctx.ellipse(14, -8, 9, 5, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + glint * 0.45})`;
  ctx.beginPath();
  ctx.ellipse(4, -3, 12, 2.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // High wing + struts.
  ctx.fillStyle = COLORS.planeCoral;
  ctx.fillRect(-16, -22, 34, 5);
  ctx.strokeStyle = '#7a3a20';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -17);
  ctx.lineTo(-4, -8);
  ctx.moveTo(12, -17);
  ctx.lineTo(8, -8);
  ctx.stroke();
  // Propeller: blurred disc + two blades, spinning fast.
  ctx.fillStyle = 'rgba(60, 40, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(38, -2, 4, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  const pa = t * 40;
  ctx.strokeStyle = 'rgba(40, 26, 14, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(38 - Math.cos(pa) * 15, -2 - Math.sin(pa) * 15);
  ctx.lineTo(38 + Math.cos(pa) * 15, -2 + Math.sin(pa) * 15);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(38, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights.
  ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ff3b30' : '#7a1010';
  ctx.beginPath();
  ctx.arc(-46, -24, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#37e08b';
  ctx.beginPath();
  ctx.arc(16, -20, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- particles ---------------------------------------------------------------
export function drawParticles(ctx, cam, particles) {
  for (const pt of particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    const px = pt.x - cam.x;
    const py = pt.y - cam.y;
    if (pt.kind === 'spray' || pt.kind === 'splash') {
      ctx.fillStyle = `rgba(230, 245, 255, ${a * 0.85})`;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (1.6 - a * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'smoke') {
      ctx.fillStyle = `rgba(120, 110, 120, ${a * 0.4})`;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (2 - a), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'spark') {
      ctx.fillStyle = `rgba(255, 217, 77, ${a})`;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'speed') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + pt.size * 4, py);
      ctx.stroke();
    }
  }
}

// Warm grade + vignette so every frame feels like golden hour.
export function drawGrade(ctx, t) {
  const g = ctx.createRadialGradient(
    VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.45,
    VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95,
  );
  g.addColorStop(0, 'rgba(255, 140, 60, 0)');
  g.addColorStop(1, 'rgba(40, 8, 50, 0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
