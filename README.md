# Intent-Alignment Gate

A frontend-only prototype and pitch deck for a new kind of code review, for the era when humans write intent and AI writes the code.

The goal: **merge PRs faster while the team stays aligned.** The gate sets a risk tier for every pull request (0, 1 or 2 humans), asks people to confirm what a change *means* instead of reading every line, and draws each PR on a map of the system.

## See it: one command

Needs [Node.js](https://nodejs.org) 20.19 or newer. Nothing else.

```bash
git clone https://github.com/heyletscode/intent-alignment-gate.git && cd intent-alignment-gate && npm run demo
```

It installs what is missing, starts the app, and opens the presentation in your browser. The first run takes about a minute. Later runs start in seconds.

| What | Where |
| --- | --- |
| Presentation (6 slides, arrow keys to move) | http://localhost:5173/deck |
| Prototype: pull requests | http://localhost:5173/pulls |
| Prototype: system graph | http://localhost:5173/system |

The last slide has an **Open the demo** button that jumps into the prototype on PR #431. The **Presentation** link in the prototype header brings you back.

## What to try in the prototype

- **PR list:** every PR has a risk pill (0, 1 or 2 humans). #431 is high risk, #432 medium, the rest low.
- **PR #431, Intent tab:** five intents the agent decided on its own. Accept one, or decline and write what you expected, and the agent fixes the code for re-review.
- **PR #431, System map tab:** hover an arrow to see what it sends and returns, and start the **walkthrough** to follow the change step by step.
- **Approval policy** in the sidebar: why the PR got its tier, and who must sign off.

Use **Reset demo** in the header to start over.

## Other commands

```bash
npm run dev       # dev server on http://localhost:5173
npm run build     # type-check and production build into dist/
npm run preview   # serve the production build
```

`extension/` holds a separate Chrome extension experiment. It is not needed for the demo (`npm run build:ext` builds it).

## Stack

Vite, React 19, TypeScript, Tailwind 4, Zustand, React Router, React Flow. All data is static sample data. Demo state lives in `sessionStorage`.
