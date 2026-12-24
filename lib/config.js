import { GOAL_FONTS, GOAL_TYPES, goalDefaults } from '../public/shared/goaldata.js';

export const THEMES = ['minimal', 'neon', 'pastel', 'retro', 'gaming', 'elegan'];
export const ANIMS = ['pop', 'slide', 'fade', 'drop'];
export const ALERTS = ['follow', 'share', 'like', 'likeTarget', 'gift', 'bigGift'];
// every overlay has its own look
export const OVERLAYS = [...ALERTS, 'top', 'viewers'];

const sound = (soundOn) => ({ soundOn, sound: 'chime', volume: 60 });
const alert = (image, anim = 'pop', extra = {}) => ({ enabled: true, image: `/assets/${image}.svg`, ...sound(true),
  text: '', duration: 5, anim, imageSize: 140, textSize: 24, align: 'middle', gap: 0, ...extra });
const style = () => ({ theme: 'minimal', accent: '', text: '', panel: '', fontSize: 18, font: 'theme',
  opacity: 100, radius: -1, border: true, width: 0, side: 'left' });

export const CHAT_THEMES = ['bersih', 'terang', 'polos', 'awan', 'neko', 'stroberi', 'catatan',
  'neon', 'hud', 'emas', 'api', 'manga', 'sakura', 'aksi', 'bintang'];
const chatStyle = () => ({ accent: '', text: '', panel: '', fontSize: 18, font: 'theme', opacity: 100, width: 0, side: 'left',
  max: 8, lifetime: 30, position: 'bottom', anim: 'slide', avatar: true, badges: true });
const audience = () => ({ all: true, follower: false, friend: false, subscriber: false, moderator: false, team: false, topGifter: false });

export const DEFAULTS = {
  lang: 'id',
  chat: { audience: audience(), teamLevel: 1, gifterLevel: 0, hideCommands: true, blocked: '', ...sound(false) },
  chatStyles: Object.fromEntries(CHAT_THEMES.map((k) => [k, chatStyle()])),
  alerts: {
    follow: alert('star', 'slide'),
    share: alert('share', 'slide'),
    like: alert('heart', 'fade', { every: 100 }),
    likeTarget: alert('heart', 'drop', { duration: 8 }),
    gift: alert('gift', 'pop', { minCoins: 1 }),
    bigGift: alert('crown', 'drop', { minCoins: 500, duration: 8 }),
  },
  goals: Object.fromEntries(GOAL_TYPES.map((k) => [k, goalDefaults(k)])),
  top: { count: 5, title: '', showCoins: true, ...sound(false) },
  viewers: { label: '', showLabel: true },
  styles: Object.fromEntries(OVERLAYS.map((k) => [k, style()])),
};

const LIMITS = {
  fontSize: [10, 48], max: [1, 30], lifetime: [0, 600], volume: [0, 100], duration: [2, 30],
  every: [10, 100000], minCoins: [1, 1000000], target: [1, 100000000], count: [1, 10],
  imageSize: [40, 400], textSize: [12, 60], gap: [0, 30], barHeight: [4, 48],
  opacity: [0, 100], teamLevel: [1, 50], gifterLevel: [0, 50], radius: [-1, 40], width: [0, 1920],
};
const ENUMS = {
  lang: ['id', 'en'], theme: THEMES, position: ['top', 'bottom'], anim: ANIMS, align: ['top', 'middle', 'bottom'],
  font: ['theme', 'sans', 'serif', 'mono', 'rounded', 'condensed', 'cute', 'comic', 'tech'], side: ['left', 'center', 'right'],
  whenReached: ['increase', 'keep', 'hide'],
};
const GOAL_COLORS = ['bg', 'titleColor', 'valueColor', 'barColor', 'trackColor'];
const COLOR = /^#[0-9a-fA-F]{6}$/;

