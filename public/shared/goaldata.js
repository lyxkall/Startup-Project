// Goal types and their default look. Plain data: the server (lib/config.js) imports it too.
export const GOAL_TYPES = ['like', 'follow', 'share', 'subscribe', 'gift', 'viewers'];

export const GOAL_META = {
  like: { name: 'Likes', title: 'TARGET LIKES', unit: 'Likes', color: '#ef4368', target: 5000 },
  follow: { name: 'New Followers', title: 'NEW FOLLOWERS', unit: 'Followers', color: '#008073', target: 100 },
  share: { name: 'Shares', title: 'TARGET SHARED', unit: 'Shares', color: '#e8741a', target: 100 },
  subscribe: { name: 'New Subscribers', title: 'NEW SUBSCRIBERS', unit: 'Subscribers', color: '#6b21a8', target: 100 },
  gift: { name: 'Coins', title: 'TARGET COINS', unit: 'Coins', color: '#c98a00', target: 1000 },
  viewers: { name: 'Viewer Count', title: 'VIEWER COUNT', unit: 'Viewers', color: '#2563eb', target: 100 },
};

export const GOAL_FONTS = {
  passion: ['Passion One', '"Passion One",Impact,sans-serif'], bangers: ['Bangers', 'Bangers,Impact,sans-serif'],
  nunito: ['Nunito', 'Nunito,system-ui,sans-serif'], fredoka: ['Fredoka', 'Fredoka,system-ui,sans-serif'],
  orbitron: ['Orbitron', 'Orbitron,system-ui,sans-serif'], sans: ['Sans', 'system-ui,"Segoe UI",Roboto,sans-serif'],
};

// A theme is a ready-made set of colours; picking one fills in the fields below it.
const colors = (bg, titleColor, valueColor, barColor, trackColor, radius = 16) => ({ bg, titleColor, valueColor, barColor, trackColor, radius });
export const GOAL_THEMES = {
  klasik: (type) => colors('#ffffff', GOAL_META[type].color, '#6b7280', GOAL_META[type].color, '#e5e7eb'),
  minimal: () => colors('#181b21', '#f2a65a', '#e8e6e1', '#f2a65a', '#2e323a', 10),
  neon: () => colors('#0b1020', '#3ce0d0', '#eaf6ff', '#3ce0d0', '#1c2740', 6),
  pastel: () => colors('#fff6ef', '#d9728a', '#4a3f45', '#d9728a', '#f3ddd9', 22),
  retro: () => colors('#2b2118', '#e07a3f', '#f6e7c1', '#e07a3f', '#4a3a2a', 0),
  gaming: () => colors('#14161a', '#b7e34b', '#f4f5f7', '#b7e34b', '#2b2f37', 3),
  elegan: () => colors('#121a1c', '#c7a96b', '#efe9dc', '#c7a96b', '#263336', 2),
};

export const goalDefaults = (type) => ({
  title: '', target: GOAL_META[type].target, font: 'passion', fontSize: 28, ...GOAL_THEMES.klasik(type),
  whenReached: 'increase', showNumbers: true, showPercent: true, barHeight: 40, opacity: 100, width: 0, side: 'left',
  soundOn: false, sound: 'chime', volume: 60,
});
