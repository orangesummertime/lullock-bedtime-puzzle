// Drawing only: the world's state in, pixels out. The 1280x800 playfield is scaled to fit
// the window and centred, the margin filled with the backdrop colour. Everything is drawn in
// code: a dusk gradient, a twinkling starfield, a crescent moon, three rings of lantern stars,
// and the beam of moonlight the lanterns gather into. Each settled ring dims the scene one
// step; the glow pass is drawn after the dim, so the moonlight still shines through the dark.

import { CENTER, FIELD, FONT, PALETTE, SANS } from './config.js';
import { breathState, PHASE_BREATH, PHASE_GOODNIGHT, PHASE_PLAY } from './rings.js';

export const SCREEN_PLAY = PHASE_PLAY;
export const SCREEN_BREATH = PHASE_BREATH;
export const SCREEN_GOODNIGHT = PHASE_GOODNIGHT;

const MOON = { x: 150, y: 108, radius: 46 };
const GATE = { x: CENTER.x, y: 26 };

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(state, dim) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // A faint warm horizon glow, low down, that fades as the night deepens.
    const horizon = context.createRadialGradient(
      CENTER.x, FIELD.height, 60, CENTER.x, FIELD.height, 720,
    );
    horizon.addColorStop(0, `rgba(120, 84, 140, ${0.5 * (1 - dim)})`);
    horizon.addColorStop(1, 'rgba(120, 84, 140, 0)');
    context.fillStyle = horizon;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars, twinkling slowly, dimming a little as the scene darkens.
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * star.speed + star.twinkle);
      context.globalAlpha = twinkle * (1 - dim * 0.45);
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(dim) {
    // Crescent moon: a bright disc with a dusk-coloured disc cut from its edge.
    const glow = context.createRadialGradient(MOON.x, MOON.y, 10, MOON.x, MOON.y, 130);
    glow.addColorStop(0, `rgba(246, 217, 160, ${0.35 * (1 - dim * 0.5)})`);
    glow.addColorStop(1, 'rgba(246, 217, 160, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(MOON.x, MOON.y, 130, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.moonCore;
    context.beginPath();
    context.arc(MOON.x, MOON.y, MOON.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyTop;
    context.beginPath();
    context.arc(MOON.x + 20, MOON.y - 10, MOON.radius * 0.92, 0, Math.PI * 2);
    context.fill();
  }

  /** The small glowing gate at the top of the field, where the beam gathers. */
  function drawGate(dim) {
    const glow = context.createRadialGradient(GATE.x, GATE.y, 2, GATE.x, GATE.y, 60);
    glow.addColorStop(0, `rgba(242, 201, 121, ${0.5 * (1 - dim * 0.3)})`);
    glow.addColorStop(1, 'rgba(242, 201, 121, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(GATE.x, GATE.y, 60, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.beam;
    context.globalAlpha = 0.7;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(GATE.x, GATE.y + 14, 14, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawRings(state, dim) {
    for (let i = 0; i < state.rings.length; i += 1) {
      const ring = state.rings[i];
      const selected = i === state.selected && state.phase === PHASE_PLAY;
      context.strokeStyle = selected ? PALETTE.ringSelected : PALETTE.ring;
      context.globalAlpha = selected ? 0.95 : 0.55 + dim * 0.1;
      context.lineWidth = selected ? 3 : 2;
      context.beginPath();
      context.arc(CENTER.x, CENTER.y, ring.radius, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
      // The ring's name, set beside it, so the player always knows which ring is selected.
      const names = ['inner', 'middle', 'outer'];
      text(
        `${names[i]} ring${selected ? '  ·  selected' : ''}`,
        CENTER.x + ring.radius + 16, CENTER.y - ring.radius + 8, 15,
        selected ? PALETTE.ringSelected : PALETTE.muted, 'left', SANS,
      );
      for (let j = 0; j < ring.lanterns.length; j += 1) {
        const angle = ring.lanterns[j] + ring.angle;
        const x = CENTER.x + Math.cos(angle) * ring.radius;
        const y = CENTER.y + Math.sin(angle) * ring.radius;
        const moonLantern = j === 0;
        const size = moonLantern ? 7 : 5;
        if (ring.settled) {
          context.fillStyle = PALETTE.lanternLit;
          context.globalAlpha = 0.95;
        } else {
          context.fillStyle = PALETTE.lanternDim;
          context.globalAlpha = 0.75;
        }
        context.beginPath();
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = 1;
        if (moonLantern) {
          context.strokeStyle = ring.settled ? PALETTE.lanternLit : PALETTE.lanternDim;
          context.lineWidth = 1.5;
          context.beginPath();
          context.arc(x, y, size + 5, 0, Math.PI * 2);
          context.stroke();
        }
      }
    }
  }

  /** The beam of moonlight: for each settled ring, a soft column rising from the ring's
   *  top lantern to the gate. Drawn twice — once under the dim, once over it, so it glows. */
  function drawBeams(state, strength) {
    if (strength <= 0) return;
    context.save();
    context.globalCompositeOperation = 'lighter';
    for (const ring of state.rings) {
      if (!ring.settled) continue;
      const topX = CENTER.x;
      const topY = CENTER.y - ring.radius;
      const gradient = context.createLinearGradient(0, topY, 0, 0);
      gradient.addColorStop(0, `rgba(242, 201, 121, ${0.5 * strength})`);
      gradient.addColorStop(1, `rgba(242, 201, 121, ${0.08 * strength})`);
      context.fillStyle = gradient;
      context.fillRect(topX - 14, 0, 28, topY);
    }
    context.restore();
  }

  function drawPlayText(state, dim) {
    text('Lullock', CENTER.x, 92, 46, PALETTE.text, 'center', FONT);
    text('turn the moon rings to rest', CENTER.x, 122, 20, PALETTE.muted, 'center', SANS);
    const rested = state.aligned;
    const line = rested === 0
      ? 'Drag a ring, or use ← → on the selected ring · Tab or 1 2 3 to choose a ring'
      : rested === 1
        ? 'one ring rests — the night grows a little darker, a little quieter'
        : rested === 2
          ? 'two rings rest — almost there, keep turning, slowly'
          : 'all three rings rest…';
    text(line, CENTER.x, FIELD.height - 34, 19, PALETTE.muted, 'center', SANS);
    if (state.restedBefore && rested === 0) {
      text('welcome back', CENTER.x, FIELD.height - 62, 16, PALETTE.muted, 'center', SANS);
    }
  }

  function drawBreath(state) {
    const breath = breathState(state);
    const eased = smooth(breath.progress);
    // The moon circle swells as you breathe in, shrinks as you breathe out.
    const radius = breath.kind === 'in' ? 90 + eased * 100 : 190 - eased * 100;
    const glow = context.createRadialGradient(CENTER.x, CENTER.y, radius * 0.4, CENTER.x, CENTER.y, radius * 1.8);
    glow.addColorStop(0, 'rgba(246, 217, 160, 0.28)');
    glow.addColorStop(1, 'rgba(246, 217, 160, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(CENTER.x, CENTER.y, radius * 1.8, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.breath;
    context.globalAlpha = 0.85;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(CENTER.x, CENTER.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    text(
      breath.kind === 'in' ? 'breathe in…' : 'breathe out…',
      CENTER.x, CENTER.y + 8, 40, PALETTE.breath, 'center', FONT,
    );
    text('three slow breaths, then sleep', CENTER.x, FIELD.height - 60, 19, PALETTE.muted, 'center', SANS);
    const dots = Math.floor(state.breathPhase / (4 + 4)) + 1;
    text('· '.repeat(Math.min(dots, 3)).trim(), CENTER.x, FIELD.height - 34, 19, PALETTE.muted, 'center', SANS);
  }

  function drawGoodnight() {
    context.fillStyle = PALETTE.moonCore;
    context.globalAlpha = 0.9;
    context.beginPath();
    context.arc(CENTER.x, CENTER.y - 70, 34, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    text('goodnight', CENTER.x, CENTER.y + 30, 52, PALETTE.text, 'center', FONT);
    text('the rings rest. sleep well.', CENTER.x, CENTER.y + 66, 20, PALETTE.muted, 'center', SANS);
    text('press R to begin again', CENTER.x, FIELD.height - 40, 17, PALETTE.muted, 'center', SANS);
  }

  /** Paint one frame: the night, then the dim, then the light that shines through it. */
  function draw(state) {
    const dim = state.aligned / state.rings.length;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (state.phase === PHASE_BREATH || state.phase === PHASE_GOODNIGHT) {
      context.fillStyle = '#070712';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      for (const star of state.stars) {
        const twinkle = 0.4 + 0.3 * Math.sin(state.time * star.speed + star.twinkle);
        context.globalAlpha = twinkle * 0.5;
        context.fillStyle = PALETTE.star;
        context.beginPath();
        context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      if (state.phase === PHASE_BREATH) drawBreath(state);
      else drawGoodnight();
      return;
    }
    drawSky(state, dim);
    drawMoon(dim);
    drawGate(dim);
    drawRings(state, dim);
    drawBeams(state, 0.55);
    // The dim: one step of night for each ring that has settled.
    if (dim > 0) {
      context.fillStyle = `rgba(6, 6, 18, ${(dim * 0.55).toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // The glow pass, over the dim: the beam and the settled lanterns keep shining.
    drawBeams(state, 0.9);
    for (const ring of state.rings) {
      if (!ring.settled) continue;
      for (let j = 0; j < ring.lanterns.length; j += 1) {
        const angle = ring.lanterns[j] + ring.angle;
        const x = CENTER.x + Math.cos(angle) * ring.radius;
        const y = CENTER.y + Math.sin(angle) * ring.radius;
        const glow = context.createRadialGradient(x, y, 1, x, y, 16);
        glow.addColorStop(0, 'rgba(255, 217, 138, 0.5)');
        glow.addColorStop(1, 'rgba(255, 217, 138, 0)');
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y, 16, 0, Math.PI * 2);
        context.fill();
      }
    }
    drawPlayText(state, dim);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
