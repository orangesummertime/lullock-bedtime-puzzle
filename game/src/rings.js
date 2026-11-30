// The puzzle itself: three concentric moon rings, each carrying lantern stars, each with
// one rotation where its lanterns gather into the beam of moonlight. A ring turns only when
// the player turns it; when it drifts close to its target it settles there on its own, the
// scene dims one step, and the hum quiets one step. When all three rest, the breathing cue
// begins, then the goodnight screen. No score, no timer, no fail state.

import {
  BREATH_DELAY, BREATH_IN, BREATH_OUT, BREATHS, CENTER, FIELD,
  KEY_TURN_SPEED, RINGS, SNAP_EASE, SNAP_TOLERANCE, STEP,
} from './config.js';

export const EVENT_ALIGNED = 1;
export const EVENT_BREATH = 2;
export const EVENT_GOODNIGHT = 4;

export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_GOODNIGHT = 'goodnight';

/** Shortest signed distance between two angles, in (-PI, PI]. */
export function angleDifference(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** One ring: its angle, whether it has settled, and the lantern angles riding on it. */
function makeRing(spec, random) {
  // Lanterns sit at even spacing around the ring, with one lantern (index 0) the "moon
  // lantern": when the ring is aligned, that lantern stands at the top of the ring, in the beam.
  const lanterns = [];
  for (let i = 0; i < spec.lanterns; i += 1) {
    lanterns.push((i / spec.lanterns) * Math.PI * 2);
  }
  return {
    radius: spec.radius,
    lanterns,
    target: spec.target,
    // Scattered at the start: anywhere except near the target.
    angle: spec.target + Math.PI * 0.35 + random() * Math.PI * 1.1,
    settled: false,
    settling: 0,
  };
}

/** The background stars, placed once per session from the seed. */
function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    const x = random() * FIELD.width;
    const y = random() * FIELD.height * 0.92;
    const dx = x - CENTER.x;
    const dy = y - CENTER.y;
    // Keep the middle clear: the rings live there.
    if (Math.sqrt(dx * dx + dy * dy) < 330) continue;
    stars.push({ x, y, size: 0.6 + random() * 1.5, twinkle: random() * Math.PI * 2, speed: 0.2 + random() * 0.5 });
  }
  return stars;
}

export function createWorld(random) {
  const world = {
    rings: [],
    stars: [],
    selected: 1,
    aligned: 0,
    phase: PHASE_PLAY,
    breathTime: 0,
    breathPhase: 0,
    time: 0,
    restedBefore: false,
  };

  function reset() {
    world.rings = RINGS.map((spec) => makeRing(spec, random));
    world.stars = makeStars(random);
    world.selected = 1;
    world.aligned = 0;
    world.phase = PHASE_PLAY;
    world.breathTime = 0;
    world.breathPhase = 0;
    world.time = 0;
  }

  /** How dim the scene is, 0 (opening) to 1 (all rings rest). */
  function dim() {
    return world.aligned / RINGS.length;
  }

  /** Turn the selected ring by `delta` radians, from a drag or the arrow keys. */
  function turnSelected(delta) {
    if (world.phase !== PHASE_PLAY) return;
    const ring = world.rings[world.selected];
    if (ring.settled) return;
    ring.angle += delta;
  }

  function selectRing(index) {
    if (index >= 0 && index < world.rings.length) world.selected = index;
  }

  function cycleSelection(step) {
    world.selected = (world.selected + step + world.rings.length) % world.rings.length;
  }

  /** Advance one fixed step. `direction` is -1, 0 or 1 from the held arrow key. */
  function step(dt, direction) {
    let events = 0;
    world.time += dt;
    if (world.phase === PHASE_PLAY) {
      if (direction !== 0) turnSelected(direction * KEY_TURN_SPEED * dt);
      for (const ring of world.rings) {
        if (ring.settled) continue;
        const diff = angleDifference(ring.target, ring.angle);
        if (Math.abs(diff) <= SNAP_TOLERANCE) {
          // Ease into the exact target instead of snapping: nothing jumps in this game.
          ring.settling += dt * SNAP_EASE;
          const ease = Math.min(1, ring.settling);
          ring.angle = ring.target - diff * (1 - ease * ease * (3 - 2 * ease));
          if (ease >= 1) {
            ring.angle = ring.target;
            ring.settled = true;
            world.aligned += 1;
            events |= EVENT_ALIGNED;
            if (world.aligned === RINGS.length) {
              world.breathTime = 0;
            }
          }
        } else {
          ring.settling = 0;
        }
      }
      if (world.aligned === RINGS.length) {
        world.breathTime += dt;
        if (world.breathTime >= BREATH_DELAY) {
          world.phase = PHASE_BREATH;
          world.breathPhase = 0;
          events |= EVENT_BREATH;
        }
      }
    } else if (world.phase === PHASE_BREATH) {
      world.breathPhase += dt;
      const breathLength = BREATH_IN + BREATH_OUT;
      if (world.breathPhase >= breathLength * BREATHS) {
        world.phase = PHASE_GOODNIGHT;
        events |= EVENT_GOODNIGHT;
      }
    }
    return events;
  }

  reset();
  return {
    state: world,
    reset,
    dim,
    step,
    turnSelected,
    selectRing,
    cycleSelection,
    /** The ring (if any) under a point, for drag selection. */
    ringAt(x, y) {
      const dx = x - CENTER.x;
      const dy = y - CENTER.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      let best = -1;
      let bestGap = Infinity;
      for (let i = 0; i < world.rings.length; i += 1) {
        const gap = Math.abs(distance - world.rings[i].radius);
        if (gap < 42 && gap < bestGap) {
          best = i;
          bestGap = gap;
        }
      }
      return best;
    },
  };
}

/** The current breath: 'in' while the moon swells, 'out' while it shrinks, and how far
 *  through that half-breath (0 to 1) the cue has travelled. */
export function breathState(world) {
  const breathLength = BREATH_IN + BREATH_OUT;
  const within = world.breathPhase % breathLength;
  if (within < BREATH_IN) return { kind: 'in', progress: within / BREATH_IN };
  return { kind: 'out', progress: (within - BREATH_IN) / BREATH_OUT };
}
