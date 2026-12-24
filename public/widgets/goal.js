import { goalCount, goalView } from '/shared/goalview.js';
import { play } from '/shared/sound.js';
import { config, data, goalType, preview, root, seenState } from './context.js';

let lastHave = null;

export function renderGoal() {
  const g = config.goals[goalType];
  const have = goalCount(goalType, data);
  root.className = `goal ${g.side}`;
  const el = goalView(root.firstChild, goalType, g, have, config.lang);
  if (!el.isConnected) root.append(el);
  if (!preview && seenState) {
    // once per target passed
    const passed = (n) => (g.whenReached === 'increase' ? Math.floor(n / g.target) : Number(n >= g.target));
    if (lastHave !== null && passed(have) > passed(lastHave)) play(g);
    lastHave = have;
  }
}
