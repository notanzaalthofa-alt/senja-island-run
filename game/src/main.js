// Senja Island Run — game orchestration: states, missions, scoring,
// particles, camera, demo modes for screenshots, and the test hook.
import { VIEW, WORLD, PLANE, MISSIONS, SCORE } from './config.js';
import { buildWorld } from './world.js';
import { newPlane, stepPlane } from './physics.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { makeNoise1D, mulberry32 } from './random.js';
import * as R from './render.js';
import { drawCockpit } from './cockpit.js';
import { drawHUD, drawMenu, drawPaused, drawEnd } from './hud.js';

const params = new URLSearchParams(location.search);

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.audio = new AudioEngine();
    this.t = 0;
    this.state = 'menu'; // menu | playing | paused | over
    this.menuSel = 0;
    this.cameraMode = 'chase';
    this.cam = { x: 0, y: 0, shake: 0 };
    this.particles = [];
    this.toasts = [];
    this.gust = 0;
    this.windNoise = makeNoise1D(mulberry32(99), 24, 900);
    this.exhaustTimer = 0;
    this.contrailTimer = 0;
    this.startMission(1, true);
    this.state = 'menu';
    this.applyDemo();
  }

  startMission(id, toMenu = false) {
    this.mission = MISSIONS[id - 1];
    this.world = buildWorld(id);
    this.plane = newPlane(this.mission);
    this.score = 0;
    this.combo = 0;
    this.ringsTaken = 0;
    this.sailorsPicked = 0;
    this.softLandings = 0;
    this.nearMisses = 0;
    this.elapsed = 0;
    this.timeLeft = this.mission.timeLimit;
    this.airTime = 0; // seconds airborne since the last takeoff
    this.particles = [];
    this.toasts = [];
    this.result = null;
    this.ringsDone = false;
    this.objective = this.mission.id === 1
      ? 'Thread 8 rings, then land in the lagoon'
      : this.mission.id === 2
        ? 'Pick up 3 sailors — land slow near them'
        : 'Chase rings — land soft anywhere for points';
    this.cam.x = 0;
    this.cam.y = 0;
    this.state = toMenu ? 'menu' : 'playing';
    if (!toMenu) this.toast(`${this.mission.name} — ${this.mission.brief}`);
  }

  toast(text, ttl = 2.6) {
    this.toasts.push({ text, ttl });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  addScore(n, label) {
    this.score += n;
    if (label) this.toast(`${label} +${n}`);
  }

  // Demo modes for screenshots / tests: ?demo=flight|takeoff|cockpit|menu
  // and ?mission=1|2|3. Real game states, no mock rendering.
  applyDemo() {
    const demo = params.get('demo') || 'menu';
    const mission = Number(params.get('mission') || 1);
    if (demo === 'menu') return;
    this.startMission(mission);
    if (demo === 'flight' || demo === 'cockpit') {
      const p = this.plane;
      p.x = 5200;
      p.y = 300;
      p.vx = 215;
      p.vy = 0;
      p.throttle = 0.75;
      p.pitch = 0.08;
      p.onWater = false;
      p.airborne = true;
      this.cam.x = p.x - VIEW.w * 0.38;
      this.cam.y = 0;
      if (demo === 'cockpit') this.cameraMode = 'cockpit';
    } else if (demo === 'takeoff') {
      // Start well before the first island, nose high, so the plane climbs
      // clear of it instead of levelling off into its slope.
      const p = this.plane;
      p.x = 200;
      p.throttle = 0.9;
      p.vx = 148;
      p.pitch = 0.5;
      this.cam.x = p.x - VIEW.w * 0.38;
    }
  }

  // ---- particles -----------------------------------------------------------
  spawn(kind, x, y, vx, vy, life, size) {
    if (this.particles.length > 420) this.particles.shift();
    this.particles.push({ kind, x, y, vx, vy, life, maxLife: life, size });
  }

  burst(x, y, kind, n, speed, size) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.spawn(kind, x, y, Math.cos(a) * s, Math.sin(a) * s - 20, 0.7 + Math.random() * 0.5, size);
    }
  }

  splashAt(x, y, big) {
    const n = big ? 26 : 12;
    for (let i = 0; i < n; i++) {
      this.spawn('splash', x + (Math.random() - 0.5) * 30, y - 2,
        (Math.random() - 0.5) * 120 - 40, -60 - Math.random() * (big ? 220 : 120),
        0.6 + Math.random() * 0.5, 3 + Math.random() * 4);
    }
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.kind === 'spray' || pt.kind === 'splash' ? 320 : 40) * dt;
      pt.vx *= (1 - dt * 0.6);
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  // ---- per-frame update ------------------------------------------------------
  update(dt) {
    this.t += dt;
    for (const toast of this.toasts) toast.ttl -= dt;
    this.toasts = this.toasts.filter((toast) => toast.ttl > 0);
    this.gust = this.windNoise(this.t * 60) * 0.9;

    if (this.state === 'menu') {
      // The menu floats over a living sunset: the plane idles on the water.
      this.plane.x = PLANE.startX + Math.sin(this.t * 0.3) * 20;
      this.plane.y = WORLD.waterY + Math.sin(this.t * 1.8) * 2;
      this.cam.x = 0;
      this.cam.y = 0;
      if (this.input.wasPressed('Digit1')) this.startMission(1);
      if (this.input.wasPressed('Digit2')) this.startMission(2);
      if (this.input.wasPressed('Digit3')) this.startMission(3);
      if (this.input.wasPressed('Enter')) this.startMission(this.menuSel + 1);
      if (this.input.wasPressed('ArrowLeft')) this.menuSel = (this.menuSel + 2) % 3;
      if (this.input.wasPressed('ArrowRight')) this.menuSel = (this.menuSel + 1) % 3;
      this.updateParticles(dt);
      return;
    }

    if (this.state === 'paused') {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) this.state = 'playing';
      if (this.input.wasPressed('KeyR')) this.startMission(this.mission.id);
      if (this.input.wasPressed('KeyM')) this.startMission(this.mission.id, true);
      return;
    }

    if (this.state === 'over') {
      if (this.input.wasPressed('KeyR')) this.startMission(this.mission.id);
      if (this.input.wasPressed('KeyM')) this.startMission(this.mission.id, true);
      if (this.input.wasPressed('Digit1')) this.startMission(1);
      if (this.input.wasPressed('Digit2')) this.startMission(2);
      if (this.input.wasPressed('Digit3')) this.startMission(3);
      this.updateParticles(dt);
      return;
    }

    // ---- playing ----
    this.elapsed += dt;
    if (this.mission.timeLimit > 0) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        return this.endRun(false, 'Out of time — the clinic closed at sunset.');
      }
    }

    if (this.input.wasPressed('KeyC')) {
      this.cameraMode = this.cameraMode === 'chase' ? 'cockpit' : 'chase';
    }
    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      this.state = 'paused';
      return;
    }
    if (this.input.wasPressed('KeyR')) {
      this.startMission(this.mission.id);
      return;
    }
    if (this.input.wasPressed('KeyM')) {
      this.startMission(this.mission.id, true);
      return;
    }

    const axes = this.input.axes();
    const events = stepPlane(this.plane, axes, dt, this.world, this.gust, this.t);
    for (const ev of events) this.handlePlaneEvent(ev);
    if (this.plane.crashed) return; // handlePlaneEvent ended the run
    if (!this.plane.onWater) this.airTime += dt;

    this.checkRings();
    this.checkPontoons();
    if (this.mission.id === 2) this.checkSailors();
    this.checkLanding();

    // Continuous effects: spray, exhaust, contrails, speed lines.
    const p = this.plane;
    if (p.onWater && p.vx > 60) {
      for (let i = 0; i < 2; i++) {
        this.spawn('spray', p.x - 26 - Math.random() * 20, WORLD.waterY - 4,
          -p.vx * 0.35 - Math.random() * 40, -40 - Math.random() * 90,
          0.5 + Math.random() * 0.4, 3 + Math.random() * 3);
      }
      if (Math.random() < dt * 6) this.audio.splash(false);
    }
    this.exhaustTimer -= dt;
    if (p.throttle > 0.3 && this.exhaustTimer <= 0) {
      this.exhaustTimer = 0.06;
      this.spawn('smoke', p.x - 36, p.y + 2, -p.vx * 0.4, -8, 0.9, 3);
    }
    this.contrailTimer -= dt;
    if (!p.onWater && p.vx > 200 && this.contrailTimer <= 0) {
      this.contrailTimer = 0.04;
      this.spawn('smoke', p.x - 16, p.y - 20, -30, 0, 1.4, 2.5);
      this.spawn('smoke', p.x - 16, p.y - 20, -30, 0, 1.4, 2.5);
    }
    if (!p.onWater && p.vx > 225 && Math.random() < dt * 22) {
      this.spawn('speed', p.x + 500 + Math.random() * 200, p.y - 140 + Math.random() * 280, -260, 0, 0.35, 2);
    }
    this.audio.setEngine(p.throttle, !p.onWater);

    // Camera: chase the plane with lag, shake on touchdown.
    const targetX = p.x - VIEW.w * (this.cameraMode === 'cockpit' ? 0.5 : 0.38);
    const targetY = Math.max(-80, Math.min(40, p.y - 430));
    this.cam.x += (targetX - this.cam.x) * Math.min(1, dt * 3.2);
    this.cam.y += (targetY - this.cam.y) * Math.min(1, dt * 2.4);
    this.cam.shake = Math.max(0, this.cam.shake - dt * 22);

    this.updateParticles(dt);
  }

  handlePlaneEvent(ev) {
    const p = this.plane;
    if (ev.type === 'takeoff') {
      this.airTime = 0;
      this.toast('Airborne!');
      this.splashAt(p.x - 20, WORLD.waterY, false);
    } else if (ev.type === 'touchdown') {
      this.audio.thud();
      this.splashAt(p.x, WORLD.waterY, !ev.soft);
      this.cam.shake = ev.soft ? 3 : 7;
      // A soft-landing bonus only counts after a real flight, so a
      // touch-and-go bounce cannot farm points.
      if (ev.soft && this.airTime > 2) {
        this.softLandings++;
        this.addScore(SCORE.softLanding, 'Soft landing');
      } else if (ev.soft) {
        this.toast('Touch-and-go!');
      } else {
        this.toast('Hard landing — easy does it');
      }
      this.combo = 0;
      this.checkLanding();
    } else if (ev.type === 'flameout') {
      this.toast('Engine out — glide her down!');
    } else if (ev.type === 'crash') {
      this.audio.splash(true);
      this.audio.setEngine(0, false);
      this.splashAt(p.x, WORLD.waterY, true);
      this.burst(p.x, p.y, 'smoke', 18, 90, 5);
      this.endRun(false, ev.reason);
    }
  }

  checkRings() {
    const p = this.plane;
    for (const ring of this.world.rings) {
      if (ring.taken) continue;
      const dx = p.x - ring.x;
      const dy = p.y - ring.y;
      const d = Math.hypot(dx, dy);
      if (d < ring.r * 0.95) {
        ring.taken = true;
        this.ringsTaken++;
        this.combo++;
        this.addScore(SCORE.ring * this.combo, `Ring x${this.combo}`);
        this.audio.chime();
        this.burst(ring.x, ring.y, 'spark', 22, 150, 3);
        if (this.mission.id === 1 && this.ringsTaken >= 8) {
          this.ringsDone = true;
          this.objective = 'All rings! Now land in the home lagoon →';
          this.toast('All 8 rings — land in the lagoon!');
        }
        if (this.mission.id === 3) {
          // Endless mode: a fresh ring appears far ahead.
          ring.x = p.x + 1500 + Math.random() * 600;
          ring.y = 180 + Math.random() * 300;
          ring.taken = false;
          ring.near = false;
        }
      } else if (d < ring.r * 1.7 && !ring.near) {
        ring.near = true;
        this.nearMisses++;
        this.addScore(SCORE.nearMiss, 'Near miss!');
      }
    }
  }

  checkPontoons() {
    const p = this.plane;
    if (!p.onWater) return;
    for (const pt of this.world.pontoons) {
      if (pt.taken) continue;
      if (Math.abs(p.x - pt.x) < 60) {
        pt.taken = true;
        p.fuel = 100;
        this.audio.pickup();
        this.toast('Fuel topped up!');
        this.burst(pt.x, WORLD.waterY - 20, 'spark', 14, 90, 3);
      }
    }
  }

  checkSailors() {
    const p = this.plane;
    if (!p.onWater) return;
    for (const s of this.world.sailors) {
      if (s.picked) continue;
      if (Math.abs(p.x - s.x) < 70 && p.vx < 90) {
        s.picked = true;
        this.sailorsPicked++;
        this.addScore(SCORE.sailor, 'Sailor aboard!');
        this.audio.pickup();
        if (this.sailorsPicked >= 3) {
          this.objective = 'All sailors aboard — deliver them to the clinic island';
          this.toast('All 3 sailors — to the clinic island!');
        }
      }
    }
  }

  checkLanding() {
    const p = this.plane;
    if (!p.onWater) return;
    if (this.mission.id === 1 && this.ringsDone) {
      const { x0, x1 } = this.world.lagoon;
      if (p.x >= x0 && p.x <= x1) {
        const timeBonus = 0;
        this.endRun(true, 'All 8 rings threaded, soft in the home lagoon.', timeBonus);
      }
    }
    if (this.mission.id === 2 && this.sailorsPicked >= 3) {
      const c = this.world.clinic;
      if (c && p.x >= c.x && p.x <= c.x + c.w) {
        const timeBonus = Math.round(this.timeLeft) * SCORE.timeBonusPerSec;
        if (timeBonus > 0) this.addScore(timeBonus, 'Time bonus');
        this.endRun(true, 'Sailors delivered to the clinic island!');
      }
    }
  }

  endRun(win, reason, _bonus = 0) {
    if (this.state === 'over') return;
    this.state = 'over';
    const lines = [
      `Rings threaded: ${this.ringsTaken}`,
      `Near misses: ${this.nearMisses} · Soft landings: ${this.softLandings}`,
    ];
    if (this.mission.id === 2) lines.push(`Sailors rescued: ${this.sailorsPicked} / 3`);
    lines.push(`Time: ${Math.round(this.elapsed)}s · Mission: ${this.mission.name}`);
    this.result = { win, reason, breakdown: lines };
    this.audio.setEngine(0, false);
  }

  // ---- render ---------------------------------------------------------------
  render() {
    const ctx = this.ctx;
    const shakeX = this.cam.shake > 0 ? (Math.random() - 0.5) * this.cam.shake : 0;
    const shakeY = this.cam.shake > 0 ? (Math.random() - 0.5) * this.cam.shake : 0;
    const cam = { x: this.cam.x + shakeX, y: this.cam.y + shakeY };
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);
    R.drawSky(ctx, cam, this.t);
    R.drawClouds(ctx, cam, this.t, this.world);
    R.drawFarIslands(ctx, cam, this.world);
    R.drawSea(ctx, cam, this.t);
    R.drawIslands(ctx, cam, this.world, this.t);
    R.drawLagoon(ctx, cam, this.world, this.t);
    R.drawPontoons(ctx, cam, this.world, this.t);
    R.drawSailors(ctx, cam, this.world, this.t);
    R.drawRings(ctx, cam, this.world, this.t);
    if (this.cameraMode === 'chase' || this.state === 'menu') {
      R.drawPlane(ctx, cam, this.plane, this.t);
    }
    R.drawParticles(ctx, cam, this.particles);
    R.drawGrade(ctx, this.t);
    if (this.cameraMode === 'cockpit' && this.state !== 'menu') {
      drawCockpit(ctx, this.plane, this.t);
    }
    if (this.state === 'menu') drawMenu(ctx, this, this.t);
    else if (this.state === 'paused') drawPaused(ctx);
    else if (this.state === 'over') drawEnd(ctx, this);
    else drawHUD(ctx, this);
  }

  frame(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000 || 0.016);
    this.last = now;
    this.update(dt);
    this.render();
    this.input.endFrame();
  }

  // Test hook: the automated checks read this, never the DOM.
  snapshot() {
    return {
      state: this.state,
      mission: this.mission.id,
      missionName: this.mission.name,
      score: this.score,
      combo: this.combo,
      ringsTaken: this.ringsTaken,
      sailorsPicked: this.sailorsPicked,
      crashed: this.plane.crashed,
      crashReason: this.plane.crashReason,
      onWater: this.plane.onWater,
      planeX: Math.round(this.plane.x),
      planeY: Math.round(this.plane.y),
      speed: Math.round(this.plane.vx),
      fuel: Math.round(this.plane.fuel),
      cameraMode: this.cameraMode,
      objective: this.objective,
      timeLeft: Math.round(this.timeLeft),
    };
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__senja = { game, snapshot: () => game.snapshot() };

// Audio needs a gesture; any key or click unlocks it.
window.addEventListener('keydown', () => game.audio.ensure(), { once: false });
window.addEventListener('pointerdown', () => game.audio.ensure());

function loop(now) {
  game.frame(now);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
