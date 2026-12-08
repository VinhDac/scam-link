/* Bốn cảnh của "Chuyện của Cục Tạ". Chỉ cần chạm (hoặc chuột / phím cách).
   Sông: toạ độ 360 × 1500, mặt nước y = 300, đáy cát ~1410. Bờ: toạ độ 360 × 800. */
'use strict';
const RV = { SURF: 300, FLOOR: 1440, X: 180, S: .6, Z: 1.45 };
const river = $('#river'), bankEl = $('#bank'), ui = $('#ui');
const wBack = $('#w-back'), wAct = $('#w-act'), wFx = $('#w-fx');
const bLayer = $('#b-layer'), bAct = $('#b-act'), bFx = $('#b-fx');
let ta = null, stopBlink = () => {};

const PHASE1 = ['world', 'world-fg', 'ta-normal', 'ta-blink', 'ta-shock', 'ta-dizzy', 'ta-sleep', 'ta-curious', 'ta-love', 'ta-reach',
  'ta-hook-shock', 'ta-hook-pout', 'ta-hook-happy', 'bait', 'fish-a', 'fish-a-shock', 'fish-b', 'fish-b-shock', 'fish-c', 'fish-c-shock',
  'splash', 'ono-tom', 'ono-bich', 'ono-ao', 'ono-tom-en', 'ono-bich-en', 'ono-ao-en', 'bubble', 'heart-s', 'spark', 'drop', 'puff', 'finger'];
const PHASE2 = ['bank', 'ta-hug-dizzy', 'ta-hug-pout', 'ta-hug-shy', 'ta-hug-moved', 'ta-hug-happy', 'ta-happy',
  'boy-tired', 'boy-happy', 'boy-shy', 'boy-hopeful', 'boy-cheer', 'ono-phich', 'ono-phich-en', 'cap', 'gown', 'diploma', 'card'];
let phase2 = null;

// bờ sông phóng to một chút, neo ở giữa đáy màn hình
const BZ = 1.22;
onLayout.push(() => { bLayer.style.top = (H - 800) + 'px'; bLayer.style.transform = `scale(${BZ})`; });
const bankToStage = (x, y) => ({ x: W / 2 + (x - 180) * BZ, y: H + (y - 800) * BZ });

// chỗ buộc dây trên lưỡi câu móc ở quai (toạ độ hình: -4, -172); dây đi theo mỗi lần Cục Tạ di chuyển
function hookPoint(a) {
  const dx = -4 * a.s * a.sx, dy = -172 * a.s * a.sy, rr = a.r * Math.PI / 180;
  return { x: a.x + dx * Math.cos(rr) - dy * Math.sin(rr), y: a.y + dx * Math.sin(rr) + dy * Math.cos(rr) };
}
function hookLine(a) {
  a.onApply = () => { const h = hookPoint(a); line.on = true; line.x0 = h.x + 3; line.y0 = -80; line.x1 = h.x; line.y1 = h.y; line.draw(); };
  a.apply();
}

/* ---------- cá bơi lững lờ; Cục Tạ rơi ngang qua thì giật mình bơi vụt đi ---------- */
const fishes = [];
function addFish(kind, x, y, s, vx) {
  const f = new Actor(wBack, kind, x, y, s).idle('swim');
  Object.assign(f, { kind, vx, scared: false, sx: vx > 0 ? -1 : 1 }); f.apply();
  fishes.push(f);
}
ticks.add(dt => {
  for (const f of fishes) {
    f.x += f.vx * dt;
    if (f.x < -70) f.x = 430; else if (f.x > 430) f.x = -70;
    f.apply();
  }
});
function scareFish(y) {
  for (const f of fishes) {
    if (f.scared || Math.abs(f.y - y) > 80) continue;
    f.scared = true; f.show(f.kind + '-shock'); f.pop(.8);
    const dir = f.x < RV.X ? -1 : 1;
    f.vx = dir * 300; f.sx = dir > 0 ? -1 : 1;
    bubbles(wFx, f.x, f.y - 10, 3, 8, 70);
    setTimeout(() => { f.show(f.kind); f.vx = dir * rnd(12, 20); }, 2200);
  }
}

