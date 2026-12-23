// The Customize window of one chat theme.
import { h } from '/shared/common.js';
import { FONT_NAMES } from '/shared/chatview.js';
import { api, run, save } from '../../api.js';
import { config, view } from '../../state.js';
import { copy, t } from '../../ui.js';
import { check, field, select, set } from '../../components/controls.js';
import { chatUrl, stage } from './stage.js';

export function customize(theme, name) {
  const style = config.chatStyles[theme];
  const dialog = h('dialog', { className: 'modal' });
  const color = (label, k) => h('label', {}, t(label),
    h('input', { type: 'color', value: style[k] || getComputedStyle(dialog.querySelector('.chatlist')).getPropertyValue({ accent: '--a', text: '--t', panel: '--b' }[k]).trim().slice(0, 7) || '#000000', onchange: (e) => set(style, k, e.target.value) }));
  const fill = () => {
    const holder = h('div', {}, stage(theme));
    dialog.replaceChildren(
      h('div', { className: 'row-between' }, h('h2', {}, `${t('customize')}: ${name}`), h('button', { type: 'button', onclick: () => dialog.close() }, t('close'))),
      h('div', { className: 'modal-body' }, holder, h('div', { className: 'fields' })));
    // colour inputs read the theme's defaults, so the preview must be in the page first
    dialog.querySelector('.fields').append(
      color('nameColor', 'accent'), color('textColor', 'text'), color('bubbleColor', 'panel'),
      select('font', style, 'font', [['theme', t('font_theme')], ...FONT_NAMES.map((f) => [f, f])]),
      field('fontSize', style, 'fontSize', 'number', { min: 10, max: 48 }),
      field('opacity', style, 'opacity', 'number', { min: 0, max: 100 }),
      field('width', style, 'width', 'number', { min: 0, max: 1920 }),
      select('side', style, 'side', ['left', 'center', 'right'].map((v) => [v, t(v)])),
      select('position', style, 'position', [['bottom', t('bottom')], ['top', t('topPos')]]),
      select('anim', style, 'anim', ['slide', 'pop', 'fade', 'drop'].map((v) => [v, v])),
      field('max', style, 'max', 'number', { min: 1, max: 30 }),
      field('lifetime', style, 'lifetime', 'number', { min: 0, max: 600 }),
      check('avatar', style, 'avatar'), check('badges', style, 'badges'));
    dialog.querySelector('.modal-body').append(h('div', { className: 'modal-foot' },
      h('p', { className: 'muted small' }, t('testHint')),
      h('div', { className: 'line' },
        h('button', { type: 'button', className: 'primary', onclick: () => copy(chatUrl(theme)) }, t('copy')),
        h('button', { type: 'button', onclick: run(async () => { await api('/me/test', 'POST', { type: 'chat' }); }) }, t('test')),
        h('button', { type: 'button', onclick: () => { Object.assign(style, { accent: '', text: '', panel: '', font: 'theme', fontSize: 18, opacity: 100, width: 0, side: 'left' }); save(); fill(); } }, t('resetTheme')))));
  };
  // runs after the input's own handler has updated the config
  dialog.addEventListener('change', () => dialog.querySelector('.stage').replaceWith(stage(theme)));
  dialog.addEventListener('close', () => { dialog.remove(); view.draw(); });
  document.body.append(dialog);
  dialog.showModal();
  fill();
}
