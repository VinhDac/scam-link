/* Nhạc nền "Chuyện của Cục Tạ": kalimba theo điệu valse 3/4, Sol trưởng, 96 nhịp/phút.
   Giai điệu và hòa âm tự viết; mọi tiếng đều tạo bằng Web Audio, không dùng file nhạc.
   kalimbaSong(ctx, dest) trả về { steps, stepDur, play(i, t) }; engine.js gọi play cho từng phách con. */
function kalimbaSong(ctx, dest) {
  const sr = ctx.sampleRate;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);

  // tiếng vang 2,6 giây; mỗi kênh có tiếng khô và một phần gửi sang tiếng vang
  const ir = ctx.createBuffer(2, Math.floor(sr * 2.6), sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let lp = 0;
    for (let i = 0; i < d.length; i++) { lp += .4 * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.pow(1 - i / d.length, 2.5); }
  }
  const verb = ctx.createConvolver(); verb.buffer = ir; verb.connect(dest);
  const chan = (gain, send) => {
    const g = ctx.createGain(), s = ctx.createGain();
    g.gain.value = gain; s.gain.value = send; g.connect(dest); g.connect(s); s.connect(verb); return g;
  };
  const cMel = chan(.6, .35), cAcc = chan(.635, .3), cBass = chan(1.144, .1), cPad = chan(.064, .45), cPerc = chan(5.11, .1);
  const noise = ctx.createBuffer(1, sr, sr);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  function kal(out, midi, t, vel) { // kalimba: âm chính, họa âm lệch tắt nhanh, tiếng gõ nhỏ
    const f = mtof(midi), tau = .35 + 90 / f;
    for (const [r, a, d] of [[1, 1, tau], [2.0, .06, tau * .3], [5.95, .18, .025]]) {
      if (f * r > 16000) continue;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * r;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vel * a, t + .002);
      g.gain.setTargetAtTime(0, t + .002, d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d * 7 + .02);
    }
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gn = ctx.createGain();
    s.buffer = noise; bp.type = 'bandpass'; bp.frequency.value = 2500; bp.Q.value = 1.2;
    gn.gain.setValueAtTime(vel * .25, t); gn.gain.exponentialRampToValueAtTime(.0001, t + .012);
    s.connect(bp); bp.connect(gn); gn.connect(out); s.start(t, rand(0, .5)); s.stop(t + .02);
  }
  function subBass(out, midi, t, dur, vel) { // bè trầm êm
    const f = mtof(midi), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = .3;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + .02); g.gain.setTargetAtTime(0, t + .02, dur * .35);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
    o.start(t); o2.start(t); o.stop(t + dur * 1.6); o2.stop(t + dur * 1.6);
  }
  function pad(out, midis, t, dur, vel) { // lớp dây đàn nền rất nhẹ ở nửa sau bài
    const lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = .3;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + Math.min(.9, dur * .4));
    g.gain.setValueAtTime(vel, t + dur); g.gain.linearRampToValueAtTime(.0001, t + dur + .8);
    lp.connect(g); g.connect(out);
    for (const m of midis) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det + rand(-2, 2);
      o.connect(lp); o.start(t); o.stop(t + dur + .85);
    }
  }
  function shaker(out, t, vel) {
    const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 5500;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .08);
    s.connect(hp); hp.connect(g); g.connect(out); s.start(t, rand(0, .8)); s.stop(t + .1);
  }

  const sd = 60 / 96 / 2; // một phách con (móc đơn); mỗi ô nhịp 3/4 có 6 phách con
  const BARS = ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am7', 'D7', 'C', 'D', 'Bm', 'Em', 'Am', 'D', 'G', 'D7'];
  const ACC = { G: [67, 71, 74], Em: [64, 67, 71], C: [60, 64, 67], D: [62, 66, 69], Am7: [57, 64, 67], D7: [62, 66, 72], Bm: [59, 62, 66], Am: [57, 60, 64] };
  const BASS = { G: 43, Em: 40, C: 48, D: 50, Am7: 45, D7: 50, Bm: 47, Am: 45 };
  const PADN = { C: [60, 64, 67], D: [62, 66, 69], Bm: [59, 62, 66], Em: [59, 64, 67], Am: [57, 60, 64], G: [59, 62, 67], D7: [60, 62, 66] };
  const MEL = [ // [phách con trong ô nhịp, nốt MIDI]
    [[0, 83], [3, 81], [4, 79]],
    [[0, 83], [2, 88]],
    [[0, 88], [3, 86], [4, 84]],
    [[0, 81]],
    [[0, 83], [3, 81], [4, 79]],
    [[0, 79], [2, 83], [4, 88]],
    [[0, 88], [3, 86], [4, 84]],
    [[0, 81], [2, 83], [3, 81], [4, 78]],
    [[0, 79], [2, 84], [4, 88]],
    [[0, 86], [3, 84], [4, 81]],
    [[0, 78], [2, 83], [4, 86]],
    [[0, 88], [3, 86], [4, 83]],
    [[0, 84], [3, 83], [4, 81]],
    [[0, 78], [2, 81], [4, 86]],
    [[0, 86], [3, 83], [4, 79]],
    [[0, 81], [3, 83], [4, 84]],
  ];
  const mel = new Map();
  MEL.forEach((bar, b) => bar.forEach(([s, n]) => mel.set(b * 6 + s, n)));

  return {
    steps: BARS.length * 6, stepDur: sd,
    play(i, t) {
      const b = Math.floor(i / 6), s = i % 6, ch = BARS[b], a = ACC[ch];
      if (s === 0) {
        kal(cAcc, a[0], t, .5); subBass(cBass, BASS[ch], t, 6 * sd, .6);
        if (b >= 8) pad(cPad, PADN[ch], t, 6 * sd, 1);
      }
      if (s === 2 || s === 4) { kal(cAcc, a[1], t, .38); kal(cAcc, a[2], t + .012, .34); shaker(cPerc, t, .25); }
      const n = mel.get(i);
      if (n) kal(cMel, n, t + rand(0, .006), .75 * rand(.9, 1));
    },
  };
}
