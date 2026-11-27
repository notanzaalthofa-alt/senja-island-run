// Arcade seaplane physics: throttle, lift, stall sink, water drag,
// wind gusts, and the crash / soft-landing rules. No rendering here.
import { WORLD, PLANE } from './config.js';

export function newPlane(mission) {
  return {
    x: PLANE.startX,
    y: WORLD.waterY, // sitting on the water
    vx: 0,
    vy: 0,
    pitch: 0, // radians; positive = nose up
    bank: 0, // visual roll from rudder
    throttle: 0,
    fuel: mission.fuel,
    onWater: true,
    crashed: false,
    crashReason: '',
    airborne: false,
    spray: 0, // 0..1 water-spray intensity for the renderer
  };
}

// One physics step. `input` is {up,down,left,right,throttleUp,throttleDown}.
// `gust` is the current wind vertical push (-1..1). Returns events:
// [{type:'takeoff'|'touchdown'|'crash'|'splash', ...}] for sound/particles.
export function stepPlane(p, input, dt, world, gust, now) {
  const events = [];
  if (p.crashed) return events;

  // Throttle: W/S, eases toward its target so the engine feels weighty.
  if (input.throttleUp) p.throttle = Math.min(1, p.throttle + dt * 0.9);
  if (input.throttleDown) p.throttle = Math.max(0, p.throttle - dt * 1.1);

  // Pitch: Up climbs, Down descends; the nose eases back to level alone.
  if (input.up) p.pitch += PLANE.pitchRate * dt;
  else if (input.down) p.pitch -= PLANE.pitchRate * dt;
  else p.pitch += (0 - p.pitch) * Math.min(1, dt * 0.8);
  p.pitch = Math.max(-PLANE.maxPitch, Math.min(PLANE.maxPitch, p.pitch));

  // Rudder: A/D banks the plane; a banked turn scrubs a little speed
  // and adds a touch of drift, which is what makes rings feel earned.
  let bankTarget = 0;
  if (input.left) bankTarget = -0.5;
  if (input.right) bankTarget = 0.5;
  p.bank += (bankTarget - p.bank) * Math.min(1, dt * 6);

  // Speed chases the throttle target; water drag is brutal until takeoff.
  // With no fuel the engine is dead: the plane coasts to a stop.
  const targetSpeed = p.fuel <= 0 ? 0 : PLANE.minSpeed + p.throttle * (PLANE.maxSpeed - PLANE.minSpeed);
  const drag = p.onWater ? 1.6 : 0.8;
  p.vx += (targetSpeed - p.vx) * Math.min(1, dt * drag);
  p.vx -= Math.abs(p.bank) * 22 * dt; // bank scrub

  // Vertical motion: lift from speed + pitch, sink when slow, wind gusts.
  const lift = Math.sin(p.pitch) * p.vx;
  const stallSink = p.vx < 110 ? (110 - p.vx) * 0.9 : 0;
  const vyTarget = -lift + stallSink + gust * 34;
  p.vy += (vyTarget - p.vy) * Math.min(1, dt * 3.2);

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(60, Math.min(WORLD.length - 60, p.x));
  if (p.y < WORLD.ceiling) { p.y = WORLD.ceiling; p.vy = Math.max(0, p.vy); }

  // While floating, the hull stays glued to the water until takeoff.
  if (p.onWater) {
    p.y = WORLD.waterY;
    p.vy = 0;
  }

  // Fuel burn follows the throttle.
  const burn = PLANE.fuelBurnIdle + p.throttle * (PLANE.fuelBurnFull - PLANE.fuelBurnIdle);
  p.fuel = Math.max(0, p.fuel - burn * dt);

  // Water spray while skimming: fast on the water, or just touched down.
  p.spray = p.onWater ? Math.min(1, p.vx / 200) : 0;

  // Takeoff: fast enough and nose up while on the water. Lift the hull
  // clear of the surface with an initial climb, or the very next frame
  // would read y == waterY as a touchdown again.
  if (p.onWater && p.vx > PLANE.takeoffSpeed && p.pitch > 0.12) {
    p.onWater = false;
    p.airborne = true;
    p.y = WORLD.waterY - 4;
    p.vy = Math.min(p.vy, -60);
    events.push({ type: 'takeoff' });
  }

  // Water contact: only when actually descending onto the surface.
  // A plane that just took off (vy <= 0) is leaving, not landing.
  if (!p.onWater && p.y >= WORLD.waterY && p.vy > 0) {
    p.y = WORLD.waterY;
    const sink = p.vy;
    const steep = p.pitch < -PLANE.crashPitch;
    if (sink > PLANE.crashSink || steep) {
      p.crashed = true;
      p.crashReason = steep ? 'Nose-down into the sea' : 'Hit the water too hard';
      events.push({ type: 'crash', reason: p.crashReason });
    } else {
      const wasAirborne = p.airborne;
      p.onWater = true;
      p.vy = 0;
      p.pitch *= 0.4;
      events.push({ type: 'touchdown', soft: Math.abs(sink) <= PLANE.softSink, sink: Math.abs(sink) });
      if (wasAirborne) p.airborne = false;
    }
  }

  // Island collision: the plane is a point against each island's hill.
  if (!p.crashed && !p.onWater) {
    for (const isl of world.islands) {
      if (p.x > isl.x - 10 && p.x < isl.x + isl.w + 10) {
        const top = world.islandTopAt(isl, p.x);
        if (p.y > top - 6) {
          p.crashed = true;
          p.crashReason = 'Clipped an island';
          events.push({ type: 'crash', reason: p.crashReason });
          break;
        }
      }
    }
  }

  // Out of fuel while airborne: the engine quits and the plane glides down.
  if (p.fuel <= 0 && p.throttle > 0) {
    p.throttle = 0;
    events.push({ type: 'flameout' });
  }

  // Ran out of fuel and stopped dead on the water far from anywhere.
  if (p.fuel <= 0 && p.onWater && p.vx < 12) {
    p.crashed = true;
    p.crashReason = 'Out of fuel, adrift at sea';
    events.push({ type: 'crash', reason: p.crashReason });
  }

  return events;
}
