import { ALERT_TYPES } from './constants.js';
import { project } from './state.js';

export const overlayUrl = (name) => {
  const base = `${location.origin}/overlay/${project.id}`;
  if (ALERT_TYPES.includes(name)) return `${base}/alert?type=${name}`;
  return `${base}/${name}`;
};
export const goalUrl = (type) => `${location.origin}/overlay/${project.id}/goal?type=${type}`;
