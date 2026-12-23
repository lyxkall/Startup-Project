import { h } from '/shared/common.js';
import { play } from '/shared/sound.js';
import { files, view } from '../state.js';
import { card, t } from '../ui.js';
import { field, set } from './controls.js';
import { deleteButton, isSound, uploader } from './files.js';

export function soundCard(obj, hint) {
  const custom = files.filter(isSound);
  const options = [['chime', t('chime')], ...custom.map((u, i) => [u, `${t('custom')} ${i + 1} (${u.split('.').pop()})`])];
  if (obj.sound.startsWith('https://')) options.push([obj.sound, 'URL']);
  return card('sounds',
    hint ? h('p', { className: 'muted' }, t(hint)) : null,
    h('label', { className: 'check', style: 'margin:8px 0' },
      h('input', { type: 'checkbox', role: 'switch', className: 'switch', checked: obj.soundOn, onchange: (e) => { set(obj, 'soundOn', e.target.checked); view.draw(); } }),
      `${t('soundOn')}: ${t(obj.soundOn ? 'on' : 'off')}`),
    h('div', { className: 'fields' },
      h('label', {}, t('sounds'), h('select', { onchange: (e) => { set(obj, 'sound', e.target.value); view.draw(); } },
        ...options.map(([value, text]) => h('option', { value, selected: obj.sound === value }, text)))),
      field('volume', obj, 'volume', 'range', { min: 0, max: 100 }),
      h('label', {}, t('soundUrl'), h('input', { type: 'url', value: obj.sound.startsWith('https://') ? obj.sound : '', onchange: (e) => { set(obj, 'sound', e.target.value || 'chime'); view.draw(); } })),
      uploader('uploadSound', 'audio/mpeg,audio/ogg,audio/wav,.mp3,.ogg,.wav', (url) => Object.assign(obj, { sound: url, soundOn: true }))),
    h('div', { className: 'line', style: 'margin-top:12px' },
      h('button', { type: 'button', onclick: () => play({ ...obj, soundOn: true }) }, t('listen')),
      deleteButton(obj.sound, () => { obj.sound = 'chime'; })));
}
