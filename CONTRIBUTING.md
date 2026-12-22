# Contributing

```bash
git clone https://github.com/karthikrshet/gitkolam && cd gitkolam
npm ci
npm test && npm run typecheck
```

**A new floor** is one line in `THEMES` in `src/svg.js`: a floor colour, a line colour, five dot colours from quiet to busy, and a text colour. Run `node scripts/sample.js` and include the picture in the pull request.

**A new design** is a function in `src/designs.js` that takes a calendar and a seed and returns a weave and its dots. It must be deterministic: no clock, no `Math.random`. Add a test for whatever it promises.

If you grew up with kolam, muggulu, rangoli or pookalam and something here is wrong or could be truer to the tradition, please open an issue. That is as welcome as code.

The project has no runtime dependencies and means to keep it that way.
