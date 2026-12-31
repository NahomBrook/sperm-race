import { context, master, musicBus } from './clips';

/** Original music and effects made in code: no files, no licences. */
function tone(freq: number, at: number, length: number, type: OscillatorType, volume: number, out: AudioNode = master, slide = 1) {
  const osc = context.createOscillator(), gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}
const noise = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
noise.getChannelData(0).forEach((_, i, a) => (a[i] = Math.random() * 2 - 1));
function hiss(at: number, length: number, volume: number, cutoff: number, out: AudioNode = master) {
  const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
  source.buffer = noise;
  filter.type = 'highpass';
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(at);
  source.stop(at + length);
}
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const run = (notes: number[], gap: number, type: OscillatorType, volume: number, length = 0.3) =>
  notes.forEach((n, i) => tone(hz(n), context.currentTime + i * gap, length, type, volume));

export const sfx = {
  pop: () => tone(520, context.currentTime, 0.09, 'sine', 0.12, master, 1.8),
  wink: () => run([84, 88, 91, 96], 0.07, 'triangle', 0.09),
  tada: () => { run([60, 64, 67], 0, 'sawtooth', 0.06, 0.2); setTimeout(() => run([65, 69, 72, 77], 0, 'sawtooth', 0.07, 1), 220); },
  womp: () => [55, 54, 53, 52].forEach((n, i) => tone(hz(n), context.currentTime + i * 0.36, i === 3 ? 0.9 : 0.32, 'sawtooth', 0.1, master, 0.96)),
  atp: () => run([72, 76, 79, 84], 0.04, 'square', 0.05, 0.12),
  hit: () => { tone(160, context.currentTime, 0.3, 'sine', 0.5, master, 0.25); hiss(context.currentTime, 0.2, 0.25, 700); },
};

let track: 'talk' | 'race' | null = null, step = 0, next = 0, heat = 0;
const TALK = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]];
const RACE = [50, 50, 46, 48];

// Schedules notes slightly ahead of time, so the beat never stutters when the game is busy.
setInterval(() => {
  if (!track || context.state !== 'running') return;
  const beat = 60 / (track === 'talk' ? 92 : 136 + heat * 24) / 2;
  if (next < context.currentTime) next = context.currentTime + 0.05;
  while (next < context.currentTime + 0.15) {
    const i = step % 8, bar = Math.floor(step / 8) % 4;
    if (track === 'talk') {
      const chord = TALK[bar];
      if (i === 0 || i === 3) chord.forEach((n) => tone(hz(n), next, 0.7, 'triangle', 0.025, musicBus));
      if (i % 2 === 0) tone(hz(chord[[0, 2, 1, 2][i / 2]] - 24), next, 0.3, 'sine', 0.1, musicBus);
      if (i % 2) hiss(next, 0.05, 0.02, 6000, musicBus);
    } else {
      const root = RACE[bar];
      if (i % 2 === 0) tone(120, next, 0.14, 'sine', 0.22, musicBus, 0.35);
      if (i === 2 || i === 6) hiss(next, 0.14, 0.09, 1500, musicBus);
      hiss(next, 0.03, 0.03, 8000, musicBus);
      tone(hz(root - 12 + (i % 4 === 3 ? 12 : 0)), next, 0.16, 'sawtooth', 0.04, musicBus);
      if (i === 0) [0, 7, 15].forEach((n) => tone(hz(root + 12 + n), next, beat * 7, 'sawtooth', 0.012 + heat * 0.012, musicBus));
      if (heat > 0.6) tone(hz(root + 24 + [0, 3, 7, 12][i % 4]), next, 0.1, 'square', 0.015, musicBus);
    }
    step++;
    next += beat;
  }
}, 30);

export const music = (name: typeof track) => { if (track !== name) { track = name; step = 0; heat = 0; } };
export const intensity = (x: number) => (heat = x);
