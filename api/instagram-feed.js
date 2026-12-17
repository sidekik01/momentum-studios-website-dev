const profile = 'momentumstudios.us';
const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
const httpsURL = value => {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; }
  catch { return null; }
};

// Website credentials stay on Vercel; only public post fields leave this handler.
export async function loadInstagramFeed({ accessToken, userId = 'me', version = 'v22.0', request = fetch }) {
  if (!accessToken) return { status: 'unconfigured', username: profile, posts: [] };
  if (!/^(me|\d+)$/.test(userId) || !/^v\d+\.\d+$/.test(version)) throw new Error('Invalid Instagram configuration');
  const root = `https://graph.instagram.com/${version}/${userId}`;
  const options = { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(8000) };
  const [accountResponse, mediaResponse] = await Promise.all([
    request(`${root}?fields=username`, options),
    request(`${root}/media?fields=${fields}&limit=12`, options),
  ]);
  if (!accountResponse.ok || !mediaResponse.ok) throw new Error('Instagram unavailable');
  const [account, media] = await Promise.all([accountResponse.json(), mediaResponse.json()]);
  if (account.username?.toLowerCase() !== profile) throw new Error('Instagram account mismatch');
  const posts = (Array.isArray(media.data) ? media.data : []).map(item => {
    const permalink = httpsURL(item.permalink);
    const image = httpsURL(item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url);
    const time = Date.parse(item.timestamp);
    if (!permalink || !image || !Number.isFinite(time) || !['instagram.com', 'www.instagram.com'].includes(new URL(permalink).hostname)) return null;
    return { id: String(item.id), caption: String(item.caption || '').slice(0, 240), image, permalink, timestamp: new Date(time).toISOString(), type: item.media_type };
  }).filter(Boolean).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, 3);
  return { status: posts.length ? 'ready' : 'empty', username: profile, posts };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const feed = await loadInstagramFeed({ accessToken: process.env.INSTAGRAM_ACCESS_TOKEN, userId: process.env.INSTAGRAM_USER_ID || 'me', version: process.env.INSTAGRAM_API_VERSION || 'v22.0' });
    res.setHeader('Cache-Control', feed.status === 'ready' ? 'public, s-maxage=900, stale-while-revalidate=3600' : 'no-store');
    return res.status(200).json(feed);
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ status: 'unavailable', username: profile, posts: [] });
  }
}