export function isMediaUrl(v) {
  return typeof v === 'string' && v.length <= 500 &&
    (v === '' || /^\/(assets|uploads)\/[\w./-]+$/.test(v) && !v.includes('..') || /^https:\/\/[^\s"'<>\\]+$/.test(v));
}

function clean(def, val, key) {
  if (def !== null && typeof def === 'object') {
    const src = val && typeof val === 'object' ? val : {};
    return Object.fromEntries(Object.keys(def).map((k) => [k, clean(def[k], src[k], k)]));
  }
  if (typeof val !== typeof def) return def;
  if (typeof def === 'number') {
    const [lo, hi] = LIMITS[key] ?? [0, 1e9];
    return Number.isFinite(val) ? Math.min(hi, Math.max(lo, Math.round(val))) : def;
  }
  if (typeof def === 'boolean') return val;
  if (ENUMS[key]) return ENUMS[key].includes(val) ? val : def;
  if (GOAL_COLORS.includes(key)) return COLOR.test(val) ? val : def;
  // 'text' is a colour inside styles but a message inside alerts
  if (key === 'accent' || key === 'panel') return val === '' || COLOR.test(val) ? val : def;
  if (key === 'image') return isMediaUrl(val) ? val : def;
  if (key === 'sound') return val === 'chime' || isMediaUrl(val) ? val : def;
  return val.slice(0, key === 'blocked' ? 2000 : 140);
}

// Carries settings saved by earlier betas (one global theme and alert volume) into the per-overlay shape.
function upgrade(input) {
  const old = structuredClone(input && typeof input === 'object' ? input : {});
  if (!old.styles) {
    old.styles = Object.fromEntries(OVERLAYS.map((k) => [k, {
      theme: old.theme, fontSize: old.fontSize, accent: old.colors?.accent, panel: old.colors?.panel,
      text: old.alerts?.[k]?.textColor || old.colors?.text,
    }]));
    const master = old.alerts?.volume;
    for (const type of ALERTS) {
      const a = old.alerts?.[type];
      if (!a) continue;
      if (typeof master === 'number') a.volume = Math.round(((a.volume ?? 100) * master) / 100);
      if (a.sound === '') Object.assign(a, { sound: 'chime', soundOn: false });
    }
  }
  if (!old.chatStyles) {
    const { max, lifetime, position, anim, avatar, badges } = old.chat ?? {};
    old.chatStyles = Object.fromEntries(CHAT_THEMES.map((k) => [k, { max, lifetime, position, anim, avatar, badges }]));
  }
  // goals from before the Goals page keep their title, target and sound, and take the new bar look
  for (const g of Object.values(old.goals ?? {})) {
    if (g && !g.bg) { delete g.barHeight; delete g.showPercent; }
  }
  return old;
}

export function sanitize(input) {
  const src = upgrade(input);
  const config = clean(DEFAULTS, src, '');
  for (const k of GOAL_TYPES) {
    const font = src.goals?.[k]?.font;
    config.goals[k].font = GOAL_FONTS[font] ? font : 'passion';
    config.goals[k].radius = Math.max(0, config.goals[k].radius);
  }
  for (const k of OVERLAYS) {
    const text = src.styles?.[k]?.text;
    config.styles[k].text = typeof text === 'string' && COLOR.test(text) ? text : '';
  }
  for (const k of CHAT_THEMES) {
    const text = src.chatStyles?.[k]?.text;
    config.chatStyles[k].text = typeof text === 'string' && COLOR.test(text) ? text : '';
  }
  // custom like targets: a list, so it is handled outside DEFAULTS
  const list = Array.isArray(src.likeMilestones) ? src.likeMilestones : [];
  config.likeMilestones = list.slice(0, 10).map((m) => ({
    value: Math.min(1e8, Math.max(1, Math.round(Number(m?.value)) || 1)),
    text: String(m?.text ?? '').slice(0, 140),
    image: isMediaUrl(m?.image) ? m.image : '',
  }));
  return config;
}

export function cleanUsername(v) {
  const s = String(v ?? '').trim()
    .replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0].toLowerCase();
  return /^[a-z0-9_.]{2,24}$/.test(s) ? s : '';
}
