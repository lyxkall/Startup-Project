export const THEMES = ['minimal', 'neon', 'pastel', 'retro', 'gaming', 'elegan'];
export const ALERT_TYPES = ['follow', 'share', 'like', 'likeTarget', 'gift', 'bigGift'];
export const GOAL_PAGES = { goalLike: 'like', goalFollow: 'follow', goalGift: 'gift' };
export const MENU = [['welcome', ['dashboard']], ['groupAlert', ALERT_TYPES], ['groupGoal', Object.keys(GOAL_PAGES)], ['groupOverlay', ['chat', 'top', 'viewers']]];
// extra words the menu search matches, on top of the page name
export const KEYWORDS = {
  dashboard: 'grafik graph trafik traffic leaderboard statistik', chat: 'komentar comment tts suara sound tema theme',
  top: 'gifter peringkat ranking', viewers: 'penonton viewer', likeTarget: 'like suka custom milestone',
};
