/** Takumi android_main.cpp:527-530,2267-2302. Keep direction continuous until the camera projects it. */
export function steering(dx: number, dy: number, radius: number) {
  const d = Math.hypot(dx, dy);
  if (!Number.isFinite(d) || !Number.isFinite(radius) || radius <= 0 || d === 0) {
    return { x: 0, y: 0, forward: 0, strafe: 0 };
  }
  const mark = Math.min(d, radius);
  const strength = Math.max(0, (mark / radius * 58 - 10) / 48);
  return { x: dx / d * mark, y: dy / d * mark,
    forward: strength > .001 ? -dy / d : 0, strafe: strength > .001 ? dx / d : 0 };
}
