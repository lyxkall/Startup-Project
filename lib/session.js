// Counters for one project during one stream. Held in memory only.
export class Session {
  constructor() { this.reset(); }

  reset() {
    this.totals = { like: 0, follow: 0, share: 0, subscribe: 0, gift: 0 };
    this.gifters = new Map();
    this.followers = new Set();
    this.reached = new Set();
    this.viewers = 0;
    this.likers = new Map();
    this.history = [];
  }

  /** Applies an event; returns the list of alerts it should trigger. */
  apply(ev, config) {
    const a = config.alerts;
    const out = [];
    const push = (type, extra = {}) => { if (a[type].enabled) out.push({ type, user: ev.user, ...extra }); };
    if (ev.type === 'like') {
      const before = this.totals.like;
      this.totals.like += ev.count;
      const liker = this.likers.get(ev.user.id) ?? { user: ev.user, likes: 0 };
      liker.likes += ev.count;
      this.likers.set(ev.user.id, liker);
      // each custom target fires once, when the total crosses it
      for (const m of [...config.likeMilestones].sort((x, y) => x.value - y.value)) {
        if (m.value > before && m.value <= this.totals.like && !this.reached.has(m.value)) {
          this.reached.add(m.value);
          push('likeTarget', { count: m.value, text: m.text, image: m.image });
        }
      }
      const every = a.like.every;
      if (Math.floor(this.totals.like / every) > Math.floor(before / every)) {
        push('like', { count: Math.floor(this.totals.like / every) * every });
      }
    } else if (ev.type === 'follow') {
      if (!this.followers.has(ev.user.id)) {
        this.followers.add(ev.user.id);
        this.totals.follow++;
        push('follow');
      }
    } else if (ev.type === 'share') {
      this.totals.share++;
      push('share');
    } else if (ev.type === 'subscribe') {
      this.totals.subscribe++;
    } else if (ev.type === 'gift') {
      this.totals.gift += ev.coins;
      const g = this.gifters.get(ev.user.id) ?? { user: ev.user, coins: 0 };
      g.coins += ev.coins;
      this.gifters.set(ev.user.id, g);
      const extra = { gift: ev.gift, count: ev.count, coins: ev.coins, giftImage: ev.image };
      if (a.bigGift.enabled && ev.coins >= a.bigGift.minCoins) push('bigGift', extra);
      else if (ev.coins >= a.gift.minCoins) push('gift', extra);
    } else if (ev.type === 'viewers') {
      this.viewers = ev.count;
    }
    return out;
  }

  /** One point of the traffic graph; keeps the last hour at 15 s steps. */
  sample(now = Date.now()) {
    this.history.push({ t: now, viewers: this.viewers, like: this.totals.like, follow: this.totals.follow, gift: this.totals.gift });
    if (this.history.length > 240) this.history.shift();
  }

  report() {
    const topLikes = [...this.likers.values()].sort((x, y) => y.likes - x.likes).slice(0, 10);
    return { ...this.snapshot(), topLikes, history: this.history };
  }

  /** 1, 2 or 3 for the session's biggest gifters, otherwise 0. */
  rank(userId) {
    return this.snapshot().top.slice(0, 3).findIndex((g) => g.user.id === userId) + 1;
  }

  snapshot() {
    const top = [...this.gifters.values()].sort((x, y) => y.coins - x.coins).slice(0, 10);
    return { totals: this.totals, viewers: this.viewers, top };
  }
}
