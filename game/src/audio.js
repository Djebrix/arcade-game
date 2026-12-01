// Sound effects from WebAudio oscillators only: no audio files, no libraries, no network.
export function createSoundBank() {
  let context = null;
  let enabled = true;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      return context;
    } catch {
      return null;
    }
  }

  function beep({ type = 'sine', from = 440, to = null, seconds = 0.12, volume = 0.12, delay = 0 }) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, start);
      if (to !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds + 0.02);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  return {
    unlock() {
      ensureContext();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    shoot() {
      beep({ type: 'square', from: 880, to: 320, seconds: 0.07, volume: 0.05 });
    },
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      beep({ type: 'sine', from: base, to: base * 1.5, seconds: 0.1, volume: 0.1 });
      beep({ type: 'sine', from: base * 1.5, to: base * 2, seconds: 0.09, volume: 0.07, delay: 0.06 });
    },
    explosion() {
      beep({ type: 'sawtooth', from: 220, to: 40, seconds: 0.35, volume: 0.16 });
      beep({ type: 'triangle', from: 90, to: 30, seconds: 0.3, volume: 0.12, delay: 0.02 });
    },
    nearMiss() {
      beep({ type: 'sine', from: 1320, to: 1760, seconds: 0.08, volume: 0.09 });
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((freq, i) => {
        beep({ type: 'triangle', from: freq, seconds: 0.14, volume: 0.1, delay: i * 0.09 });
      });
    },
    gameOver() {
      [392, 311, 233, 175].forEach((freq, i) => {
        beep({ type: 'sawtooth', from: freq, to: freq * 0.9, seconds: 0.22, volume: 0.09, delay: i * 0.16 });
      });
    },
    launch() {
      beep({ type: 'sine', from: 262, to: 784, seconds: 0.25, volume: 0.1 });
    },
  };
}
