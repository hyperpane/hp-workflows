// The Run buttons: a green tile with a play on the top-left corner
// of every window that's a workflow's step, panning and zooming with the
// canvas. A step says it is one (`workflow.step`: a Widgets panel with a
// script to run; asked again with `workflow.hello` as this starts); a
// press is `workflow.run` for its window, and the step says how its run
// goes (`workflow.state`): a spinner while it runs, then a tick, or red on
// a failure, for a moment.

import { useEffect, useState } from 'react';
import type { CanvasView, CanvasWindow, Host } from '@hyperpane/sdk/client';
import { place } from './place.ts';

type State = 'running' | 'done' | 'error';

/** How long a tick or a failure stays before the play comes back (ms). */
const SETTLE_MS = 1600;

/** The kit's named colours (a solid fill and the ink it carries), so the
 * button is the app's green in light and in dark; the fallbacks are for a
 * theme without them. */
const COLORS: Record<State | 'idle', { fill: string; ink: string }> = {
  idle: { fill: 'var(--green, oklch(0.6 0.17 150))', ink: 'var(--green-foreground, white)' },
  running: { fill: 'var(--green, oklch(0.6 0.17 150))', ink: 'var(--green-foreground, white)' },
  done: { fill: 'var(--green, oklch(0.6 0.17 150))', ink: 'var(--green-foreground, white)' },
  error: { fill: 'var(--rose, oklch(0.58 0.21 25))', ink: 'var(--rose-foreground, white)' },
};

const LABEL: Record<State | 'idle', (title: string) => string> = {
  idle: (t) => `Run ${t}`,
  running: (t) => `${t} is running`,
  done: (t) => `${t} ran`,
  error: (t) => `${t} failed: its first Log says why`,
};

export function RunButtons({ host }: { host: Host }) {
  const [view, setView] = useState<CanvasView>(() => host.canvas.view);
  const [windows, setWindows] = useState<CanvasWindow[]>(() => host.canvas.windows);
  const [steps, setSteps] = useState<ReadonlySet<number>>(new Set());
  const [states, setStates] = useState<ReadonlyMap<number, State>>(new Map());

  // The view and the windows only while a window is a step: with no Run
  // button to place, nothing here follows the canvas (each pan and zoom
  // step was a render, and a message to this frame).
  const any = steps.size > 0;
  useEffect(() => {
    if (!any) return;
    setView(host.canvas.view);
    const offView = host.on('view', setView);
    const offWindows = host.on('windows', () => setWindows([...host.canvas.windows]));
    setWindows([...host.canvas.windows]);
    return () => {
      offView();
      offWindows();
    };
  }, [host, any]);

  useEffect(() => {
    const timers = new Map<number, ReturnType<typeof setTimeout>>();
    const offStep = host.bus.subscribe('workflow.step', (e) => {
      const { window, runnable } = (e.data ?? {}) as { window?: unknown; runnable?: unknown };
      if (typeof window !== 'number') return;
      setSteps((s) => {
        if (s.has(window) === !!runnable) return s;
        const next = new Set(s);
        if (runnable) next.add(window);
        else next.delete(window);
        return next;
      });
    });
    const offState = host.bus.subscribe('workflow.state', (e) => {
      const { window, state } = (e.data ?? {}) as { window?: unknown; state?: unknown };
      if (typeof window !== 'number' || (state !== 'running' && state !== 'done' && state !== 'error')) return;
      clearTimeout(timers.get(window));
      setStates((m) => new Map(m).set(window, state));
      if (state !== 'running')
        timers.set(
          window,
          setTimeout(() => {
            setStates((m) => {
              const next = new Map(m);
              next.delete(window);
              return next;
            });
          }, SETTLE_MS),
        );
    });
    // The steps already open say so again.
    host.bus.publish('workflow.hello', {}).catch(() => {});
    return () => {
      offStep();
      offState();
      for (const t of timers.values()) clearTimeout(t);
    };
  }, [host]);

  // A window that's gone isn't a step any more.
  const here = new Set(windows.map((w) => w.id));
  const spots = place(windows, new Set([...steps].filter((id) => here.has(id))), view.zoom, (p) => host.canvas.toScreen(p));

  const areas = JSON.stringify(spots.map((s) => [s.x, s.y, s.size]));
  useEffect(() => {
    const list = JSON.parse(areas) as [number, number, number][];
    host.overlay.setHitAreas(list.map(([x, y, size]) => ({ x, y, width: size, height: size })));
  }, [host, areas]);

  return (
    <>
      {spots.map((s) => {
        const state = states.get(s.window) ?? 'idle';
        const title = windows.find((w) => w.id === s.window)?.title ?? 'this step';
        return (
          <button
            key={s.window}
            type="button"
            className="workflow-run"
            title={LABEL[state](title)}
            aria-label={state === 'idle' ? `Run ${title}` : LABEL[state](title)}
            data-state={state}
            disabled={state === 'running'}
            onClick={() => host.bus.publish('workflow.run', { window: s.window }).catch((e: Error) => host.app.toast(e.message, { error: true }))}
            style={{
              position: 'absolute',
              left: s.x,
              top: s.y,
              width: s.size,
              height: s.size,
              padding: 0,
              border: 0,
              // 8px at 100%, as the kit's controls.
              borderRadius: Math.round(s.size * 0.31),
              background: `linear-gradient(to bottom, oklch(1 0 0 / 12%), transparent), ${COLORS[state].fill}`,
              color: COLORS[state].ink,
              display: 'grid',
              placeItems: 'center',
              cursor: state === 'running' ? 'default' : 'pointer',
              // Raised off the canvas: a top light, a hairline of its own
              // colour a shade down, a soft lift.
              boxShadow: `inset 0 1px 0 0 oklch(1 0 0 / 22%), 0 0 0 1px color-mix(in oklab, ${COLORS[state].fill}, black 18%), 0 1px 2px oklch(0 0 0 / 22%), 0 6px 14px -6px oklch(0 0 0 / 45%)`,
            }}
          >
            <Glyph state={state} size={Math.round(s.size * 0.5)} />
          </button>
        );
      })}
    </>
  );
}

function Glyph({ state, size }: { state: State | 'idle'; size: number }) {
  if (state === 'running')
    return (
      <span
        aria-hidden
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: `${Math.max(2, Math.round(size / 7))}px solid color-mix(in oklab, currentColor 30%, transparent)`,
          borderTopColor: 'currentColor',
          animation: 'workflow-spin 700ms linear infinite',
          boxSizing: 'border-box',
        }}
      />
    );
  const path = state === 'done' ? 'M5 12.5l4.5 4.5L19 7.5' : state === 'error' ? 'M12 6v7.5M12 17.5v.5' : null;
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      {path ? (
        <path d={path} fill="none" stroke="currentColor" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M8 5.2v13.6a1 1 0 0 0 1.53.85l10.6-6.8a1 1 0 0 0 0-1.7L9.53 4.35A1 1 0 0 0 8 5.2Z" fill="currentColor" />
      )}
    </svg>
  );
}
