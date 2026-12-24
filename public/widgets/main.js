// Entry point of every overlay: receive events and hand them to the widget.
import { applyStyle, connect } from '/shared/common.js';
import { config, id, markSeen, preview, root, setConfig, setData, setWidth, styleKey, widget } from './context.js';
import { queueAlert, sampleAlert } from './alert.js';
import { addChat, applyChat } from './chat.js';
import { renderGoal } from './goal.js';
import { renderTop } from './top.js';
import { renderViewers } from './viewers.js';

if (preview) document.body.classList.add('preview');
const RENDER = { goal: renderGoal, top: renderTop, viewers: renderViewers };
const render = () => { if (config) RENDER[widget]?.(); };

function applyConfig() {
  if (widget === 'chat') {
    applyChat();
    return;
  }
  if (widget === 'goal') return render();
  const style = config.styles[styleKey];
  if (widget !== 'alert') {
    root.className = `${widget} ${style.side}`;
    applyStyle(root, style);
    setWidth(root, style);
  }
  render();
  if (widget === 'alert' && preview) sampleAlert();
}

connect(id, (m) => {
  if (m.type === 'config') { setConfig(m.config); applyConfig(); }
  else if (m.type === 'state') { setData(m); render(); markSeen(); }
  else if (m.type === 'chat' && widget === 'chat' && config) addChat(m);
  else if (m.type === 'alert' && widget === 'alert') queueAlert(m.alert);
});
