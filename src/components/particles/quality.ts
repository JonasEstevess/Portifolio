/**
 * Adaptive resolution for the WebGL scenes. Fill rate, not JavaScript, is
 * what slows the particle scenes down on weak phones, and fill rate scales
 * with the number of pixels drawn. The governor watches the real frame time
 * and steps the pixel ratio down while frames stay slow, and back up when
 * there is plenty of headroom again.
 *
 * Pure logic, no DOM: feed it frame times, read `ratio`.
 */
export type QualityGovernor = {
  /** Current pixel ratio to render at. */
  readonly ratio: number;
  /** Records one frame. Returns true when `ratio` changed and the renderer must be resized. */
  frame(dtSeconds: number): boolean;
};

const SLOW_FRAME = 1 / 42; // under ~42 fps
const FAST_FRAME = 1 / 57; // a comfortable 60 fps
const SETTLE = 1.5; // seconds a condition must hold before acting

export const createQualityGovernor = (maxRatio: number, minRatio = 0.75): QualityGovernor => {
  const steps = [2, 1.75, 1.5, 1.25, 1, 0.75, 0.6].filter((r) => r <= maxRatio + 1e-6 && r >= minRatio - 1e-6);
  if (steps.length === 0 || steps[0] < maxRatio) steps.unshift(maxRatio);
  let index = 0;
  let average = 1 / 60;
  let slowFor = 0;
  let fastFor = 0;
  let cooldown = SETTLE;

  return {
    get ratio() {
      return steps[index];
    },
    frame(dt) {
      // Ignore pauses (tab switches, dialogs): they say nothing about rendering cost.
      if (dt <= 0 || dt > 0.25) return false;
      average += (dt - average) * 0.08;
      if (cooldown > 0) {
        cooldown -= dt;
        return false;
      }
      slowFor = average > SLOW_FRAME ? slowFor + dt : 0;
      fastFor = average < FAST_FRAME ? fastFor + dt : 0;

      if (slowFor > SETTLE && index < steps.length - 1) {
        index++;
      } else if (fastFor > SETTLE * 4 && index > 0) {
        // Climbing back is deliberately slower than stepping down, so it does not flicker.
        index--;
      } else {
        return false;
      }
      slowFor = fastFor = 0;
      cooldown = SETTLE;
      return true;
    },
  };
};

/**
 * Devices where a decorative WebGL layer is not worth its cost: the visitor
 * asked to save data or reduce motion, or the device reports little memory
 * or few cores.
 */
export const shouldSkipDecorativeWebGL = (env: {
  saveData?: boolean;
  reducedMotion: boolean;
  deviceMemory?: number;
  cores?: number;
}) =>
  env.saveData === true ||
  env.reducedMotion ||
  (env.deviceMemory !== undefined && env.deviceMemory <= 2) ||
  (env.cores !== undefined && env.cores <= 2);
