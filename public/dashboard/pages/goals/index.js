// Goals page: one card per goal with its preview, link and Customize button.
import { h } from '/shared/common.js';
import { GOAL_META, GOAL_TYPES } from '/shared/goaldata.js';
import { goalCount, goalView } from '/shared/goalview.js';
import { resetButton } from '../../components/reset.js';
import { icon } from '../../icons.js';
import { config, data, lang } from '../../state.js';
import { copy, t } from '../../ui.js';
import { goalUrl } from '../../urls.js';
import { customizeGoal } from './customize.js';

const app = document.getElementById('app');
const preview = (type) => goalView(null, type, { ...config.goals[type], width: 0, whenReached: config.goals[type].whenReached === 'hide' ? 'keep' : config.goals[type].whenReached }, goalCount(type, data), lang);

export function drawGoals() {
  const y = scrollY;
  app.replaceChildren(
    h('div', { className: 'row-between' }, h('h1', {}, 'Goal Overlay'), resetButton()),
    h('p', { className: 'muted lead' }, t('goalsDesc')),
    h('div', { className: 'goals-grid' }, ...GOAL_TYPES.map((type) => h('article', { className: 'card', 'data-goal': type },
      h('h2', {}, GOAL_META[type].name),
      h('div', { className: 'checker' }, preview(type)),
      h('div', { className: 'goal-link' }, h('span', {}, 'Overlay'),
        h('input', { type: 'text', readOnly: true, value: goalUrl(type), 'aria-label': `Overlay ${GOAL_META[type].name}`, onfocus: (e) => e.target.select() }),
        h('button', { type: 'button', onclick: () => copy(goalUrl(type)) }, icon('copy'), t('copyShort')),
        h('button', { type: 'button', onclick: () => customizeGoal(type) }, icon('settings'), t('customize')))))));
  scrollTo(0, y);
}

/** New counters arrived: move the bars without rebuilding the page. */
export function updateGoals() {
  for (const type of GOAL_TYPES) document.querySelector(`[data-goal=${type}] .checker`)?.replaceChildren(preview(type));
}
