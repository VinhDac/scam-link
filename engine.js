/* Bộ máy nhỏ: sân khấu dọc, máy quay, hình nhân vật, chạm, âm thanh, lời kể, hiệu ứng.
   Mọi toạ độ là đơn vị logic: sân khấu rộng 360, cao H (tuỳ màn hình, 568–820). */
'use strict';
const SPR = window.SPR;
// Hai thứ tiếng: Việt (mặc định) và Anh. C luôn trỏ vào bộ chữ đang dùng; nhớ lựa chọn trong máy nếu được.
let LANG = 'vi';
try { if (localStorage.getItem('cucta-lang') === 'en') LANG = 'en'; } catch (e) {}
let C = window.CONFIG[LANG];
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app'), stage = $('#stage');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
const pick = v => (Array.isArray(v) ? v[TOUCH ? 0 : 1] : v); // chữ cho cảm ứng / chuột
function el(tag, cls, parent) { const n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.append(n); return n; }
// chữ theo đường dẫn trong config, như "card.lead" hay "bank.2"; mảng [chạm, chuột] thì chọn theo máy
function tr(path) {
  let v = C; for (const k of path.split('.')) v = v[k];
  return pick(v);
}
// gắn chữ vào phần tử: khi đổi tiếng, chữ đang hiện cũng đổi theo
function bindText(node, path) { node.dataset.t = path; node.textContent = tr(path); return node; }
// hình có chữ (tiêu đề, tiếng động) có bản tiếng Anh tên "...-en"
const L = n => (LANG === 'en' && SPR[n + '-en'] ? n + '-en' : n);

/* ---------- giấy sần (vẽ một lần bằng canvas) ---------- */
(function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 180;
  const g = c.getContext('2d'), im = g.createImageData(180, 180), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() < .5 ? 96 : 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = Math.random() * 20; }
  g.putImageData(im, 0, 0);
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
})();

/* ---------- sân khấu ---------- */
const W = 360;
let H = 640, SC = 1, TOP = 12;
const onLayout = [];
const safeProbe = el('div', 'safe-probe', document.body), safeBot = el('div', 'safe-probe bot', document.body);
function layout() {
  const vv = window.visualViewport, vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
  const desk = vw / vh > 0.75;
  document.body.classList.toggle('desk', desk);
  if (desk) { H = 640; SC = Math.min((vh - 28) / H, (vw - 28) / W); }
  else {
    SC = vw / W; H = vh / SC;
    if (H < 568) { H = 568; SC = vh / H; } else if (H > 820) H = 820;
  }
  stage.style.height = H + 'px';
  stage.style.transform = `translate(-50%, -50%) scale(${SC})`;
  stage.style.setProperty('--H', H + 'px');
  // tai thỏ / thanh vuốt: chỉ chừa phần thật sự đè lên sân khấu
  const gap = desk ? 1e4 : (vh - H * SC) / 2;
  TOP = 12 + Math.max(0, safeProbe.offsetHeight - gap) / SC;
  stage.style.setProperty('--top', TOP + 'px');
  stage.style.setProperty('--bot', (10 + Math.max(0, safeBot.offsetHeight - gap) / SC) + 'px');
  for (const f of onLayout) f();
}
addEventListener('resize', layout);
if (window.visualViewport) visualViewport.addEventListener('resize', layout);

