// Where a step's Run button goes: on its window's top-left corner, mostly
// outside it (clear of the header's icon), as big as the zoom allows, and
// not at all where another window in front covers that corner or the
// window is too small on the screen to take it.

import type { CanvasWindow, Point } from '@hyperpane/sdk/client';

/** The button's side at 100% (px); it grows and shrinks with the zoom, within reason. */
export const SIZE = 26;
/** How much of the button sits outside the window, each way. */
const OUT = 0.6;
/** Below this zoom there are no buttons (the windows are too small to tell apart). */
export const MIN_ZOOM = 0.3;

export interface Spot {
  window: number;
  x: number;
  y: number;
  size: number;
}

export function place(windows: readonly CanvasWindow[], steps: ReadonlySet<number>, zoom: number, toScreen: (p: Point) => Point): Spot[] {
  if (zoom < MIN_ZOOM) return [];
  const size = Math.round(SIZE * Math.min(Math.max(zoom, 0.7), 1.25));
  const spots: Spot[] = [];
  for (const w of windows) {
    if (!steps.has(w.id)) continue;
    const { x, y } = w.frame;
    // A window in front of it over its corner hides the button.
    const covered = windows.some(
      (o) => o.id !== w.id && o.z > w.z && x >= o.frame.x && x <= o.frame.x + o.frame.width && y >= o.frame.y && y <= o.frame.y + o.frame.height,
    );
    if (covered) continue;
    const at = toScreen({ x, y });
    spots.push({ window: w.id, x: Math.round(at.x - size * OUT), y: Math.round(at.y - size * OUT), size });
  }
  return spots;
}
