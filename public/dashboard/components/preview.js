import { h } from '/shared/common.js';
import { api, run } from '../api.js';
import { ALERT_TYPES } from '../constants.js';
import { page } from '../state.js';
import { card, copy, t } from '../ui.js';
import { overlayUrl } from '../urls.js';

export function previewCard() {
  const url = overlayUrl(page);
  const testType = ALERT_TYPES.includes(page) ? page : page === 'chat' ? 'chat' : null;
  return card('preview',
    h('iframe', { src: `${url}${url.includes('?') ? '&' : '?'}preview`, title: t('preview') }),
    h('p', { className: 'muted', style: 'margin-top:6px' }, t('previewHint')),
    h('div', { className: 'url', style: 'margin:10px 0' }, url),
    h('div', { className: 'line' },
      h('button', { type: 'button', className: 'primary', onclick: () => copy(url) }, t('copy')),
      testType ? h('button', { type: 'button', onclick: run(async () => { await api('/me/test', 'POST', { type: testType }); }) }, t('test')) : null));
}