/* ---------- thời gian ---------- */
const ease = {
  lin: t => t,
  inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  outQ: t => 1 - (1 - t) * (1 - t),
  back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
function tween(ms, fn, e = ease.inOut) {
  return new Promise(res => {
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / ms);
      fn(e(t), t);
      if (t < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
const ticks = new Set();
let lastT = performance.now();
(function frame(t) {
  const dt = Math.min(50, t - lastT) / 1000; lastT = t;
  for (const f of [...ticks]) f(dt, t);
  requestAnimationFrame(frame);
})(lastT);

/* ---------- hình (đã xuất sẵn ra WebP) ---------- */
const IMGS = {};
function preload(names, onProgress) {
  let done = 0;
  const load = (im, src) => { im.src = src; return im.decode ? im.decode() : new Promise((r, j) => { im.onload = r; im.onerror = j; }); };
  return Promise.all(names.map(n => new Promise(res => {
    const im = IMGS[n] || new Image(), m = SPR[n];
    const fin = () => { done++; if (onProgress) onProgress(done / names.length); res(); };
    if (IMGS[n] && IMGS[n]._ready) return fin();
    IMGS[n] = im;
    load(im, m.src)
      .catch(() => { // nơi nào không nhận đuôi "?v=" thì thử lại đường dẫn trơn
        const plain = m.src.split('?')[0];
        if (plain === m.src) throw new Error(n);
        return load(im, plain).then(() => { m.src = plain; });
      })
      .then(() => { im._ready = true; fin(); }, fin);
  })));
}
function sizeImg(img, name, scale = 1) {
  const m = SPR[name]; img.src = m.src;
  img.style.width = m.w * scale + 'px'; img.style.height = m.h * scale + 'px';
  return img;
}

/* Nhân vật / đồ vật: một điểm neo (x, y) + ảnh đặt lệch theo khung vẽ. */
class Actor {
  constructor(parent, name, x = 0, y = 0, s = 1) {
    this.el = el('div', 'actor', parent);
    this.inner = el('div', 'inner', this.el);
    this.img = el('img', '', this.inner); this.img.alt = ''; this.img.draggable = false;
    Object.assign(this, { x, y, s, r: 0, sx: 1, sy: 1, o: 1 });
    this.show(name); this.apply();
  }
  show(name) {
    const m = SPR[name], st = this.img.style;
    this.name = name; this.img.src = m.src;
    st.left = m.x + 'px'; st.top = m.y + 'px'; st.width = m.w + 'px'; st.height = m.h + 'px';
    return this;
  }
  apply() {
    this.el.style.transform = `translate(${this.x}px,${this.y}px) rotate(${this.r}deg) scale(${this.s * this.sx},${this.s * this.sy})`;
    this.el.style.opacity = this.o;
    if (this.onApply) this.onApply();
    return this;
  }
  set(p) { Object.assign(this, p); return this.apply(); }
  to(p, ms, e = ease.inOut) {
    const f = {}; for (const k in p) f[k] = this[k];
    return tween(ms, t => { for (const k in p) this[k] = lerp(f[k], p[k], t); this.apply(); }, e);
  }
  pop(k = 1) { this.sx = 1 + .12 * k; this.sy = 1 - .1 * k; this.apply(); return this.to({ sx: 1, sy: 1 }, 380, ease.back); }
  face(name, k = .7) { this.show(name); return this.pop(k); }
  idle(kind) { this.inner.className = 'inner' + (kind ? ' i-' + kind : ''); return this; }
  remove() { this.el.remove(); }
}
// chớp mắt thỉnh thoảng khi đang ở mặt thường
function blinker(a, open = 'ta-normal', shut = 'ta-blink') {
  let alive = true;
  (async () => {
    while (alive) {
      await sleep(rnd(2200, 3800));
      if (!alive || a.name !== open) continue;
      a.show(shut); await sleep(140); if (a.name === shut) a.show(open);
    }
  })();
  return () => { alive = false; };
}

/* ---------- máy quay cho dòng sông (thế giới 360 × 1500) ---------- */
const world = $('#world');
const cam = {
  x: 180, y: 0, z: 1, tx: 0, ty: 0,
  apply() {
    const z = Math.max(1, this.z), hv = H / z / 2, hw = W / z / 2;
    const cx = clamp(this.x, hw, 360 - hw), cy = clamp(this.y, hv, 1500 - hv);
    this.tx = W / 2 - cx * z; this.ty = H / 2 - cy * z;
    world.style.transform = `translate(${this.tx}px,${this.ty}px) scale(${z})`;
  },
  set(p) { Object.assign(this, p); this.apply(); },
  to(p, ms, e = ease.inOut) {
    const f = {}; for (const k in p) f[k] = this[k];
    return tween(ms, t => { for (const k in p) this[k] = lerp(f[k], p[k], t); this.apply(); }, e);
  },
  toStage(x, y) { const z = Math.max(1, this.z); return { x: this.tx + x * z, y: this.ty + y * z }; },
};
onLayout.push(() => cam.apply());

// rung cả cảnh
function shake(sceneEl, ms = 360, amp = 7) {
  if (REDUCED) amp *= .3;
  return tween(ms, t => {
    const a = amp * (1 - t);
    sceneEl.style.transform = `translate(${rnd(-a, a)}px,${rnd(-a, a)}px)`;
  }, ease.lin).then(() => { sceneEl.style.transform = ''; });
}

/* ---------- dây câu ---------- */
const lineMain = $('#line-main'), lineShadow = $('#line-shadow');
const line = {
  on: false, x0: 0, y0: -80, x1: 0, y1: 0, slack: 0,
  draw() {
    let d = '';
    if (this.on) {
      const mx = (this.x0 + this.x1) / 2 + this.slack, my = (this.y0 + this.y1) / 2;
      d = `M${this.x0.toFixed(1)} ${this.y0.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${this.x1.toFixed(1)} ${this.y1.toFixed(1)}`;
    }
    lineMain.setAttribute('d', d); lineShadow.setAttribute('d', d);
  },
};

/* ---------- chạm, chuột, phím ---------- */
const taps = new Set();
function emitTap(e) { for (const f of [...taps]) f(e); }
stage.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  if (e.target.closest('button, .card, .end')) return;
  const r = stage.getBoundingClientRect();
  emitTap({ x: (e.clientX - r.left) / SC, y: (e.clientY - r.top) / SC, key: false });
});
const ACT_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);
addEventListener('keydown', e => {
  if (!ACT_KEYS.has(e.code)) return;
  const a = document.activeElement;
  if (a && a.tagName === 'BUTTON') return; // nút đang được chọn: để trình duyệt tự bấm
  e.preventDefault();
  if (e.repeat) return;
  emitTap({ key: true });
});
document.addEventListener('click', e => { // bấm chuột xong thì bỏ chọn nút để phím cách không bấm lại
  const b = e.target.closest && e.target.closest('button');
  if (b && e.detail > 0) b.blur();
}, true);
function onTap(f) { taps.add(f); return () => taps.delete(f); }
function waitTap(test) {
  return new Promise(res => {
    setTimeout(() => {
      const off = onTap(e => { if (test && !test(e)) return; off(); res(e); });
    }, 90);
  });
}

/* ---------- âm thanh (tự tổng hợp, không cần file) ---------- */
let actx = null, master = null;
function audio() {
  if (!actx) {
    // iPhone gạt sang im lặng vẫn phát được tiếng của game (như xem video)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain(); master.gain.value = 1; master.connect(actx.destination);
    } catch (e) { actx = null; }
  }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
// điện thoại chỉ cho phát tiếng sau một cú chạm trọn (nhấc tay lên / click), nên cú nào cũng thử mở lại
const unlockAudio = () => { if (actx && actx.state !== 'running' && !document.hidden) actx.resume().catch(() => {}); };
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, unlockAudio, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (!actx) return;
  if (document.hidden) actx.suspend().catch(() => {}); else if (music.on) actx.resume().catch(() => {});
});
function sfx(name) {
  const ctx = actx; if (!ctx) return;
  const t = ctx.currentTime;
  const out = ctx.createGain(); out.gain.value = .42; out.connect(master);
  const tone = (f0, f1, dur, type = 'sine', vol = .5, delay = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t + delay);
    o.frequency.exponentialRampToValueAtTime(f1, t + delay + dur);
    g.gain.setValueAtTime(.0001, t + delay);
    g.gain.exponentialRampToValueAtTime(vol, t + delay + .01);
    g.gain.exponentialRampToValueAtTime(.0001, t + delay + dur);
    o.connect(g); g.connect(out); o.start(t + delay); o.stop(t + delay + dur + .05);
  };
  const noise = (dur, freq, type = 'bandpass', vol = .5, q = .8, attack = 0) => {
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (attack) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); }
    else g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur);
  };
  switch (name) {
    case 'splash': noise(.6, 900, 'bandpass', .8); tone(240, 70, .35, 'sine', .5); break;
    case 'bigsplash': noise(1.1, 700, 'bandpass', .9, .6); noise(.5, 2600, 'highpass', .25); tone(200, 60, .5, 'sine', .6); break;
    case 'thud': tone(150, 45, .26, 'sine', .9); noise(.16, 320, 'lowpass', .35); break;
    case 'fall': tone(1300, 260, .75, 'sine', .16); break;
    case 'ting': tone(1046, 1568, .18, 'triangle', .3); tone(1568, 2093, .3, 'sine', .18, .07); break;
    case 'sparkle': [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, f * 1.01, .22, 'sine', .12, i * .06)); break;
    case 'pop': tone(420 + Math.random() * 160, 900, .07, 'sine', .3); break;
    case 'bloop': tone(320, 640, .13, 'sine', .35); tone(500, 260, .2, 'sine', .2, .1); break;
    case 'tick': tone(1400, 1100, .04, 'square', .06); break;
    case 'blip': tone(760 + Math.random() * 90, 700, .03, 'sine', .05); break;
    case 'huff': noise(.18, 520, 'bandpass', .35, 1.4); tone(380, 240, .14, 'triangle', .12); break;
    case 'whoosh': noise(.7, 1400, 'highpass', .4, .8, .25); break;
    case 'reel': tone(1900, 1500, .03, 'square', .07); noise(.05, 3000, 'highpass', .18); tone(300 + Math.random() * 60, 200, .06, 'sine', .12); break;
    case 'yay': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, f * 1.01, .3, 'triangle', .24, i * .08)); break;
  }
}

