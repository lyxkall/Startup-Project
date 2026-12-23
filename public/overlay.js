import { applyStyle, connect, h } from '/common.js';
import { play } from '/sound.js';

const [, , id, widget] = location.pathname.split('/');
const params = new URLSearchParams(location.search);
const preview = params.has('preview');
if (preview) document.body.classList.add('preview');
const root = document.getElementById('root');
const GOALS = { like: 'goalLike', follow: 'goalFollow', gift: 'goalGift' };
const goalType = GOALS[params.get('type')] ? params.get('type') : 'like';
const styleKey = widget === 'goal' ? GOALS[goalType] : widget === 'alert' ? params.get('type') : widget;

const TEXT = {
  id: { follow: '{user} mulai mengikuti', share: '{user} membagikan live', like: '{count} suka! Terima kasih, {user}',
    likeTarget: 'Target {count} suka tercapai!', gift: '{user} mengirim {gift} x{count}', bigGift: 'Wow! {user} mengirim {gift} x{count}',
    goal: { like: 'Target Suka', follow: 'Target Pengikut', gift: 'Target Koin' }, top: 'Top Gifter', viewers: 'penonton', empty: 'Belum ada gift',
    who: 'Penonton Tes', hello: ['Halo kak!', 'Seru banget live-nya', 'Salam dari Karawang'] },
  en: { follow: '{user} just followed', share: '{user} shared the live', like: '{count} likes! Thanks, {user}',
    likeTarget: '{count} likes reached!', gift: '{user} sent {gift} x{count}', bigGift: 'Wow! {user} sent {gift} x{count}',
    goal: { like: 'Like Goal', follow: 'Follower Goal', gift: 'Coin Goal' }, top: 'Top Gifters', viewers: 'viewers', empty: 'No gifts yet',
    who: 'Test Viewer', hello: ['Hi there!', 'Loving the stream', 'Greetings from Jakarta'] },
};
let config;
let data = { totals: { like: 0, follow: 0, gift: 0 }, viewers: 0, top: [] };
let seenState = false;
const t = () => TEXT[config.lang];
const num = (n) => n.toLocaleString(config.lang === 'id' ? 'id-ID' : 'en-US');

function setWidth(el, style) {
  if (style.width) el.style.setProperty('--width', `${style.width}px`);
  else el.style.removeProperty('--width');
}

// ---- chat ----
let lastPing = 0;
function addChat(m, silent) {
  const c = config.chat;
  const lower = m.text.toLowerCase();
  if (c.hideCommands && m.text.startsWith('!')) return;
  if (c.blocked.split(',').map((w) => w.trim().toLowerCase()).some((w) => w && (lower.includes(w) || m.user.name.toLowerCase().includes(w)))) return;
  const el = h('div', { className: `msg box ${silent ? '' : c.anim}` },
    c.avatar && m.user.avatar && h('img', { src: m.user.avatar, alt: '', referrerPolicy: 'no-referrer' }),
    h('p', {},
      c.badges && m.mod && h('span', { className: 'tag' }, 'MOD'),
      c.badges && m.sub && h('span', { className: 'tag' }, 'SUB'),
      h('span', { className: 'name' }, m.user.name), m.text));
  root.append(el);
  while (root.children.length > c.max) root.firstChild.remove();
  if (silent) return;
  if (Date.now() - lastPing > 1000) { lastPing = Date.now(); play(c); }
  if (c.lifetime) setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, c.lifetime * 1000);
}

// ---- alerts ----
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

// ---- counters ----
let lastHave = null;
let lastLeader = null;
function render() {
  if (!config) return;
  if (widget === 'goal') {
    const g = config.goals[goalType];
    const have = preview && !data.totals[goalType] ? Math.round(g.target * 0.6) : data.totals[goalType];
    let el = root.firstChild;
    if (!el) {
      el = h('div', { className: 'goal box' }, h('div', { className: 'row' }, h('span'), h('span')),
        h('div', { className: 'track' }, h('div', { className: 'fill', style: 'transform:scaleX(0)' })));
      root.append(el);
    }
    setWidth(el, config.styles[styleKey]);
    const [title, value] = el.firstChild.children;
    title.textContent = g.title || t().goal[goalType];
    const percent = `${Math.min(100, Math.floor((have / g.target) * 100))}%`;
    value.textContent = [g.showNumbers && `${num(have)} / ${num(g.target)}`, g.showPercent && percent].filter(Boolean).join(' · ');
    el.querySelector('.track').style.height = `${g.barHeight}px`;
    el.querySelector('.fill').style.transform = `scaleX(${Math.min(1, have / g.target)})`;
    if (!preview && seenState) {
      if (lastHave !== null && lastHave < g.target && have >= g.target) play(g);
      lastHave = have;
    }
  } else if (widget === 'top') {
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
  } else if (widget === 'viewers') {
    const s = config.viewers;
    root.replaceChildren(h('div', { className: 'viewers box' },
      h('b', {}, num(preview && !data.viewers ? 128 : data.viewers)), s.showLabel ? s.label || t().viewers : null));
  }
}

function applyConfig() {
  const style = config.styles[styleKey];
  if (widget !== 'alert') {
    root.className = `${widget} ${style.side}`;
    applyStyle(root, style);
    setWidth(root, style);
  }
  if (widget === 'chat') {
    root.classList.toggle('top', config.chat.position === 'top');
    if (preview) {
      root.replaceChildren();
      t().hello.forEach((text, i) => addChat({ user: { name: ['Budi', 'Sari', 'Andi'][i], avatar: '' }, text, mod: i === 0, sub: false }, true));
    }
  }
  render();
  if (widget === 'alert' && preview) sampleAlert();
}

connect(id, (m) => {
  if (m.type === 'config') { config = m.config; applyConfig(); }
  else if (m.type === 'state') { data = m; render(); seenState = true; }
  else if (m.type === 'chat' && widget === 'chat' && config) addChat(m);
  else if (m.type === 'alert' && widget === 'alert' && queue.length < 30
    && (!params.get('type') || params.get('type') === m.alert.type)) { queue.push(m.alert); nextAlert(); }
});
