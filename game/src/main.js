// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves through three phases: play, the breathing cue, and goodnight.
//
// ?seed=N fixes the starfield and the scattered opening. ?shot=start|mid|late|breath
// (with &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { RESTED_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_ALIGNED, EVENT_GOODNIGHT, PHASE_GOODNIGHT } from './rings.js';
import { ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readRested() {
  try {
    return window.localStorage.getItem(RESTED_KEY) === '1';
  } catch {
    return false;
  }
}

function saveRested() {
  try {
    window.localStorage.setItem(RESTED_KEY, '1');
  } catch {
    // Storage can be off (private windows): the welcome-back line then never shows.
  }
}

world.state.restedBefore = readRested();

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world, () => audio.ensure());
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the phase changes.
  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && world.state.phase === PHASE_GOODNIGHT) {
      world.reset();
      world.state.restedBefore = true;
      announce('A new night. Turn the moon rings to rest.');
    }
  }

  function step() {
    const events = world.step(STEP, input.direction());
    if (events & EVENT_ALIGNED) {
      audio.chime();
      audio.setDim(world.dim());
      const count = world.state.aligned;
      announce(
        count === 1 ? 'One ring rests. The night grows darker and quieter.'
        : count === 2 ? 'Two rings rest. One more.'
        : 'All three rings rest. Breathe.',
      );
    }
    if (events & EVENT_GOODNIGHT) {
      saveRested();
      announce('Goodnight. The rings rest. Sleep well.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world.state);
  }

  // Leaving the tab pauses the hum's swell, not the game: there is nothing to lose here.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.setDim(world.dim());
  });

  announce('Lullock. Drag a ring, or use the arrow keys on the selected ring. Turn the moon rings to rest.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