/* Nhạc nền hộp nhạc (giai điệu tự viết). Dưới nước thì lọc trầm đi. */
const MEL = [76, 0, 79, 0, 84, 0, 79, 0, 81, 0, 79, 76, 0, 0, 74, 0, 72, 0, 74, 0, 76, 0, 81, 0, 79, 0, 0, 0, 74, 0, 76, 74,
  76, 0, 79, 0, 84, 0, 86, 0, 88, 0, 86, 84, 0, 0, 81, 0, 81, 0, 84, 0, 79, 0, 76, 0, 74, 0, 76, 0, 72, 0, 0, 0];
const BASS = [48, 55, 45, 52, 41, 48, 43, 50, 48, 55, 45, 52, 41, 48, 43, 48];
const STEP = 60 / 84 / 2;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const music = {
  on: false, step: 0, next: 0, timer: null, bus: null, lp: null,
  start() {
    const ctx = audio(); if (!ctx || this.on) return;
    this.on = true;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000;
    this.bus = ctx.createGain(); this.bus.gain.value = .0001;
    this.bus.connect(this.lp); this.lp.connect(master);
    this.bus.gain.exponentialRampToValueAtTime(.3, ctx.currentTime + 2);
    this.next = ctx.currentTime + .2;
    this.timer = setInterval(() => this.pump(), 40);
  },
  pump() {
    const ctx = actx; if (!ctx || ctx.state !== 'running') return;
    if (this.next < ctx.currentTime - .5) this.next = ctx.currentTime + .05; // sau khi tạm dừng
    while (this.next < ctx.currentTime + .15) {
      const i = this.step;
      if (MEL[i]) this.tine(mtof(MEL[i]), this.next, .22);
      if (i % 4 === 0) this.bass(mtof(BASS[(i / 4) % 16]), this.next, .16);
      this.step = (i + 1) % MEL.length; this.next += STEP;
    }
  },
  tine(f, t, v) {
    const ctx = actx, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g1 = ctx.createGain(), g2 = ctx.createGain();
    o1.type = 'sine'; o1.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 4.01;
    g1.gain.setValueAtTime(.0001, t); g1.gain.exponentialRampToValueAtTime(v, t + .006);
    g1.gain.exponentialRampToValueAtTime(v * .3, t + .3); g1.gain.exponentialRampToValueAtTime(.0001, t + 1.5);
    g2.gain.setValueAtTime(.0001, t); g2.gain.exponentialRampToValueAtTime(v * .16, t + .004); g2.gain.exponentialRampToValueAtTime(.0001, t + .3);
    o1.connect(g1); o2.connect(g2); g1.connect(this.bus); g2.connect(this.bus);
    o1.start(t); o2.start(t); o1.stop(t + 1.6); o2.stop(t + .35);
  },
  bass(f, t, v) {
    const ctx = actx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 1.3);
    o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 1.4);
  },
  water(on) { if (this.lp) this.lp.frequency.setTargetAtTime(on ? 620 : 9000, actx.currentTime, .5); },
};
/* ---------- nút đổi tiếng Việt / tiếng Anh ---------- */
const langBtn = $('#lang'), onLang = [];
langBtn.addEventListener('pointerdown', e => e.stopPropagation());
function setLang(l) {
  LANG = l; C = window.CONFIG[l];
  document.documentElement.lang = l; document.title = C.title;
  langBtn.dataset.on = l; langBtn.setAttribute('aria-label', C.langLabel);
  try { localStorage.setItem('cucta-lang', l); } catch (e) {}
  for (const n of document.querySelectorAll('[data-t]')) n.textContent = tr(n.dataset.t);
  for (const f of onLang) f();
}
langBtn.addEventListener('click', () => { sfx('pop'); setLang(LANG === 'vi' ? 'en' : 'vi'); });
setLang(LANG);

