// Sidebar menu with feature search.
import { h } from '/shared/common.js';
import { KEYWORDS, MENU } from '../constants.js';
import { icon } from '../icons.js';
import { page, setPage, view } from '../state.js';
import { t } from '../ui.js';

const search = document.getElementById('search');

export function drawMenu() {
  search.placeholder = t('search');
  search.setAttribute('aria-label', t('search'));
  const q = search.value.trim().toLowerCase();
  const nodes = MENU.flatMap(([group, pages]) => {
    const found = pages.filter((p) => !q || `${t(p)} ${t(group)} ${KEYWORDS[p] ?? ''}`.toLowerCase().includes(q));
    if (!found.length) return [];
    return [h('p', { className: 'group' }, t(group)), ...found.map((p) => h('button', {
      type: 'button', 'aria-current': page === p ? 'page' : 'false', onclick: () => { setPage(p); view.draw(); scrollTo(0, 0); },
    }, icon(p), t(p)))];
  });
  document.getElementById('menu').replaceChildren(...(nodes.length ? nodes : [h('p', { className: 'group' }, t('noResult'))]));
}
search.addEventListener('input', drawMenu);
