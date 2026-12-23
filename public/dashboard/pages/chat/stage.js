// Theme preview used by the gallery and the Customize window.
import { h } from '/shared/common.js';
import { SAMPLES, chatList, chatMessage } from '/shared/chatview.js';
import { config } from '../../state.js';
import { overlayUrl } from '../../urls.js';

export const chatUrl = (theme) => `${overlayUrl('chat')}?theme=${theme}`;
export function stage(theme) {
  const style = config.chatStyles[theme];
  const list = h('div');
  chatList(list, theme, style);
  list.append(...SAMPLES.slice(0, style.max).map((m) => chatMessage(m, style, false)));
  return h('div', { className: 'stage', id: `stage-${theme}` }, list);
}
