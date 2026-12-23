import { h } from '/shared/common.js';
import { play } from '/shared/sound.js';
import { config, data, num, preview, root, seenState, setWidth, t } from './context.js';

let lastLeader = null;

export function renderTop() {
  const s = config.top;
  const list = preview && !data.top.length
    ? ['Budi', 'Sari', 'Andi', 'Dewi', 'Rizki'].map((name, i) => ({ user: { id: name, name }, coins: 500 - i * 90 })) : data.top;
  const rows = list.slice(0, s.count).map((r, i) =>
    h('li', {}, h('span', {}, `${i + 1}. ${r.user.name}`), s.showCoins ? h('span', {}, num(r.coins)) : null));
  const el = h('ol', { className: 'list box' }, h('h2', {}, s.title || t().top), ...(rows.length ? rows : [h('li', {}, t().empty)]));
  setWidth(el, config.styles.top);
  root.replaceChildren(el);
  if (!preview && seenState) {
    const leader = data.top[0]?.user.id ?? '';
    if (lastLeader !== null && leader && leader !== lastLeader) play(s);
    lastLeader = leader;
  }
}
