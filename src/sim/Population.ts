/** 200 million competitors: 100 tracked one by one, the rest as statistical cohorts. */
export const TOTAL = 200_000_000;
const ELITES = 100, COHORTS = 64;

const elites = Array.from({ length: ELITES }, () => ({
  start: Math.random() * 8 - 4, speed: 6.8 + Math.random() ** 2,
  wave: 0.15 + Math.random() * 0.3, phase: Math.random() * 6.3,
  u: Math.random() * 1.4 - 0.7, v: Math.random() * 1.4 - 0.7,
}));

// Cohort speeds follow a bell curve (mean 7.2, sd 0.35).
const z = Array.from({ length: COHORTS }, (_, i) => -3.5 + (7 * i) / (COHORTS - 1));
const weightSum = z.reduce((a, x) => a + Math.exp(-x * x / 2), 0);
const cohorts = z.map((x) => ({
  speed: 7.2 + 0.35 * x,
  count: ((TOTAL - ELITES) * Math.exp(-x * x / 2)) / weightSum,
}));

/** Fraction of a normal distribution above x standard deviations. */
function tail(x: number) {
  const a = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.5 * a);
  const e = t * Math.exp(-a * a - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return (x >= 0 ? e : 2 - e) / 2;
}

export function createPopulation(pace = 0, leaderTime = 136) {
  // The fastest rival reaches the egg after exactly leaderTime seconds.
  const top = 1000 / leaderTime;
  elites.forEach((e, i) => {
    e.speed = i === 0 ? top : top - 0.05 - 0.9 * Math.random() ** 2;
    if (i === 0) e.start = 0;
  });
  const state = { time: 0, rank: TOTAL / 2 };
  const eliteS = new Float32Array(ELITES);
  const inFront = new Uint8Array(ELITES);

  function update(dt: number, playerS: number) {
    state.time += dt;
    const t = Math.min(state.time, 170);
    let ahead = 0;
    elites.forEach((e, i) => {
      eliteS[i] = e.start + e.speed * state.time;
      // A small dead zone stops the position flickering when two cells are level.
      const gap = eliteS[i] - playerS;
      if (gap > 0.4) inFront[i] = 1;
      else if (gap < -0.4) inFront[i] = 0;
      ahead += inFront[i];
    });
    // Cohorts tire over time and spread out.
    const spread = 4 + 0.1 * t;
    let crowd = 0;
    for (const c of cohorts) crowd += c.count * tail((playerS - ((c.speed + pace) * t - 0.015 * t * t)) / spread);
    // Near the front only tracked cells matter, so the number matches what you see.
    ahead += crowd > 50 ? crowd - 50 : 0;
    state.rank = Math.min(TOTAL, 1 + Math.round(ahead));
  }

  return Object.assign(state, { update, elites, eliteS });
}
export type Population = ReturnType<typeof createPopulation>;
