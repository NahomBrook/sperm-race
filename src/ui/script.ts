import { DADS, MOMS, type Mom } from './characters';
import { DUO } from './duo';

/** Whoever you picked: their voices narrate the race. */
export const cast = { mom: 'Rosie' };

export const RIVALS = ['Nova', 'Rico', 'Milo', 'Blaze'];
export const QUIPS = ['Told you. Trust the tail.', 'I never doubted him. Much.', 'Is it too early to brag?'];
export const NINE = 'Now… about nine months from here…';

/** File name for a spoken line, shared by the game and the voice generators. */
export function clipKey(speaker: string, text: string) {
  let h = 2166136261;
  for (const c of `${speaker}|${text}`) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return `c-${(h >>> 0).toString(36)}`;
}

/** Every line that can be spoken in this character's comic. */
export function comicLines(mom: Mom) {
  const out: [speaker: string, text: string][] = [];
  const add = (speaker: string, raw: string) => {
    for (const line of raw.split('|')) {
      const names = line.includes('{you}') ? DADS.map((d) => line.replace('{you}', d.name)) : [line];
      for (const n of names) {
        for (const text of n.includes('{r}') ? RIVALS.map((r) => n.replace('{r}', r)) : [n]) out.push([speaker, text]);
      }
    }
  };
  for (const s of [mom.hello, mom.question, mom.tease, mom.close, mom.wow, mom.reveal, mom.win, mom.loss, mom.bye, NINE]) add(mom.name, s);
  for (const [mine, hers] of [...mom.first, ...mom.second, ...mom.banter, ...mom.after, ...mom.excuse]) {
    add('dad', mine);
    add(mom.name, hers);
  }
  for (const s of [...DADS.map((d) => d.hello), ...QUIPS]) add('dad', s);
  // Race lines: the first three of each group are hers, the rest are yours.
  for (const list of Object.values(DUO)) list.forEach((text, i) => out.push([i < 3 ? mom.name : 'dad', text]));
  return out;
}
export const allLines = () => MOMS.flatMap(comicLines);
