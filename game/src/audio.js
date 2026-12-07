// Synthesised match audio: crowd bed, kicks, whistle, posts and goal roar. No audio files.
export function createMatchAudio() {
  let context = null, crowdGain = null, muted = false;
  function ensureContext() {
    if (context) { if (context.state === "suspended") context.resume(); return context; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      data[i] = last * 3.2;
    }
    const source = context.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = 720; filter.Q.value = 0.45;
    crowdGain = context.createGain(); crowdGain.gain.value = 0.035;
    source.connect(filter).connect(crowdGain).connect(context.destination);
    source.start();
    return context;
  }
  function tone(freq, duration, type = "sine", volume = 0.12, slideTo = null) {
    if (muted || !ensureContext()) return;
    const osc = context.createOscillator(), gain = context.createGain();
    const now = context.currentTime;
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(now); osc.stop(now + duration + 0.02);
  }
  function noiseBurst(duration, volume, frequency) {
    if (muted || !ensureContext()) return;
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource(); source.buffer = buffer;
    const filter = context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = frequency;
    const gain = context.createGain(); gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
  }
  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.035; return muted; },
    get muted() { return muted; },
    setCrowdExcitement(level) {
      if (crowdGain && !muted) crowdGain.gain.setTargetAtTime(0.03 + level * 0.11, context.currentTime, 0.35);
    },
    kick(power = 0.5) { noiseBurst(0.09, 0.12 + power * 0.16, 520); tone(92, 0.1, "sine", 0.1 + power * 0.1, 48); },
    tackle() { noiseBurst(0.14, 0.16, 900); },
    post() { tone(1180, 0.5, "triangle", 0.14, 940); tone(1760, 0.32, "sine", 0.06, 1500); },
    whistle(long = false) {
      const blasts = long ? [0, 0.28, 0.56] : [0];
      for (const delay of blasts) setTimeout(() => tone(2350, long ? 0.42 : 0.18, "square", 0.045, 2280), delay * 1000);
    },
    cheer() {
      noiseBurst(1.6, 0.32, 1600);
      [523, 659, 784].forEach((freq, i) => setTimeout(() => tone(freq, 0.5, "triangle", 0.07), i * 110));
    },
    groan() { tone(220, 0.7, "sawtooth", 0.035, 150); noiseBurst(0.7, 0.1, 700); },
    ui() { tone(660, 0.08, "triangle", 0.06, 880); },
  };
}
