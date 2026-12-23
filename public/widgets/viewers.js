import { h } from '/shared/common.js';
import { config, data, num, preview, root, t } from './context.js';

export function renderViewers() {
  const s = config.viewers;
  root.replaceChildren(h('div', { className: 'viewers box' },
    h('b', {}, num(preview && !data.viewers ? 128 : data.viewers)), s.showLabel ? s.label || t().viewers : null));
}