/* ---------- màn mở đầu ---------- */
async function titleScreen() {
  const T = $('#title'), cover = $('#t-cover'), tt = $('#t-title'), load = $('#t-load'), bar = $('#t-load .bar i');
  const start = $('#t-start'), note = $('#t-note');
  bindText($('#t-load span'), 'loading');
  await preload(['cover', 'title', 'title-en']);
  cover.src = SPR.cover.src;
  const setTitle = () => { tt.src = SPR[L('title')].src; tt.alt = C.title; };
  setTitle(); onLang.push(setTitle);
  const fonts = document.fonts
    ? Promise.all(['500', '600', '700'].map(w => document.fonts.load(`${w} 16px Mali`, 'Ngày xửa Cục Tạ ơi'))).catch(() => 0) : 0;
  await Promise.all([preload(PHASE1, p => { bar.style.width = Math.round(p * 100) + '%'; }), fonts]);
  load.classList.add('hidden');
  bindText(start, 'start'); bindText(note, 'startNote');
  start.classList.remove('hidden'); note.classList.remove('hidden');
  if (!TOUCH) start.focus({ preventScroll: true });
  await new Promise(res => {
    const go = () => { start.removeEventListener('click', go); T.removeEventListener('pointerdown', go2); res(); };
    const go2 = e => { if (!start.contains(e.target)) go(); };
    start.addEventListener('click', go); T.addEventListener('pointerdown', go2);
  });
  start.blur();
  audio(); music.start(); sfx('sparkle');
  phase2 = preload(PHASE2);
  T.classList.add('gone');
  setTimeout(() => T.remove(), 900);
}

/* ---------- Cảnh 1 · rơi tõm xuống sông ---------- */
function riverSetup() {
  showScene('river');
  sizeImg($('#world-bg'), 'world'); sizeImg($('#world-fg'), 'world-fg');
  addFish('fish-a', 250, 640, .5, -15);
  addFish('fish-b', 92, 930, .46, 12);
  addFish('fish-c', 286, 1190, .5, -10);
}
async function scene1() {
  riverSetup();
  cam.set({ x: 180, y: 0, z: 1 });
  ta = new Actor(wAct, 'ta-normal', RV.X, -160, RV.S);
  await sleep(250);
  ta.to({ y: 236 }, 1100, ease.back).then(() => { if (ta.name === 'ta-normal') ta.idle('float'); });
  stopBlink = blinker(ta);
  await narrate('s1.0');
  // nhận ra mình đang lơ lửng giữa trời…
  stopBlink(); ta.idle(null);
  ta.face('ta-shock', 1); sfx('pop');
  ta.idle('wobble'); await sleep(750); ta.idle(null);
  // …và rơi
  sfx('fall');
  await ta.to({ y: RV.SURF + 40, sx: .93, sy: 1.08 }, 440, ease.in);
  sfx('splash'); music.water(true);
  fx(wFx, 'splash', RV.X, RV.SURF + 2, .92, 'fx-splash', 1000);
  ono(wFx, L('ono-tom'), RV.X + 34, RV.SURF - 104, .74);
  drops(wFx, RV.X, RV.SURF, 10, 130);
  shake(river, 380, 7);
  narrate('s1.1', { wait: false });
  // chìm dần, máy quay theo xuống
  ta.set({ sx: 1, sy: 1 });
  const y0 = ta.y; let nb = 0;
  await tween(2800, (t, raw) => {
    ta.y = lerp(y0, RV.FLOOR, t); ta.r = Math.sin(raw * 11) * 7 * (1 - raw); ta.apply();
    cam.y = ta.y - 70; cam.z = lerp(1, RV.Z, ease.inOut(raw)); cam.apply();
    if (raw * 16 > nb) { nb++; bubbles(wFx, ta.x + rnd(-22, 22), ta.y - 60, 1, 10, 130); }
    scareFish(ta.y - 50);
  }, ease.inOut);
  // chạm đáy
  ta.r = 0; sfx('thud'); shake(river, 320, 5);
  ono(wFx, L('ono-bich'), RV.X + 64, RV.FLOOR - 128, .6);
  puffs(wFx, RV.X, RV.FLOOR, 6, 110, .6);
  ta.show('ta-dizzy'); ta.set({ sx: 1.16, sy: .84 }); ta.to({ sx: 1, sy: 1 }, 440, ease.back);
  await sleep(1600);
  ta.face('ta-normal', .5); ta.idle('breathe'); stopBlink = blinker(ta);
  await nextTap();
}

