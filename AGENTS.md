# Working on gitkolam with a coding agent

- Setup: `npm ci`. Checks: `npm test`, `npm run typecheck`, `npm run coverage`.
- Plain JavaScript modules with JSDoc types. There is no build step, and `src/` must stay free of runtime dependencies.
- `src/weave.js`, `src/designs.js`, `src/calendar.js`, `src/rng.js` and `src/svg.js` also run in the browser demo, so they must not import Node modules.
- Drawings are deterministic. Do not use `Math.random` or the clock in a design.
- A year must always be one closed line. The tests in `test/designs.test.js` hold that promise. Do not loosen them.
- Escape any outside text with `escapeXml` before it goes into an SVG.
- After a visual change, run `node scripts/sample.js` and include the updated pictures.
