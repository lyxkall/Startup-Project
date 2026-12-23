import { ALERT_TYPES, GOAL_PAGES } from './constants.js';
import { project } from './state.js';

export const overlayUrl = (name) => {
  const base = `${location.origin}/overlay/${project.id}`;
  if (ALERT_TYPES.includes(name)) return `${base}/alert?type=${name}`;
  if (GOAL_PAGES[name]) return `${base}/goal?type=${GOAL_PAGES[name]}`;
  return `${base}/${name}`;
};
