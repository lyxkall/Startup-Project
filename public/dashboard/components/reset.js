import { h } from '/shared/common.js';
import { api, run } from '../api.js';
import { page, view } from '../state.js';
import { t, toast } from '../ui.js';

export const resetButton = () => h('button', { type: 'button', onclick: run(async () => {
  if (!confirm(t('resetAsk'))) return;
  await api('/me/reset', 'POST');
  if (page === 'dashboard') await view.refreshReport();
  toast(t('saved'));
}) }, t('reset'));
