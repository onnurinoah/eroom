// Cloudflare Realtime SFU 를 부르는 얇은 층. 열쇠는 Worker 비밀값에만 있고 브라우저로 가지 않는다.
const BASE = 'https://rtc.live.cloudflare.com/v1/apps/';
export class Sfu {
  constructor(env) { this.id = (env.SFU_APP_ID || '').trim(); this.token = (env.SFU_APP_TOKEN || '').trim(); this.base = (env.SFU_BASE || BASE) + encodeURIComponent(this.id); }
  get ready() { return !!(this.id && this.token); }
  async call(method, path, body) {
    if (!this.ready) throw new Error('not_configured');
    const r = await fetch(this.base + path, {method, headers: {Authorization: 'Bearer ' + this.token, 'content-type': 'application/json'}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000)});
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.errorCode) { console.error('sfu', method, path.replace(/sessions\/[^/]+/, 'sessions/…'), r.status, d && d.errorCode); throw new Error('sfu_' + (d && d.errorCode || r.status)); }
    return d;
  }
  async session() { return (await this.call('POST', '/sessions/new')).sessionId; }
  tracks(s, body) { return this.call('POST', `/sessions/${encodeURIComponent(s)}/tracks/new`, body); }
  answer(s, sdp) { return this.call('PUT', `/sessions/${encodeURIComponent(s)}/renegotiate`, {sessionDescription: {type: 'answer', sdp}}); }
  close(s, mids) { return this.call('PUT', `/sessions/${encodeURIComponent(s)}/tracks/close`, {force: true, tracks: mids.map(mid => ({mid}))}); }
}
