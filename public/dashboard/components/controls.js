// Inputs bound to a config object: every change is saved.
import { h } from '/shared/common.js';
import { save } from '../api.js';
import { t } from '../ui.js';

export const set = (obj, k, v) => { obj[k] = v; save(); };
export const field = (label, obj, k, type = 'text', props = {}) => h('label', {}, t(label),
  h('input', { type, value: obj[k], ...props, onchange: (e) => set(obj, k, type === 'number' || type === 'range' ? Number(e.target.value) : e.target.value) }));
export const check = (label, obj, k) => h('label', { className: 'check' },
  h('input', { type: 'checkbox', checked: obj[k], onchange: (e) => set(obj, k, e.target.checked) }), t(label));
export const select = (label, obj, k, options) => h('label', {}, t(label),
  h('select', { onchange: (e) => set(obj, k, e.target.value) },
    ...options.map(([value, text]) => h('option', { value, selected: obj[k] === value }, text))));
