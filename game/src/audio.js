// Sound, WebAudio only, no audio files: a soft low hum that drones through the session and
// a faint chime each time a ring settles. The hum's volume fades as the scene dims, so the
// game gets quieter as it gets darker. Audio starts only after the player's first gesture,
// as browsers require.

export function createAudio() {
  let context = null;
  let humGain = null;
  let master = null;
  let started = false;

  /** Build the audio graph on the first user gesture; safe to call more than once. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);
      humGain = context.createGain();
      humGain.gain.value = 0.0;
      humGain.connect(master);
      // Two low sines, a fifth apart and slightly detuned, so the hum breathes a little.
      const tones = [
        { frequency: 110, gain: 0.5 },
        { frequency: 164.81, gain: 0.28 },
        { frequency: 55, gain: 0.3 },
      ];
      for (const tone of tones) {
        const oscillator = context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = tone.frequency;
        oscillator.detune.value = (Math.random() - 0.5) * 4;
        const gain = context.createGain();
        gain.gain.value = tone.gain;
        oscillator.connect(gain);
        gain.connect(humGain);
        oscillator.start();
      }
      // A slow swell keeps the drone from sounding flat.
      const swell = context.createOscillator();
      swell.type = 'sine';
      swell.frequency.value = 0.07;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.05;
      swell.connect(swellGain);
      swellGain.connect(humGain.gain);
      swell.start();
      humGain.gain.linearRampToValueAtTime(0.05, context.currentTime + 3);
      started = true;
    } catch {
      // No audio in this browser: the game stays silent and still works.
      context = null;
    }
  }

  /** Set the hum's level from the scene's dim: 1 at the bright opening, 0.25 at full rest. */
  function setDim(dim) {
    if (!context || !humGain) return;
    const level = 0.05 * (1 - dim * 0.75);
    humGain.gain.setTargetAtTime(level, context.currentTime, 1.2);
  }

  /** One faint chime: a high sine and its fifth, both fading slowly away. */
  function chime() {
    if (!context || !master) return;
    const now = context.currentTime;
    for (const [frequency, level] of [[880, 0.05], [1318.5, 0.025]]) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now);
      oscillator.stop(now + 3.6);
    }
  }

  return { ensure, setDim, chime };
}
