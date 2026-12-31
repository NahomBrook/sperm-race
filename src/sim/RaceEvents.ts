import type { createDirector } from '../ui/voice';

interface Snapshot { t: number; rank: number; s: number; leader: number; boost: number; missed: number; speed: number; notice: string }

/** Watches the race and asks the director for a fitting line. */
export function createRaceEvents(say: ReturnType<typeof createDirector>) {
  let prev: Snapshot | undefined, mark = { t: 0, rank: 0 }, lastVoice = 0;
  const done = new Set<string>();
  const once = (key: 'START' | 'FINAL' | 'NEAR_EGG' | 'PHOTO', now: number) => {
    if (!done.has(key)) { done.add(key); say(key, now, true); lastVoice = now; }
  };

  return (now: Snapshot) => {
    const { t, rank, s } = now;
    once('START', t);
    if (s > 800) once('FINAL', t);
    if (s > 930) once('NEAR_EGG', t);
    if (s > 950 && Math.abs(now.leader - s) < 15) once('PHOTO', t);
    if (prev) {
      if (now.boost > prev.boost + 0.5) say('ATP', t);
      else if (now.missed > prev.missed) say('MISSED', t);
      else if (now.speed < prev.speed - 0.12) say('NEAR_MISS', t);
      else if (now.notice && now.notice !== prev.notice) say('CURRENT', t);
    }
    if (t - mark.t > 4) {
      if (mark.rank) {
        if (rank === 1) say('LEADING', t);
        else if (rank <= 5) say('FOURTH', t);
        else if (rank > mark.rank * 1.15) say('FALLING', t);
        else if (rank > mark.rank) say('OVERTAKEN', t);
        else if (rank < mark.rank * 0.7) say('OVERTAKE', t);
      }
      mark = { t, rank };
    }
    if (t - lastVoice > 9) { say('AMBIENT', t); lastVoice = t; }
    prev = now;
  };
}
