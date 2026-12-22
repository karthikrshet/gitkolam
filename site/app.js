import { THEMES, buildCalendar, medallion, render, year } from '../src/index.js';
import { sampleDays } from './sample.js';

const $ = (id) => document.getElementById(id);
const to = new Date().toISOString().slice(0, 10);
let round = 1;
let days = sampleDays('year 1', to);
let svg = '';

for (const name of Object.keys(THEMES)) $('theme').add(new Option(name[0].toUpperCase() + name.slice(1), name));

function paint(animate) {
  const design = $('design').value === 'year' ? year : medallion;
  const calendar = buildCalendar(days, { to });
  const drawing = design(calendar, 'demo');
  const options = { theme: $('theme').value, unit: design === year ? 8 : 14, title: 'A year drawn as a kolam' };
  svg = render(drawing, options);
  $('stage').className = $('design').value;
  $('stage').innerHTML = render(drawing, { ...options, animate, seconds: 8 });
  const lines = drawing.weave.trace().loops.length;
  $('status').textContent = `${calendar.active} active days, ${lines === 1 ? 'one unbroken line' : `${lines} lines`}.`;
}

$('stage').addEventListener('click', (event) => {
  const picture = $('stage').querySelector('svg');
  if ($('design').value !== 'year' || !picture) return;
  const box = picture.getBoundingClientRect();
  const scale = picture.viewBox.baseVal.width / box.width;
  const week = Math.floor(((event.clientX - box.left) * scale - 16) / 16);
  const day = Math.floor(((event.clientY - box.top) * scale - 16) / 16);
  const cell = buildCalendar(days, { to }).cells[week]?.[day];
  if (!cell) return;
  days = days.filter((d) => d.date !== cell.date).concat({ date: cell.date, count: cell.count ? 0 : 5 });
  paint(false);
});
$('draw').addEventListener('click', () => paint(true));
$('new').addEventListener('click', () => { days = sampleDays(`year ${++round}`, to); paint(true); });
$('design').addEventListener('change', () => paint(true));
$('theme').addEventListener('change', () => paint(false));
$('save').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  link.download = 'kolam.svg';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
paint(true);
