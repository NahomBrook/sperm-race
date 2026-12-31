// CARTESIA_API_KEY=your_key node tools/cartesia.mjs   (never commit the key)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const key = process.env.CARTESIA_API_KEY;
if (!key) throw new Error('Set CARTESIA_API_KEY first.');
const api = async (path, init = {}) => {
  const r = await fetch(`https://api.cartesia.ai${path}`, { ...init, headers: { Authorization: `Bearer ${key}`, 'Cartesia-Version': '2026-03-01', 'Content-Type': 'application/json' } });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r;
};
// Cartesia's more expressive voices come first when your account lists them.
const pick = async (gender, favourites) => {
  const { data } = await (await api(`/voices?limit=100&language=en&gender=${gender}`)).json();
  const score = (v) => { const i = favourites.findIndex((n) => v.name.startsWith(n)); return i < 0 ? 99 : i; };
  return data.sort((a, b) => score(a) - score(b)).map((v) => v.id);
};
const female = await pick('feminine', ['Maya', 'Tessa', 'Dana', 'Marian']);
const male = await pick('masculine', ['Leo', 'Jace', 'Kyle', 'Gavin']);
const moms = ['Rosie', 'Zuri', 'Lani', 'Mina', 'Nadia'];

// Emotion follows what the line is saying.
const mood = (t) => /pregnan|baby|name|love|cutie|handsome|flirt|charmer/i.test(t) ? 'flirtatious'
  : /missed|lose|lost|passed|slide|Ew|disgust/i.test(t) ? 'disappointed'
  : t.includes('!') ? 'excited' : t.includes('?') ? 'curious' : 'content';

const log = 'tools/cartesia-done.json';
const done = new Set(existsSync(log) ? JSON.parse(readFileSync(log, 'utf8')) : []);
const race = new Set([...(readFileSync('src/ui/lines.ts', 'utf8') + readFileSync('src/ui/duo.ts', 'utf8')).matchAll(/split\('(.*?)'\)/g)].flatMap((m) => m[1].split(/[|#]/)));
const sample = Number(process.env.SAMPLE ?? 0);
let todo = JSON.parse(readFileSync('tools/manifest.json', 'utf8'))
  .filter((l) => (race.has(l.text) || l.file.startsWith('count-')) && !done.has(l.file));
if (sample) { todo = todo.filter((l) => l.text.split(' ').length > 3).slice(0, sample); mkdirSync('voice-samples', { recursive: true }); }
for (const [i, line] of todo.entries()) {
  const n = Number(line.speaker.slice(4));
  const id = line.speaker.startsWith('race') ? (n % 2 ? female : male)[(n >> 1) % (n % 2 ? female : male).length] : moms.includes(line.speaker) ? female[moms.indexOf(line.speaker) % female.length] : male[0];
  const r = await api('/tts/bytes', { method: 'POST', body: JSON.stringify({
    model_id: 'sonic-3', language: 'en', transcript: line.text.replace(/’/g, "'").replace(/…/g, '.').replace(/\bATP\b/g, 'A T P'),
    voice: { mode: 'id', id },
    output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 64000 },
    generation_config: { speed: 1, ...(process.env.EMOTION === 'off' ? {} : { emotion: mood(line.text) }) },
  }) });
  writeFileSync(`${sample ? 'voice-samples' : 'public/voice'}/${line.file}.mp3`, Buffer.from(await r.arrayBuffer()));
  if (!sample) {
    done.add(line.file);
    writeFileSync(log, JSON.stringify([...done]));
  }
  console.log(`${i + 1}/${todo.length} ${line.text}`);
}
