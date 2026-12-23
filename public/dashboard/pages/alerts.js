// Settings of the six alert overlays, including custom like targets.
import { h } from '/shared/common.js';
import { api, run, save } from '../api.js';
import { config, view } from '../state.js';
import { card, t } from '../ui.js';
import { check, field, select, set } from '../components/controls.js';
import { deleteButton, images, uploader } from '../components/files.js';
import { soundCard } from '../components/sound.js';

export function alertPage(type) {
  const a = config.alerts[type];
  const pick = (url) => { a.image = url; save(); view.draw(); };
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
        h('label', {}, t('imageUrl'), h('input', { type: 'url', value: a.image.startsWith('https://') ? a.image : '', onchange: (e) => { set(a, 'image', e.target.value); view.draw(); } })),
        uploader('uploadImage', 'image/png,image/jpeg,image/gif,image/webp', (url) => { a.image = url; })),
      deleteButton(a.image, () => { a.image = ''; })),
    soundCard(a),
  ];
}

export function milestonesCard() {
  const list = config.likeMilestones;
  return card('likeTarget', h('p', { className: 'muted' }, t('milestoneHint')),
    ...list.map((m, i) => h('div', { className: 'milestone' },
      h('div', { className: 'fields' },
        field('likeValue', m, 'value', 'number', { min: 1 }),
        field('milestoneText', m, 'text', 'text', { maxLength: 140 }),
        select('milestoneImage', m, 'image', [['', t('followAlert')], ...images().map((u, n) => [u, u.startsWith('/assets/') ? u.slice(8, -4) : `upload ${n - 4}`])])),
      h('div', { className: 'line', style: 'margin-top:10px' },
        h('button', { type: 'button', onclick: run(async () => { await api('/me/test', 'POST', { type: 'likeTarget', index: i }); }) }, t('test')),
        h('button', { type: 'button', onclick: () => { list.splice(i, 1); save(); view.draw(); } }, t('del'))))),
    list.length < 10 ? h('button', { type: 'button', className: 'primary', style: 'margin-top:12px', onclick: () => { list.push({ value: (list.at(-1)?.value ?? 0) + 1000, text: '', image: '' }); save(); view.draw(); } }, t('addMilestone')) : null);
}
