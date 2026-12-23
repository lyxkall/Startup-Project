import { applyStyle, h } from '/shared/common.js';
import { play } from '/shared/sound.js';
import { config, params, preview, root, setWidth, t } from './context.js';

const queue = [];
let busy = false;

function alertEl(a, animate) {
  const s = config.alerts[a.type];
  const style = config.styles[a.type];
  const vars = { user: a.user.name, gift: a.gift ?? '', count: a.count ?? '', coins: a.coins ?? '' };
  const text = (a.text || s.text || t()[a.type]).replace(/\{(user|gift|count|coins)\}/g, (_, k) => vars[k]);
  const src = a.image || s.image || a.giftImage;
  const size = `${s.imageSize}px`;
  const el = h('div', { className: `alert box at-${s.align} ${animate ? s.anim : ''}` },
    src && h('img', { src, alt: '', referrerPolicy: 'no-referrer', style: `width:${size};height:${size}` }),
    h('p', { style: `font-size:${s.textSize}px` }, text));
  applyStyle(el, style);
  setWidth(el, style);
  root.className = `alerts ${style.side === 'left' && !params.get('type') ? 'center' : style.side}`;
  return el;
}

function sampleAlert() {
  if (busy) return;
  const type = config.alerts[params.get('type')] ? params.get('type') : 'gift';
  const m = type === 'likeTarget' ? config.likeMilestones[0] : null;
  root.replaceChildren(alertEl({ type, user: { name: t().who }, gift: 'Rose', coins: 3,
    count: m?.value ?? (type === 'like' ? config.alerts.like.every : type === 'likeTarget' ? 1000 : 3), text: m?.text, image: m?.image }, false));
}

function nextAlert() {
  if (busy || !queue.length || !config) return;
  busy = true;
  const a = queue.shift();
  const s = config.alerts[a.type];
  const el = alertEl(a, true);
  root.replaceChildren(el);
  const player = play(s);
  setTimeout(() => {
    player?.pause();
    el.style.transition = 'opacity .3s';
    el.classList.add('out');
    setTimeout(() => {
      el.remove();
      setTimeout(() => { busy = false; if (preview) sampleAlert(); nextAlert(); }, s.gap * 1000);
    }, 350);
  }, s.duration * 1000);
}

export function queueAlert(alert) {
  if (queue.length >= 30 || (params.get('type') && params.get('type') !== alert.type)) return;
  queue.push(alert);
  nextAlert();
}
export { sampleAlert };