/* ---------- Cảnh 2 · lưỡi câu với mồi trái tim ---------- */
async function scene2() {
  narrate('s2.0', { wait: false });
  await sleep(2400);
  stopBlink();
  ta.show('ta-blink'); await sleep(260); ta.show('ta-normal'); await sleep(420);
  ta.show('ta-blink'); await sleep(700);
  ta.face('ta-sleep', .4); sfx('bloop');
  await nextTap();

  narrate('s2.1', { wait: false });
  const bait = new Actor(wAct, 'bait', 224, ta.y - 760, .7).idle('sway');
  bait.onApply = () => { line.on = true; line.x0 = bait.x + 3; line.y0 = -80; line.x1 = bait.x; line.y1 = bait.y; line.slack = 0; line.draw(); };
  bait.apply();
  sfx('whoosh');
  await bait.to({ y: 1248 }, 2600, ease.out);
  sparkles(wFx, bait.x - 6, bait.y + 37, 5, 34); sfx('sparkle');
  await sleep(450);
  ta.idle(null); ta.face('ta-curious', .8); sfx('pop');
  await sleep(1100);
  ta.face('ta-love', .9); hearts(wFx, ta.x, ta.y - 104, 5, 36); sfx('ting');
  await sleep(900);

  // chạm vào trái tim
  const heartAt = () => cam.toStage(bait.x - 8 * bait.s, bait.y + 53 * bait.s);
  let hp = heartAt();
  showHint('heartHint', hp, { labelY: hp.y - 112 });
  for (;;) {
    const e = await waitTap();
    hp = heartAt();
    if (e.key || Math.hypot(e.x - hp.x, e.y - hp.y) < 62) break;
    sfx('tick'); bait.pop(.6);
  }
  hideHint(); sfx('pop');
  // với lấy trái tim
  bait.idle(null);
  ta.face('ta-reach', .5);
  await Promise.all([ta.to({ y: RV.FLOOR - 30 }, 240, ease.out), bait.to({ x: 223, y: 1283 }, 240, ease.out)]);
  sparkles(wFx, ta.x + 34, ta.y - 96, 6, 38); sfx('sparkle');
  bait.onApply = null; bait.remove();
  ta.show('ta-hook-shock'); hookLine(ta);
  await ta.to({ y: RV.FLOOR }, 260, ease.in);
  ta.pop(.9); sfx('thud'); puffs(wFx, ta.x, RV.FLOOR, 4, 70, .45);
  popText(wFx, C.hooked, ta.x, ta.y - 196, 'pink');
  sfx('ting');
  await sleep(1400);
}

/* ---------- Cảnh 3 · chạm liên tục để kéo lên ---------- */
async function scene3() {
  await narrate('s3', { wait: false });
  await sleep(500);
  for (let i = 0; i < 2; i++) { // giật thử: không nhúc nhích
    sfx('reel'); line.slack = 8;
    await ta.to({ y: RV.FLOOR - 16, sx: .95, sy: 1.06 }, 150, ease.out);
    await ta.to({ y: RV.FLOOR, sx: 1, sy: 1 }, 170, ease.in);
    sfx('thud'); puffs(wFx, ta.x, RV.FLOOR, 3, 60, .4);
    await sleep(260);
  }
  await sleep(300); hideCaption(); await sleep(480);
  const v0 = speech(ui, 'reelLines.0', 250, TOP + 6, { up: true });
  await v0.typed; await sleep(450);
  ta.face('ta-hook-pout', .8); sfx('huff');
  popText(wFx, C.pout, ta.x + 60, ta.y - 150, 'red');
  await sleep(1500); v0.close();

  // kéo!
  showHint('reelHint', null, { labelY: H * .4, sub: 'reelSub' });
  meterShow(true); meterSet(0);
  sizeImg($('#meter .cap'), 'heart-s', .85);
  const N = 30, y0 = RV.FLOOR, y1 = RV.SURF + 64;
  let p = 0, disp = 0, last = performance.now(), step = 0, count = 0, voice = null, finish;
  const done = new Promise(r => { finish = r; });
  const say = (i, face) => {
    if (voice) voice.close();
    voice = speech(ui, 'reelLines.' + i, 250, TOP + 6, { up: true });
    const v = voice; setTimeout(() => v.close(), 2200);
    ta.face(face, .6);
  };
  const off = onTap(() => {
    if (p >= 1) return;
    p = Math.min(1, p + 1 / N); if (p > .995) p = 1;
    last = performance.now(); count++;
    if (count === 2) hideHint();
    sfx('reel'); line.slack = rnd(-12, 12); // Cục Tạ treo trên móc thì không xoay, để móc luôn thẳng theo dây
    if (count % 2) bubbles(wFx, ta.x + rnd(-26, 26), ta.y - 30, 1, 12, 90);
  });
  const reel = dt => {
    if (performance.now() - last > 650) p = Math.max(0, p - dt * .035);
    disp += (p - disp) * (1 - Math.exp(-dt * 7));
    ta.y = lerp(y0, y1, disp); ta.apply();
    line.slack *= Math.exp(-dt * 9);
    cam.y = ta.y - 60; cam.z = lerp(RV.Z, 1, disp); cam.apply();
    meterSet(disp);
    if (step === 0 && disp > .34) { step = 1; say(1, 'ta-hook-shock'); }
    if (step === 1 && disp > .72) { step = 2; say(2, 'ta-hook-happy'); sparkles(wFx, ta.x, ta.y - 120, 4, 50); }
    if (p >= 1 && disp > .975) finish();
  };
  ticks.add(reel);
  await done;
  off(); ticks.delete(reel); meterShow(false); hideHint(); if (voice) voice.close();

  // ÀO!
  sfx('bigsplash'); music.stop(); // lên bờ thì im nhạc, chỉ còn tiếng hiệu ứng
  fx(wFx, 'splash', ta.x, RV.SURF + 2, 1.15, 'fx-splash', 1000);
  drops(wFx, ta.x, RV.SURF, 14, 170);
  ono(wFx, L('ono-ao'), ta.x - 26, RV.SURF - 128, .82);
  shake(river, 420, 8);
  ta.face('ta-hook-happy', .6);
  await Promise.all([ta.to({ y: 150 }, 620, ease.out), cam.to({ y: 0, z: 1 }, 620, ease.out)]);
  sparkles(wFx, ta.x, ta.y - 90, 5, 60);
  await ta.to({ y: -300 }, 460, ease.in);
  await fade(true, 420);
  ta.onApply = null; line.on = false; line.draw();
}

