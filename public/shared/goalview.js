// The goal bar, drawn the same way in OBS and in the dashboard.
import { h } from './common.js';
import { GOAL_FONTS, GOAL_META } from './goaldata.js';

export const goalCount = (type, data) => (type === 'viewers' ? data.viewers : data.totals?.[type]) || 0;

/** With "increase", a reached goal moves to the next multiple of the target. */
export const goalTarget = (g, have) => (g.whenReached === 'increase' ? g.target * (Math.floor(have / g.target) + 1) : g.target);

/** Creates the element, or updates the one passed in so the bar animates. */
export function goalView(el, type, g, have, lang) {
  el ??= h('div', { className: 'gl' }, h('div', { className: 'gl-row' }, h('span', { className: 'gl-title' }), h('span', { className: 'gl-value' })),
    h('div', { className: 'gl-track' }, h('div', { className: 'gl-fill' }), h('b', { className: 'gl-percent' })));
  const meta = GOAL_META[type];
  const target = goalTarget(g, have);
  const part = Math.min(1, have / target);
  const num = (n) => n.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US');
  const vars = {
    '--gl-bg': g.bg, '--gl-title': g.titleColor, '--gl-value': g.valueColor, '--gl-bar': g.barColor, '--gl-track': g.trackColor,
    '--gl-size': `${g.fontSize}px`, '--gl-height': `${g.barHeight}px`, '--gl-radius': `${g.radius}px`,
    '--gl-opacity': `${g.opacity}%`, '--gl-font': GOAL_FONTS[g.font][1], '--gl-width': g.width ? `${g.width}px` : '100%',
  };
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  el.querySelector('.gl-title').textContent = g.title || meta.title;
  el.querySelector('.gl-value').textContent = g.showNumbers ? `${num(have)} / ${num(target)} ${meta.unit}` : '';
  el.querySelector('.gl-fill').style.width = `${part * 100}%`;
  const percent = el.querySelector('.gl-percent');
  percent.textContent = g.showPercent && part > 0 ? `${Math.floor(part * 100)}%` : '';
  // the label sits at the end of the filled part, but never leaves the bar on the left
  percent.style.left = `${part * 100}%`;
  percent.classList.toggle('inside', part >= 0.25);
  el.hidden = g.whenReached === 'hide' && have >= g.target;
  return el;
}
