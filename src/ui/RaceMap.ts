import { COURSE_LENGTH } from '../world/course';

/** Progress bar to the egg: you in gold, the four leading rivals in white. */
export function createRaceMap() {
  const root = document.querySelector<HTMLElement>('#map')!;
  root.style.display = 'block';
  const track = root.querySelector<HTMLElement>('.track')!;
  const text = root.querySelector<HTMLElement>('.left')!;
  const dot = (className: string) => track.appendChild(Object.assign(document.createElement('i'), { className }));
  const rivals = Array.from({ length: 4 }, () => dot('rival'));
  const you = dot('you');
  const at = (s: number) => `${Math.min(100, Math.max(0, (s / COURSE_LENGTH) * 100))}%`;

  return (playerS: number, contenders: Float32Array) => {
    you.style.left = at(playerS);
    const top = Array.from(contenders).sort((a, b) => b - a);
    rivals.forEach((r, i) => (r.style.left = at(top[i])));
    text.textContent = `Egg: ${Math.max(0, Math.ceil(100 - (playerS / COURSE_LENGTH) * 100))}% to go`;
  };
}
