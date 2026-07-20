// utils/motion.js
// Thin wrapper around anime.js so every animated moment in the app
// automatically respects prefers-reduced-motion, in one place.

import anime from 'animejs';

export const isReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Runs an anime.js animation, collapsing it to an instant, zero-duration
// jump if the user has asked for reduced motion.
export const animate = (params) => {
  if (isReducedMotion()) {
    return anime({ ...params, duration: 0, easing: 'linear' });
  }
  return anime(params);
};