/* ---------- Cảnh 4 · trên bờ, và thư mời ---------- */
async function scene4() {
  await phase2;
  showScene('bank'); music.water(false);
  sizeImg($('#bank-bg'), 'bank');
  for (const f of fishes) f.remove(); fishes.length = 0;
  if (ta) ta.remove();
  hideCaption();
  const boy = new Actor(bAct, 'boy-tired', 100, 754, .8).idle('pant');
  ta = new Actor(bAct, 'ta-hug-happy', 264, -150, .56).set({ r: 12 });
  await fade(false, 520);
  sfx('fall');
  await ta.to({ y: 758, r: 0 }, 640, ease.in);
  sfx('thud'); shake(bankEl, 380, 7);
  ono(bFx, L('ono-phich'), 276, 640, .6);
  puffs(bFx, ta.x, 758, 6, 96, .55);
  ta.show('ta-hug-dizzy'); ta.set({ sx: 1.18, sy: .82 }); ta.to({ sx: 1, sy: 1 }, 440, ease.back);
  ta.idle('breathe');
  await sleep(1300);

  const head = bankToStage(112, 754 - 200 * .8 - 4);
  const talk = async (i, face, idle, react) => {
    boy.face(face, .5); boy.idle(idle);
    const b = speech(ui, 'bank.' + i, head.x, head.y);
    if (react) setTimeout(react, 650);
    await b.typed;
    el('span', 'more', b.el).textContent = '▾';
    await waitTap(); sfx('tick');
    b.close();
  };
  await talk(0, 'boy-tired', 'pant', () => {
    ta.face('ta-hug-pout', .8); sfx('huff'); popText(bFx, C.pout, ta.x + 10, ta.y - 150, 'red');
  });
  await talk(1, 'boy-happy', 'breathe', () => { ta.face('ta-hug-shy', .6); sfx('pop'); });
  await talk(2, 'boy-shy', 'breathe', () => { ta.face('ta-hug-happy', .6); sparkles(bFx, ta.x, ta.y - 100, 4, 46); sfx('sparkle'); });

  // mũ, áo, bằng lần lượt hiện ra
  // đặt trên nền trời, không che lâu đài (màn thấp thì thu nhỏ chút)
  const sky = bankToStage(0, 400).y, k = clamp((sky - TOP - 20) / 132, .7, 1);
  const items = [], iy = Math.min(Math.max(TOP + 78, H * .27), sky - 62 * k - 4);
  const showItem = (name, x, y, s) => {
    s *= k;
    const a = new Actor(ui, name, x, y, s).set({ o: 0, sx: .3, sy: .3 });
    a.to({ o: 1, sx: 1, sy: 1 }, 420, ease.back).then(() => a.idle('float'));
    sparkles(ui, x, y, 4, 44); sfx('ting'); items.push(a);
  };
  setTimeout(() => showItem('cap', 70, iy, .95), 380);
  setTimeout(() => showItem('gown', 180, iy - 6, .9), 820);
  setTimeout(() => showItem('diploma', 290, iy + 4, 1), 1380);
  await talk(3, 'boy-happy', 'breathe', () => { ta.face('ta-hug-shy', .4); });
  await talk(4, 'boy-hopeful', 'breathe', () => { ta.face('ta-hug-moved', .7); sparkles(bFx, ta.x, ta.y - 96, 4, 44); sfx('sparkle'); });

  // thư mời
  await invite(boy, items);
}

