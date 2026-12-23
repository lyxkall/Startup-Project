import { connect, h } from '/common.js';
import { play } from '/sound.js';
import { I18N } from '/i18n.js';

const THEMES = ['minimal', 'neon', 'pastel', 'retro', 'gaming', 'elegan'];
const ALERT_TYPES = ['follow', 'share', 'like', 'likeTarget', 'gift', 'bigGift'];
const GOAL_PAGES = { goalLike: 'like', goalFollow: 'follow', goalGift: 'gift' };
const MENU = [['welcome', ['dashboard']], ['groupAlert', ALERT_TYPES], ['groupGoal', Object.keys(GOAL_PAGES)], ['groupOverlay', ['chat', 'top', 'viewers']]];
// extra words the menu search matches, on top of the page name
const KEYWORDS = {
  dashboard: 'grafik graph trafik traffic leaderboard statistik', chat: 'komentar comment tts suara sound tema theme',
  top: 'gifter peringkat ranking', viewers: 'penonton viewer', likeTarget: 'like suka custom milestone',
};

const app = document.getElementById('app');

const ICONS = {
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  dashboard: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  follow: 'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21a7 7 0 0 1 14 0M19 8v6M16 11h6',
  share: 'M14 5l7 6-7 6v-4c-6 0-9 2-11 6 0-7 4-10 11-10z',
  like: 'M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  likeTarget: 'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8',
  gift: 'M4 9h16v4H4zM6 13h12v8H6zM12 9v12M12 9C8 9 7 4 9.5 4S12 9 12 9s0-5 2.500-5S16 9 12 9',
  bigGift: 'M3 8l5 4 4-7 4 7 5-4-2 11H5z',
  goalLike: 'M4 14h16v5H4zM4 14h9v5H4zM12 11s-4-2.500-4-5a2 2 0 0 1 4 0 2 2 0 0 1 4 0c0 2.500-4 5-4 5z',
  goalFollow: 'M4 14h16v5H4zM4 14h9v5H4zM12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 11a4 3 0 0 1 8 0',
  goalGift: 'M4 14h16v5H4zM4 14h9v5H4zM12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  chat: 'M4 5h16v11H9l-5 4z',
  top: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 13v4M8 20h8',
  viewers: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
};
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}
const search = document.getElementById('search');
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
let lang = store.get('sp-lang') || 'id';
let key = new URLSearchParams(location.hash.slice(1)).get('key') || store.get('sp-key');
let project, config, files = [], page = 'dashboard', status = 'idle', tts = false, saveTimer;
let report = null, metric = 'viewers', editing = false, checking = false, typed = null;
const t = (k) => I18N[lang][k] ?? k;
const num = (n) => n.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US');

function toast(msg) {
  document.getElementById('toast')?.remove();
  const el = h('div', { id: 'toast', role: 'status' }, msg);
  document.body.append(el);
  setTimeout(() => el.remove(), 2500);
}

async function api(path, method = 'GET', body) {
  const headers = { 'x-edit-key': key ?? '' };
  if (body && !(body instanceof FormData)) { headers['content-type'] = 'application/json'; body = JSON.stringify(body); }
  const res = await fetch(`/api${path}`, { method, headers, body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(res.status === 413 ? 'too_big' : json.error || 'failed');
    err.status = res.status;
    throw err;
  }
  return json;
}
const run = (fn) => async (...a) => {
  try { await fn(...a); } catch (e) { toast(I18N[lang][e.message] ?? t('failed')); }
};

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(run(async () => {
    saveTimer = null;
    const sent = JSON.stringify(config);
    const saved = await api('/me/config', 'PUT', config);
    if (saveTimer || JSON.stringify(config) !== sent) return; // a newer edit is on its way
    if (JSON.stringify(saved) === sent) return toast(t('saved'));
    config = saved;
    draw();
    toast(t('adjusted'));
  }), 400);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch { prompt(t('copy'), text); } // clipboard needs https
}

// ---- form controls bound to a config object ----
const set = (obj, k, v) => { obj[k] = v; save(); };
const field = (label, obj, k, type = 'text', props = {}) => h('label', {}, t(label),
  h('input', { type, value: obj[k], ...props, onchange: (e) => set(obj, k, type === 'number' || type === 'range' ? Number(e.target.value) : e.target.value) }));
const check = (label, obj, k) => h('label', { className: 'check' },
  h('input', { type: 'checkbox', checked: obj[k], onchange: (e) => set(obj, k, e.target.checked) }), t(label));
