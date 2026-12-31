import { LINES, type Category } from './lines';
import { play, playing, stopClip } from './clips';
/** Voices from the browser's built-in speech engine. */
export const audio = { muted: false };

// Clear voices, best first. Joke and robot voices are excluded.
const NOVELTY = /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i;
const FEMALE = ['Samantha', 'Karen', 'Moira', 'Tessa', 'Google US English', 'Google UK English Female', 'Aria', 'Zira'];
const MALE = ['Daniel', 'Alex', 'Google UK English Male', 'Rishi', 'Guy', 'David', 'Aaron'];
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

const synth = 'speechSynthesis' in window ? window.speechSynthesis : undefined;
const voicesReady = new Promise<void>((resolve) => {
  if (!synth || synth.getVoices().length) return resolve();
  synth.addEventListener('voiceschanged', () => resolve(), { once: true });
  setTimeout(resolve, 2000);
});

let generation = 0, cancelledAt = 0;
/** Stops all speech, including lines still waiting to start. */
export function hush() {
  generation++;
  cancelledAt = performance.now();
  synth?.cancel();
  stopClip();
}

export function speak(text: string, female = true, pitch = 1, rate = 1, volume = 1, wild = false): Promise<void> {
  const mine = generation;
  const clean = text.replace(/[\p{Extended_Pictographic}*▸]/gu, '').replace(/\bATP\b/g, 'A T P').trim();
  if (audio.muted || !('speechSynthesis' in window) || !clean) {
    return new Promise((r) => setTimeout(r, 700 + text.length * 45));
  }
  return voicesReady.then(async () => {
  // Browsers clip speech that starts straight after a cancel.
  const settle = 250 - (performance.now() - cancelledAt);
  if (settle > 0) await new Promise((r) => setTimeout(r, settle));
  if (mine !== generation) return;
  const all = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en') && !NOVELTY.test(v.name)
    && !(female && /\b(male|daniel|alex|rishi|guy|david|aaron|arthur|gordon|tom|oliver)\b/i.test(v.name)));
  const good = (female ? FEMALE : MALE).flatMap((n) => all.filter((v) => v.name.includes(n)));
  const list = good.length ? good : all;
  const voice = list[Math.round(pitch * 20) % Math.min(3, list.length)] ?? null;

  // A silent word wakes the audio device, so the real first word is not swallowed.
  if (!speechSynthesis.speaking && !speechSynthesis.pending) {
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance('okay'), { voice, volume: 0, rate: 1.6 }));
  }
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 2500 + clean.length * 100);
    // Each sentence gets its own tone, which also adds natural pauses.
    const parts = clean.match(/[^.!?…]+[.!?…]*/g) ?? [clean];
    parts.forEach((part, i) => {
      const excited = part.endsWith('!'), asking = part.endsWith('?'), dramatic = part.endsWith('…');
      const u = new SpeechSynthesisUtterance(part.trim());
      Object.assign(u, {
        voice, lang: voice?.lang ?? 'en-US', volume,
        pitch: (wild ? pitch : clamp(pitch, 0.85, 1.2)) + (excited ? 0.12 : asking ? 0.07 : dramatic ? -0.08 : 0),
        rate: (wild ? rate : clamp(rate, 0.92, 1.08)) * (excited ? 1.05 : dramatic ? 0.85 : 0.97),
      });
      if (i === parts.length - 1) u.onend = u.onerror = () => { clearTimeout(timer); resolve(); };
      speechSynthesis.speak(u);
    });
  });
  });
}

// Playback speeds: deep, normal and squeaky.
const RATES = [0.86, 1, 1, 1.12, 1.24];

/** Picks a fresh line for the moment, with cooldowns and a long no-repeat memory. */
export function createDirector() {
  const caption = document.querySelector<HTMLElement>('#chatter')!;
  let recent: string[] = [];
  try { recent = JSON.parse(sessionStorage.getItem('said') ?? '[]'); } catch { /* storage is optional */ }
  const lastUsed: Partial<Record<Category, number>> = {};
  let quietUntil = 0;

  return (category: Category, now: number, urgent = false) => {
    if (!urgent && (now < quietUntil || now - (lastUsed[category] ?? -99) < 14 || playing())) return;
    const fresh = LINES[category].filter((l) => !recent.includes(l));
    // If a category is used up, take the one heard longest ago.
    const line = fresh.length
      ? fresh[Math.floor(Math.random() * fresh.length)]
      : [...LINES[category]].sort((a, b) => recent.indexOf(a) - recent.indexOf(b))[0];
    recent = [...recent.filter((l) => l !== line), line].slice(-90);
    try { sessionStorage.setItem('said', JSON.stringify(recent)); } catch { /* optional */ }
    lastUsed[category] = now;
    quietUntil = now + 3.5 + Math.random() * 2;
    caption.textContent = line;
    setTimeout(() => { if (caption.textContent === line) caption.textContent = ''; }, 3500);
    if (!audio.muted) play(`${category}-${LINES[category].indexOf(line)}`, RATES[Math.floor(Math.random() * RATES.length)]);
  };
}
