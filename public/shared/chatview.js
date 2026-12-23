// Chat themes and the message renderer, shared by the overlay and the dashboard gallery.
import { h } from '/shared/common.js';

export const CHAT_GROUPS = [
  ['default', [['bersih', 'Bersih'], ['terang', 'Terang'], ['polos', 'Tanpa Latar']]],
  ['cute', [['awan', 'Awan'], ['neko', 'Neko'], ['stroberi', 'Stroberi'], ['catatan', 'Catatan']]],
  ['cool', [['neon', 'Neon'], ['hud', 'Cyber HUD'], ['emas', 'Hitam Emas'], ['api', 'Api']]],
  ['anime', [['manga', 'Manga'], ['sakura', 'Sakura'], ['aksi', 'Jurus'], ['bintang', 'Gadis Bintang']]],
];
export const CHAT_IDS = CHAT_GROUPS.flatMap(([, list]) => list.map(([id]) => id));

const FONTS = {
  sans: 'system-ui,"Segoe UI",sans-serif', rounded: 'Nunito,system-ui,sans-serif', cute: 'Fredoka,Nunito,system-ui,sans-serif',
  comic: 'Bangers,Impact,sans-serif', tech: 'Orbitron,system-ui,sans-serif', serif: 'Georgia,serif',
};
export const FONT_NAMES = Object.keys(FONTS);

export function chatList(el, theme, style) {
  el.className = `chatlist ct-${theme} ${style.position === 'top' ? 'from-top' : ''} side-${style.side}`;
  const vars = {
    '--acc': style.accent, '--txt': style.text, '--bubble': style.panel, '--ff': FONTS[style.font],
    '--size': `${style.fontSize}px`, '--op': `${style.opacity}%`, '--w': style.width ? `${style.width}px` : '',
  };
  for (const [k, v] of Object.entries(vars)) {
    if (v) el.style.setProperty(k, v); else el.style.removeProperty(k);
  }
}

export function chatMessage(m, style, animate) {
  const chips = style.badges ? [
    m.topRank && ['top', `TOP ${m.topRank}`],
    m.mod && ['mod', 'MOD'],
    m.sub && ['sub', 'SUB'],
    m.friend && ['friend', 'TEMAN'],
    m.teamLevel && ['team', `TIM ${m.teamLevel}`],
    m.gifterLevel && ['level', `LV ${m.gifterLevel}`],
  ].filter(Boolean) : [];
  return h('div', { className: `cm ${animate ? `in-${style.anim}` : ''}` },
    !style.avatar ? null : m.user.avatar ? h('img', { className: 'av', src: m.user.avatar, alt: '', referrerPolicy: 'no-referrer' })
      : h('span', { className: 'av' }, m.user.name.slice(0, 1).toUpperCase()),
    h('div', { className: 'bub' },
      h('div', { className: 'hd' }, h('b', {}, m.user.name), ...chips.map(([k, label]) => h('i', { className: `chip ${k}` }, label))),
      h('p', {}, m.text)));
}

export const SAMPLES = [
  { user: { name: 'Budi' }, text: 'Halo kak, baru gabung!', follower: true, gifterLevel: 12 },
  { user: { name: 'Sari' }, text: 'Seru banget live-nya', mod: true, teamLevel: 4 },
  { user: { name: 'Andi' }, text: 'Gas lanjut, semangat!', sub: true, topRank: 1 },
];
