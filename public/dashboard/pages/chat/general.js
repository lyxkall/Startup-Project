// Left column: who may appear in the chat overlay, blocked words, sound.
import { h } from '/shared/common.js';
import { save } from '../../api.js';
import { config, setTts, tts, view } from '../../state.js';
import { card, t } from '../../ui.js';
import { check, field } from '../../components/controls.js';
import { soundCard } from '../../components/sound.js';

export function generalPanel() {
  const c = config.chat;
  const a = c.audience;
  const toggle = (k) => {
    if (k === 'all') Object.keys(a).forEach((n) => { a[n] = n === 'all'; });
    else {
      a[k] = !a[k];
      a.all = !Object.keys(a).some((n) => n !== 'all' && a[n]);
    }
    save(); view.draw();
  };
  return [
    card('general', h('p', { className: 'muted' }, t('generalHint')),
      h('h3', {}, t('allowed')),
      h('div', { className: 'chips' }, ...Object.keys(a).map((k) => h('button', { type: 'button', 'aria-pressed': String(a[k]), onclick: () => toggle(k) }, t(`aud_${k}`)))),
      h('p', { className: 'muted small' }, t('audHint')),
      h('div', { className: 'stack' },
        a.team ? field('teamLevel', c, 'teamLevel', 'number', { min: 1, max: 50 }) : null,
        field('gifterLevel', c, 'gifterLevel', 'number', { min: 0, max: 50 }),
        field('blocked', c, 'blocked'),
        check('hideCommands', c, 'hideCommands'),
        h('label', { className: 'check' },
          h('input', { type: 'checkbox', checked: tts, onchange: (e) => { setTts(e.target.checked); if (!e.target.checked) speechSynthesis.cancel(); } }), t('tts')))),
    soundCard(c, 'soundHint_chat'),
  ];
}
