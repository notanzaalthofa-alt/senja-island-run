// HUD, menu, pause and end screens. All text is drawn on the canvas so
// screenshots capture the whole game, instruments included.
import { VIEW, WORLD, COLORS, MISSIONS } from './config.js';

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

export function drawHUD(ctx, game) {
  const p = game.plane;
  const cockpit = game.cameraMode === 'cockpit' && game.state !== 'menu';
  const speedKmh = Math.round(p.vx * 1.2);
  const altM = Math.max(0, Math.round((WORLD.waterY - p.y) * 0.6));
  const heading = Math.round(90 + p.bank * 28);

  // Top-left: speed / altitude / heading.
  pill(ctx, 16, 14, 300, 64, 'rgba(20, 10, 30, 0.55)');
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${speedKmh}`, 30, 40);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('km/h', 92, 40);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`ALT ${altM} m`, 30, 64);
  ctx.fillText(`HDG ${String(heading).padStart(3, '0')}°`, 170, 64);

  // Top-right: score, combo, mission timer.
  pill(ctx, VIEW.w - 316, 14, 300, 64, 'rgba(20, 10, 30, 0.55)');
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${game.score}`, VIEW.w - 30, 40);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('SCORE', VIEW.w - 110, 40);
  ctx.fillStyle = game.combo > 1 ? '#ffd94d' : COLORS.hudDim;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(game.combo > 1 ? `COMBO x${game.combo}` : '—', VIEW.w - 30, 64);
  if (game.mission.timeLimit > 0) {
    const left = Math.max(0, game.timeLeft);
    const mm = Math.floor(left / 60);
    const ss = Math.floor(left % 60).toString().padStart(2, '0');
    ctx.fillStyle = left < 30 ? '#ff6b5e' : COLORS.hudInk;
    ctx.fillText(`${mm}:${ss}`, VIEW.w - 170, 64);
  }

  // Bottom row: fuel, wind, objective, hints. In cockpit view the
  // dashboard already shows fuel, speed and altitude, so skip the row
  // entirely instead of drawing over the panel.
  if (!cockpit) {
    // Bottom-left: fuel bar, with the wind report above it.
    const gust = game.gust;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(gust > 0.25 ? 'WIND ▲ gusting' : gust < -0.25 ? 'WIND ▼ gusting' : 'WIND calm', 30, VIEW.h - 66);
    pill(ctx, 16, VIEW.h - 58, 260, 44, 'rgba(20, 10, 30, 0.55)');
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(30, VIEW.h - 40, 150, 12);
    ctx.fillStyle = p.fuel < 25 ? '#ff3b30' : '#ff9a3d';
    ctx.fillRect(30, VIEW.h - 40, 150 * (p.fuel / 100), 12);
    ctx.fillStyle = COLORS.hudInk;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`FUEL ${Math.round(p.fuel)}%`, 190, VIEW.h - 28);

    // Bottom-centre: current objective.
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
    const obj = game.objective;
    const w = ctx.measureText(obj).width + 28;
    pill(ctx, VIEW.w / 2 - w / 2, VIEW.h - 46, w, 30, 'rgba(20, 10, 30, 0.55)');
    ctx.fillStyle = COLORS.hudInk;
    ctx.fillText(obj, VIEW.w / 2, VIEW.h - 25);

    // Camera + controls hint, bottom-right.
    ctx.fillStyle = 'rgba(255, 247, 230, 0.75)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('C: cockpit view · P: pause · R: restart', VIEW.w - 16, VIEW.h - 66);
  } else {
    // Cockpit view keeps just the objective, above the dashboard.
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    const obj = game.objective;
    const w = ctx.measureText(obj).width + 28;
    pill(ctx, VIEW.w / 2 - w / 2, VIEW.h - 196, w, 30, 'rgba(20, 10, 30, 0.55)');
    ctx.fillStyle = COLORS.hudInk;
    ctx.fillText(obj, VIEW.w / 2, VIEW.h - 175);
    // Controls hint, above the dashboard so it never covers a gauge.
    ctx.fillStyle = 'rgba(255, 247, 230, 0.75)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('C: chase view · P: pause · R: restart', VIEW.w - 16, VIEW.h - 160);
  }

  // Toasts, newest on top, fading out.
  ctx.textAlign = 'center';
  let ty = 120;
  for (const toast of game.toasts) {
    const a = Math.min(1, toast.ttl / 0.6);
    ctx.fillStyle = `rgba(255, 247, 230, ${a})`;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(toast.text, VIEW.w / 2, ty);
    ty += 28;
  }
}

