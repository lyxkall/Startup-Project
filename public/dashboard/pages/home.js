// Dashboard page: description, traffic graph and leaderboards.
import { h } from '/shared/common.js';
import { api } from '../api.js';
import { lang, page, project, view } from '../state.js';
import { card, num, t } from '../ui.js';
import { resetButton } from '../components/reset.js';

let report = null, metric = 'viewers';

export function chart() {
  const points = report?.history ?? [];
  if (points.length < 2) return h('p', { className: 'muted chart-empty' }, t('noTraffic'));
  const ns = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const values = points.map((p) => p[metric]);
  const max = Math.max(1, ...values);
  const x = (i) => 56 + (i / (points.length - 1)) * 730;
  const y = (v) => 196 - (v / max) * 180;
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const clock = (ms) => new Date(ms).toLocaleTimeString(lang === 'id' ? 'id-ID' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  const svg = el('svg', { viewBox: '0 0 800 224', class: 'chart', role: 'img', 'aria-label': t('traffic') });
  for (const v of [0, max / 2, max]) {
    svg.append(el('line', { x1: 56, x2: 786, y1: y(v), y2: y(v), class: 'grid-line' }),
      el('text', { x: 48, y: y(v) + 4, 'text-anchor': 'end' }, num(Math.round(v))));
  }
  svg.append(el('path', { d: `${line}L786 196L56 196Z`, class: 'area' }), el('path', { d: line, class: 'line-path' }),
    el('text', { x: 56, y: 218 }, clock(points[0].t)), el('text', { x: 786, y: 218, 'text-anchor': 'end' }, clock(points.at(-1).t)));
  return svg;
}

export const board = (title, rows, value, empty) => card(title, ...(rows?.length
  ? rows.map((r, i) => h('div', { className: 'rank' }, h('i', {}, String(i + 1)), h('span', {}, r.user.name), h('b', {}, num(r[value]))))
  : [h('p', { className: 'muted' }, t(empty))]));

export function statsBlock() {
  const totals = report?.totals ?? { like: 0, follow: 0, gift: 0 };
  const items = [['viewers', t('viewers'), report?.viewers ?? 0], ['like', t('like'), totals.like], ['follow', t('follow'), totals.follow], ['gift', t('coins'), totals.gift]];
  return h('div', { id: 'stats' },
    h('div', { className: 'card' },
      h('div', { className: 'row-between' }, h('h2', {}, t('traffic')), resetButton()),
      h('div', { className: 'stats' }, ...items.map(([k, label, v]) =>
        h('button', { type: 'button', 'aria-pressed': String(metric === k), onclick: () => { metric = k; drawStats(); } }, h('b', {}, num(v)), h('span', { className: 'muted' }, label)))),
      chart(), h('p', { className: 'muted' }, t('trafficHint'))),
    h('div', { className: 'cols' },
      board('topGift', report?.topGifts, 'coins', 'noGift'),
      board('topLike', report?.topLikes, 'likes', 'noLike')));
}
export const drawStats = () => document.getElementById('stats')?.replaceWith(statsBlock());

export async function loadReport() {
  const r = await api('/me/stats');
  report = { ...r, topGifts: r.top };
  drawStats();
}
setInterval(() => { if (project && page === 'dashboard' && !document.hidden) loadReport().catch(() => {}); }, 5000);

view.refreshReport = loadReport;

export function homeNodes() {
  return [
    h('div', { className: 'card hero' }, h('h1', {}, project.username ? `${t('hello')}, @${project.username}` : t('hello')), h('p', {}, t('about'))),
    statsBlock()];
}
