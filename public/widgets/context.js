// What every overlay widget shares: page address, settings and live data.
import { TEXT } from './text.js';

export const [, , id, widget] = location.pathname.split('/');
export const params = new URLSearchParams(location.search);
export const preview = params.has('preview');
export const root = document.getElementById('root');
export const GOALS = { like: 'goalLike', follow: 'goalFollow', gift: 'goalGift' };
export const goalType = GOALS[params.get('type')] ? params.get('type') : 'like';
export const styleKey = widget === 'goal' ? GOALS[goalType] : widget === 'alert' ? params.get('type') : widget;

export let config;
export let data = { totals: { like: 0, follow: 0, gift: 0 }, viewers: 0, top: [] };
export let seenState = false;
export const setConfig = (v) => { config = v; };
export const setData = (v) => { data = v; };
export const markSeen = () => { seenState = true; };

export const t = () => TEXT[config.lang];
export const num = (n) => n.toLocaleString(config.lang === 'id' ? 'id-ID' : 'en-US');

export function setWidth(el, style) {
  if (style.width) el.style.setProperty('--width', `${style.width}px`);
  else el.style.removeProperty('--width');
}
