// Top gifter and viewer count.
import { h } from '/shared/common.js';
import { config } from '../state.js';
import { card } from '../ui.js';
import { check, field } from '../components/controls.js';
import { resetButton } from '../components/reset.js';
import { soundCard } from '../components/sound.js';

export function topPage() {
  const s = config.top;
  return [
    card('content', h('div', { className: 'fields' },
      field('title', s, 'title'), field('count', s, 'count', 'number', { min: 1, max: 10 }), check('showCoins', s, 'showCoins')),
      h('div', { style: 'margin-top:12px' }, resetButton())),
    soundCard(s, 'soundHint_top'),
  ];
}
export const viewersPage = () => [card('content', h('div', { className: 'fields' },
  field('label', config.viewers, 'label'), check('showLabel', config.viewers, 'showLabel')))];