const select = (label, obj, k, options) => h('label', {}, t(label),
  h('select', { onchange: (e) => set(obj, k, e.target.value) },
    ...options.map(([value, text]) => h('option', { value, selected: obj[k] === value }, text))));
const card = (title, ...kids) => h('div', { className: 'card' }, h('h2', {}, t(title)), ...kids);

const overlayUrl = (name) => {
  const base = `${location.origin}/overlay/${project.id}`;
  if (ALERT_TYPES.includes(name)) return `${base}/alert?type=${name}`;
  if (GOAL_PAGES[name]) return `${base}/goal?type=${GOAL_PAGES[name]}`;
  return `${base}/${name}`;
};

// ---- appearance: every overlay page has its own ----
function lookCards(name) {
  const style = config.styles[name];
  // show the selected theme's own colour until the user overrides it
  const probe = h('i', { className: `t-${style.theme}` });
  document.body.append(probe);
  const css = getComputedStyle(probe);
  const base = Object.fromEntries(['accent', 'text', 'panel'].map((k) => [k, css.getPropertyValue(`--${k}`).trim()]));
  probe.remove();
  const clear = () => Object.assign(style, { accent: '', text: '', panel: '' });
  const color = (label, k) => h('label', {}, t(label),
    h('input', { type: 'color', value: style[k] || base[k], onchange: (e) => set(style, k, e.target.value) }));
  return [
    card('theme', h('div', { className: 'themes' }, ...THEMES.map((theme) => h('button', {
      type: 'button', className: `t-${theme}`, 'aria-pressed': String(style.theme === theme),
      onclick: () => { style.theme = theme; clear(); save(); draw(); },
    }, h('b', {}, theme), 'Aa 123')))),
    card('look',
      h('div', { className: 'fields' },
        color('accent', 'accent'), color('textColor', 'text'), color('panel', 'panel'),
        select('font', style, 'font', [['theme', t('font_theme')], ...['sans', 'serif', 'mono', 'rounded', 'condensed'].map((f) => [f, f])]),
        ALERT_TYPES.includes(name) ? null : field('fontSize', style, 'fontSize', 'number', { min: 10, max: 48 }),
        field('opacity', style, 'opacity', 'number', { min: 0, max: 100 }),
        field('radius', style, 'radius', 'number', { min: -1, max: 40 }),
        name === 'viewers' ? null : field('width', style, 'width', 'number', { min: 0, max: 1920 }),
        select('side', style, 'side', ['left', 'center', 'right'].map((s) => [s, t(s)])),
        check('border', style, 'border')),
      h('button', { type: 'button', style: 'margin-top:12px', onclick: () => { clear(); save(); draw(); } }, t('resetColor'))),
  ];
}

// ---- files ----
const isSound = (u) => /\.(mp3|ogg|wav)$/.test(u);
const images = () => ['star', 'heart', 'gift', 'crown', 'share'].map((n) => `/assets/${n}.svg`).concat(files.filter((u) => !isSound(u)));

function uploader(label, accept, apply) {
  return h('label', {}, t(label), h('input', { type: 'file', accept, onchange: run(async (e) => {
    const body = new FormData();
    body.append('file', e.target.files[0]);
    const { url } = await api('/me/files', 'POST', body);
    files = await api('/me/files');
    apply(url); save(); draw();
  }) }));
}
function deleteButton(url, clear) {
  if (!files.includes(url)) return null;
  return h('button', { type: 'button', onclick: run(async () => {
    await api(`/me/files/${url.split('/').pop()}`, 'DELETE');
    files = await api('/me/files');
    clear(); save(); draw();
  }) }, t('remove'));
}

function soundCard(obj, hint) {
  const custom = files.filter(isSound);
  const options = [['chime', t('chime')], ...custom.map((u, i) => [u, `${t('custom')} ${i + 1} (${u.split('.').pop()})`])];
  if (obj.sound.startsWith('https://')) options.push([obj.sound, 'URL']);
  return card('sounds',
    hint ? h('p', { className: 'muted' }, t(hint)) : null,
    h('label', { className: 'check', style: 'margin:8px 0' },
      h('input', { type: 'checkbox', role: 'switch', className: 'switch', checked: obj.soundOn, onchange: (e) => { set(obj, 'soundOn', e.target.checked); draw(); } }),
      `${t('soundOn')}: ${t(obj.soundOn ? 'on' : 'off')}`),
    h('div', { className: 'fields' },
      h('label', {}, t('sounds'), h('select', { onchange: (e) => { set(obj, 'sound', e.target.value); draw(); } },
        ...options.map(([value, text]) => h('option', { value, selected: obj.sound === value }, text)))),
      field('volume', obj, 'volume', 'range', { min: 0, max: 100 }),
      h('label', {}, t('soundUrl'), h('input', { type: 'url', value: obj.sound.startsWith('https://') ? obj.sound : '', onchange: (e) => { set(obj, 'sound', e.target.value || 'chime'); draw(); } })),
      uploader('uploadSound', 'audio/mpeg,audio/ogg,audio/wav,.mp3,.ogg,.wav', (url) => Object.assign(obj, { sound: url, soundOn: true }))),
    h('div', { className: 'line', style: 'margin-top:12px' },
      h('button', { type: 'button', onclick: () => play({ ...obj, soundOn: true }) }, t('listen')),
      deleteButton(obj.sound, () => { obj.sound = 'chime'; })));
}

