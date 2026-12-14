import { describe, expect, it } from "vitest";
import { freezeInFlight, particleEase } from "./morph";
import { createQualityGovernor, shouldSkipDecorativeWebGL } from "./quality";

describe("particle morph timing", () => {
  it("starts at 0, ends at 1 and staggers particles by their seed", () => {
    expect(particleEase(0, 0)).toBe(0);
    expect(particleEase(1, 0)).toBe(1);
    expect(particleEase(1, 1)).toBe(1);
    expect(particleEase(0.3, 0)).toBeGreaterThan(particleEase(0.3, 0.9));
    expect(particleEase(0.3, 0.9)).toBe(0);
  });

  it("re-targets from where particles are, not from where they started", () => {
    const from = new Float32Array([0, 0, 0, 0, 0, 0]);
    const to = new Float32Array([10, 10, 10, 10, 10, 10]);
    const seeds = new Float32Array([0, 0.5, 0.5, 0.5, 1, 0.5, 0.5, 0.5]);
    freezeInFlight(from, to, seeds, 0.35);
    // Particle 0 started early and is well on its way; particle 1 has not moved yet.
    expect(from[0]).toBeGreaterThan(5);
    expect(from[0]).toBeLessThan(10);
    expect(from[3]).toBe(0);
  });

  it("copies the target outright once the morph is complete", () => {
    const from = new Float32Array([1, 2, 3]);
    freezeInFlight(from, new Float32Array([4, 5, 6]), new Float32Array([0.2, 0, 0, 0]), 1);
    expect(Array.from(from)).toEqual([4, 5, 6]);
  });
});

const run = (governor: ReturnType<typeof createQualityGovernor>, fps: number, seconds: number) => {
  let changes = 0;
  for (let t = 0; t < seconds; t += 1 / fps) if (governor.frame(1 / fps)) changes++;
  return changes;
};

describe("quality governor", () => {
  it("keeps full resolution on a device that holds 60 fps", () => {
    const governor = createQualityGovernor(2);
    run(governor, 60, 20);
    expect(governor.ratio).toBe(2);
  });

  it("steps the pixel ratio down while frames are slow, but not below the floor", () => {
    const governor = createQualityGovernor(2);
    run(governor, 24, 4);
    expect(governor.ratio).toBeLessThan(2);
    run(governor, 24, 60);
    expect(governor.ratio).toBe(0.75);
  });

  it("climbs back slowly once the device recovers", () => {
    const governor = createQualityGovernor(1.5);
    run(governor, 24, 30);
    const low = governor.ratio;
    run(governor, 60, 4);
    expect(governor.ratio).toBe(low);
    run(governor, 60, 40);
    expect(governor.ratio).toBeGreaterThan(low);
  });

  it("ignores long pauses such as a hidden tab", () => {
    const governor = createQualityGovernor(2);
    for (let i = 0; i < 50; i++) governor.frame(2);
    expect(governor.ratio).toBe(2);
  });

  it("handles a maximum ratio between steps", () => {
    const governor = createQualityGovernor(1.33);
    expect(governor.ratio).toBe(1.33);
  });
});

describe("decorative WebGL", () => {
  it("is skipped for save-data, reduced motion and very weak devices only", () => {
    expect(shouldSkipDecorativeWebGL({ reducedMotion: false, deviceMemory: 8, cores: 8 })).toBe(false);
    expect(shouldSkipDecorativeWebGL({ reducedMotion: false })).toBe(false);
    expect(shouldSkipDecorativeWebGL({ reducedMotion: true })).toBe(true);
    expect(shouldSkipDecorativeWebGL({ reducedMotion: false, saveData: true })).toBe(true);
    expect(shouldSkipDecorativeWebGL({ reducedMotion: false, deviceMemory: 2 })).toBe(true);
    expect(shouldSkipDecorativeWebGL({ reducedMotion: false, cores: 2 })).toBe(true);
  });
});
