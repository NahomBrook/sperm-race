import { Engine } from './core/Engine';
import { LEVELS, type LevelId } from './core/difficulty';
import { createTestScene } from './world/TestScene';
import { createControls } from './ui/Controls';
import { runIntro } from './ui/Intro';
import { audio } from './ui/voice';
import { master, preload } from './ui/clips';

void preload(); // fetch race voices while the player is in the menus

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const fps = document.querySelector<HTMLElement>('#fps')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const back = document.querySelector<HTMLButtonElement>('#back')!;
back.onclick = () => location.reload();

const mute = document.querySelector<HTMLButtonElement>('#mute')!;
mute.onclick = () => {
  audio.muted = !audio.muted;
  master.gain.value = audio.muted ? 0 : 1;
  mute.textContent = audio.muted ? '🔇 Sound off' : '🔊 Sound on';
};
runIntro().then((mom) => {
  menu.querySelector('p')!.textContent = `Get your swimmer to the egg first. ${mom} is waiting.`;
});

// The race is built only once a level is chosen.
menu.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
  button.onclick = () => {
    menu.style.display = 'none';
    back.style.display = 'block';
    document.querySelector('#tip')!.classList.add('show');
    const level = LEVELS[button.dataset.level as LevelId];
    new Engine(canvas, createTestScene(createControls(canvas), level), fps).start();
  };
});
