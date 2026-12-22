import { rng } from '../src/rng.js';

/** An invented but believable year: busy spells, quiet spells, calmer weekends. @param {string} seed @param {string} to */
export function sampleDays(seed, to) {
  const random = rng(seed);
  const shift = random() * 40;
  const end = Date.parse(`${to}T00:00:00Z`);
  return Array.from({ length: 371 }, (_, i) => {
    const day = new Date(end - i * 86_400_000);
    const weekend = day.getUTCDay() % 6 === 0;
    const chance = Math.sin((i + shift) / 23) > -0.3 ? (weekend ? 0.35 : 0.85) : 0.12;
    const count = random() < chance ? 1 + Math.floor(random() ** 3 * 20) : 0;
    return { date: day.toISOString().slice(0, 10), count };
  });
}
