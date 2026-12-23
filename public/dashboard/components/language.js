import { h } from '/shared/common.js';
import { save } from '../api.js';
import { icon } from '../icons.js';
import { config, lang, setLangValue, view } from '../state.js';
import { store } from '../store.js';

export function setLang(next) {
  if (next === lang) return;
  setLangValue(next);
  store.set('sp-lang', lang);
  document.documentElement.lang = lang;
  config.lang = lang;
  view.reset();
  save();
  view.draw();
}
export const langSwitch = () => h('div', { className: 'lang', role: 'group', 'aria-label': 'Bahasa / Language' },
  icon('globe'),
  ...[['id', 'ID', 'Bahasa Indonesia'], ['en', 'EN', 'English']].map(([code, label, name]) =>
    h('button', { type: 'button', title: name, 'aria-pressed': String(lang === code), onclick: () => setLang(code) }, label)));
