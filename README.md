# Workflows

Automations made of the windows on your canvas. Link a file (an Editor's
`File` port) to a Widgets panel, that panel to the next, in Nodes mode,
and press the green **Run** on a step's top-left corner.

## Steps

A step is a Widgets panel with an **On run** script (Dev mode, nothing
selected: *Ports* and *On run*):

- **In** ports: what's linked to one is `inputs.<name>` in the panel's
  scripts.
- **Out** ports: `output('<name>', value)` sends a value along their links.
- **Run when a value comes in**: the panel runs as the step before it
  hands it a value, so one Run goes down the whole chain.

```js
// An "AI executor": the file in, the answer out.
const file = String(inputs.file ?? '');
const text = (await run(`cat ${JSON.stringify(file)}`, { log: false })).output;
const res = await fetch('https://api.example.com/v1/complete', {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${values.apiKey}` },
  body: JSON.stringify({ prompt: values.prompt + '\n\n' + text }),
});
const answer = await res.text();
ui.set('result', answer);
output('answer', answer);
```

## The button

Green with a play while a step is ready, a spinner while it runs, a tick
when it's done, red when it failed (the panel's first Log says why). It
hides where another window covers the corner, and when zoomed far out.

## How steps talk to it

Over the project's event bus, so any plugin's window can be a step:

| Topic | From | Data |
| --- | --- | --- |
| `workflow.hello` | Workflows, as it starts | `{}`: steps say so again |
| `workflow.step` | a step | `{ window, runnable }` |
| `workflow.run` | Workflows, on a press | `{ window }` |
| `workflow.state` | a step | `{ window, state: 'running' \| 'done' \| 'error' }` |