export function drawMenu(ctx, game, t) {
  // Warm scrim so the title reads over the animated sunset.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, 'rgba(30, 8, 50, 0.25)');
  g.addColorStop(1, 'rgba(30, 8, 50, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('— A GOLDEN-HOUR SEAPLANE GAME —', VIEW.w / 2, 128);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('Senja Island Run', VIEW.w / 2, 216);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '18px sans-serif';
  ctx.fillText('Island-hop a seaplane through the sunset. Thread the rings. Mind the fuel.', VIEW.w / 2, 252);

  // Mission cards.
  const cards = MISSIONS;
  const cw = 300;
  const gap = 26;
  const totalW = cards.length * cw + (cards.length - 1) * gap;
  let cx = VIEW.w / 2 - totalW / 2;
  const cy = 300;
  cards.forEach((m, i) => {
    const bob = Math.sin(t * 2 + i * 1.3) * 4;
    pill(ctx, cx, cy + bob, cw, 190, 'rgba(20, 10, 30, 0.72)');
    ctx.strokeStyle = i === game.menuSel ? '#ffd94d' : 'rgba(255, 217, 77, 0.35)';
    ctx.lineWidth = i === game.menuSel ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy + bob, cw, 190, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`[${m.key}]`, cx + cw / 2, cy + 44 + bob);
    ctx.fillStyle = COLORS.hudInk;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(m.name, cx + cw / 2, cy + 80 + bob);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '14px sans-serif';
    const words = wrapText(ctx, m.brief, cw - 36);
    let ly = cy + 108 + bob;
    for (const line of words) {
      ctx.fillText(line, cx + cw / 2, ly);
      ly += 19;
    }
    cx += cw + gap;
  });

  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Press 1, 2 or 3 to fly — or click a mission', VIEW.w / 2, 540);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px sans-serif';
  ctx.fillText('W/S throttle · ↑/↓ pitch · ←/→ rudder · C camera · P pause · R restart · M menu', VIEW.w / 2, 572);
  ctx.fillText('Land soft on the water. Thread rings for combo. Fuel pontoons top you up.', VIEW.w / 2, 596);
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 8, 34, 0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('Paused', VIEW.w / 2, VIEW.h / 2 - 10);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '18px sans-serif';
  ctx.fillText('P to resume · R to restart · M for menu', VIEW.w / 2, VIEW.h / 2 + 30);
}

export function drawEnd(ctx, game) {
  const r = game.result;
  ctx.fillStyle = 'rgba(20, 8, 34, 0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = r.win ? '#ffd94d' : '#ff6b5e';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(r.win ? 'Mission Complete!' : 'Flight Over', VIEW.w / 2, 250);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = '20px sans-serif';
  ctx.fillText(r.reason, VIEW.w / 2, 292);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '17px sans-serif';
  let y = 350;
  for (const line of r.breakdown) {
    ctx.fillText(line, VIEW.w / 2, y);
    y += 28;
  }
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`SCORE  ${game.score}`, VIEW.w / 2, y + 22);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = '17px sans-serif';
  ctx.fillText('R restart · M menu · 1 / 2 / 3 fly another mission', VIEW.w / 2, y + 66);
}