/* ---------- lời kể (khung giấy phía trên) ---------- */
const cap = $('#caption'), capP = $('#caption p'), capNext = $('#caption .next');
bindText(el('span', '', capNext), 'next'); capNext.append(' ▾');
// gõ từng chữ câu ở đường dẫn path (vd. "s1.0"); đổi tiếng giữa chừng thì hiện luôn cả câu mới
function typeInto(node, path, speed = 36) {
  return new Promise(res => {
    const s = tr(path), chars = Array.from(s); let i = 0, off = null;
    node.dataset.t = path;
    // phần chưa gõ vẫn nằm sẵn nhưng tàng hình, nên chữ không nhảy dòng giữa chừng
    node.textContent = '';
    const shown = document.createTextNode(''), ghost = el('span', 'ghost', node);
    node.insertBefore(shown, ghost); ghost.textContent = s;
    const done = () => { clearInterval(iv); if (off) off(); node.textContent = tr(path); res(); };
    const iv = setInterval(() => {
      if (!ghost.isConnected) return done(); // vừa đổi tiếng: câu mới đã được thay vào trọn vẹn
      i++; shown.data = chars.slice(0, i).join(''); ghost.textContent = chars.slice(i).join('');
      if (i % 3 === 0) sfx('blip');
      if (i >= chars.length) done();
    }, speed);
    setTimeout(() => { if (i < chars.length) off = onTap(done); }, 150);
  });
}
async function narrate(path, { wait = true } = {}) {
  cap.classList.remove('hidden'); capNext.classList.remove('on');
  await typeInto(capP, path);
  if (wait) await nextTap();
}
async function nextTap() {
  await sleep(120);
  capNext.classList.add('on');
  await waitTap();
  capNext.classList.remove('on'); sfx('tick');
}
function hideCaption() { cap.classList.add('hidden'); }