// ---- page settings ----
function alertPage(type) {
  const a = config.alerts[type];
  const pick = (url) => { a.image = url; save(); draw(); };
  return [
    card('content',
      check('enabled', a, 'enabled'),
      h('div', { className: 'fields', style: 'margin-top:12px' },
        'every' in a ? field('every', a, 'every', 'number', { min: 10 }) : null,
        'minCoins' in a ? field('minCoins', a, 'minCoins', 'number', { min: 1 }) : null,
        field('duration', a, 'duration', 'number', { min: 2, max: 30 }),
        field('gap', a, 'gap', 'number', { min: 0, max: 30 }),
        select('anim', a, 'anim', ['pop', 'slide', 'fade', 'drop'].map((v) => [v, v])),
        select('align', a, 'align', [['top', t('alignTop')], ['middle', t('middle')], ['bottom', t('alignBottom')]]),
        field('imageSize', a, 'imageSize', 'number', { min: 40, max: 400 }),
        field('textSize', a, 'textSize', 'number', { min: 12, max: 60 }),
        h('div', { className: 'wide' }, field('message', a, 'text', 'text', { maxLength: 140 })))),
    type === 'likeTarget' ? milestonesCard() : null,
    card('image',
      h('div', { className: 'pics' },
        h('button', { type: 'button', 'aria-label': t('noImage'), 'aria-pressed': String(!a.image), onclick: () => pick('') }, '—'),
        ...images().map((url) => h('button', { type: 'button', 'aria-label': url.split('/').pop(), 'aria-pressed': String(a.image === url), onclick: () => pick(url) }, h('img', { src: url, alt: '' })))),
      h('p', { className: 'muted' }, `— = ${t('noImage')}`),
      h('div', { className: 'fields', style: 'margin-top:12px' },
        h('label', {}, t('imageUrl'), h('input', { type: 'url', value: a.image.startsWith('https://') ? a.image : '', onchange: (e) => { set(a, 'image', e.target.value); draw(); } })),
        uploader('uploadImage', 'image/png,image/jpeg,image/gif,image/webp', (url) => { a.image = url; })),
      deleteButton(a.image, () => { a.image = ''; })),
    soundCard(a),
  ];
}

function milestonesCard() {
  const list = config.likeMilestones;
  return card('likeTarget', h('p', { className: 'muted' }, t('milestoneHint')),
    ...list.map((m, i) => h('div', { className: 'milestone' },
      h('div', { className: 'fields' },
        field('likeValue', m, 'value', 'number', { min: 1 }),
        field('milestoneText', m, 'text', 'text', { maxLength: 140 }),
        select('milestoneImage', m, 'image', [['', t('followAlert')], ...images().map((u, n) => [u, u.startsWith('/assets/') ? u.slice(8, -4) : `upload ${n - 4}`])])),
      h('div', { className: 'line', style: 'margin-top:10px' },
        h('button', { type: 'button', onclick: run(async () => { await api('/me/test', 'POST', { type: 'likeTarget', index: i }); }) }, t('test')),
        h('button', { type: 'button', onclick: () => { list.splice(i, 1); save(); draw(); } }, t('del'))))),
    list.length < 10 ? h('button', { type: 'button', className: 'primary', style: 'margin-top:12px', onclick: () => { list.push({ value: (list.at(-1)?.value ?? 0) + 1000, text: '', image: '' }); save(); draw(); } }, t('addMilestone')) : null);
}

const resetButton = () => h('button', { type: 'button', onclick: run(async () => {
  if (!confirm(t('resetAsk'))) return;
  await api('/me/reset', 'POST');
  if (page === 'dashboard') await loadReport();
  toast(t('saved'));
}) }, t('reset'));

