import {DurableObject} from 'cloudflare:workers';
import {Sfu} from './sfu.js';

const MAX_PEOPLE = 200, MAX_MSG = 65536, DOCS = ['config/links', 'config/slide'];
const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, n) : '';
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0; };
const okLink = u => u === '' || /^https:\/\/[^\s"'<>]{1,500}$/i.test(u);
// 게임 판, 몸짓, 간식도 정해 둔 모양만 나눈다
const game = g => { if (!g || typeof g !== 'object') return; if (g.t === 'block') return {t: 'block', sc: Math.round(num(g.sc, 0, 1e8))}; if (!['omok', 'rev'].includes(g.t) || typeof g.m !== 'string' || !/^[0-9a-e]{0,450}$/.test(g.m)) return; const o = {t: g.t, n: g.n === 1 ? 1 : 0, k: Math.round(num(g.k, 0, 1e6)), m: g.m}; if (g.q) o.q = Math.round(num(g.q, 0, 1e6)); return o; };
const EMO = ['wave', 'clap', 'bow', 'praise', 'dance', 'jump', 'eat'], SNACK = ['bung', 'eomuk', 'tteok', 'cocoa', 'tang', 'hotteok'];
const presence = p => { if (!p || typeof p !== 'object') return {}; const o = {h: p.h === 'd' ? 'd' : 'a', x: num(p.x, -40, 260), z: num(p.z, -40, 40), r: num(p.r, -100, 100), s: p.s ? 1 : 0, y: num(p.y, -1, 3)}, g = game(p.g); if (g) o.g = g; if (EMO.includes(p.e)) { o.e = p.e; o.en = Math.round(num(p.en, 0, 1e9)); if (SNACK.includes(p.sn)) o.sn = p.sn; } return o; };
const KIND = m => m.kind === 'scr' || m.kind === 'cam' ? m.kind : 'mic';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));