/* Bong bóng thoại: (x, y) là đầu đuôi bong bóng. up = đuôi chỉ lên trên. path: câu trong config, vd. "bank.2". */
const liveBubbles = new Set();
function speech(parent, path, x, y, { up = false, type = true } = {}) {
  const b = el('div', 'bubble' + (up ? ' up' : ''), parent), tx = bindText(el('span', '', b), path);
  // co bong bóng vừa khít chữ; đổi tiếng thì đo lại
  const fit = () => {
    b.style.left = ''; b.style.width = '';
    let w = b.offsetWidth + 2; // +2: offsetWidth làm tròn xuống thì chữ bị rớt dòng
    const h = b.offsetHeight;
    if (h > 56) { // hai dòng trở lên: thu bong bóng lại vừa khít các dòng đã chia đều
      let lo = 60, hi = w;
      while (hi - lo > 2) { const m = (lo + hi) >> 1; b.style.width = m + 'px'; if (b.offsetHeight > h) lo = m; else hi = m; }
      w = hi + 2;
    }
    const lx = clamp(x, w / 2 + 10, W - w / 2 - 10);
    b.style.width = w + 'px'; b.style.left = lx + 'px'; b.style.top = y + 'px';
    b.style.setProperty('--tx', clamp(x - lx + w / 2, 22, w - 22) + 'px');
  };
  fit(); liveBubbles.add(fit);
  const typed = type ? typeInto(tx, path, 40) : Promise.resolve();
  return { el: b, typed, close() { liveBubbles.delete(fit); b.classList.add('out'); setTimeout(() => b.remove(), 280); } };
}
onLang.push(() => { for (const f of liveBubbles) f(); });
// chữ bật ra (như "Mắc câu rồi!")
function popText(parent, text, x, y, cls = '', ms = 1500) {
  const n = el('div', 'poptext ' + cls, parent);
  n.textContent = text; n.style.left = x + 'px'; n.style.top = y + 'px';
  setTimeout(() => n.remove(), ms);
  return n;
}

/* ---------- gợi ý: ngón tay + nhãn ---------- */
const hintEl = $('#hint');
// path / sub: chữ trong config (sub rỗng thì bỏ dòng nhỏ)
function showHint(path, at, { labelY, sub } = {}) {
  hintEl.innerHTML = '';
  if (at) {
    const ring = el('div', 'ring', hintEl); ring.style.left = at.x + 'px'; ring.style.top = at.y + 'px';
    const f = el('img', 'finger', hintEl); sizeImg(f, 'finger'); f.alt = '';
    f.style.left = (at.x - 9) + 'px'; f.style.top = (at.y + 5) + 'px'; // đầu ngón chạm mép dưới, không che mục tiêu
  }
  const lab = el('div', 'label', hintEl);
  bindText(el('span', '', lab), path);
  if (sub && tr(sub)) bindText(el('small', '', lab), sub);
  lab.style.left = clamp(at ? at.x : W / 2, 110, W - 110) + 'px';
  lab.style.top = (labelY ?? (at ? at.y + 92 : H * .62)) + 'px';
  hintEl.classList.remove('hidden');
}
function hideHint() { hintEl.classList.add('hidden'); }

