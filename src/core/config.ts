export const isMobile = matchMedia('(pointer: coarse)').matches;

export const CONFIG = {
  fixedStep: 1 / 60,
  maxPixelRatio: isMobile ? 1.25 : 1.35,
  particleCount: isMobile ? 250 : 600,
  farCount: isMobile ? 1200 : 3000,
  rivalCount: isMobile ? 30 : 60,
  tunnelRadius: 9,
} as const;
