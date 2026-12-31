import { LINES } from './lines';

/** All audio goes through one Web Audio graph, so nothing lags and one switch mutes it all. */
export const context = new AudioContext({ latencyHint: 'interactive' });
export const master = context.createGain();
master.connect(context.destination);
export const musicBus = context.createGain();
musicBus.connect(master);
const voiceBus = context.createDynamicsCompressor();
voiceBus.connect(master);
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => void context.resume());

const ready = new Map<string, AudioBuffer>();
const pending = new Map<string, Promise<void>>();
let current: AudioBufferSourceNode | null = null;

export function load(name: string) {
  let job = pending.get(name);
  if (!job) {
    job = fetch(`/voice/${name}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => void ready.set(name, buffer))
      .catch(() => void pending.delete(name)); // that line stays silent; try again later
    pending.set(name, job);
  }
  return job;
}

export async function preload() {
  await Promise.all([0, 1, 2, 3].map((n) => load(`count-${n}`)));
  for (const [category, list] of Object.entries(LINES)) await Promise.all(list.map((_, i) => load(`${category}-${i}`)));
}

export const playing = () => current !== null;

export function stopClip() {
  current?.stop();
  current = null;
  musicBus.gain.setTargetAtTime(1, context.currentTime, 0.2);
}

/** Plays a loaded clip at once and resolves when it ends. Music ducks underneath. */
export function play(name: string, rate = 1): Promise<void> {
  const buffer = ready.get(name);
  if (!buffer) return new Promise((r) => setTimeout(r, 1200));
  stopClip();
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  source.connect(voiceBus);
  musicBus.gain.setTargetAtTime(0.3, context.currentTime, 0.05);
  current = source;
  return new Promise((resolve) => {
    source.onended = () => {
      if (current === source) { current = null; musicBus.gain.setTargetAtTime(1, context.currentTime, 0.2); }
      resolve();
    };
    source.start();
  });
}
