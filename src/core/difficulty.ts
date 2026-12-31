/** Everything that makes a level easier or harder, in one place. */
export const LEVELS = {
  easy: {
    name: 'Easy', density: 0.7, pace: -0.45, aggression: 0.6, atpEvery: 2.4,
    crossPush: 3, leaderTime: 156, drag: 3.7, wallCost: 2.5, recovery: 0.8,
  },
  intermediate: {
    name: 'Intermediate', density: 1, pace: 0, aggression: 1, atpEvery: 3,
    crossPush: 6, leaderTime: 136, drag: 3.2, wallCost: 4, recovery: 0.5,
  },
  hard: {
    name: 'Hard', density: 1.35, pace: 0.2, aggression: 1.5, atpEvery: 3.8,
    crossPush: 10, leaderTime: 126, drag: 2.6, wallCost: 6, recovery: 0.35,
  },
};
export type Level = (typeof LEVELS)['easy'];
export type LevelId = keyof typeof LEVELS;
