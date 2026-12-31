// node --experimental-strip-types tools/manifest.mts  (run after editing any line)
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, next) => next(/^\.\.?\/[^.]*$/.test(s.replace(/^(\.\.\/)+/, './')) ? `${s}.ts` : s, c) });
const { allLines, clipKey } = await import('../src/ui/script.ts');
const list = new Map<string, { file: string; speaker: string; text: string }>();
const { LINES } = await import('../src/ui/lines.ts');
let n = 0;
for (const [cat, lines] of Object.entries(LINES)) {
  lines.forEach((text, i) => list.set(`${cat}-${i}`, { file: `${cat}-${i}`, speaker: `race${n++ % 8}`, text }));
}
['Go!', 'One!', 'Two!', 'Three!'].forEach((text, i) => list.set(`count-${i}`, { file: `count-${i}`, speaker: 'race0', text }));
for (const [speaker, text] of allLines()) {
  const file = clipKey(speaker, text);
  list.set(file, { file, speaker, text });
}
writeFileSync('tools/manifest.json', JSON.stringify([...list.values()], null, 1));
console.log(list.size, 'lines,', [...list.values()].reduce((a, l) => a + l.text.length, 0), 'characters');
