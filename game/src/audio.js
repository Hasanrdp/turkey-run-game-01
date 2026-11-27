// All sound is synthesised with WebAudio: no audio files, nothing over the
// network. The context is created on the first user gesture, so the game
// stays silent until the player starts it.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** A short tone: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, gainValue, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  /** A burst of filtered noise, for thuds and smashes. */
  function noise(seconds, gainValue, lowpass, when = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }

  return {
    /** Unlock the context from a user gesture. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 620, 0.16, 'sine', 0.16);
    },
    dash() {
      noise(0.18, 0.12, 2400);
      tone(500, 900, 0.14, 'sawtooth', 0.05);
    },
    coin(golden) {
      tone(golden ? 1180 : 880, golden ? 1560 : 1320, 0.12, 'sine', 0.14);
      tone(golden ? 1560 : 1320, golden ? 2090 : 1760, 0.14, 'sine', 0.1, 0.07);
    },
    smash() {
      noise(0.16, 0.2, 900);
      tone(180, 60, 0.18, 'triangle', 0.16);
    },
    hit() {
      noise(0.25, 0.28, 500);
      tone(160, 50, 0.3, 'sawtooth', 0.18);
    },
    throwKnife() {
      tone(900, 300, 0.12, 'sawtooth', 0.05);
    },
    gobble() {
      // The turkey's own call: a quick run of descending clucks.
      for (let i = 0; i < 5; i += 1) tone(420 - i * 40, 260 - i * 30, 0.09, 'square', 0.07, i * 0.09);
    },
    stage() {
      tone(523, 523, 0.12, 'triangle', 0.12);
      tone(659, 659, 0.12, 'triangle', 0.12, 0.12);
      tone(784, 784, 0.2, 'triangle', 0.12, 0.24);
    },
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, freq, 0.22, 'triangle', 0.14, i * 0.14));
      tone(1319, 1319, 0.4, 'triangle', 0.12, 0.58);
    },
    lose() {
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, freq * 0.9, 0.25, 'sawtooth', 0.1, i * 0.18));
    },
  };
}
