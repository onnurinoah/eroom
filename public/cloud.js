(() => {
  const $ = (i) => document.getElementById(i), LS = { get(k) {
    try {
      return localStorage.getItem(k) || "";
    } catch {
      return "";
    }
  }, set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
    }
  } };
  const SS = { get(k) {
    try {
      return sessionStorage.getItem(k) || "";
    } catch {
      return "";
    }
  }, set(k, v) {
    try {
      sessionStorage.setItem(k, v);
    } catch {
    }
  } };
  const rnd = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
  let cid = LS.get("edu-cid");
  if (!cid) LS.set("edu-cid", cid = rnd());
  const say = (t, ms = 5200) => {
    const e = $("toast");
    e.textContent = t;
    e.hidden = !t;
    clearTimeout(say.t);
    if (t) say.t = setTimeout(() => {
      e.hidden = true;
    }, ms);
  };
  let ws = null, up = false, me = "", name = "", key = "", leader = false, voice = false, back = 0, myP = { h: "a" };
  const people = /* @__PURE__ */ new Map(), docs = {}, docSubs = {}, topics = {}, subs = /* @__PURE__ */ new Map(), peerSubs = /* @__PURE__ */ new Set(), waits = /* @__PURE__ */ new Map();
  let seq = 0, entered;
  const inside = new Promise((r) => {
    entered = r;
  });
  const tx = (m) => {
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(m));
      return true;
    }
    return false;
  };
  const wait = (m, ms = 15e3) => new Promise((ok, no) => {
    const n = ++seq, t = setTimeout(() => {
      waits.delete(n);
      no(new Error("timeout"));
    }, ms);
    waits.set(n, (d) => {
      clearTimeout(t);
      waits.delete(n);
      d.err || d.ok === false ? no(new Error(d.err || "refused")) : ok(d);
    });
    if (!tx({ ...m, n })) {
      clearTimeout(t);
      waits.delete(n);
      no(new Error("offline"));
    }
  });
  const rpc = (op, o = {}) => wait({ t: "q", op, ...o });
  const peerOf = (p) => ({ peer: p.id, by: p.by + "|" + p.name, kind: "viewer", sameTab: p.id === me, isMe: p.id === me, presence: p.p || {} });
  const list = () => [...people.values()].map(peerOf);
  const tellPeers = (joined, left) => {
    const e = { peers: list(), joined, left, updated: [] };
    peerSubs.forEach((f2) => {
      try {
        f2(e);
      } catch (x) {
        console.error(x);
      }
    });
  };
  const lineOf = (d) => ({ topic: d.k, data: d.d, peer: d.id, by: d.by + "|" + ((people.get(d.id) || {}).name || "참여자"), sameTab: d.id === me, isMe: d.id === me });
  function connect() {
    return new Promise((ok, no) => {
      const s = ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws");
      let done = false, alive = Date.now();
      const beat = setInterval(() => {
        if (Date.now() - alive > 5e4) {
          s.close();
          return;
        }
        if (s.readyState === 1) s.send("ping");
      }, 2e4);
      s.onopen = () => s.send(JSON.stringify({ t: "hi", name, cid, p: myP }));
      s.onmessage = (e) => {
        alive = Date.now();
        if (e.data === "pong") return;
        let m;
        try {
          m = JSON.parse(e.data);
        } catch {
          return;
        }
        if (m.t === "wel" && !done) {
          done = true;
          back = 0;
          up = true;
          welcome(m);
          ok(m);
        } else got(m);
      };
      s.onclose = () => {
        clearInterval(beat);
        if (ws !== s) return;
        if (!done) {
          no(new Error("closed"));
          return;
        }
        up = false;
        waits.forEach((f2) => f2({ err: "offline" }));
        lost();
      };
    });
  }
  function lost() {
    $("who").textContent = "다시 연결하는 중…";
    media.reset();
    clearTimeout(lost.t);
    lost.t = setTimeout(async () => {
      try {
        await connect();
        if (key) await lead(key).catch(() => {
        });
        media.resume();
      } catch {
        lost();
      }
    }, Math.min(15e3, 1e3 * 2 ** back++) + Math.random() * 600);
  }
  function welcome(m) {
    const old = list().filter((p) => !p.sameTab);
    me = m.id;
    voice = !!m.voice;
    people.clear();
    m.people.forEach((p) => people.set(p.id, p));
    tellPeers(list(), old);
    for (const d in m.db) setDoc(d, m.db[d]);
    media.sync();
  }
  function setDoc(d, v) {
    docs[d] = v;
    (docSubs[d] || []).forEach((f2) => f2({ exists: !!v, data: () => v }));
  }
  function got(m) {
    switch (m.t) {
      case "in":
        people.set(m.p.id, m.p);
        tellPeers([peerOf(m.p)], []);
        media.sync();
        break;
      case "out": {
        const p = people.get(m.id);
        people.delete(m.id);
        if (p) tellPeers([], [peerOf(p)]);
        media.sync();
        break;
      }
      case "up": {
        const o = people.get(m.p.id);
        people.set(m.p.id, { ...m.p, p: m.p.id === me || !m.p.p ? o && o.p || m.p.p : m.p.p });
        tellPeers([], []);
        media.sync();
        break;
      }
      case "ps": {
        let hall = false;
        for (const [id, p] of m.l) {
          const o = people.get(id);
          if (o && id !== me) {
            hall || (hall = (o.p || {}).h !== p.h);
            o.p = p;
          }
        }
        tellPeers([], []);
        if (hall) media.sync();
        break;
      }
      case "e": {
        const h = m.r ? subs.get(m.r) : topics;
        if (h) (h[m.k] || []).forEach((f2) => f2(lineOf(m)));
        break;
      }
      case "doc":
        setDoc(m.doc, m.d);
        break;
      case "a":
      case "saved": {
        const f2 = waits.get(m.n);
        if (f2) f2(m);
        break;
      }
      case "adm":
        lead.done && lead.done(m);
        break;
      case "pray":
        prSubs.forEach((f2) => f2());
        break;
      case "quiet":
        media.hush();
        break;
      case "scroff":
        media.stopShare(true);
        say("다른 분이 화면을 공유해서 내 화면 공유는 끝났어요.");
        break;
      case "slow":
        say("조금 천천히 보내 주세요.");
        break;
    }
  }
  function lead(k) {
    return new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error("timeout")), 9e3);
      lead.done = (m) => {
        clearTimeout(t);
        lead.done = null;
        if (m.ok) {
          leader = true;
          key = k;
          window.__setLeader && window.__setLeader(true);
          media.paint();
          ok();
        } else no(new Error(m.wait ? "wait" : "wrong"));
      };
      if (!tx({ t: "adm", key: k })) {
        clearTimeout(t);
        no(new Error("offline"));
      }
    });
  }
  const chan = (h, r) => ({ on(k, f2) {
    (h[k] || (h[k] = [])).push(f2);
    return () => {
      h[k] = h[k].filter((x) => x !== f2);
    };
  }, async emit(k, d) {
    if (!tx({ t: "e", r, k, d })) throw new Error("offline");
  } });
  const room = {
    ...chan(topics, ""),
    peers: list,
    connected: () => up,
    async presence(p) {
      const was = myP.h, q = { ...myP };
      for (const k in p) if (p[k] === null) delete q[k];
      else q[k] = p[k];
      myP = q;
      const o = people.get(me);
      if (o) o.p = myP;
      tx({ t: "p", p: myP });
      if (was !== myP.h) media.sync();
    },
    onPeers(f2) {
      peerSubs.add(f2);
      setTimeout(() => f2({ peers: list(), joined: list(), left: [], updated: [] }), 0);
      return () => peerSubs.delete(f2);
    },
    async join(r) {
      let h = subs.get(r);
      if (!h) subs.set(r, h = {});
      return { ...chan(h, r), async leave() {
        subs.delete(r);
      } };
    }
  };
  const user = { async id() {
    return me;
  }, async canEdit() {
    return leader;
  }, async profiles(ids) {
    return Object.fromEntries(ids.map((i) => {
      const p = people.get(i);
      return [i, { name: p ? p.name : String(i).split("|")[1] || "참여자" }];
    }));
  } };
  const db = { doc: (d) => ({ set: (v) => wait({ t: "set", doc: d, d: v }), onSnapshot(f2) {
    (docSubs[d] || (docSubs[d] = [])).push(f2);
    setTimeout(() => f2({ exists: !!docs[d], data: () => docs[d] }), 0);
    return () => {
    };
  } }) };
  const pr = (op, o = {}) => wait({ t: "pr", op, ...o }), prSubs = /* @__PURE__ */ new Set();
  window.__prayers = {
    add: (x, w) => pr("add", { x, w }),
    done: (id, v) => pr("done", { id, v: v ? 1 : 0 }),
    del: (id) => pr("del", { id }),
    list(f2, bad) {
      let on = true;
      const go = () => pr("list").then((r) => on && f2(r.l), (e) => on && bad(e));
      prSubs.add(go);
      go();
      return () => {
        on = false;
        prSubs.delete(go);
      };
    }
  };
  let solo = false;
  window.claude = { use: async (n) => {
    await inside;
    return !solo && { room, user, db }[n] || null;
  } };
  const media = (() => {
    const phone = matchMedia("(pointer: coarse)").matches;
    const ICE = { bundlePolicy: "max-bundle", iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] };
    const mine = { mic: null, scr: null, cam: null };
    let micStream = null, micOn = false, micBusy = false, scrStream = null, camStream = null, camBusy = false, big = false, sitting = false;
    let sub = null, running = false, again = false, fails = 0, retry = 0;
    const have = /* @__PURE__ */ new Map(), sound = $("sounds"), vid = $("screenv");
    const until = (pc, ms = 15e3) => new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error("ice")), ms);
      const f2 = () => {
        if (pc.connectionState === "connected") {
          clearTimeout(t);
          ok();
        } else if (/failed|closed/.test(pc.connectionState)) {
          clearTimeout(t);
          no(new Error("ice"));
        }
      };
      pc.addEventListener("connectionstatechange", f2);
      f2();
    });
    const tune = (sdp, kind) => {
      const pt = (/a=rtpmap:(\d+) opus\/48000/i.exec(sdp) || [])[1];
      if (!pt) return sdp;
      const add = kind === "scr" ? "stereo=1;maxaveragebitrate=96000" : "usedtx=1;maxaveragebitrate=32000", re = new RegExp("(a=fmtp:" + pt + " [^\\r\\n]*)");
      return re.test(sdp) ? sdp.replace(re, "$1;" + add) : sdp.replace(new RegExp("(a=rtpmap:" + pt + " [^\\r\\n]*\\r\\n)"), "$1a=fmtp:" + pt + " " + add + "\r\n");
    };
    async function publish(kind, stream, on) {
      drop(kind);
      const pc = new RTCPeerConnection(ICE), slot = mine[kind] = { pc, stream };
      try {
        const trs = stream.getTracks().map((t) => pc.addTransceiver(t, { direction: "sendonly", ...t.kind === "video" ? { sendEncodings: [{ maxBitrate: kind === "cam" ? 26e4 : 25e5 }] } : {} }));
        await pc.setLocalDescription(await pc.createOffer());
        const r = await rpc("pub", { kind, on, sdp: pc.localDescription.sdp, mids: trs.map((t) => ({ mid: t.mid, k: t.sender.track.kind })) });
        await pc.setRemoteDescription({ type: "answer", sdp: kind === "cam" ? r.sdp : tune(r.sdp, kind) });
        await until(pc);
        if (mine[kind] !== slot) return;
        await rpc("live", { kind });
        pc.addEventListener("connectionstatechange", () => {
          if (pc.connectionState === "failed" && mine[kind] === slot && up) again1(kind);
        });
      } catch (e) {
        if (mine[kind] === slot) drop(kind);
        throw e;
      }
    }
    const again1 = (kind) => {
      const st = { mic: micStream, scr: scrStream, cam: camStream }[kind];
      if (st) publish(kind, st, micOn).catch(() => {
        if (kind === "cam") {
          endCam();
          say("얼굴 연결이 끊겼어요. 다시 켜 주세요.");
          return;
        }
        say(kind === "mic" ? "마이크 연결이 끊겼어요. 마이크 버튼을 다시 눌러 주세요." : "화면 공유 연결이 끊겼어요. 다시 공유해 주세요.");
        kind === "mic" ? endMic() : stopShare();
      });
    };
    function drop(kind) {
      const s = mine[kind];
      mine[kind] = null;
      if (s) s.pc.close();
    }
    function endMic() {
      if (micStream) micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
      micOn = false;
      drop("mic");
      if (up) rpc("stop", { kind: "mic" }).catch(() => {
      });
      audioMode();
      paint();
    }
    function face(id, track) {
      const f2 = document.createElement("figure"), v = document.createElement("video"), c = document.createElement("figcaption"), p = people.get(id);
      f2.dataset.id = id;
      if (id === me) f2.className = "mine";
      v.muted = true;
      v.autoplay = true;
      v.setAttribute("playsinline", "");
      v.setAttribute("muted", "");
      v.srcObject = new MediaStream([track]);
      c.textContent = id === me ? "나" : p ? p.name : "참여자";
      f2.append(v, c);
      id === me ? $("faces").prepend(f2) : $("faces").append(f2);
      const q = v.play();
      q && q.catch(() => {
      });
      setTimeout(crowd, 0);
      return f2;
    }
    const crowd = () => $("stage").classList.toggle("faces", !!$("faces").children.length);
    async function toggleCam() {
      if (camBusy) return;
      if (camStream) return endCam();
      if (!voice) return say("얼굴 연결 준비가 아직 끝나지 않았어요.");
      if (!canMic()) return say(inKakao ? other : "이 브라우저에서는 얼굴을 켤 수 없어요. 크롬이나 사파리로 열어 주세요.", 9e3);
      camBusy = true;
      paint();
      try {
        const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 15, max: 20 } } });
        camStream = st;
        const t = st.getVideoTracks()[0];
        t.addEventListener("ended", () => {
          if (camStream === st) endCam();
        });
        await publish("cam", st, true);
        if (camStream === st) {
          camTile = face(me, t);
          say("얼굴이 켜졌어요. 같은 홀에 있는 분들에게 보여요.");
        }
      } catch (e) {
        const n = e && e.name;
        endCam();
        say(n === "NotAllowedError" ? inKakao ? other : "카메라 사용을 허락해 주셔야 켤 수 있어요. 주소창 옆 단추에서 바꿀 수 있어요." : n === "NotFoundError" ? "카메라를 찾지 못했어요." : e && e.message === "cam_full" ? "지금은 얼굴을 켠 분이 많아요. 조금 뒤에 다시 눌러 주세요." : "얼굴을 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.", 9e3);
      }
      camBusy = false;
      paint();
    }
    let camTile = null;
    function endCam() {
      if (camStream) camStream.getTracks().forEach((t) => t.stop());
      camStream = null;
      if (camTile) camTile.remove();
      camTile = null;
      crowd();
      drop("cam");
      if (up) rpc("stop", { kind: "cam" }).catch(() => {
      });
      paint();
    }
    const nowScr = () => {
      for (const p of people.values()) if (p.scr && p.scr.h === myP.h) return p;
      return null;
    };
    function wish() {
      const w = /* @__PURE__ */ new Map();
      let faces = 0;
      if (!voice || !up) return w;
      const h = myP.h;
      for (const p of people.values()) {
        if (p.id === me) continue;
        if (p.mic && (p.p || {}).h === h) w.set(`${p.id}:mic-audio`, p.mic.g);
        if (p.cam && (p.p || {}).h === h && ++faces <= (phone ? 6 : 12)) w.set(`${p.id}:cam-video`, p.cam.g);
        if (p.scr && p.scr.h === h) {
          w.set(`${p.id}:scr-video`, p.scr.g);
          if (p.scr.a) w.set(`${p.id}:scr-audio`, p.scr.g);
        }
      }
      return w;
    }
    function sync() {
      paint();
      if (running) {
        again = true;
        return;
      }
      run();
    }
    async function run() {
      running = true;
      clearTimeout(retry);
      try {
        do {
          again = false;
          const w = wish(), bye = [...have].filter(([k, o]) => w.get(k) !== o.g);
          if (bye.length) {
            bye.forEach(([k, o]) => {
              have.delete(k);
              o.el && o.el.remove();
            });
            showScreen();
            crowd();
            if (sub && up) await rpc("drop", { mids: bye.map(([, o]) => o.mid) });
          }
          const add = [...w.keys()].filter((k) => !have.has(k)).slice(0, 40);
          if (add.length) {
            if (!sub) {
              const pc2 = new RTCPeerConnection(ICE);
              sub = pc2;
              pc2.addEventListener("connectionstatechange", () => {
                if (sub === pc2 && pc2.connectionState === "failed") {
                  clearSub();
                  sync();
                }
              });
              await rpc("open");
            }
            const pc = sub, r = await rpc("sub", { keys: add });
            if (pc !== sub) {
              again = true;
              continue;
            }
            if (r.sdp) {
              await pc.setRemoteDescription({ type: "offer", sdp: r.sdp });
              await pc.setLocalDescription(await pc.createAnswer());
              await rpc("ans", { sdp: pc.localDescription.sdp });
            }
            for (const g of r.got || []) {
              const t = pc.getTransceivers().find((t2) => t2.mid === g.mid);
              if (t) attach(g.k, g.mid, w.get(g.k), t.receiver);
            }
            if (add.some((k) => !have.has(k))) later(2500);
            else if (w.size > have.size) again = true;
          }
          fails = 0;
        } while (again);
      } catch (e) {
        console.warn("listen", e && e.message);
        if (up) {
          if (++fails > 1) clearSub();
          later(Math.min(2e4, 1500 * 2 ** fails));
        }
      }
      running = false;
      paint();
    }
    const later = (ms) => {
      clearTimeout(retry);
      retry = setTimeout(sync, ms);
    };
    function clearSub() {
      have.forEach((o) => o.el && o.el.remove());
      have.clear();
      crowd();
      const pc = sub;
      sub = null;
      if (pc) pc.close();
      showScreen();
    }
    function attach(k, mid, g, receiver) {
      const o = { mid, g, receiver, id: k.slice(0, 12), kind: k.slice(13) };
      have.set(k, o);
      if (o.kind === "cam-video") o.el = face(o.id, receiver.track);
      else if (o.kind !== "scr-video") {
        const a = o.el = document.createElement("audio");
        a.autoplay = true;
        a.setAttribute("playsinline", "");
        a.srcObject = new MediaStream([receiver.track]);
        sound.append(a);
        play(a);
      }
      showScreen();
    }
    const muted = /* @__PURE__ */ new Set();
    function play(a) {
      const p = a.play();
      if (p) p.then(() => {
        muted.delete(a);
        $("soundbtn").hidden = !muted.size;
      }, (e) => {
        if (e && e.name === "NotAllowedError" && a.isConnected) {
          muted.add(a);
          $("soundbtn").hidden = false;
        }
      });
    }
    addEventListener("pointerup", () => {
      muted.forEach((a) => a.isConnected ? play(a) : muted.delete(a));
    });
    function unlock() {
      try {
        const C = window.AudioContext || window.webkitAudioContext, c = new C(), g = c.createGain(), o = c.createOscillator(), d = c.createMediaStreamDestination();
        g.gain.value = 1e-5;
        o.connect(g).connect(d);
        o.start();
        c.resume && c.resume();
        const a = document.createElement("audio");
        a.id = "keep";
        a.srcObject = d.stream;
        a.loop = true;
        document.body.append(a);
        play(a);
      } catch {
      }
      audioMode();
    }
    function audioMode() {
      try {
        if (navigator.audioSession) navigator.audioSession.type = micStream ? "play-and-record" : "playback";
      } catch {
      }
    }
    let shown = null;
    function showScreen() {
      const p = nowScr(), o = p && have.get(`${p.id}:scr-video`), t = p && p.id === me ? scrStream && scrStream.getVideoTracks()[0] : o && o.receiver.track;
      if ((t || null) !== shown) {
        shown = t || null;
        vid.srcObject = t ? new MediaStream([t]) : null;
        if (t) {
          const q = vid.play();
          q && q.catch(() => {
          });
        }
      }
      if (!t) big = false;
      const was = window.__sharing;
      window.__sharing = !!t;
      if (was && !t && window.__redraw) window.__redraw();
      layout();
    }
    function layout() {
      const on = !!shown && (sitting || big);
      $("screen").classList.toggle("big", on);
      $("stage").classList.toggle("watch", on);
      $("slideview").hidden = !sitting || on;
      $("bigbtn").hidden = !shown || on;
      $("closebig").hidden = sitting;
      const p = nowScr();
      $("screenby").textContent = p ? p.id === me ? "내가 공유하는 화면" : p.name + "님의 화면" : "";
    }
    let drew = 0;
    function tv(t) {
      if (!shown || vid.readyState < 2 || t - drew < (phone ? 0.16 : 0.08) || sitting && $("screen").classList.contains("big") && t - drew < 0.5) return;
      drew = t;
      const x = window.__camT;
      if (!x) return;
      const c = x.image, g = c.getContext("2d"), w = vid.videoWidth, h = vid.videoHeight;
      if (!w || !h) return;
      const k = Math.min(c.width / w, c.height / h);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = "#000";
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(vid, (c.width - w * k) / 2, (c.height - h * k) / 2, w * k, h * k);
      x.needsUpdate = true;
    }
    const inKakao = /KAKAOTALK/i.test(navigator.userAgent), canMic = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), canShare = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !phone;
    const other = "카카오톡 안에서는 마이크가 열리지 않을 수 있어요. 메뉴에서 ‘다른 브라우저로 열기’를 눌러 주세요.";
    async function toggleMic() {
      if (micBusy) return;
      if (!voice) return say("목소리 연결 준비가 아직 끝나지 않았어요. 채팅은 지금 쓸 수 있어요.");
      if (mine.mic && micStream) {
        setMic(!micOn);
        return;
      }
      if (!canMic()) return say(inKakao ? other : "이 브라우저에서는 마이크를 켤 수 없어요. 크롬이나 사파리로 열어 주세요.", 9e3);
      micBusy = true;
      paint();
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        audioMode();
        micStream.getAudioTracks()[0].addEventListener("ended", endMic);
        micOn = true;
        await publish("mic", micStream, true);
        say("마이크가 켜졌어요. 같은 홀에 있는 분들이 들어요.");
      } catch (e) {
        const n = e && e.name;
        endMic();
        say(n === "NotAllowedError" ? inKakao ? other : "마이크 사용을 허락해 주셔야 켤 수 있어요. 주소창 옆 단추에서 바꿀 수 있어요." : n === "NotFoundError" ? "마이크를 찾지 못했어요. 연결을 확인해 주세요." : "마이크를 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.", 9e3);
      }
      micBusy = false;
      paint();
    }
    function setMic(v) {
      micOn = v;
      if (micStream) micStream.getAudioTracks().forEach((t) => {
        t.enabled = v;
      });
      tx({ t: "mic", on: v });
      paint();
    }
    function hush() {
      if (micOn) {
        setMic(false);
        say("인도자가 모두의 마이크를 껐어요. 말할 때 다시 켜 주세요.");
      }
    }
    async function share() {
      if (scrStream) return stopShare();
      if (!voice) return say("화면 공유 준비가 아직 끝나지 않았어요.");
      let st;
      try {
        st = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { ideal: 24, max: 30 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch (e) {
        if (e && e.name !== "NotAllowedError") say("화면을 공유하지 못했어요. 다시 눌러 주세요.");
        return;
      }
      const t = st.getVideoTracks()[0];
      try {
        t.contentHint = "detail";
      } catch {
      }
      scrStream = st;
      t.addEventListener("ended", () => {
        if (scrStream === st) stopShare();
      });
      paint();
      try {
        await publish("scr", st, true);
        say("화면을 공유하고 있어요. 의자에 앉은 분들에게 크게 보여요.");
      } catch {
        if (scrStream === st) {
          stopShare();
          say("화면 공유를 연결하지 못했어요. 다시 눌러 주세요.");
        }
      }
    }
    function stopShare(silent) {
      const st = scrStream;
      scrStream = null;
      if (st) st.getTracks().forEach((t) => t.stop());
      drop("scr");
      if (!silent && up) rpc("stop", { kind: "scr" }).catch(() => {
      });
      showScreen();
      paint();
    }
    function paint() {
      const m = $("micbtn");
      m.classList.toggle("on", micOn && !!mine.mic);
      m.disabled = micBusy;
      m.setAttribute("aria-pressed", micOn);
      m.lastElementChild.textContent = micBusy ? "연결하는 중" : micOn ? "마이크 켜짐" : "마이크 꺼짐";
      $("sharebtn").hidden = !leader || !canShare();
      $("sharebtn").textContent = scrStream ? "화면 공유 끝내기" : "화면 공유";
      $("sharebtn").classList.toggle("on", !!scrStream);
      $("quietbtn").hidden = !leader;
      {
        const c = $("cambtn");
        c.classList.toggle("on", !!mine.cam);
        c.disabled = camBusy;
        c.setAttribute("aria-pressed", !!mine.cam);
        c.lastElementChild.textContent = camBusy ? "연결하는 중" : mine.cam ? "얼굴 켜짐" : "얼굴 꺼짐";
      }
      showScreen();
    }
    let lastT = 0;
    function marks(t) {
      if (t - lastT < 0.2 && t >= lastT) return;
      lastT = t;
      const O = window.__others;
      if (!O || !window.__mark) return;
      O.forEach((o, id) => {
        const p = people.get(id), h = have.get(id + ":mic-audio");
        let lv = 0;
        try {
          const s = h && h.receiver.getSynchronizationSources()[0];
          if (s && s.rtpTimestamp !== h.rt) {
            h.rt = s.rtpTimestamp;
            h.seen = t;
          }
          lv = s && t - h.seen < 0.5 && s.audioLevel || 0;
        } catch {
        }
        window.__mark(o.g, !!(p && p.mic && p.mic.on), lv > 0.01);
        const f2 = have.get(id + ":cam-video");
        if (f2 && f2.el) f2.el.classList.toggle("talk", lv > 0.01);
      });
      if (window.__meF) window.__mark(window.__meF.g, micOn && !!mine.mic, false);
    }
    $("micbtn").onclick = toggleMic;
    $("cambtn").onclick = toggleCam;
    $("sharebtn").onclick = share;
    $("quietbtn").onclick = () => {
      tx({ t: "quiet" });
      say("다른 분들의 마이크를 모두 껐어요.");
    };
    $("bigbtn").onclick = () => {
      big = true;
      layout();
    };
    $("closebig").onclick = () => {
      big = false;
      layout();
    };
    $("fullbtn").onclick = () => {
      const b = $("screen");
      if (document.fullscreenElement) document.exitFullscreen();
      else if (b.requestFullscreen) b.requestFullscreen().catch(() => {
      });
      else if (vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
    };
    $("soundbtn").onclick = () => {
    };
    return {
      sync,
      paint,
      hush,
      stopShare,
      unlock,
      seat(v) {
        sitting = v;
        layout();
      },
      frame(t) {
        tv(t);
        marks(t);
      },
      reset() {
        clearSub();
        drop("mic");
        drop("scr");
        drop("cam");
        paint();
      },
      resume() {
        if (micStream) again1("mic");
        if (camStream) again1("cam");
        if (scrStream) leader && up ? again1("scr") : stopShare(true);
        sync();
      }
    };
  })();
  window.__hook = (k) => {
    if (k === "sit") media.seat(true);
    else if (k === "stand") media.seat(false);
    else if (k === "hall") media.sync();
  };
  window.__frame = (t) => media.frame(t);
  const f = $("enter"), nm = $("ename"), ky = $("ekey"), er = $("eerr");
  nm.value = LS.get("edu-name");
  {
    const k = SS.get("edu-key") || LS.get("edu-key");
    if (k) {
      ky.value = k;
      $("elead").open = true;
      $("ekeep").checked = !!LS.get("edu-key");
    }
  }
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (f.dataset.busy) return;
    name = nm.value.trim().slice(0, 20);
    if (!name) {
      er.textContent = "이름을 적어 주세요.";
      nm.focus();
      return;
    }
    f.dataset.busy = 1;
    er.textContent = "";
    $("ebtn").textContent = "들어가는 중…";
    media.unlock();
    try {
      if (!up) await connect();
      LS.set("edu-name", name);
      const k = $("elead").open ? ky.value.trim() : "";
      if (k) {
        await lead(k);
        SS.set("edu-key", k);
        LS.set("edu-key", $("ekeep").checked ? k : "");
      }
      $("door").remove();
      $("voicebar").hidden = false;
      entered();
      media.paint();
    } catch (x) {
      if (x.message === "closed") {
        const r = await fetch("/ws", { cache: "no-store" }).catch(() => null);
        if (r && (r.status === 404 || r.status === 200)) {
          er.textContent = "이 주소에는 여럿을 이어 주는 서버가 없어요. 인도자가 알려 준 주소로 들어와 주세요.";
          $("esolo").hidden = false;
          delete f.dataset.busy;
          $("ebtn").textContent = "들어가기";
          return;
        }
      }
      er.textContent = { wrong: "인도자 열쇠가 맞지 않아요. 다시 적거나 비워 두고 들어가 주세요.", wait: "열쇠를 여러 번 틀렸어요. 1분 뒤에 다시 해 주세요." }[x.message] || "연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.";
    }
    delete f.dataset.busy;
    if ($("ebtn")) $("ebtn").textContent = "들어가기";
  });
  $("esolo").onclick = () => {
    solo = true;
    window.__prayers = void 0;
    $("door").remove();
    entered();
  };
  window.__drop = () => ws && ws.close();
  window.__cloud = { people, media, get me() {
    return me;
  }, get up() {
    return up;
  } };
})();
