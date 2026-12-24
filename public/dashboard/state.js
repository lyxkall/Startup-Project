// Shared dashboard state. Other modules read these directly and change them through the setters.
import { store } from './store.js';

export let lang = store.get('sp-lang') || 'id';
export let key = new URLSearchParams(location.hash.slice(1)).get('key') || store.get('sp-key');
export let project, config, files = [], page = 'dashboard', status = 'idle', tts = false;

export const setLangValue = (v) => { lang = v; };
export const setKey = (v) => { key = v; };
export const setProject = (v) => { project = v; };
export const setConfig = (v) => { config = v; };
export const setFiles = (v) => { files = v; };
export const setPage = (v) => { page = v; };
export const setStatus = (v) => { status = v; };
export const setTts = (v) => { tts = v; };

export let data = { totals: {}, viewers: 0 };
export const setData = (v) => { data = v; };

// Filled in by router.js and pages/home.js, so components can redraw without importing them.
export const view = { draw() {}, drawTop() {}, reset() {}, async refreshReport() {} };
