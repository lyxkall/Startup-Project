// Talking to the server.
import { I18N } from '/i18n/index.js';
import { config, key, lang, setConfig, view } from './state.js';
import { t, toast } from './ui.js';

let saveTimer;

export async function api(path, method = 'GET', body) {
  const headers = { 'x-edit-key': key ?? '' };
  if (body && !(body instanceof FormData)) { headers['content-type'] = 'application/json'; body = JSON.stringify(body); }
  const res = await fetch(`/api${path}`, { method, headers, body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(res.status === 413 ? 'too_big' : json.error || 'failed');
    err.status = res.status;
    throw err;
  }
  return json;
}
export const run = (fn) => async (...a) => {
  try { await fn(...a); } catch (e) { toast(I18N[lang][e.message] ?? t('failed')); }
};

export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(run(async () => {
    saveTimer = null;
    const sent = JSON.stringify(config);
    const saved = await api('/me/config', 'PUT', config);
    if (saveTimer || JSON.stringify(config) !== sent) return; // a newer edit is on its way
    if (JSON.stringify(saved) === sent) return toast(t('saved'));
    setConfig(saved);
    view.draw();
    toast(t('adjusted'));
  }), 400);
}
