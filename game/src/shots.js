// The screenshot scenes behind ?shot=start|mid|late|breath. Each one sets the rings to a
// real state of the puzzle — scattered, one ring settled, two rings settled, or all three
// settled with the breathing cue under way — so the frame is what the game really looks like
// at that moment, and the same seed always gives the same frame.

import { BREATH_IN, RINGS } from './config.js';
import { PHASE_BREATH } from './rings.js';

/** Scatter a ring far from its target, the way a fresh session starts. */
function scatter(ring, index) {
  ring.angle = ring.target + Math.PI * (0.5 + index * 0.45);
  ring.settled = false;
  ring.settling = 0;
}

/**
 * Set `world` to the named scene (start, mid, late or breath; any other name is start).
 * Returns the phase to draw.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'mid' || name === 'late') {
    const settledCount = name === 'mid' ? 1 : 2;
    for (let i = 0; i < state.rings.length; i += 1) {
      const ring = state.rings[i];
      if (i < settledCount) {
        ring.angle = ring.target;
        ring.settled = true;
      } else {
        scatter(ring, i);
      }
    }
    state.aligned = settledCount;
    state.selected = settledCount;
    return state.phase;
  }
  if (name === 'breath') {
    for (const ring of state.rings) {
      ring.angle = ring.target;
      ring.settled = true;
    }
    state.aligned = RINGS.length;
    state.phase = PHASE_BREATH;
    // Halfway through the first slow breath in: the moon circle is large and swelling.
    state.breathPhase = BREATH_IN * 0.55;
    return state.phase;
  }
  // start: every ring scattered, nothing settled, the bright opening.
  for (let i = 0; i < state.rings.length; i += 1) scatter(state.rings[i], i);
  state.aligned = 0;
  state.selected = 1;
  return state.phase;
}
