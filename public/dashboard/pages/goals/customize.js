// The Customize Goal window. Changes are kept in a draft until Simpan is pressed.
import { h } from '/shared/common.js';
import { GOAL_FONTS, GOAL_META, GOAL_THEMES, goalDefaults } from '/shared/goaldata.js';
import { goalCount, goalView } from '/shared/goalview.js';
import { play } from '/shared/sound.js';
import { api, run, save } from '../../api.js';
import { isSound } from '../../components/files.js';
import { icon } from '../../icons.js';
import { config, data, files, lang, setFiles, view } from '../../state.js';
import { t } from '../../ui.js';

export function customizeGoal(type) {
  const meta = GOAL_META[type];
  let g = structuredClone(config.goals[type]);
  const dialog = h('dialog', { className: 'modal goal-modal' });
  const holder = h('div', { className: 'checker' });
  const show = () => holder.replaceChildren(goalView(null, type, { ...g, width: 0, whenReached: g.whenReached === 'hide' ? 'keep' : g.whenReached }, goalCount(type, data), lang));
  const update = (k, v) => { g[k] = v; show(); };

  const input = (label, k, kind = 'text', props = {}) => h('label', {}, label,
    h('input', { type: kind, value: g[k], ...props, oninput: (e) => update(k, kind === 'number' || kind === 'range' ? Number(e.target.value) : e.target.value) }));
  const check = (label, k) => h('label', { className: 'check' },
    h('input', { type: 'checkbox', checked: g[k], onchange: (e) => update(k, e.target.checked) }), label);
  const select = (label, value, options, onchange) => h('label', {}, label,
    h('select', { onchange: (e) => onchange(e.target.value) }, ...options.map(([v, text]) => h('option', { value: v, selected: v === value }, text))));

  const themeOf = () => Object.keys(GOAL_THEMES).find((k) => Object.entries(GOAL_THEMES[k](type)).every(([key, v]) => g[key] === v)) ?? '';

  const sounds = () => [['chime', t('chime')], ...files.filter(isSound).map((u, i) => [u, `${t('custom')} ${i + 1} (${u.split('.').pop()})`]),
    ...(g.sound.startsWith('https://') ? [[g.sound, 'URL']] : [])];
  const upload = run(async (e) => {
    const body = new FormData();
    body.append('file', e.target.files[0]);
    const { url } = await api('/me/files', 'POST', body);
    setFiles(await api('/me/files'));
    Object.assign(g, { sound: url, soundOn: true });
    fill();
  });
  const removeSound = run(async () => {
    const url = g.sound;
    await api(`/me/files/${url.split('/').pop()}`, 'DELETE');
    setFiles(await api('/me/files'));
    g.sound = 'chime';
    fill();
  });

  let openAdvanced = false;
  function fill() {
    const scroll = dialog.querySelector('.goal-scroll')?.scrollTop ?? 0;
    const theme = themeOf();
    dialog.replaceChildren(
      h('div', { className: 'row-between' }, h('h2', {}, 'Customize Goal Overlay'),
        h('button', { type: 'button', className: 'ghost', 'aria-label': t('close'), onclick: () => dialog.close() }, '✕')),
      h('div', { className: 'goal-scroll' }, holder,
        h('div', { className: 'goal-cols' },
          h('div', {},
            select(t('theme'), theme, [...(theme ? [] : [['', t('customColors')]]), ...Object.keys(GOAL_THEMES).map((k) => [k, k[0].toUpperCase() + k.slice(1)])],
              (v) => { if (v) Object.assign(g, GOAL_THEMES[v](type)); fill(); }),
            select(t('font'), g.font, Object.entries(GOAL_FONTS).map(([k, [name]]) => [k, name]), (v) => update('font', v)),
            h('label', {}, `${t('fontSizeShort')} (default: 28)`, h('input', { type: 'number', min: 10, max: 48, value: g.fontSize, oninput: (e) => update('fontSize', Number(e.target.value) || 28) })),
            h('label', {}, t('goalTitle'), h('input', { type: 'text', maxLength: 140, value: g.title || meta.title, oninput: (e) => update('title', e.target.value === meta.title ? '' : e.target.value) })),
            h('label', {}, t('goalTarget'), h('input', { type: 'number', min: 1, value: g.target, oninput: (e) => update('target', Math.max(1, Math.round(Number(e.target.value)) || 1)) })),
            select(t('whenReached'), g.whenReached, [['increase', t('reachIncrease')], ['keep', t('reachKeep')], ['hide', t('reachHide')]], (v) => update('whenReached', v))),
          h('div', {},
            input(t('bgColor'), 'bg', 'color'), input(t('goalTitle'), 'titleColor', 'color'), input(t('goalTarget'), 'valueColor', 'color'),
            input('Progress Bar', 'barColor', 'color'), input('Remaining Goal', 'trackColor', 'color'),
            h('button', { type: 'button', className: 'danger', onclick: () => { g = goalDefaults(type); fill(); } }, icon('reset'), 'Reset Default'))),
        h('details', { open: openAdvanced, ontoggle: (e) => { openAdvanced = e.target.open; } }, h('summary', {}, t('advanced')),
          h('div', { className: 'fields' },
            check(t('showNumbers'), 'showNumbers'), check(t('showPercent'), 'showPercent'),
            input(t('barHeight'), 'barHeight', 'number', { min: 4, max: 48 }), input(t('radius'), 'radius', 'number', { min: 0, max: 40 }),
            input(t('opacity'), 'opacity', 'number', { min: 0, max: 100 }), input(t('width'), 'width', 'number', { min: 0, max: 1920 }),
            select(t('side'), g.side, ['left', 'center', 'right'].map((s) => [s, t(s)]), (v) => update('side', v)),
            check(t('soundHint_goal'), 'soundOn'),
            select(t('sounds'), g.sound, sounds(), (v) => { g.sound = v; fill(); }),
            input(t('volume'), 'volume', 'range', { min: 0, max: 100 }),
            h('label', {}, t('soundUrl'), h('input', { type: 'url', value: g.sound.startsWith('https://') ? g.sound : '', onchange: (e) => { g.sound = e.target.value || 'chime'; fill(); } })),
            h('label', {}, t('uploadSound'), h('input', { type: 'file', accept: 'audio/mpeg,audio/ogg,audio/wav,.mp3,.ogg,.wav', onchange: upload })),
            h('div', { className: 'line' },
              h('button', { type: 'button', onclick: () => play({ ...g, soundOn: true }) }, t('listen')),
              files.includes(g.sound) ? h('button', { type: 'button', onclick: removeSound }, t('remove')) : null)))),
      h('button', { type: 'button', className: 'save', onclick: () => { config.goals[type] = g; save(); dialog.close(); } }, t('saveButton')));
    dialog.querySelector('.goal-scroll').scrollTop = scroll;
    show();
  }

  dialog.addEventListener('close', () => { dialog.remove(); view.draw(); });
  document.body.append(dialog);
  fill();
  dialog.showModal();
}