/* ---------- thanh kéo ---------- */
const meter = $('#meter'), meterFill = $('#meter .fill');
function meterShow(on) { meter.classList.toggle('hidden', !on); }
function meterSet(p) { meterFill.style.height = (p * 100).toFixed(1) + '%'; }

/* ---------- hiệu ứng nhỏ ---------- */
function fx(parent, name, x, y, s, cls, ms, vars) {
  const a = new Actor(parent, name, x, y, s);
  a.inner.classList.add(cls);
  if (vars) for (const k in vars) a.inner.style.setProperty(k, vars[k]);
  setTimeout(() => a.remove(), ms);
  return a;
}
function bubbles(parent, x, y, n = 6, spread = 18, up = 150) {
  for (let i = 0; i < n; i++) setTimeout(() => fx(parent, 'bubble', x + rnd(-spread, spread), y + rnd(-8, 8), rnd(.35, .85), 'fx-rise', 2200,
    { '--dx': rnd(-16, 16) + 'px', '--dy': -rnd(up * .6, up) + 'px', '--t': rnd(1.3, 2.1) + 's' }), i * rnd(40, 120));
}
function hearts(parent, x, y, n = 6, spread = 40) {
  for (let i = 0; i < n; i++) setTimeout(() => fx(parent, 'heart-s', x + rnd(-spread, spread), y + rnd(-10, 10), rnd(.5, 1), 'fx-rise', 1900,
    { '--dx': rnd(-30, 30) + 'px', '--dy': -rnd(60, 120) + 'px', '--t': rnd(1.1, 1.7) + 's', '--s1': 1.1 }), i * 90);
}
function sparkles(parent, x, y, n = 5, r = 40) {
  for (let i = 0; i < n; i++) setTimeout(() => {
    const a = rnd(0, Math.PI * 2), d = rnd(r * .4, r);
    fx(parent, 'spark', x + Math.cos(a) * d, y + Math.sin(a) * d, rnd(.5, 1.05), 'fx-twinkle', 1000);
  }, i * 70);
}
function puffs(parent, x, y, n = 5, w = 60, s = .7) {
  for (let i = 0; i < n; i++) {
    const k = (i / (n - 1 || 1)) * 2 - 1;
    fx(parent, 'puff', x + k * w * .5, y - 4, s * rnd(.7, 1.1), 'fx-puff', 900,
      { '--dx': k * rnd(26, 46) + 'px', '--dy': -rnd(6, 22) + 'px', '--s1': rnd(1.2, 1.6) });
  }
}
function drops(parent, x, y, n = 8, w = 90) {
  for (let i = 0; i < n; i++) {
    const k = rnd(-1, 1);
    fx(parent, 'drop', x + k * w * .4, y - rnd(0, 20), rnd(.6, 1.1), 'fx-drop', 1100,
      { '--dx': k * rnd(30, 80) + 'px', '--dy': -rnd(60, 140) + 'px', '--r': k * 60 + 'deg' });
  }
}
function ono(parent, name, x, y, s = 1) { return fx(parent, name, x, y, s, 'fx-ono', 1300); }
function confetti(parent, n = 60) {
  const cols = ['#F27A96', '#FFC94D', '#8FD8F8', '#9ED184', '#FFFFFF', '#B79CE0'];
  for (let i = 0; i < n; i++) {
    const c = el('i', 'confetti', parent);
    c.style.left = rnd(0, W) + 'px';
    c.style.background = cols[i % cols.length];
    c.style.setProperty('--dx', rnd(-60, 60) + 'px');
    c.style.setProperty('--r', rnd(-720, 720) + 'deg');
    c.style.setProperty('--t', rnd(2.4, 4.2) + 's');
    c.style.animationDelay = rnd(0, 1.2) + 's';
    setTimeout(() => c.remove(), 5600);
  }
}

/* ---------- chuyển cảnh ---------- */
const fadeEl = $('#fade');
function fade(on, ms = 500) {
  fadeEl.style.transitionDuration = ms + 'ms';
  fadeEl.classList.toggle('on', on);
  return sleep(ms);
}
function showScene(name) {
  stage.dataset.scene = name;
  $('#river').classList.toggle('hidden', name !== 'river');
  $('#bank').classList.toggle('hidden', name !== 'bank');
}
