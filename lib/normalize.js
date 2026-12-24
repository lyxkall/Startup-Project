const img = (m) => m?.urlList?.find((u) => u.startsWith('https://')) ?? '';

export function user(d) {
  const u = d.user ?? {};
  const id = String(u.id || u.displayId || 'anon');
  return { id, name: String(u.nickname || u.displayId || 'viewer').slice(0, 60), avatar: img(u.avatarThumb) };
}

/** TikTok message -> small event object, or null when it should be ignored. */
export function normalize(kind, d) {
  switch (kind) {
    case 'chat': {
      const text = String(d.content ?? '').slice(0, 300);
      if (!text) return null;
      return { type: 'chat', user: user(d), text,
        mod: !!d.userIdentity?.isModeratorOfAnchor, sub: !!d.userIdentity?.isSubscriberOfAnchor,
        follower: !!d.userIdentity?.isFollowerOfAnchor, friend: !!d.userIdentity?.isMutualFollowingWithAnchor,
        teamLevel: Number(d.user?.fansClub?.data?.level) || 0, gifterLevel: Number(d.user?.payGrade?.level) || 0 };
    }
    case 'gift': {
      const g = d.gift ?? {};
      // Streakable gifts (type 1) repeat while the combo runs; count only the final message.
      if (g.type === 1 && !d.repeatEnd) return null;
      const count = Number(d.repeatCount) || 1;
      return { type: 'gift', user: user(d), gift: String(g.name || 'Gift').slice(0, 60), count,
        coins: (Number(g.diamondCount) || 0) * count, image: img(g.image) || img(g.icon) };
    }
    case 'like': return { type: 'like', user: user(d), count: Number(d.count) || 1 };
    case 'follow': return { type: 'follow', user: user(d) };
    case 'subNotify': return { type: 'subscribe', user: user(d) };
    case 'share': return { type: 'share', user: user(d) };
    case 'roomUser': return { type: 'viewers', count: Number(d.total) || 0 };
    default: return null;
  }
}
