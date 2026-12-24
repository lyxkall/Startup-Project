// Decides which page is on screen.
import { h } from '/shared/common.js';
import { account } from './components/account.js';
import { langSwitch } from './components/language.js';
import { lookCards } from './components/look.js';
import { drawMenu } from './components/menu.js';
import { previewCard } from './components/preview.js';
import { ALERT_TYPES } from './constants.js';
import { alertPage } from './pages/alerts.js';
import { drawChat } from './pages/chat/index.js';
import { drawGoals } from './pages/goals/index.js';
import { homeNodes, loadReport } from './pages/home.js';
import { topPage, viewersPage } from './pages/widgets.js';
import { page, project, view } from './state.js';
import { t } from './ui.js';

const app = document.getElementById('app');

function settings() {
  if (ALERT_TYPES.includes(page)) return alertPage(page);
  return { top: topPage, viewers: viewersPage }[page]();
}

function drawTop() {
  document.getElementById('top').replaceChildren(account(), langSwitch());
}

let drawnPage = null;
function draw() {
  if (!project) return;
  drawTop();
  drawMenu();
  if (page === 'dashboard') {
    drawnPage = page;
    app.replaceChildren(...homeNodes());
    loadReport().catch(() => {});
    return;
  }
  if (page === 'chat') {
    drawnPage = page;
    drawChat();
    return;
  }
  if (page === 'goals') {
    drawnPage = page;
    drawGoals();
    return;
  }
  // the preview is built once per page, so editing does not reload the iframe
  if (drawnPage !== page) {
    drawnPage = page;
    app.replaceChildren(h('h1', {}, t(page)), h('div', { className: 'grid' },
      h('section', { id: 'settings' }), h('aside', { className: 'side' }, previewCard())));
  }
  const y = scrollY;
  document.getElementById('settings').replaceChildren(...[...lookCards(page), ...settings()].filter(Boolean));
  scrollTo(0, y);
}

view.draw = draw;
view.drawTop = drawTop;
view.reset = () => { drawnPage = null; };