function goalPage(name) {
  const g = config.goals[GOAL_PAGES[name]];
  return [
    card('content',
      h('div', { className: 'fields' },
        field('title', g, 'title'), field('target', g, 'target', 'number', { min: 1 }),
        field('barHeight', g, 'barHeight', 'number', { min: 4, max: 48 }),
        check('showNumbers', g, 'showNumbers'), check('showPercent', g, 'showPercent')),
      h('div', { style: 'margin-top:12px' }, resetButton())),
    soundCard(g, 'soundHint_goal'),
  ];
}

function chatPage() {
  const c = config.chat;
  return [
    card('content',
      h('div', { className: 'fields' },
        field('max', c, 'max', 'number', { min: 1, max: 30 }),
        field('lifetime', c, 'lifetime', 'number', { min: 0, max: 600 }),
        select('position', c, 'position', [['bottom', t('bottom')], ['top', t('topPos')]]),
        select('anim', c, 'anim', ['pop', 'slide', 'fade', 'drop'].map((v) => [v, v])),
        check('avatar', c, 'avatar'), check('badges', c, 'badges'), check('hideCommands', c, 'hideCommands'),
        h('div', { className: 'wide' }, field('blocked', c, 'blocked'))),
      h('label', { className: 'check', style: 'margin-top:14px' },
        h('input', { type: 'checkbox', checked: tts, onchange: (e) => { tts = e.target.checked; if (!tts) speechSynthesis.cancel(); } }), t('tts'))),
    soundCard(c, 'soundHint_chat'),
  ];
}

function topPage() {
  const s = config.top;
  return [
    card('content', h('div', { className: 'fields' },
      field('title', s, 'title'), field('count', s, 'count', 'number', { min: 1, max: 10 }), check('showCoins', s, 'showCoins')),
      h('div', { style: 'margin-top:12px' }, resetButton())),
    soundCard(s, 'soundHint_top'),
  ];
}
const viewersPage = () => [card('content', h('div', { className: 'fields' },
  field('label', config.viewers, 'label'), check('showLabel', config.viewers, 'showLabel')))];

function settings() {
  if (ALERT_TYPES.includes(page)) return alertPage(page);
  if (GOAL_PAGES[page]) return goalPage(page);
  return { chat: chatPage, top: topPage, viewers: viewersPage }[page]();
}

