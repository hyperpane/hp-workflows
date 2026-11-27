// Workflows: one overlay over the canvas, with a Run button on the corner
// of each window that is a workflow's step.

import { mount } from '@hyperpane/sdk/client';
import { RunButtons } from './RunButtons.tsx';

const style = document.createElement('style');
style.textContent = `
  @keyframes workflow-spin { to { rotate: 1turn; } }
  .workflow-run { transition: scale 120ms cubic-bezier(0.22, 0.8, 0.24, 1), filter 120ms ease-out, background 160ms ease-out; }
  .workflow-run:hover:not(:disabled) { filter: brightness(1.08); scale: 1.06; }
  .workflow-run:active:not(:disabled) { scale: 0.94; transition-duration: 0ms; }
  .workflow-run:focus-visible { outline: 2px solid var(--focus, currentColor); outline-offset: 2px; }
  .workflow-run[data-state='done'] svg, .workflow-run[data-state='error'] svg { animation: workflow-pop 180ms cubic-bezier(0.22, 0.8, 0.24, 1); }
  @keyframes workflow-pop { from { scale: 0.5; opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .workflow-run, .workflow-run svg { transition: none; animation: none; } }
`;
document.head.append(style);

mount((host) => (host.view.type === 'overlay' ? <RunButtons host={host} /> : null));
