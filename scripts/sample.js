/** Draw the README pictures from an invented year, so they can be rebuilt exactly. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildCalendar } from '../src/calendar.js';
import { medallion, year } from '../src/designs.js';
import { sampleDays } from '../site/sample.js';
import { THEMES, render } from '../src/svg.js';

const TO = '2026-12-23';
const calendar = buildCalendar(sampleDays('gitkolam', TO), { to: TO });
mkdirSync('docs/images', { recursive: true });
const save = (/** @type {string} */ name, /** @type {string} */ svg) => writeFileSync(`docs/images/${name}.svg`, svg);
const title = 'A sample year drawn as a kolam';
save('year', render(year(calendar, 'sample'), { title }));
for (const theme of Object.keys(THEMES)) save(`year-${theme}`, render(year(calendar, 'sample'), { title: `${title}, ${theme} theme`, theme, animate: false }));
for (const theme of ['courtyard', 'indigo', 'leaf']) save(`medallion-${theme}`, render(medallion(calendar, 'sample'), { title: `${title}, medallion`, theme, unit: 14 }));
