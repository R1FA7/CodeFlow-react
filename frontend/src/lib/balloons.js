/**
 * At on-site programming contests every problem has its own balloon colour, and a
 * team gets that balloon when it solves it. CodeFlow uses colour the same way: a
 * coloured balloon always means a problem.
 */
const COUNT = 8;

export const balloonIndex = (letter = "A") => {
  const code = String(letter).toUpperCase().charCodeAt(0) - 65;
  return ((Number.isFinite(code) ? code : 0) % COUNT + COUNT) % COUNT;
};
