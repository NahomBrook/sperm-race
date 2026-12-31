import { load, play, stopClip } from './clips';
import { music, sfx } from './sound';
import { cast, clipKey, comicLines, NINE, QUIPS, RIVALS } from './script';
export { RIVALS };
import { DADS, MOMS, type Comeback, type Mom } from './characters';

let mom = MOMS[0], dad = DADS[0];
let rivalName = 'Rico';
const el = (tag: string, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const image = (src: string, alt: string) => Object.assign(document.createElement('img'), { src, alt });
const low = (name: string) => name.toLowerCase();
const button = (text: string, click: () => void) => Object.assign(el('button', text), { onclick: click });
const pick = (s: string) => { const a = s.split('|'); return a[Math.floor(Math.random() * a.length)]; };
const fill = (s: string) => s.replace(/\{you\}/g, dad.name).replace(/\{r\}/g, rivalName);
const pause = (ms = 700) => new Promise((r) => setTimeout(r, ms));

/** A comic page: her picture, speech bubbles with faces, and your comebacks. */
function panel(title: string) {
  const root = document.querySelector<HTMLElement>('#intro')!;
  const strip = el('div', '', 'strip'), bubbles = el('div', '', 'bubbles'), choices = el('div', '', 'choices');
  const photo = image(`/moms/${low(mom.name)}.jpg`, mom.name);
  strip.append(photo, bubbles);
  root.style.display = 'flex';
  root.replaceChildren(el('h1', title), strip, choices);
  const add = (node: HTMLElement) => {
    bubbles.append(node);
    while (bubbles.childElementCount > 3) bubbles.firstElementChild!.remove();
  };
  const talk = (who: string, text: string, mine: boolean) => {
    const row = el('div', '', mine ? 'row mine' : 'row');
    row.append(image(`/faces/${low(who)}.jpg`, who), el('p', text, mine ? 'bubble mine' : 'bubble'));
    add(row);
  };
  const her = async (line: string, wait = 600) => {
    const text = fill(pick(line));
    talk(mom.name, text, false);
    sfx.pop();
    await play(clipKey(mom.name, text));
    await pause(wait);
  };
  const me = async (text: string) => {
    talk(dad.name, text, true);
    sfx.pop();
    await play(clipKey('dad', text), dad.pitch > 1 ? 1.08 : 0.4 + dad.pitch * 0.6);
    await pause(300);
  };
  const reply = async (options: Comeback[]) => {
    const [mine, answer] = await new Promise<Comeback>((done) =>
      choices.replaceChildren(...options.map((o) => button(o[0], () => done(o)))));
    choices.replaceChildren();
    await me(mine);
    sfx.wink();
    await her(answer);
  };
  const boom = async (text: string) => {
    add(el('p', text, 'sfx'));
    photo.classList.remove('zoom');
    void photo.offsetWidth; // restart the animation
    photo.classList.add('zoom');
    await pause(1300);
  };
  return { root, photo, choices, her, me, reply, boom };
}

/** Pick who you are, then who you are trying to impress. */
export function runIntro(): Promise<string> {
  const root = document.querySelector<HTMLElement>('#intro')!;
  const select = <T extends { name: string; tag: string }>(title: string, people: T[], chosen: (p: T) => void) => {
    const cards = el('div', '', 'cards');
    people.forEach((person) => {
      const card = button('', () => chosen(person));
      card.append(image(`/moms/${low(person.name)}.jpg`, person.name), el('b', person.name), el('span', person.tag));
      cards.append(card);
    });
    root.replaceChildren(el('h1', title), cards);
  };

  return new Promise((done) => {
    select('Who are you?', DADS, (him) => {
      dad = him;
      document.documentElement.style.setProperty('--me', `url(/faces/${low(him.name)}.jpg)`);
      music('talk');
      select('Choose the mom', MOMS, async (her) => {
        mom = her;
        cast.mom = her.name;
        // Fetch this character's lines up front, so none of them arrives late.
        await Promise.all(comicLines(mom).map(([who, text]) => load(clipKey(who, text))));
        const p = panel(`${dad.name} ♥ ${mom.name}`);
        await p.me(dad.hello);
        await p.her(mom.hello);
        await p.reply(mom.first);
        await p.her(mom.question);
        await p.reply(mom.second);
        await p.her(mom.tease, 900);
        await p.reply(mom.banter);
        await p.her(mom.close);
        
        p.choices.replaceChildren(button('Let the thing happen 😏', () => {
          stopClip();
          root.replaceChildren(el('h1', 'The lights dim…'), el('p', 'A door closes. 200,000,000 swimmers report for duty.'));
          setTimeout(() => { root.style.display = 'none'; done(mom.name); }, 2500);
        }));
      });
    });
  });
}


export async function showEnding(won: boolean, rank: number, rival: string) {
  stopClip();
  rivalName = rival;
  music('talk');
  await Promise.all(comicLines(mom).map(([who, text]) => load(clipKey(who, text))));
  const p = panel(won ? 'FERTILIZATION ACHIEVED' : 'Meanwhile… 💔');
  if (won) {
    sfx.tada();
    await p.boom('🏆 EGG REACHED!');
    for (const line of mom.wow.split('|')) await p.her(line, 900);
    await p.me(pick(QUIPS.join('|')));
    await p.her(NINE, 1500);
    p.photo.src = `/moms/${low(mom.name)}-bump.jpg`;
    sfx.tada();
    await p.boom('TA-DAAAA! 🍼');
    await p.her(mom.reveal);
    await p.her(mom.win);
    await p.reply(mom.after);
  } else {
    await p.boom(`💥 ${rival.toUpperCase()} WINS!`);
    for (const line of mom.loss.split('|')) await p.her(line, 900);
    await p.reply(mom.excuse);
    sfx.womp();
    await p.boom('WOMP. WOMP. 🎺');
    await p.her(mom.bye);
  }
  
  p.choices.replaceChildren(
    el('p', won ? `Result: #1 of 200,000,000. ${rival} is devastated.` : `Result: #${rank.toLocaleString('en-US')}. Winner: ${rival}.`),
    button(won ? 'Play again' : 'Race again', () => { stopClip(); location.reload(); }),
  );
}