function previewCard() {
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

// ---- dashboard ----
function chart() {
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

const board = (title, rows, value, empty) => card(title, ...(rows?.length
  ? rows.map((r, i) => h('div', { className: 'rank' }, h('i', {}, String(i + 1)), h('span', {}, r.user.name), h('b', {}, num(r[value]))))
  : [h('p', { className: 'muted' }, t(empty))]));

function statsBlock() {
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
const drawStats = () => document.getElementById('stats')?.replaceWith(statsBlock());

async function loadReport() {
  const r = await api('/me/stats');
  report = { ...r, topGifts: r.top };
  drawStats();
}
setInterval(() => { if (project && page === 'dashboard' && !document.hidden) loadReport().catch(() => {}); }, 5000);

// ---- account bar ----
const setUser = run(async (username) => {
  checking = true; drawTop();
  try {
    Object.assign(project, await api('/me/username', 'PUT', { username }), { paused: false });
    editing = false;
  } finally { checking = false; draw(); }
});
const setConnection = run(async (on) => {
  Object.assign(project, await api('/me/connection', 'PUT', { on }));
  draw();
});

const liveState = () => (project.paused ? project.profile?.live ?? null
  : status === 'connected' ? true : status === 'offline' ? false : project.profile?.live ?? null);
function liveBadge() {
  const live = liveState();
  return h('span', { id: 'live', role: 'status', className: `badge ${live === true ? 'on' : ''}` },
    t(live === true ? 'live' : live === false ? 'notLive' : 'liveUnknown'));
}
function statusEl() {
  const s = project.paused || !project.username ? 'idle' : status;
  return h('span', { id: 'status', className: `status ${s}`, role: 'status' }, t(s));
}

function account() {
  if (project.username && !editing && !checking) {
    const p = project.profile;
    return h('div', { className: 'account' },
      p?.avatar ? h('img', { className: 'avatar', src: p.avatar, alt: '', referrerPolicy: 'no-referrer' })
        : h('div', { className: 'avatar', title: t('noProfile') }, project.username[0].toUpperCase()),
      h('div', { className: 'who' },
        h('b', {}, `@${project.username}`), h('span', { className: 'muted nick' }, p?.nickname ?? ''),
        h('div', { className: 'line' }, statusEl(), liveBadge())),
      h('button', { type: 'button', className: 'ghost', title: t('edit'), 'aria-label': t('edit'), onclick: () => { editing = true; typed = project.username; drawTop(); } }, '✎'),
      h('button', { type: 'button', className: 'primary', onclick: () => setConnection(project.paused) }, t(project.paused ? 'connect' : 'disconnect')));
  }
  const input = h('input', { type: 'text', value: typed ?? '', placeholder: '@username', 'aria-label': t('username'), autocomplete: 'off', disabled: checking, oninput: (e) => { typed = e.target.value; } });
  return h('form', { className: 'account', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) setUser(input.value); } },
    input, h('button', { className: 'primary', disabled: checking }, t(checking ? 'checking' : 'connect')),
    project.username && !checking ? h('button', { type: 'button', onclick: () => { editing = false; drawTop(); } }, t('cancel')) : null);
}

function setLang(next) {
  if (next === lang) return;
  lang = next;
  store.set('sp-lang', lang);
  document.documentElement.lang = lang;
  config.lang = lang;
  drawnPage = null;
  save();
  draw();
}
const langSwitch = () => h('div', { className: 'lang', role: 'group', 'aria-label': 'Bahasa / Language' },
  icon('globe'),
  ...[['id', 'ID', 'Bahasa Indonesia'], ['en', 'EN', 'English']].map(([code, label, name]) =>
    h('button', { type: 'button', title: name, 'aria-pressed': String(lang === code), onclick: () => setLang(code) }, label)));

function drawTop() {
  document.getElementById('top').replaceChildren(account(), langSwitch());
}

// ---- menu with search ----
function drawMenu() {
  search.placeholder = t('search');
  search.setAttribute('aria-label', t('search'));
  const q = search.value.trim().toLowerCase();
  const nodes = MENU.flatMap(([group, pages]) => {
    const found = pages.filter((p) => !q || `${t(p)} ${t(group)} ${KEYWORDS[p] ?? ''}`.toLowerCase().includes(q));
    if (!found.length) return [];
    return [h('p', { className: 'group' }, t(group)), ...found.map((p) => h('button', {
      type: 'button', 'aria-current': page === p ? 'page' : 'false', onclick: () => { page = p; draw(); scrollTo(0, 0); },
    }, icon(p), t(p)))];
  });
  document.getElementById('menu').replaceChildren(...(nodes.length ? nodes : [h('p', { className: 'group' }, t('noResult'))]));
}
search.addEventListener('input', drawMenu);

// ---- layout ----
let drawnPage = null;
function draw() {
  if (!project) return;
  drawTop();
  drawMenu();
  if (page === 'dashboard') {
    drawnPage = page;
    app.replaceChildren(
      h('div', { className: 'card hero' }, h('h1', {}, project.username ? `${t('hello')}, @${project.username}` : t('hello')), h('p', {}, t('about'))),
      statsBlock());
    loadReport().catch(() => {});
    return;
  }
  // the preview is built once per page, so editing does not reload the iframe
  if (drawnPage !== page) {
    drawnPage = page;
    app.replaceChildren(h('h1', {}, t(page)), h('div', { className: 'grid' },
      h('section', { id: 'settings' }), h('aside', { className: 'side' }, previewCard())));
  }
  const y = scrollY;
  document.getElementById('settings').replaceChildren(...[...lookCards(page), ...settings()].filter(Boolean));
  scrollTo(0, y);
}

async function load() {
  project = await api('/me');
  config = project.config;
  lang = store.get('sp-lang') || config.lang;
  files = await api('/me/files');
  draw();
  connect(project.id, (m) => {
    if (m.type === 'status') {
      status = m.state;
      document.getElementById('status')?.replaceWith(statusEl());
      document.getElementById('live')?.replaceWith(liveBadge());
    } else if (m.type === 'chat' && tts && !speechSynthesis.pending) {
      const u = new SpeechSynthesisUtterance(`${m.user.name}: ${m.text}`);
      u.lang = lang === 'id' ? 'id-ID' : 'en-US';
      speechSynthesis.speak(u);
    }
  });
}

async function createProject() {
  key = (await api('/projects', 'POST')).key;
  store.set('sp-key', key);
  await load();
  if (config.lang !== lang) { config.lang = lang; save(); }
}

// No landing page: open the dashboard, creating a project on the first visit.
async function start() {
  if (key) {
    try {
      await load();
      return store.set('sp-key', key);
    } catch (e) {
      if (e.status !== 401) throw e;
      store.del('sp-key');
    }
  }
  await createProject();
}

if (location.hash) history.replaceState(null, '', '/');
start().catch((e) => toast(I18N[lang][e.message] ?? t('failed')));
