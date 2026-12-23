// Top bar: TikTok username, profile photo, connection and LIVE status.
import { h } from '/shared/common.js';
import { api, run } from '../api.js';
import { project, status, view } from '../state.js';
import { t } from '../ui.js';

let editing = false, checking = false, typed = null;

export const setUser = run(async (username) => {
  checking = true; view.drawTop();
  try {
    Object.assign(project, await api('/me/username', 'PUT', { username }), { paused: false });
    editing = false;
  } finally { checking = false; view.draw(); }
});
export const setConnection = run(async (on) => {
  Object.assign(project, await api('/me/connection', 'PUT', { on }));
  view.draw();
});

export const liveState = () => (project.paused ? project.profile?.live ?? null
  : status === 'connected' ? true : status === 'offline' ? false : project.profile?.live ?? null);
export function liveBadge() {
  const live = liveState();
  return h('span', { id: 'live', role: 'status', className: `badge ${live === true ? 'on' : ''}` },
    t(live === true ? 'live' : live === false ? 'notLive' : 'liveUnknown'));
}
export function statusEl() {
  const s = project.paused || !project.username ? 'idle' : status;
  return h('span', { id: 'status', className: `status ${s}`, role: 'status' }, t(s));
}

export function account() {
  if (project.username && !editing && !checking) {
    const p = project.profile;
    return h('div', { className: 'account' },
      p?.avatar ? h('img', { className: 'avatar', src: p.avatar, alt: '', referrerPolicy: 'no-referrer' })
        : h('div', { className: 'avatar', title: t('noProfile') }, project.username[0].toUpperCase()),
      h('div', { className: 'who' },
        h('b', {}, `@${project.username}`), h('span', { className: 'muted nick' }, p?.nickname ?? ''),
        h('div', { className: 'line' }, statusEl(), liveBadge())),
      h('button', { type: 'button', className: 'ghost', title: t('edit'), 'aria-label': t('edit'), onclick: () => { editing = true; typed = project.username; view.drawTop(); } }, '✎'),
      h('button', { type: 'button', className: 'primary', onclick: () => setConnection(project.paused) }, t(project.paused ? 'connect' : 'disconnect')));
  }
  const input = h('input', { type: 'text', value: typed ?? '', placeholder: '@username', 'aria-label': t('username'), autocomplete: 'off', disabled: checking, oninput: (e) => { typed = e.target.value; } });
  return h('form', { className: 'account', onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) setUser(input.value); } },
    input, h('button', { className: 'primary', disabled: checking }, t(checking ? 'checking' : 'connect')),
    project.username && !checking ? h('button', { type: 'button', onclick: () => { editing = false; view.drawTop(); } }, t('cancel')) : null);
}
