/** Keyboard + floating touch joystick, exposed as one steering vector (-1..1). */
export function createControls(surface: HTMLElement) {
  const keys = new Set<string>();
  const stick = { x: 0, y: 0 };
  const ring = document.querySelector<HTMLElement>('#stick')!;
  const knob = ring.firstElementChild as HTMLElement;
  const RADIUS = 60;
  let pointer: number | null = null;
  let ox = 0, oy = 0;

  const steering = /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/;
  addEventListener('keydown', (e) => {
    if (!steering.test(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  surface.addEventListener('pointerdown', (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    surface.setPointerCapture(pointer);
    ox = e.clientX;
    oy = e.clientY;
    ring.style.display = 'block';
    ring.style.left = `${ox}px`;
    ring.style.top = `${oy}px`;
  });
  surface.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer) return;
    const dx = e.clientX - ox, dy = e.clientY - oy;
    const len = Math.hypot(dx, dy);
    const k = len > RADIUS ? RADIUS / len : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const dead = len < 8;
    stick.x = dead ? 0 : (dx * k) / RADIUS;
    stick.y = dead ? 0 : (-dy * k) / RADIUS;
  });
  const release = (e: PointerEvent) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    stick.x = stick.y = 0;
    knob.style.transform = '';
    ring.style.display = 'none';
  };
  surface.addEventListener('pointerup', release);
  surface.addEventListener('pointercancel', release);

  const axis = (neg: string[], pos: string[]) =>
    Number(pos.some((k) => keys.has(k))) - Number(neg.some((k) => keys.has(k)));

  return {
    read() {
      const x = axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']) + stick.x;
      const y = axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']) + stick.y;
      const len = Math.max(1, Math.hypot(x, y)); // diagonals are not faster
      return { x: x / len, y: y / len };
    },
  };
}
export type Controls = ReturnType<typeof createControls>;
