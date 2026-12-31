// Replaces the voice clips with ElevenLabs voices. Run on your computer only:
//   ELEVENLABS_API_KEY=your_key node tools/elevenlabs.mjs
// Never put the key in the game code or commit it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error('Set ELEVENLABS_API_KEY first.');
const model = process.env.MODEL ?? 'eleven_flash_v2_5';
const api = (path, init = {}) => fetch(`https://api.elevenlabs.io${path}`, { ...init, headers: { 'xi-api-key': key, 'Content-Type': 'application/json' } });
const check = async (r) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r; };

const { voices } = await (await check(await api('/v2/voices?page_size=100'))).json();
const by = (g) => voices.filter((v) => v.labels?.gender === g).map((v) => v.voice_id);
const female = by('female'), male = by('male');
if (!female.length || !male.length) throw new Error('Need at least one female and one male voice in your account.');
const moms = ['Rosie', 'Zuri', 'Lani', 'Mina', 'Nadia'];
const voiceFor = (s) => {
  if (s === 'dad') return male[0];
  if (s.startsWith('race')) { const n = Number(s.slice(4)); const set = n % 2 ? female : male; return set[(n >> 1) % set.length]; }
  return female[moms.indexOf(s) % female.length];
};

// Remembers finished files, so a second run does not spend credits again.
const log = 'tools/elevenlabs-done.json';
const done = new Set(existsSync(log) ? JSON.parse(readFileSync(log, 'utf8')) : []);
const todo = JSON.parse(readFileSync('tools/manifest.json', 'utf8')).filter((l) => !done.has(l.file));
for (const [i, line] of todo.entries()) {
  const text = line.text.replace(/\bATP\b/g, 'A T P');
  const r = await check(await api(`/v1/text-to-speech/${voiceFor(line.speaker)}?output_format=mp3_44100_64`, {
    method: 'POST', body: JSON.stringify({ text, model_id: model }),
  }));
  writeFileSync(`public/voice/${line.file}.mp3`, Buffer.from(await r.arrayBuffer()));
  done.add(line.file);
  writeFileSync(log, JSON.stringify([...done]));
  console.log(`${i + 1}/${todo.length} ${line.text}`);
}
