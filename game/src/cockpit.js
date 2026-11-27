// Cockpit view: the world seen past the nose, with a lit dashboard.
// Drawn over the normal world render (the plane itself is hidden).
import { VIEW, WORLD, COLORS } from './config.js';

function roundGauge(ctx, cx, cy, r, value, max, label, unit, accent) {
  // Dark dial face with a warm backlight ring.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.stroke();
  // Tick marks.
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.7)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const x0 = cx + Math.cos(a) * (r - 8);
    const y0 = cy + Math.sin(a) * (r - 8);
    const x1 = cx + Math.cos(a) * (r - 3);
    const y1 = cy + Math.sin(a) * (r - 3);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // Needle.
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, value / max)) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r + 16);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '11px sans-serif';
  ctx.fillText(unit, cx, cy + r + 30);
}

export function drawCockpit(ctx, plane, t) {
  // Propeller blur at the bottom centre, seen past the nose.
  ctx.fillStyle = 'rgba(30, 20, 12, 0.30)';
  ctx.beginPath();
  ctx.ellipse(VIEW.w / 2, VIEW.h - 8, 130, 26, 0, Math.PI, 0);
  ctx.fill();
  const pa = t * 40;
  ctx.strokeStyle = 'rgba(20, 14, 8, 0.5)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(VIEW.w / 2 - Math.cos(pa) * 120, VIEW.h - 8 - Math.sin(pa) * 22);
  ctx.lineTo(VIEW.w / 2 + Math.cos(pa) * 120, VIEW.h - 8 + Math.sin(pa) * 22);
  ctx.stroke();

  // Dashboard panel across the bottom.
  const panelTop = VIEW.h - 148;
  const g = ctx.createLinearGradient(0, panelTop, 0, VIEW.h);
  g.addColorStop(0, '#241a2e');
  g.addColorStop(1, '#120d18');
  ctx.fillStyle = g;
  ctx.fillRect(0, panelTop, VIEW.w, VIEW.h - panelTop);
  ctx.fillStyle = '#3a2b47';
  ctx.fillRect(0, panelTop, VIEW.w, 4);

  // Gauges: airspeed, altitude, fuel. Centres sit high enough that the
  // labels and units fit inside the panel.
  const speedKmh = Math.round(plane.vx * 1.2);
  const altM = Math.max(0, Math.round((WORLD.waterY - plane.y) * 0.6));
  roundGauge(ctx, 220, panelTop + 56, 42, speedKmh, 320, 'AIRSPEED', `${speedKmh} km/h`, '#37e08b');
  roundGauge(ctx, 420, panelTop + 56, 42, altM, 340, 'ALTITUDE', `${altM} m`, '#ffd94d');
  // Fuel gauge: vertical bar, percent to its right so it never sits on the bar.
  const fx = 560;
  const fh = 84;
  ctx.fillStyle = '#14101c';
  ctx.fillRect(fx, panelTop + 16, 26, fh);
  const fuelH = (plane.fuel / 100) * fh;
  ctx.fillStyle = plane.fuel < 25 ? '#ff3b30' : '#ff9a3d';
  ctx.fillRect(fx, panelTop + 16 + (fh - fuelH), 26, fuelH);
  ctx.strokeStyle = '#ffd9a0';
  ctx.lineWidth = 2;
  ctx.strokeRect(fx, panelTop + 16, 26, fh);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FUEL', fx + 13, panelTop + 118);
  ctx.fillStyle = plane.fuel < 25 ? '#ff6b5e' : COLORS.hudDim;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(plane.fuel)}%`, fx + 36, panelTop + 62);

  // Compass strip along the top of the panel.
  const heading = 90 + plane.bank * 28;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const hx = VIEW.w / 2 + d * 4;
    const hdg = Math.round((heading + d) / 5) * 5;
    ctx.fillText(String(hdg).padStart(3, '0'), hx, panelTop + 18);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(VIEW.w / 2, panelTop + 4);
  ctx.lineTo(VIEW.w / 2 - 6, panelTop - 6);
  ctx.lineTo(VIEW.w / 2 + 6, panelTop - 6);
  ctx.closePath();
  ctx.fill();

  // Windscreen frame struts.
  ctx.fillStyle = 'rgba(20, 12, 26, 0.9)';
  ctx.fillRect(0, 0, 14, VIEW.h);
  ctx.fillRect(VIEW.w - 14, 0, 14, VIEW.h);
  ctx.beginPath();
  ctx.moveTo(VIEW.w / 2 - 8, 0);
  ctx.lineTo(VIEW.w / 2 + 8, 0);
  ctx.lineTo(VIEW.w / 2 + 4, 150);
  ctx.lineTo(VIEW.w / 2 - 4, 150);
  ctx.closePath();
  ctx.fill();
}
