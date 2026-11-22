// Workflows: one overlay over the canvas, with a Run button on the corner
// of each window that is a workflow's step.

import { mount } from '@hyperpane/sdk/client';
import { RunButtons } from './RunButtons.tsx';

const style = document.createElement('style');
style.textContent = `
  @keyframes workflow-spin { to { rotate: 1turn; } }
  .workflow-run { transition: scale 100ms ease-out, filter 100ms ease-out; }
  .workflow-run:hover { filter: brightness(1.08); }
  .workflow-run:active { scale: 0.92; transition-duration: 0ms; }
  @media (prefers-reduced-motion: reduce) { .workflow-run { transition: none; } }
`;
document.head.append(style);

mount((host) => (host.view.type === 'overlay' ? <RunButtons host={host} /> : null));
