import { LINES } from './lines';

/** Pre-rendered race voices: decoded up front, so they play the instant they are asked for. */
const context = new AudioContext();
const output = context.createDynamicsCompressor(); // keeps every line at a similar loudness
output.connect(context.destination);
addEventListener('pointerdown', () => void context.resume());
addEventListener('keydown', () => void context.resume());

const buffers = new Map<string, AudioBuffer>();
let current: AudioBufferSourceNode | null = null;

async function load(name: string) {
  try {
    const file = await fetch(`/voice/${name}.mp3`);
    buffers.set(name, await context.decodeAudioData(await file.arrayBuffer()));
  } catch {
    // A missing clip only means that line stays silent.
  }
}

export async function preload() {
  await Promise.all([0, 1, 2, 3].map((n) => load(`count-${n}`)));
  for (const [category, list] of Object.entries(LINES)) {
    await Promise.all(list.map((_, i) => load(`${category}-${i}`)));
  }
}

export const playing = () => current !== null;

export function stopClip() {
  current?.stop();
  current = null;
}

export function play(name: string, rate = 1) {
  const buffer = buffers.get(name);
  if (!buffer) return;
  stopClip();
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate; // higher is squeakier, lower is deeper
  source.connect(output);
  source.onended = () => { if (current === source) current = null; };
  source.start();
  current = source;
}
