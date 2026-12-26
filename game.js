/* game.js — 세계 만들기, 비행, 충돌, 산소, 시점, 자동 조종. 화면(DOM)은 모른다. */
import { S, RM, RIN, INV, GAP_R, TYPES, map, normal, axis } from "./sdf.js";
import { DIVES, PAL, LEN } from "./data.js";
export const C = 0.045, SQ = 0.44, V0 = 0.3; // 잠수정 반지름(중심까지 거리에 비례), 움츠렸을 때 배율, 속도
const { hypot, min, max, abs, sin, cos, atan2, asin, acos, PI, exp, log, floor } = Math;
export const clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => hypot(a[0], a[1], a[2]), norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const wrap = (a) => a - 2 * PI * floor((a + PI) / (2 * PI)), ang = (a, b) => acos(clamp(dot(a, b), -1, 1));
export const dirOf = (y, p) => [sin(y) * cos(p), sin(p), -cos(y) * cos(p)], yawOf = (d) => atan2(d[0], -d[2]), pitOf = (d) => asin(clamp(d[1], -1, 1));
export const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2);
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function slerp(a, b, k) { const w = ang(a, b); if (w < 1e-3) return b.slice(); if (w > PI - 0.05) b = norm(add(b, norm(cross(a, abs(a[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0])), 0.1)); const s = sin(ang(a, b)), W = ang(a, b); return norm(add(mul(a, sin((1 - k) * W) / s), b, sin(k * W) / s)); }

/* ---------- 세계 ---------- */
const CONDS = ["", "br", "cur", "dark", "lock", "grav", "mir"];
function mkShell(i, s, yaw, rnd) {
  if (s.c === "mir") { const m = abs(sin(yaw)); if (m < 0.5 || m > 0.9) { const q = m < 0.5 ? 0.62 : 0.98; yaw = atan2((sin(yaw) < 0 ? -1 : 1) * sin(q), (cos(yaw) < 0 ? -1 : 1) * cos(q)); } } // 네 틈이 겹치지 않게
  const g = dirOf(yaw, s.el), t = TYPES.indexOf(s.t); return { i, t, name: s.t, c: s.c || "", g, at0: s.at, at: s.at, aw: 0.33, tw: s.tw || 0, mir: s.c === "mir", lk: (s.lk || []).map((k, n, a) => ({ k, r: a.length > 1 && n ? 0.63 : 1.06, open: false })), ph: i * 1.7 + rnd() * 3, a: 0, b: 0, spin: s.spin || 0, cur: i % 2 ? -1 : 1 };
}
/** opt: { dive } | { endless, seed } | { sea } */
export function makeWorld(opt) {
  const seed = opt.seed ?? 77 + (opt.dive || 0) * 13, rnd = rng(seed), W = { ...opt, rnd, shells: [], items: [], endless: !!opt.endless }; let yaw = 0.0;
  if (opt.endless) { W.N = Infinity; W.pal = (c) => PAL[[0, 1, 2, 4, 5, 6, 7][(c + 1 + seed) % 7]]; W.grow = () => { const i = W.shells.length, pool = CONDS.slice(0, i < 2 ? 1 : i < 5 ? 4 : 7), c = pool[floor(rnd() * pool.length)]; yaw += (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 1.3) * (i ? 1 : 0.4); const tight = max(0.085, 0.125 - i * 0.003); add1({ t: TYPES[floor(rnd() * 5)], at: c === "br" ? 0.13 : tight, el: c === "mir" ? 0.42 * (rnd() < 0.5 ? -1 : 1) : (rnd() - 0.5) * 0.8, c, lk: c === "lock" ? [["S"], ["B"], ["S", "B"], ["B", "S"]][floor(rnd() * 4)] : 0 }); }; }
  else { const D = opt.sea || DIVES[opt.dive]; W.N = D.sh.length; W.pal = () => D.pal || PAL[opt.dive]; W.def = D; }
  function add1(s) { const sh = mkShell(W.shells.length, s, yaw, rnd); W.shells.push(sh); anim(sh, 0); W.items.push(...fill(W, sh.i)); }
  if (opt.endless) { for (let i = 0; i < 4; i++) W.grow(); } else { for (const s of W.def.sh) { yaw += s.turn; add1(s); } const h = { i: W.N, t: 0, name: "heart", heart: true, a: 4, b: 0, g: [0, 0, 1], at: 0, aw: 0, tw: 0, c: "" }; W.shells.push(h); W.items.push(...fill(W, W.N)); if (opt.dive != null) W.items.push(relic(W, W.def.rel, opt.dive)); }
  W.at = (i) => W.shells[i] || null; return W;
}
/** 살아 움직이는 모양: 시간에 따라 천천히 바뀐다 */
export function anim(s, T) {
  if (s.heart) { s.a = 3.2 + 0.5 * sin(T * 1.6); s.b = T * 0.5; return; }
  const w = sin(T * 0.45 + s.ph); if (s.t === 0) { s.a = 7 + 1.1 * w; s.b = 0.35 * sin(T * 0.3 + s.ph); } else if (s.t === 1) s.a = 1 + 0.22 * w; else if (s.t === 2) { s.a = 2.35 + 0.18 * w; s.b = 0.3; } else if (s.t === 3) s.a = 0.6 + s.spin * 0.3 + 0.1 * w; else s.a = 0.36 + s.spin * 0.2 + 0.06 * w;
  if (s.c === "br") { s.open = clamp(0.62 + 0.85 * sin((T * 2 * PI) / 4.6 + s.ph), 0, 1); s.at = 0.012 + (s.at0 - 0.012) * s.open; } else s.open = 1;
}
const at0 = (W) => (i) => W.shells[i] || null;
/** 자리가 언제나 비어 있는지 여러 시각에서 확인하고, 막히면 반지름을 옮긴다 */
function clearSpot(W, cell, dir, r, lo, hi, need) { const g = at0(W); for (const k of [0, 0.03, -0.03, 0.06, -0.06, 0.1, -0.1, 0.14]) { const R = clamp(r + k, lo, hi), p = mul(dir, R); let m = 9; for (let T = 0; T < 14; T += 1.75) { for (const s of [g(cell), g(cell + 1)]) if (s) anim(s, T); m = min(m, map(...p, cell, g)); } if (m > need * R) return p; } return null; }
function fill(W, i) { // 껍질 i로 들어가는 길에 놓는 빛 조각(칸 i-1 기준 좌표)
  const out = [], sh = W.shells[i], prev = W.shells[i - 1], cell = i - 1, put = (d, r, lo = 0.27, hi = 0.52, need = C * 1.2) => { const p = clearSpot(W, cell, d, r, lo, hi, need); if (p) out.push({ kind: 0, c: cell, p, ph: W.rnd() * 6 }); }, g1 = sh.heart ? null : axis(sh, 1.7), g0 = prev ? prev.g : null;
  if (!prev) { for (const r of [0.44, 0.37, 0.3]) out.push({ kind: 0, c: cell, p: mul(g1, r), ph: r * 9 }); }
  else if (g1) { const n = 6; for (let k = 1; k <= n; k++) { const u = k / (n + 1), d = slerp(g0, g1, u), w = norm(cross(g0, g1)); put(norm(add(d, w, 0.1 * sin(u * PI * 2) * (i % 2 ? 1 : -1))), 0.42 + 0.03 * sin(u * PI)); } put(axis(sh, 1.45), 0.31, 0.26, 0.4); }
  else for (let k = 0; k < 6; k++) { const d = norm(add(g0, norm(cross(g0, [0, 1, 0])), 0.35 * sin(k * 2.1))); put(norm(add(d, [0, 1, 0], 0.35 * cos(k * 2.1))), 0.42); }
  if (!sh.heart) out.push({ kind: 0, c: cell, p: mul(axis(sh, 1.0), 0.2), ph: 1 }); // 틈 안
  return out;
}
function relic(W, cell, n) { const a = W.shells[cell].g, b = (W.shells[cell + 1] || {}).g || [0, 1, 0], away = norm(add(add([0, 0, 0], a, -0.6), b, -0.9)); for (const k of [0, 0.4, -0.4, 0.8, -0.8, 1.2]) { const d = norm([away[0] * cos(k) + away[2] * sin(k), away[1] * 0.6, away[2] * cos(k) - away[0] * sin(k)]), p = clearSpot(W, cell, d, 0.4, 0.3, 0.5, C * 1.6); if (p) return { kind: 1, n, c: cell, p, ph: 0 }; } return { kind: 1, n, c: cell, p: mul(norm(add(a, b)), 0.42), ph: 0 }; }

/* ---------- 판 ---------- */
export function newRun(opt, set) {
  const W = makeWorld(opt), g0 = W.shells[0].g, side = norm(cross(g0, [0, 1, 0])), p = add(mul(norm(add(add(g0, side, 0.1), [0, 1, 0], 0.05)), 0.62), [0, 0, 0]), d = norm(mul(p, -1));
  const G = { W, k: -1, p, yaw: yawOf(d), pit: pitOf(d), wy: 0, wp: 0, roll: 0, ext: [0, 0, 0], sq: 0, bo: 0, o2: 100, T: 0, phase: "down", deep: -1, got: 0, total: W.items.filter((x) => !x.kind).length, relic: false, hits: 0, inv: 0, hurt: 0, score: 0, skim: 0, combo: 0, comboT: 0, best: 0, ping: 0, pingT: 2, cont: false, ev: [], turn: 0, tx: null, lastK: -1, opened: -1, camD: 1, shake: 0, set: set || {}, stuck: 0, prox: 1, minSize: 1 };
  save(G); return G;
}
const save = (G) => { G.cp = { k: G.k, p: G.p.slice(), yaw: G.yaw, pit: G.pit, o2: G.o2, phase: G.phase }; };
export function resume(G) { const c = G.cp; Object.assign(G, { k: c.k, p: c.p.slice(), yaw: c.yaw, pit: c.pit, o2: max(60, c.o2), phase: c.phase, cont: true, inv: 1.5, ext: [0, 0, 0], tx: null, wy: 0, wp: 0, stuck: 0 }); }
const ev = (G, n, a) => G.ev.push([n, a]);
/** 중심에서 떨어진 만큼이 곧 잠수정의 크기 */
export const scaleOf = (G) => S ** (G.k + 1) * (len(G.p) / 0.62) * lerp(1, SQ, G.sq), metres = (G) => LEN * scaleOf(G);
const cellShell = (G) => G.W.shells[G.phase === "up" ? G.k : G.k + 1] || null;
export const condOf = (G) => { const s = G.W.shells[G.k + 1] || G.W.shells[G.k]; return G.phase === "up" ? (G.W.shells[max(0, G.k)] || {}).c || "" : (s && s.c) || ""; };

export function step(G, inp, dt) {
  const W = G.W, at = W.at; G.T += dt; if (W.endless) while (W.shells.length < G.k + 5) { W.grow(); G.total = W.items.filter((x) => !x.kind).length; }
  for (let i = max(0, G.k - 2); i <= min(W.shells.length - 1, G.k + 4); i++) anim(W.shells[i], G.T);
  const up = G.phase === "up", cond = condOf(G); G.inv = max(0, G.inv - dt); G.hurt = max(0, G.hurt - dt * 2.5); G.shake = max(0, G.shake - dt * 3);
  G.sq += clamp((inp.sq ? 1 : 0) - G.sq, -dt * 5, dt * 5); G.bo += clamp((inp.bo && !inp.sq ? 1 : 0) - G.bo, -dt * 4, dt * 4);
  G.ping += dt; if ((G.pingT -= dt) < 0) { G.pingT = cond === "dark" ? 3.6 : 7; G.ping = 0.001; ev(G, "ping"); }
  // 방향: 자동으로 돌리는 중이면 목표 방향으로, 아니면 조종대로
  if (G.tx) { G.tx.t += dt; const k = min(1, G.tx.t / G.tx.d), e = k * k * (3 - 2 * k), d = slerp(G.tx.a, G.tx.b, e); G.yaw = yawOf(d); G.pit = pitOf(d); G.wy = G.wp = 0; if (k >= 1) { G.tx = null; if (G.phase === "heart") { G.phase = "up"; save(G); ev(G, "up"); } } }
  else { const sp = (G.set.turn || 1) * 1.75; G.wy += (inp.x * sp - G.wy) * min(1, dt * 8); G.wp += (inp.y * sp * 0.85 - G.wp) * min(1, dt * 8); G.yaw = wrap(G.yaw + G.wy * dt); G.pit = clamp(G.pit + G.wp * dt, -1.35, 1.35); }
  G.roll += (-G.wy * 0.3 * (G.set.bank === false ? 0 : 1) - G.roll) * min(1, dt * 5);
  const f = dirOf(G.yaw, G.pit); let r = len(G.p), rad = C * r * lerp(1, SQ, G.sq);
  const v = V0 * (G.set.speed || 1) * r * lerp(1, 0.6, G.sq) * lerp(1, up ? 1.55 : 2, G.bo) * (up ? 1.5 : 1) * (G.phase === "heart" ? 0.05 : 1) * (G.tx && G.phase !== "heart" ? 0.35 : 1);
  let mv = mul(f, v); const n = mul(G.p, 1 / r), str = G.phase === "heart" ? 0 : up ? 0.5 : 1;
  G.flow = [0, 0, 0]; if (cond === "cur" && r > 0.24 && r < 0.6) { const s = W.shells[G.k + 1] || W.shells[G.k]; G.flow = mul(cross([0, 1, 0], n), 0.17 * r * (s.cur || 1) * str); }
  if (cond === "grav") { const q = (G.T % 10) / 5, sg = q < 1 ? -1 : 1, left = 5 - (G.T % 5); G.grav = sg; G.gravIn = left; const kk = min(1, (5 - left) * 1.5); G.flow = [0, sg * 0.1 * r * kk * str, 0]; if (left < 1 && !G.gw) { G.gw = true; ev(G, "gwarn", -sg); } if (left > 4) G.gw = false; }
  mv = add(mv, G.flow); mv = add(mv, G.ext); G.ext = mul(G.ext, exp(-dt * 3.2));
  // 틈 가까이에서 축 쪽으로 살짝 끌어당긴다
  const T = target(G); if (T && T.inCone && G.set.assist !== false && !G.tx) { const lat = add(n, T.ax, -dot(n, T.ax)), want = up ? T.ax : mul(T.ax, -1); if (dot(f, want) > 0.3) { mv = add(mv, lat, -r * 1.5 * min(1, T.k)); const e = wrap(yawOf(want) - G.yaw), q = pitOf(want) - G.pit; if (!inp.x) G.yaw += e * dt * 1.1; if (!inp.y) G.pit += q * dt * 1.1; } }
  if (G.k < 0 && !up && !G.tx && r > 0.69) { G.tx = { a: f, b: mul(n, -1), t: 0, d: 1.1 }; ev(G, "far"); } // 바깥으로 너무 나가면 돌려 준다
  G.p = add(G.p, mv, dt); collide(G, rad, f, v, dt); lockCheck(G, r); r = len(G.p); if (r < RIN) { G.p = mul(G.p, 1 / S); G.k++; } else if (r > RM) { G.p = mul(G.p, S); G.k--; }
  r = len(G.p); G.minSize = min(G.minSize, scaleOf(G));
  if (G.phase === "down" && G.k > G.opened && r < 0.61) { G.opened = G.k; save(G); if (W.endless) G.o2 = min(100, G.o2 + 16); const t = W.shells[G.k]; ev(G, "open", { k: G.k, shell: t, next: W.shells[G.k + 1] }); }
  if (G.phase === "down" && G.k === W.N - 1 && r < 0.285) { G.phase = "heart"; G.inv = 9; const a = axis(W.shells[W.N - 1], 0.6); G.tx = { a: f, b: a, t: 0, d: 2.2 }; G.ext = mul(norm(G.p), r * 0.9); G.score += 300; ev(G, "heart"); }
  if (up && G.inv > 5) G.inv = 1; if (up && G.k < 0 && r > 0.34) { G.phase = "done"; ev(G, "done"); }
  // 산소
  if (G.phase === "down" || up) { G.o2 -= dt * (1 + G.bo * 0.9 + G.sq * 0.8) * (W.endless ? 1.25 + G.k * 0.05 : 1.15) * (up ? 0.8 : 1); if (G.o2 <= 0) { G.o2 = 0; G.phase = "dead"; ev(G, "dead"); } }
  items(G, rad, r); skimming(G, rad, dt, v, r);
}
/** 다음에 지나야 할 틈: 축, 각도, 그 안에 있는지 */
export function target(G) {
  const up = G.phase === "up", i = up ? G.k : G.k + 1, s = G.W.shells[i], r = len(G.p); if (!s) return null;
  if (s.heart) return { heart: true, pos: [0, 0, 0], r, s };
  const R = up ? r : r / S, ax = axis(s, clamp(R, 0.4, 1.7)), a = ang(mul(G.p, 1 / r), ax), mouth = up ? 0.5 : 0.23; return { s, ax, a, R, up, pos: mul(axis(s, up ? 0.55 : 1.15), mouth), inCone: a < 0.33 && (up ? r > 0.42 : R < 1.75), k: up ? (r - 0.42) * 8 : (1.75 - R) * 2.4, open: s.open };
}
function collide(G, rad, f, v, dt) {
  if (G.phase === "heart") return; const at = G.W.at; for (let it = 0; it < 3; it++) {
    const r = len(G.p), d = map(...G.p, G.k, at); if (it === 0) G.dist = d; const lim = rad * 0.8; if (d >= lim) return; const n = normal(...G.p, G.k, at, r * 0.004); G.p = add(G.p, n, min(lim - d + r * 1e-4, r * 0.03));
    if (it) continue; const s = nearShell(G), into = -dot(f, n), soft = s && s.c === "br" && s.open < 0.45 && s.near;
    if (soft) { G.ext = add(G.ext, norm(G.p), (G.phase === "up" ? -1 : 1) * r * dt * 5); if (!G.shutT || G.T - G.shutT > 2.5) { G.shutT = G.T; ev(G, "shut"); } continue; }
    if (into > 0.12) { const t = norm(add(f, n, into * 1.25)); const k = min(1, dt * 7); const nf = norm(add(mul(f, 1 - k), t, k)); G.yaw = yawOf(nf); G.pit = clamp(pitOf(nf), -1.35, 1.35); }
    if (G.inv <= 0 && into > 0.2) { G.hits++; G.inv = 1.1; G.hurt = 1; G.shake = 1; G.o2 = max(0.5, G.o2 - 7); G.combo = 0; G.comboT = 0; G.ext = add(G.ext, n, r * 0.32); G.stuck = G.T - (G.hitT || -9) < 3 ? G.stuck + 1 : 0; G.hitT = G.T; ev(G, "hit"); if (G.stuck >= 2 && !G.tx) { G.stuck = 0; rescue(G, f); } }
  }
}
function nearShell(G) { const r = len(G.p), i = r >= 0.35 ? G.k : G.k + 1, s = G.W.shells[i]; if (!s || s.heart) return null; const R = r >= 0.35 ? r : r / S; s.near = abs(log(R / GAP_R)) < 0.36; return s; }
/** 구석에 끼면 열린 쪽으로 돌려 준다 */
function rescue(G, f) { const T = target(G), n = normal(...G.p, G.k, G.W.at, len(G.p) * 0.01); let to = n; if (T && !T.heart) to = T.inCone && !T.s.mir ? mul(T.ax, G.phase === "up" ? 1 : -1) : norm(add(n, norm(add(T.pos, G.p, -1)), 0.6)); G.tx = { a: f, b: norm(to), t: 0, d: 0.7 }; ev(G, "rescue"); }
/** 거울 층의 가짜 틈과 크기 자물쇠 */
function lockCheck(G, r0) {
  const r = len(G.p), s0 = nearShell(G); if (!s0 || G.phase !== "down") return; const inBody = r < 0.35, R = inBody ? r / S : r, R0 = inBody ? r0 / S : r0, ax = axis(s0, R), a = ang(mul(G.p, 1 / r), ax);
  for (const l of s0.lk) if (!l.open && a < 0.45 && R0 >= l.r && R < l.r) { const ok = l.k === "S" ? G.sq > 0.6 : G.sq < 0.3; if (ok) { l.open = true; G.score += 40; ev(G, "unlock", l.k); } else { const k = l.r * 1.004 / R; G.p = mul(G.p, k); G.ext = add(G.ext, mul(G.p, 1 / len(G.p)), len(G.p) * 1.15); ev(G, "locked", l.k); } }
  if (s0.mir && !G.tx && R < 0.99 && inBody) { const g = s0.g; if (G.p[0] * g[0] < 0 || G.p[1] * g[1] < 0) { const n = mul(G.p, 1 / r); G.tx = { a: dirOf(G.yaw, G.pit), b: n, t: 0, d: 0.8 }; G.ext = mul(n, r * 0.55); G.o2 = max(1, G.o2 - 5); ev(G, "fake"); } }
}
export const itemPos = (G, it) => mul(it.p, S ** (it.c - G.k));
function items(G, rad, r) {
  for (const it of G.W.items) { if (it.got || abs(it.c - G.k) > 1) continue; const q = itemPos(G, it), d = add(q, G.p, -1), l = len(d); if (l < r * 0.17) { const k = min(1, 0.06 * (1.3 - l / (r * 0.17)) * 3); it.p = mul(add(q, d, -k), 1 / S ** (it.c - G.k)); }
    if (l < rad + r * 0.055) { it.got = true; if (it.kind) { G.relic = true; G.score += 200; ev(G, "relic", it.n); } else { G.got++; G.o2 = min(100, G.o2 + (G.W.endless ? 2.4 : 2)); G.score += 10; ev(G, "shard", G.got); } } }
}
function skimming(G, rad, dt, v, r) { // 벽에 가까이 스치기
  const g = G.dist ?? 1, near = g < rad * 0.8 + r * 0.034 && g > rad * 0.8 + 1e-6 && G.inv <= 0 && !G.tx && (G.phase === "down" || G.phase === "up"); G.prox = near;
  if (near) { G.skim += dt; G.comboT = 1.2; if (G.skim > 0.35) { G.skim = 0; G.combo++; G.best = max(G.best, G.combo); G.score += 5 * min(G.combo, 10); G.o2 = min(100, G.o2 + 0.5); ev(G, "skim", G.combo); } } else if ((G.comboT -= dt) < 0) { G.combo = 0; G.skim = 0; }
}
export const stars = (G) => (G.phase !== "done" ? 0 : 1 + (G.got >= Math.ceil(G.total * 0.6) ? 1 : 0) + (G.hits <= 3 && !G.cont ? 1 : 0));

/* ---------- 자동 조종(첫 화면 배경, 시험, 녹화) ---------- */
export function pilot(G) {
  const T = target(G), o = { x: 0, y: 0, sq: false, bo: false }; if (!T || G.tx) return o; const r = len(G.p), n = mul(G.p, 1 / r), up = G.phase === "up", f = dirOf(G.yaw, G.pit); let to;
  const prev = G.W.shells[up ? G.k + 1 : G.k], out = prev && !prev.heart && (up ? r < 0.31 && ang(n, axis(prev, r / S)) < 0.42 : r > 0.47 && ang(n, axis(prev, r)) < 0.42);
  if (out) { const R = up ? r / S : r; to = up ? mul(axis(prev, min(1.7, R * 1.3)), r * 1.3) : mul(axis(prev, R * 0.8), r * 0.8); }
  else if (T.heart) to = [0, 0, 0];
  else if (T.a > 0.24 && (up || T.R > 1.2)) { const k = min(0.6, T.a), d = slerp(n, T.ax, k / max(T.a, 0.01)); to = mul(d, up ? 0.40 : clamp(0.40 - (0.6 - T.a) * 0.1, 0.34, 0.42)); }
  else { const k = up ? 1.25 : 0.8, R = clamp(T.R * k, 0.4, 1.7); to = mul(axis(T.s, R), r * k); }
  const goal = norm(add(to, G.p, -1)); o.x = clamp(wrap(yawOf(goal) - G.yaw) * 3.2, -1, 1); o.y = clamp((pitOf(goal) - G.pit) * 3.2, -1, 1);
  const s = nearShell(G); if (s && s.near) { const R = (r >= 0.35 ? r : r / S); if (s.at0 < 0.105 || s.c === "br") o.sq = R < 1.1 && R > 0.62; for (const l of s.lk) if (!l.open && !up) { const z = R / l.r; if (z > 1 && z < 1.25) { o.sq = l.k === "S"; break; } } }
  if (up && !(s && s.near)) o.bo = G.o2 > 30 && (T.a > 0.9 || T.a < 0.1); if (up && s && s.near && T.a > 0.09) o.sq = true; return o;
}

/* ---------- 시점 ---------- */
export function camera(G, set, asp, dt) {
  const f = dirOf(G.yaw, G.pit), r = len(G.p), size = C * r * lerp(1, SQ, G.sq), at = G.W.at, rt = norm(cross(f, [0, 1, 0])), u = cross(rt, f), want = size * (6.2 + G.bo * 0.8), off = norm(add(mul(f, -1), u, 0.24)); let t = size * 0.4, d = 0;
  for (let i = 0; i < 24 && t < want; i++) { d = map(...add(G.p, off, t), G.k, at); if (d < size * 0.28) break; t += max(d * 0.8, size * 0.05); } const k = min(t, want) / want; G.camD += (k - G.camD) * (k < G.camD ? 1 : min(1, (dt || 0.016) * 2.5)); const D = max(want * G.camD, size * 1.1), cam = add(G.p, off, D);
  const look = add(add(G.p, f, size * 5), u, size * 0.5), F = norm(add(look, cam, -1)); let X = norm(cross(F, [0, 1, 0])), Y = cross(X, F); const ro = G.roll * 0.45 + (G.shake && set.bank !== false ? sin(G.T * 50) * 0.02 * G.shake : 0), c = cos(ro), s = sin(ro); const X2 = add(mul(X, c), Y, s); Y = add(mul(Y, c), X, -s); X = X2;
  const rs = G.roll * 1.5, cs = cos(rs), ss = sin(rs), sx = add(mul(rt, cs), u, ss), sy = add(mul(u, cs), rt, -ss); return { cam, f: F, x: X, y: Y, sub: G.p, sx, sy, sz: f, size, R: r, foc: 1 / Math.tan(((set.fov || 74) * PI) / 360) * lerp(1, 1.0, 0) };
}
/** 셰이더에 넘길 껍질 값 */
export function uniforms(G, o) {
  const W = G.W; for (let i = 0; i < 6; i++) { const s = W.shells[G.k - 2 + i], a = i * 4; if (!s) { o.uS[a + 3] = 2; continue; } o.uS[a] = s.t; o.uS[a + 1] = s.a; o.uS[a + 2] = s.b; o.uS[a + 3] = s.heart ? 1 : 0; o.uG[a] = s.g[0]; o.uG[a + 1] = s.g[1]; o.uG[a + 2] = s.g[2]; o.uG[a + 3] = s.at; o.uH[a] = s.tw; o.uH[a + 1] = s.aw; o.uH[a + 2] = s.mir ? 1 : 0; }
}
