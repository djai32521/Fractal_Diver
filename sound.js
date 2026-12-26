/* sound.js — 모든 소리를 WebAudio로 합성한다. 음원 파일 없음. 작아질수록 음이 높아진다.
 * build()로 만든 장치에 apply()로 매 프레임 상태값을 넣는다. 실시간 재생과 영상용 오프라인 렌더가 같은 함수를 쓴다. */
const CH = [0, 7, 12, 16]; // 바탕 화음(반음)
export function build(ctx, out) {
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 10; lim.attack.value = 0.004; lim.release.value = 0.2; const mk = G(1.5, out); lim.connect(mk); const n = { ctx, lim };
  const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0); let a = 7; for (let i = 0; i < d.length; i++) { a = (a * 16807) % 2147483647; d[i] = (a / 2147483647) * 2 - 1; } n.buf = buf;
  n.pad = G(0, lim); n.pf = F("lowpass", 700, 0.6, n.pad); n.os = CH.map((h, i) => { const o = ctx.createOscillator(), g = G([0.5, 0.3, 0.22, 0.12][i], n.pf); o.type = i ? "sine" : "triangle"; o.detune.value = i * 4 - 5; o.connect(g); o.start(); return o; });
  n.eng = G(0, lim); const ef = F("lowpass", 420, 0.8, n.eng); n.eo = ctx.createOscillator(); n.eo.type = "sawtooth"; n.eo.connect(ef); n.eo.start();
  n.wat = G(0, lim); n.wf = F("bandpass", 380, 0.5, n.wat); const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(n.wf); s.start(); return n;
}
/** st = { dep 깊이(층), sq 움츠림, bo 가속, wall 벽과 가까운 정도, on } */
export function apply(n, st, t) {
  const set = (p, v, k = 0.08) => p.setTargetAtTime(v, t, k), root = 65.4 * 2 ** ((((st.dep * 3) % 24) + st.sq * 2) / 12);
  n.os.forEach((o, i) => set(o.frequency, root * 2 ** (CH[i] / 12), 0.35)); set(n.pad.gain, st.on * 0.16, 0.4); set(n.pf.frequency, 480 + 260 * Math.min(6, st.dep) + st.sq * 500, 0.2);
  set(n.eo.frequency, 46 * (1 + st.bo * 0.5) * (1 + st.sq * 0.9), 0.12); set(n.eng.gain, st.on * (0.05 + st.bo * 0.05), 0.1); set(n.wat.gain, st.on * (0.05 + st.wall * 0.16 + st.bo * 0.06), 0.06); set(n.wf.frequency, 340 + st.wall * 900 + st.bo * 420, 0.08);
}
export function fx(n, name, t, a) {
  const { ctx, lim, buf } = n, tone = (f, at, d, vol, type = "sine", to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + d); g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(g).connect(lim); o.start(t + at); o.stop(t + at + d + 0.05); };
  const hiss = (at, d, vol, f, q = 0.8) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); s.connect(b).connect(g).connect(lim); s.start(t + at, 0.5); s.stop(t + at + d + 0.05); };
  const P = [0, 2, 4, 7, 9]; if (name === "shard") { const k = (a || 0) % 10, f = 523 * 2 ** ((P[k % 5] + 12 * Math.floor(k / 5)) / 12); tone(f, 0, 0.28, 0.13, "triangle"); tone(f * 2, 0.04, 0.3, 0.05); }
  if (name === "open") { [0, 7, 12, 16, 19].forEach((h, i) => tone(196 * 2 ** ((h + (((a || 0) * 3) % 12)) / 12), i * 0.07, 1.5, 0.1, "triangle")); hiss(0, 1.1, 0.12, 900, 0.5); }
  if (name === "sq") tone(260, 0, 0.22, 0.1, "sine", 720); if (name === "un") tone(620, 0, 0.22, 0.08, "sine", 240); if (name === "hit") { tone(110, 0, 0.3, 0.3, "triangle", 48); hiss(0, 0.35, 0.2, 500, 0.5); }
  if (name === "shut") tone(180, 0, 0.3, 0.12, "sine", 120); if (name === "skim") tone(700 + 70 * Math.min(10, a), 0, 0.12, 0.05); if (name === "ping") { tone(1180, 0, 0.7, 0.045); tone(1180, 0.32, 0.6, 0.018); } if (name === "warn") [440, 440].forEach((f, i) => tone(f, i * 0.16, 0.12, 0.09, "triangle"));
  if (name === "heart") [0, 4, 7, 12, 16, 19, 24].forEach((h, i) => tone(262 * 2 ** (h / 12), i * 0.1, 1.8, 0.1, "triangle")); if (name === "done") [0, 5, 9, 12, 17].forEach((h, i) => tone(294 * 2 ** (h / 12), i * 0.12, 1, 0.12, "triangle")); if (name === "dead") [7, 5, 2, 0].forEach((h, i) => tone(196 * 2 ** (h / 12), i * 0.22, 0.7, 0.1, "triangle")); if (name === "unlock") [784, 1175].forEach((f, i) => tone(f, i * 0.08, 0.4, 0.1)); if (name === "relic") [659, 784, 988, 1319].forEach((f, i) => tone(f, i * 0.09, 0.6, 0.1)); if (name === "photo") { hiss(0, 0.05, 0.2, 2600, 2); hiss(0.08, 0.06, 0.16, 1800, 2); }
}
