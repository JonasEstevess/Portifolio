/**
 * CPU mirror of the vertex shader's per-particle timing. Each particle starts
 * moving at `seed * 0.4` of the transition and takes the remaining 0.6 to
 * arrive, with a smoothstep ease. Kept in one place so the shader and the
 * re-targeting code below can never disagree.
 */
export const particleEase = (progress: number, seed: number) => {
  const local = Math.min(1, Math.max(0, (progress - seed * 0.4) / 0.6));
  return local * local * (3 - 2 * local);
};

/**
 * Writes into `from` where every particle is right now, part way between
 * `from` and `to` at `progress`. Used when a new target arrives before the
 * previous morph has finished: starting the next morph from the old start
 * would make every particle jump back on screen.
 *
 * `seeds` holds four values per particle; the first one sets its timing.
 */
export const freezeInFlight = (
  from: Float32Array,
  to: Float32Array,
  seeds: Float32Array,
  progress: number,
  stride = 3
) => {
  if (progress >= 1) {
    from.set(to);
    return;
  }
  const count = from.length / stride;
  for (let i = 0; i < count; i++) {
    const t = particleEase(progress, seeds[i * 4]);
    for (let k = 0; k < stride; k++) {
      const at = i * stride + k;
      from[at] += (to[at] - from[at]) * t;
    }
  }
};
