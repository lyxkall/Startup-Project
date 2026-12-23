// Theme and appearance cards of one overlay.
import { h } from '/shared/common.js';
import { save } from '../api.js';
import { ALERT_TYPES, THEMES } from '../constants.js';
import { config, view } from '../state.js';
import { card, t } from '../ui.js';
import { check, field, select, set } from './controls.js';

export function lookCards(name) {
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
      onclick: () => { style.theme = theme; clear(); save(); view.draw(); },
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
      h('button', { type: 'button', style: 'margin-top:12px', onclick: () => { clear(); save(); view.draw(); } }, t('resetColor'))),
  ];
}