// 한 공간의 모든 사람. 소켓마다 붙여 둔 쪽지(attachment)만이 상태라서, 잠들었다 깨어나도 그대로다.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sfu = new Sfu(env); this.moved = new Map(); this.rate = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch() {
    if (this.ctx.getWebSockets().length >= MAX_PEOPLE) return new Response('full', {status: 503});
    const [a, b] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(b); b.serializeAttachment({id: hex(crypto.getRandomValues(new Uint8Array(6))), t0: Date.now()});
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 60000);
    return new Response(null, {status: 101, webSocket: a});
  }
  // ---- 도우미 ----
  at(ws) { return ws.deserializeAttachment() || {}; }
  up(ws, f) { const a = this.at(ws); f(a); ws.serializeAttachment(a); return a; }
  send(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch {} }
  all(m, but) { const s = JSON.stringify(m); for (const ws of this.ctx.getWebSockets()) if (ws !== but && this.at(ws).name) this.send(ws, s); }
  find(id) { for (const ws of this.ctx.getWebSockets()) if (this.at(ws).id === id) return ws; }
  pub(a) { return {id: a.id, by: a.by, name: a.name, p: a.p || {}, mic: a.mic && a.mic.live ? {on: !!a.mic.on, g: a.mic.g} : null, cam: a.cam && a.cam.live ? {g: a.cam.g} : null, scr: a.scr && a.scr.live ? {h: a.scr.h, a: !!a.scr.a, g: a.scr.g} : null, lead: !!a.adm}; }
  // 짧은 시간에 너무 많이 보내는 연결을 늦춘다
  limit(ws, k, max, ms) { let r = this.rate.get(ws); if (!r) this.rate.set(ws, r = {}); const n = Date.now(); let q = r[k]; if (!q || n - q.t > ms) q = r[k] = {t: n, c: 0}; return ++q.c > max; }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG || this.limit(ws, 'all', 400, 10000)) return;
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    const a = this.at(ws);
    if (m.t === 'hi') return this.hello(ws, a, m);
    if (!a.name) return;
    switch (m.t) {
      case 'p': { const p = presence(m.p); this.up(ws, x => { x.p = p; }); this.moved.set(a.id, p); this.flush(); return; }
      case 'e': return this.event(ws, a, m);
      case 'mic': if (a.mic) { this.up(ws, x => { x.mic.on = !!m.on; }); this.tell(ws); } return;
      case 'quiet': if (a.adm) { for (const w of this.ctx.getWebSockets()) { const b = this.at(w); if (w !== ws && b.mic && b.mic.on) { this.up(w, x => { x.mic.on = false; }); this.send(w, {t: 'quiet'}); this.tell(w); } } } return;
      case 'set': return this.save(ws, a, m);
      case 'pr': return this.pray(ws, a, m);
      case 'adm': return this.lead(ws, m);
      case 'q': return this.media(ws, m);
    }
  }
  async hello(ws, a, m) {
    if (a.name) return;
    const name = str(m.name, 20).trim().replace(/\s+/g, ' ') || '참여자', by = hex(await sha('who:' + str(m.cid, 64))).slice(0, 12);
    const x = this.up(ws, x => { x.name = name; x.by = by; x.p = presence(m.p); });
    const people = this.ctx.getWebSockets().map(w => this.at(w)).filter(b => b.name).map(b => this.pub(b)), db = {};
    for (const d of DOCS) db[d] = await this.ctx.storage.get(d) || null;
    this.send(ws, {t: 'wel', id: x.id, people, db, voice: this.sfu.ready, lead: !!(this.env.ADMIN_KEY || '').trim()});
    this.all({t: 'in', p: this.pub(this.at(ws))}, ws);
  }
  tell(ws) { this.all({t: 'up', p: this.pub(this.at(ws))}); }
  // 걸음은 모아서 한 번에 보낸다
  flush() { if (this.ft) return; this.ft = setTimeout(() => { this.ft = 0; const l = [...this.moved]; this.moved.clear(); if (l.length) this.all({t: 'ps', l}); }, 130); }
  event(ws, a, m) {
    if (this.limit(ws, 'say', 12, 8000)) return this.send(ws, {t: 'slow'});
    const d = m.d || {};
    if (m.k === 'invite') { const to = this.find(str(d.to, 24)); if (to) this.send(to, {t: 'e', r: '', k: 'invite', d: {to: str(d.to, 24)}, id: a.id, by: a.by}); return; }
    if (m.k !== 'chat') return;
    const t = str(d.t, 200).trim(); if (!t) return;
    const out = {t: 'e', r: str(m.r, 48), k: 'chat', d: {t}, id: a.id, by: a.by};
    if (!out.r) return this.all(out);
    // 1:1 방 이름에는 두 사람의 번호가 들어 있다. 그 두 사람에게만 보낸다.
    const two = /^dm-([0-9a-f]{12})-([0-9a-f]{12})$/.exec(out.r); if (!two || !two.slice(1).includes(a.id)) return;
    for (const id of new Set(two.slice(1))) { const w = this.find(id); if (w) this.send(w, out); }
  }
  async save(ws, a, m) {
    if (!a.adm || !DOCS.includes(m.doc)) return this.send(ws, {t: 'saved', n: m.n, ok: false});
    const d = m.d || {}; let v;
    if (m.doc === 'config/slide') v = {t: str(d.t, 400)};
    else { v = {}; for (const k of ['antioch', 'damascus']) { const u = str(d[k], 520).trim(); if (!okLink(u)) return this.send(ws, {t: 'saved', n: m.n, ok: false}); v[k] = u; } }
    await this.ctx.storage.put(m.doc, v); this.send(ws, {t: 'saved', n: m.n, ok: true}); this.all({t: 'doc', doc: m.doc, d: v});
  }
  // 중보기도함: 누구나 넣고, 인도자만 읽고 지운다. 누가 넣었는지는 적은 이름 말고는 남기지 않는다.
  async pray(ws, a, m) {
    const re = o => this.send(ws, {t: 'a', n: m.n, ...o}), S = this.ctx.storage, tell = () => { for (const w of this.ctx.getWebSockets()) if (this.at(w).adm) this.send(w, {t: 'pray'}); };
    if (m.op === 'add') {
      const x = str(m.x, 500).trim(); if (!x) return re({err: 'empty'}); const now = Date.now(); this.prT = (this.prT || []).filter(t => now - t < 600000);
      if (this.limit(ws, 'pray', 3, 60000) || this.prT.length >= 60) return re({err: 'slow'}); this.prT.push(now);
      const id = String(now).padStart(14, '0') + hex(crypto.getRandomValues(new Uint8Array(6)));
      if ((await S.list({prefix: 'pray:', limit: 2000})).size >= 2000) return re({err: 'full'});
      await S.put('pray:' + id, {t: x, n: str(m.w, 20).trim(), at: now}); re({ok: 1}); return tell();
    }
    if (!a.adm) return re({err: 'leader_only'});
    if (m.op === 'list') { const l = await S.list({prefix: 'pray:', reverse: true, limit: 300}); return re({ok: 1, l: [...l].map(([k, v]) => ({id: k.slice(5), ...v}))}); }
    const id = str(m.id, 40), k = 'pray:' + id, v = /^\d{14}[0-9a-f]{12}$/.test(id) && await S.get(k); if (!v) return re({err: 'none'});
    if (m.op === 'done') await S.put(k, {...v, p: m.v ? 1 : 0}); else if (m.op === 'del') await S.delete(k); else return re({err: 'op'}); re({ok: 1}); tell();
  }
  // 인도자 열쇠: 틀리면 이 공간 전체에서 잠시 천천히 받는다
  async lead(ws, m) {
    const want = (this.env.ADMIN_KEY || '').trim(); const now = Date.now(); this.tries = (this.tries || []).filter(t => now - t < 60000);
    if (this.tries.length >= 10) return this.send(ws, {t: 'adm', ok: false, wait: true});
    const [x, y] = await Promise.all([sha('k:' + str(m.key, 200).trim()), sha('k:' + want)]); const ok = want.length >= 8 && crypto.subtle.timingSafeEqual(x, y);
    if (!ok) this.tries.push(now); else { this.up(ws, a => { a.adm = 1; }); this.tell(ws); }
    this.send(ws, {t: 'adm', ok});
  }
  // ---- 목소리와 화면 ----
  async media(ws, m) {
    const re = o => this.send(ws, {t: 'a', n: m.n, ...o});
    if (this.limit(ws, 'media', 60, 10000)) return re({err: 'slow'});
    try {
      if (!this.sfu.ready) return re({err: 'not_configured'});
      re({ok: 1, ...(await this[{pub: 'mPub', live: 'mLive', stop: 'mStop', open: 'mOpen', sub: 'mSub', ans: 'mAns', drop: 'mDrop'}[m.op]](ws, m) || {})});
    } catch (e) { console.error('media', m.op, String(e && e.message || e)); re({err: String(e && e.message || 'fail').slice(0, 80)}); }
  }
  async mPub(ws, m) {
    const kind = KIND(m), a = this.at(ws); if (kind === 'scr' && !a.adm) throw new Error('leader_only');
    if (kind === 'cam' && this.ctx.getWebSockets().filter(w => { const b = this.at(w); return w !== ws && b.cam && b.cam.live; }).length >= 24) throw new Error('cam_full');
    const mids = (Array.isArray(m.mids) ? m.mids : []).slice(0, 2).map(q => ({mid: str(q.mid, 8), k: q.k === 'video' ? 'video' : 'audio'})).filter(q => kind === 'scr' || q.k === (kind === 'cam' ? 'video' : 'audio')); if (!mids.length) throw new Error('no_tracks');
    const s = await this.sfu.session();
    const r = await this.sfu.tracks(s, {sessionDescription: {type: 'offer', sdp: String(m.sdp || '')}, tracks: mids.map(q => ({location: 'local', mid: q.mid, trackName: kind + '-' + q.k}))});
    for (const t of r.tracks || []) if (t.errorCode) throw new Error('sfu_' + t.errorCode);
    this.up(ws, x => { x.n = (x.n || 0) + 1; x[kind] = {s, live: 0, g: x.n, on: kind === 'mic' && !!m.on, v: mids.some(q => q.k === 'video'), a: mids.some(q => q.k === 'audio'), h: (x.p && x.p.h) || 'a'}; });
    return {sdp: r.sessionDescription.sdp};
  }
  // 실제로 연결된 뒤에야 다른 사람들에게 알린다
  mLive(ws, m) {
    const kind = KIND(m); const a = this.up(ws, x => { if (x[kind]) x[kind].live = 1; });
    if (kind === 'scr' && a.scr) for (const w of this.ctx.getWebSockets()) { const b = this.at(w); if (w !== ws && b.scr && b.scr.h === a.scr.h) { this.up(w, x => { delete x.scr; }); this.send(w, {t: 'scroff'}); this.tell(w); } }
    this.tell(ws);
  }
  mStop(ws, m) { const kind = KIND(m); this.up(ws, x => { delete x[kind]; }); this.tell(ws); }
  async mOpen(ws) { const s = await this.sfu.session(); this.up(ws, x => { x.sub = s; }); }
  // 보고 싶은 것의 이름만 받고, 진짜 번호는 여기서 찾아 붙인다
  async mSub(ws, m) {
    const a = this.at(ws); if (!a.sub) throw new Error('no_session'); const want = [];
    for (const k of (Array.isArray(m.keys) ? m.keys : []).slice(0, 40)) { const q = /^([0-9a-f]{12}):(mic|scr|cam)-(audio|video)$/.exec(k); if (!q || q[1] === a.id) continue; const w = this.find(q[1]), b = w && this.at(w)[q[2]]; if (b && b.live && (q[3] === 'video' ? b.v : b.a)) want.push({k, sessionId: b.s, trackName: q[2] + '-' + q[3]}); }
    if (!want.length) return {got: []};
    const r = await this.sfu.tracks(a.sub, {tracks: want.map(w => ({location: 'remote', sessionId: w.sessionId, trackName: w.trackName}))});
    const got = []; (r.tracks || []).forEach((t, i) => { if (t.errorCode || t.mid == null) return; const w = want.find(w => w.sessionId === t.sessionId && w.trackName === t.trackName) || want[i]; if (w) got.push({k: w.k, mid: t.mid}); });
    return {got, sdp: r.requiresImmediateRenegotiation && r.sessionDescription ? r.sessionDescription.sdp : null};
  }
  async mAns(ws, m) { const a = this.at(ws); if (!a.sub) throw new Error('no_session'); await this.sfu.answer(a.sub, String(m.sdp || '')); }
  async mDrop(ws, m) { const a = this.at(ws), mids = (Array.isArray(m.mids) ? m.mids : []).slice(0, 60).map(x => str(String(x), 8)).filter(Boolean); if (a.sub && mids.length) await this.sfu.close(a.sub, mids); }
  // ---- 나감 ----
  bye(ws) { const a = this.at(ws); if (!a.name || a.gone) return; try { this.up(ws, x => { x.gone = 1; }); } catch {} this.moved.delete(a.id); this.all({t: 'out', id: a.id}, ws); }
  webSocketClose(ws, code) { this.bye(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch {} }
  webSocketError(ws) { this.bye(ws); try { ws.close(1011); } catch {} }
  // 휴대폰이 꺼져 끊긴 줄 모르는 자리를 1분마다 치운다
  async alarm() {
    const now = Date.now(); let left = 0;
    for (const ws of this.ctx.getWebSockets()) { const a = this.at(ws), seen = Math.max(a.t0 || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0)); if (now - seen > 75000) { this.bye(ws); try { ws.close(1001, 'stale'); } catch {} } else left++; }
    if (left) await this.ctx.storage.setAlarm(now + 60000);
  }
}
