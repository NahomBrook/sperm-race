import { LINES, type Category } from './lines';
import { play, playing, stopClip } from './clips';

export const audio = { muted: false };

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
    play(`${category}-${LINES[category].indexOf(line)}`, RATES[Math.floor(Math.random() * RATES.length)]);
  };
}
