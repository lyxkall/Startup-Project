// Upload, list and delete the user's images and sounds.
import { h } from '/shared/common.js';
import { api, run, save } from '../api.js';
import { files, setFiles, view } from '../state.js';
import { t } from '../ui.js';

export const isSound = (u) => /\.(mp3|ogg|wav)$/.test(u);
export const images = () => ['star', 'heart', 'gift', 'crown', 'share'].map((n) => `/assets/${n}.svg`).concat(files.filter((u) => !isSound(u)));

export function uploader(label, accept, apply) {
  return h('label', {}, t(label), h('input', { type: 'file', accept, onchange: run(async (e) => {
    const body = new FormData();
    body.append('file', e.target.files[0]);
    const { url } = await api('/me/files', 'POST', body);
    setFiles(await api('/me/files'));
    apply(url); save(); view.draw();
  }) }));
}
export function deleteButton(url, clear) {
  if (!files.includes(url)) return null;
  return h('button', { type: 'button', onclick: run(async () => {
    await api(`/me/files/${url.split('/').pop()}`, 'DELETE');
    setFiles(await api('/me/files'));
    clear(); save(); view.draw();
  }) }, t('remove'));
}
