// Small helpers used everywhere: translation, numbers, toast, clipboard, cards.
import { h } from '/shared/common.js';
import { I18N } from '/i18n/index.js';
import { lang } from './state.js';

export const t = (k) => I18N[lang][k] ?? k;
export const num = (n) => n.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US');

export function toast(msg) {
  document.getElementById('toast')?.remove();
  const el = h('div', { id: 'toast', role: 'status' }, msg);
  document.body.append(el);
  setTimeout(() => el.remove(), 2500);
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch { prompt(t('copy'), text); } // clipboard needs https
}

export const card = (title, ...kids) => h('div', { className: 'card' }, h('h2', {}, t(title)), ...kids);
