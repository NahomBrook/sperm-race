# Sperm Race — Refined Build

This build is intentionally self-contained at the app level: it does not require an npm dependency install. Three.js is loaded from jsDelivr in `src/app.js`.

## Run

From this folder:

```bash
python3 -m http.server 5173
```

Then open:

`http://localhost:5173`

The browser needs internet access to load Three.js from jsDelivr.

## What changed

- Replaced the unreliable 200M-player ranking with a real four-racer competition: player + NOVA + RICO + MILO.
- Primary ranking is only #1–#4.
- Any of the four racers can reach the egg first.
- Easy / Intermediate / Hard have meaningfully different AI behavior.
- Background sperm remain for scale and atmosphere but do not corrupt the primary ranking.
- ATP is a real gameplay power-up.
- Comic-book speech bubbles replace plain text notifications.
- Dialogue is spoken with the browser's speech-synthesis voice system.
- Random ambient race voices create a GTA-style background atmosphere.
- Win/loss scenes feature a stylized pregnant character and voiced comic dialogue.
- Procedural cinematic audio is generated with Web Audio; no copyrighted music assets are bundled.
- Desktop keyboard and mobile touch controls are included.

## Note on the character

No external character model was present in the supplied project, so the refined build uses a stylized procedural character. Replace `makeCharacter()` in `src/app.js` with a licensed character model if you want a more realistic final presentation.