async function invite(boy, items) {
  for (const a of items) a.to({ o: 0 }, 400).then(() => a.remove());
  const scrim = el('div', 'scrim', ui);
  const card = el('div', 'card', ui);
  const img = el('img', 'bg', card); img.alt = ''; img.src = SPR.card.src;
  bindText(el('div', 'banner', card), 'card.banner');
  const body = el('div', 'body', card);
  for (const k of ['lead', 'day', 'time', 'venue', 'note', 'q']) bindText(el('div', k, body), 'card.' + (k === 'q' ? 'question' : k));
  const btns = el('div', 'btns', body);
  const yes = C.card.yes.map((t, i) => { const b = bindText(el('button', 'btn yes' + (i ? ' alt' : ''), btns), 'card.yes.' + i); b.type = 'button'; return b; });
  const no = bindText(el('button', 'btn no', btns), 'card.no'); no.type = 'button';
  const toast = el('div', 'toast', body);
  sfx('sparkle');
  setTimeout(() => { if (!TOUCH) yes[0].focus({ preventScroll: true }); }, 700);

  // nút "Không" rơi tõm xuống sông
  const sink = e => {
    if (e) e.preventDefault();
    if (no.dataset.gone) return;
    no.dataset.gone = '1'; no.classList.add('sinking'); sfx('whoosh');
    setTimeout(() => sfx('bloop'), 700);
    setTimeout(() => { no.style.visibility = 'hidden'; bindText(toast, 'card.noGone'); }, 950);
    setTimeout(() => no.remove(), 1000);
  };
  no.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') sink(e); });
  no.addEventListener('pointerdown', sink);
  no.addEventListener('click', sink);

  await new Promise(res => yes.forEach(b => b.addEventListener('click', res)));
  sfx('yay');
  card.classList.add('bye'); scrim.classList.add('out');
  setTimeout(() => { card.remove(); scrim.remove(); }, 520);

  // ăn mừng
  boy.face('boy-cheer', .8); boy.idle('hop');
  ta.show('ta-happy'); ta.idle('hop2');
  fx(bFx, 'heart-s', ta.x, ta.y - 90, 2.4, 'fx-rise', 2000, { '--dy': '-170px', '--s1': 1.5, '--t': '1.8s' });
  hearts(bFx, ta.x, ta.y - 90, 8, 56); hearts(bFx, boy.x + 10, boy.y - 130, 6, 46);
  confetti(ui, 70);
  await sleep(800);
  const end = el('div', 'end', ui);
  $('#lang').classList.add('away'); // màn cuối để chụp màn hình: cất nút đổi tiếng đi
  for (const k of ['top', 'day', 'venue', 'note']) bindText(el('div', k, end), 'end.' + k);
  const again = bindText(el('button', 'btn', end), 'end.again'); again.type = 'button';
  again.addEventListener('click', () => location.reload());
  sfx('ting');
  setInterval(() => { if (!document.hidden) hearts(bFx, rnd(60, 300), rnd(560, 680), 2, 20); }, 1600);
}

/* ---------- chạy ---------- */
(async function main() {
  layout();
  const q = new URLSearchParams(location.search), jump = +q.get('scene') || 1; // ?scene=2..4 để thử nhanh
  await titleScreen();
  if (jump === 1) await scene1();
  else if (jump <= 3) { // dựng nhanh trạng thái dưới đáy
    riverSetup(); music.water(true);
    ta = new Actor(wAct, 'ta-normal', RV.X, RV.FLOOR, RV.S).idle('breathe');
    cam.set({ x: 180, y: RV.FLOOR - 70, z: RV.Z });
    if (jump === 3) { ta.idle(null); ta.show('ta-hook-shock'); hookLine(ta); }
  }
  if (jump <= 2) await scene2();
  if (jump <= 3) await scene3();
  await scene4();
})();
