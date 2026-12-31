import { LINES } from './lines';
import { DUO, type Category } from './duo';
import { play, playing, stopClip } from './clips';
import { cast, clipKey } from './script';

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
    // Mostly the crowd's jokes; now and then your own two characters.
    const crowd = (LINES as Record<string, string[]>)[category] ?? [];
    const pool = crowd.length && Math.random() < 0.75 ? crowd : DUO[category];
    const fresh = pool.filter((l) => !recent.includes(l));
    // If a category is used up, take the one heard longest ago.
    const line = fresh.length
      ? fresh[Math.floor(Math.random() * fresh.length)]
      : [...pool].sort((a, b) => recent.indexOf(a) - recent.indexOf(b))[0];
    recent = [...recent.filter((l) => l !== line), line].slice(-90);
    try { sessionStorage.setItem('said', JSON.stringify(recent)); } catch { /* optional */ }
    lastUsed[category] = now;
    quietUntil = now + 3.5 + Math.random() * 2;
    caption.textContent = line;
    setTimeout(() => { if (caption.textContent === line) caption.textContent = ''; }, 3500);
    const i = crowd.indexOf(line);
    if (i >= 0) play(`${category}-${i}`, RATES[Math.floor(Math.random() * RATES.length)]);
    else play(clipKey(DUO[category].indexOf(line) < 3 ? cast.mom : 'dad', line));
  };
}
