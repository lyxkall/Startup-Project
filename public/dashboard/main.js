// Entry point: open the saved project (or create one) and keep the status live.
import { connect } from '/shared/common.js';
import { I18N } from '/i18n/index.js';
import { api, save } from './api.js';
import { liveBadge, statusEl } from './components/account.js';
import { updateGoals } from './pages/goals/index.js';
import './router.js';
import { config, key, lang, project, setConfig, setData, setFiles, setKey, setLangValue, setProject, setStatus, tts, view } from './state.js';
import { store } from './store.js';
import { t, toast } from './ui.js';

async function load() {
  setProject(await api('/me'));
  setConfig(project.config);
  setLangValue(store.get('sp-lang') || config.lang);
  setFiles(await api('/me/files'));
  view.draw();
  connect(project.id, (m) => {
    if (m.type === 'status') {
      setStatus(m.state);
      document.getElementById('status')?.replaceWith(statusEl());
      document.getElementById('live')?.replaceWith(liveBadge());
    } else if (m.type === 'state') {
      setData(m);
      updateGoals();
    } else if (m.type === 'chat' && tts && !speechSynthesis.pending) {
      const u = new SpeechSynthesisUtterance(`${m.user.name}: ${m.text}`);
      u.lang = lang === 'id' ? 'id-ID' : 'en-US';
      speechSynthesis.speak(u);
    }
  });
}

async function createProject() {
  setKey((await api('/projects', 'POST')).key);
  store.set('sp-key', key);
  await load();
  if (config.lang !== lang) { config.lang = lang; save(); }
}

// No landing page: open the dashboard, creating a project on the first visit.
async function start() {
  if (key) {
    try {
      await load();
      return store.set('sp-key', key);
    } catch (e) {
      if (e.status !== 401) throw e;
      store.del('sp-key');
    }
  }
  await createProject();
}

if (location.hash) history.replaceState(null, '', '/');
start().catch((e) => toast(I18N[lang][e.message] ?? t('failed')));
