// Looks up avatar, display name and live state so the streamer can confirm the username.
// Unofficial endpoints: every field may come back unknown (null).
import { TikTokLiveConnection } from 'tiktok-live-connector';

const UNKNOWN = { found: null, nickname: '', avatar: '', live: null };
const https = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : '');

export function fromApiLive(json) {
  if (/user_not_found/i.test(json?.message ?? '')) return { ...UNKNOWN, found: false };
  const u = json?.data?.user;
  if (json?.statusCode || !u) return null;
  const status = json.data.liveRoom?.status ?? u.status;
  return { found: true, nickname: String(u.nickname ?? '').slice(0, 60), avatar: https(u.avatarThumb),
    live: typeof status === 'number' ? status === 2 : null };
}

export function fromProfilePage(html) {
  const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s);
  if (!m) return null;
  const u = JSON.parse(m[1])?.__DEFAULT_SCOPE__?.['webapp.user-detail']?.userInfo?.user;
  return u ? { found: true, nickname: String(u.nickname ?? '').slice(0, 60), avatar: https(u.avatarThumb), live: null } : null;
}

export async function lookupProfile(username) {
  const client = new TikTokLiveConnection(username).webClient;
  const attempts = [
    async () => fromApiLive(await client.getJsonObjectFromTikTokApi('api-live/user/room/',
      { ...client.clientParams, uniqueId: username, sourceType: '54' })),
    async () => fromProfilePage(await client.getHtmlFromTikTokWebsite(`@${username}`)),
  ];
  for (const attempt of attempts) {
    try {
      const profile = await attempt();
      if (profile) return profile;
    } catch (e) {
      console.log(`[${username}] profile lookup failed: ${e?.message || e}`);
    }
  }
  return UNKNOWN;
}
