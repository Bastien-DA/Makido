/** For decoration only: not a safe source of randomness */
export function randomBetween(min: number, max: number): number {
  // eslint-disable-next-line sonarjs/pseudo-random -- nothing to protect
  return min + Math.random() * (max - min);
}
