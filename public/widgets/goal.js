import { h } from '/shared/common.js';
import { play } from '/shared/sound.js';
import { config, data, goalType, num, preview, root, seenState, setWidth, styleKey, t } from './context.js';

let lastHave = null;

export function renderGoal() {
  const g = config.goals[goalType];
  const have = preview && !data.totals[goalType] ? Math.round(g.target * 0.6) : data.totals[goalType];
  let el = root.firstChild;
  if (!el) {
    el = h('div', { className: 'goal box' }, h('div', { className: 'row' }, h('span'), h('span')),
      h('div', { className: 'track' }, h('div', { className: 'fill', style: 'transform:scaleX(0)' })));
    root.append(el);
  }
  setWidth(el, config.styles[styleKey]);
  const [title, value] = el.firstChild.children;
  title.textContent = g.title || t().goal[goalType];
  const percent = `${Math.min(100, Math.floor((have / g.target) * 100))}%`;
  value.textContent = [g.showNumbers && `${num(have)} / ${num(g.target)}`, g.showPercent && percent].filter(Boolean).join(' · ');
  el.querySelector('.track').style.height = `${g.barHeight}px`;
  el.querySelector('.fill').style.transform = `scaleX(${Math.min(1, have / g.target)})`;
  if (!preview && seenState) {
    if (lastHave !== null && lastHave < g.target && have >= g.target) play(g);
    lastHave = have;
  }
}
