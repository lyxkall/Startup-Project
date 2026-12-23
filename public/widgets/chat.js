import { CHAT_IDS, SAMPLES, chatList, chatMessage } from '/shared/chatview.js';
import { play } from '/shared/sound.js';
import { config, params, preview, root } from './context.js';

const chatTheme = CHAT_IDS.includes(params.get('theme')) ? params.get('theme') : 'bersih';
let lastPing = 0;

// Which viewers may appear. Selected groups add up: matching any one of them is enough.
function allowed(m) {
  const c = config.chat;
  const a = c.audience;
  if (m.test || a.all) return true;
  return (a.follower && m.follower) || (a.friend && m.friend) || (a.subscriber && m.sub) || (a.moderator && m.mod)
    || (a.team && m.teamLevel >= c.teamLevel) || (a.topGifter && m.topRank > 0);
}

function addChat(m, silent) {
  const c = config.chat;
  const style = config.chatStyles[chatTheme];
  const lower = m.text.toLowerCase();
  if (!silent) {
    if (!allowed(m) || (!m.test && (m.gifterLevel ?? 0) < c.gifterLevel)) return;
    if (c.hideCommands && m.text.startsWith('!')) return;
    if (c.blocked.split(',').map((w) => w.trim().toLowerCase()).some((w) => w && (lower.includes(w) || m.user.name.toLowerCase().includes(w)))) return;
  }
  const el = chatMessage(m, style, !silent);
  root.append(el);
  while (root.children.length > style.max) root.firstChild.remove();
  if (silent) return;
  if (Date.now() - lastPing > 1000) { lastPing = Date.now(); play(c); }
  if (style.lifetime) setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, style.lifetime * 1000);
}

export function applyChat() {
  chatList(root, chatTheme, config.chatStyles[chatTheme]);
  if (preview) { root.replaceChildren(); SAMPLES.forEach((m) => addChat(m, true)); }
}
export { addChat };
