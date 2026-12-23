// Live chat page: general settings on the left, theme gallery on the right.
import { h } from '/shared/common.js';
import { CHAT_GROUPS } from '/shared/chatview.js';
import { copy, t } from '../../ui.js';
import { customize } from './customize.js';
import { generalPanel } from './general.js';
import { chatUrl, stage } from './stage.js';

const app = document.getElementById('app');

export const gallery = () => CHAT_GROUPS.map(([group, themes]) => h('section', {},
  h('h2', { className: 'group-title' }, t(`group_${group}`)),
  h('div', { className: 'gallery' }, ...themes.map(([id, name]) => h('article', { className: 'theme-card', 'data-theme-id': id },
    h('h3', {}, name),
    stage(id),
    h('div', { className: 'theme-foot' },
      h('input', { type: 'text', readOnly: true, value: chatUrl(id), 'aria-label': `${t('copy')} ${name}`, onfocus: (e) => e.target.select() }),
      h('button', { type: 'button', onclick: () => copy(chatUrl(id)) }, t('copy').split(' ')[0]),
      h('button', { type: 'button', className: 'primary', onclick: () => customize(id, name) }, t('customize'))))))));

export function drawChat() {
  const y = scrollY;
  app.replaceChildren(h('h1', {}, t('chat')), h('p', { className: 'muted lead' }, t('chatDesc')),
    h('div', { className: 'chat-layout' }, h('div', {}, ...generalPanel()), h('div', {}, ...gallery())));
  scrollTo(0, y);
}
