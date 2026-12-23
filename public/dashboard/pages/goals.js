import { h } from '/shared/common.js';
import { GOAL_PAGES } from '../constants.js';
import { config } from '../state.js';
import { card } from '../ui.js';
import { check, field } from '../components/controls.js';
import { resetButton } from '../components/reset.js';
import { soundCard } from '../components/sound.js';

export function goalPage(name) {
  const g = config.goals[GOAL_PAGES[name]];
  return [
    card('content',
      h('div', { className: 'fields' },
        field('title', g, 'title'), field('target', g, 'target', 'number', { min: 1 }),
        field('barHeight', g, 'barHeight', 'number', { min: 4, max: 48 }),
        check('showNumbers', g, 'showNumbers'), check('showPercent', g, 'showPercent')),
      h('div', { style: 'margin-top:12px' }, resetButton())),
    soundCard(g, 'soundHint_goal'),
  ];
}
