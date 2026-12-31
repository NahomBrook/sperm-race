/** Everything that makes a level easier or harder, in one place. */
export const LEVELS = {
  easy: {
    name: 'Healthy Haven', germEvery: 4.5, germCount: 1, germDamage: 1.2, density: 0.7, pace: -0.45, aggression: 0.6, atpEvery: 2.4,
    crossPush: 3, leaderTime: 162, drag: 3.7, wallCost: 2.5, recovery: 0.8,
  },
  intermediate: {
    name: 'Mixed Conditions', germEvery: 2.8, germCount: 1, germDamage: 1.8, density: 1, pace: 0, aggression: 1, atpEvery: 3,
    crossPush: 6, leaderTime: 144, drag: 3.2, wallCost: 4, recovery: 0.5,
  },
  hard: {
    name: 'Harsh Climate', germEvery: 2.2, germCount: 2, germDamage: 2.2, density: 1.35, pace: 0.2, aggression: 1.5, atpEvery: 3.8,
    crossPush: 10, leaderTime: 134, drag: 2.6, wallCost: 6, recovery: 0.35,
  },
};
export type Level = (typeof LEVELS)['easy'];
export type LevelId = keyof typeof LEVELS;
