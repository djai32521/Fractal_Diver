/* view.js — 판의 상태를 렌더러가 읽는 값으로 바꾼다. 색 섞기, 빛줄기, 빛 조각, 떠다니는 알갱이, 표지판 */
import { S, axis } from "./sdf.js";
import { C, SQ, uniforms, camera, itemPos, condOf, hex, add, mul, len, norm, cross, dot, lerp, clamp, rng } from "./game.js";
const PC = new Map(), pal = (p) => { const k = p.join(); if (!PC.has(k)) PC.set(k, p.map(hex)); return PC.get(k); }, mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** 네모에 붙이는 그림 여덟 칸: 빛 조각, 유실물, 자물쇠(작게), 자물쇠(크게), 불꽃, 물방울, 물음표, 화살표 */
export function atlas() {
  const s = 128, c = document.createElement("canvas"); c.width = s * 8; c.height = s; const x = c.getContext("2d"), cell = (i, f) => { x.save(); x.translate(i * s + s / 2, s / 2); f(); x.restore(); }, ring = (r, w, col) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.lineWidth = w; x.strokeStyle = col; x.stroke(); }, disc = (r, col) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = col; x.fill(); };
  cell(0, () => { const g = x.createRadialGradient(0, 0, 8, 0, 0, 60); g.addColorStop(0, "#fff6c0ee"); g.addColorStop(0.45, "#ffd54a77"); g.addColorStop(1, "#ffd54a00"); disc(60, g); const P = [[0, -38], [22, -8], [0, 38], [-22, -8]]; x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); x.lineWidth = 8; x.lineJoin = "round"; x.strokeStyle = "#7a3d10"; x.stroke(); x.fillStyle = "#ffcf33"; x.fill(); x.beginPath(); [[0, -38], [-22, -8], [0, -2]].forEach((p) => x.lineTo(...p)); x.fillStyle = "#fffbe2"; x.fill(); x.beginPath(); [[0, -38], [22, -8], [0, -2]].forEach((p) => x.lineTo(...p)); x.fillStyle = "#ffe789"; x.fill(); x.beginPath(); [[0, 38], [22, -8], [0, -2]].forEach((p) => x.lineTo(...p)); x.fillStyle = "#f59a1b"; x.fill(); });
  cell(1, () => { const g = x.createRadialGradient(0, 0, 8, 0, 0, 62); g.addColorStop(0, "#ffffffee"); g.addColorStop(1, "#ffffff00"); disc(62, g); disc(38, "#2b2440"); disc(33, "#ff6f91"); disc(24, "#fff"); x.fillStyle = "#2b2440"; x.font = "bold 40px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("?", 0, 3); });
  cell(2, () => { disc(60, "#14203a77"); ring(57, 5, "#fff"); disc(15, "#ffcf33"); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -20); x.lineTo(-10, -36); x.lineTo(-4, -36); x.lineTo(-4, -47); x.lineTo(4, -47); x.lineTo(4, -36); x.lineTo(10, -36); x.closePath(); x.fillStyle = "#fff"; x.fill(); } });
  cell(3, () => { disc(60, "#14203a77"); ring(57, 5, "#fff"); ring(33, 9, "#ffcf33"); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -53); x.lineTo(-11, -39); x.lineTo(11, -39); x.closePath(); x.fillStyle = "#fff"; x.fill(); } });
  cell(4, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, "#fff"); g.addColorStop(0.2, "#ffffffcc"); g.addColorStop(1, "#ffffff00"); disc(60, g); });
  cell(5, () => { disc(50, "#ffffff2e"); ring(50, 6, "#ffffffcc"); x.beginPath(); x.arc(-16, -18, 13, 0, 7); x.fillStyle = "#ffffffdd"; x.fill(); });
  cell(6, () => { disc(56, "#14203ab0"); ring(52, 5, "#fff"); x.fillStyle = "#fff"; x.font = "bold 74px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("?", 0, 5); }); return c;
}
const buf = { uS: new Float32Array(24), uG: new Float32Array(24), uH: new Float32Array(24), bA: new Float32Array(16), bB: new Float32Array(16) };
const NM = 130;
/** 물속 알갱이: 물에 매여 있어서 속도와 해류가 눈에 보인다 */
export function motes(G, dt) {
  const r = len(G.p), B = r * 0.95; if (!G.mo) { const R = rng(3); G.mrnd = R; G.mo = Array.from({ length: NM }, () => ({ p: add(G.p, [(R() - 0.5) * 2 * B, (R() - 0.5) * 2 * B, (R() - 0.5) * 2 * B]), s: 0.4 + R() * 0.9, k: R() })); G.mk = G.k; }
  if (G.mk !== G.k) { const m = S ** (G.mk - G.k); for (const q of G.mo) q.p = mul(q.p, m); G.mk = G.k; }
  const R = G.mrnd, fl = G.flow || [0, 0, 0]; for (const q of G.mo) { q.p = add(q.p, fl, dt); q.p[1] += dt * r * 0.012 * q.s; const d = add(q.p, G.p, -1); for (let i = 0; i < 3; i++) if (Math.abs(d[i]) > B) { q.p[i] = G.p[i] - Math.sign(d[i]) * B * (0.8 + 0.2 * R()); q.p[(i + 1) % 3] = G.p[(i + 1) % 3] + (R() - 0.5) * 2 * B; } }
  G.bub = (G.bub || []).filter((b) => (b.t += dt) < b.d); for (const b of G.bub) { if (b.k !== G.k) { b.p = mul(b.p, S ** (b.k - G.k)); b.v = mul(b.v, S ** (b.k - G.k)); b.s *= S ** (b.k - G.k); b.k = G.k; } b.p = add(b.p, b.v, dt); b.v = mul(b.v, Math.exp(-dt * 1.8)); }
}
export function burst(G, p, n, kind, sp = 1, col = [1, 1, 1]) { const r = len(G.p), R = Math.random; G.bub ||= []; for (let i = 0; i < n; i++) G.bub.push({ p: p.slice(), v: [(R() - 0.5) * r * 0.5 * sp, (R() - 0.3) * r * 0.5 * sp, (R() - 0.5) * r * 0.5 * sp], t: 0, d: 0.5 + R() * 0.6, s: r * (0.004 + R() * 0.008) * lerp(1, SQ, G.sq), k: G.k, i: kind, c: col }); }

export function frame(G, set, asp, dt, cam) {
  const W = G.W, v = cam || camera(G, set, asp, dt), r = v.R, up = G.phase === "up", out = { ...v, ...buf, time: G.T, ping: G.ping < 3.2 ? G.ping : 0, showSub: !cam || cam.showSub, hurt: G.hurt, flash: 0, fade: 0, tint: [1, 1, 1] };
  uniforms(G, buf);
  // 색: 층이 바뀌는 구간에서 부드럽게 섞는다. 깊을수록 조금 진해진다
  const P = pal(W.pal(G.k)); let f = P[0], f2 = P[1], A = P[2], B = P[3], Cc = P[4], L = P[5];
  if (W.endless) { const Q = pal(W.pal(G.k + 1)), k = clamp((0.3 - r) / 0.15, 0, 1) * 0.5, Q2 = pal(W.pal(G.k - 1)), k2 = clamp((r - 0.55) / 0.17, 0, 1) * 0.5, m = (i) => mix3(mix3(P[i], Q[i], k), Q2[i], k2); [f, f2, A, B, Cc, L] = [0, 1, 2, 3, 4, 5].map(m); }
  const cond = condOf(G); let dk = cond === "dark" && G.phase !== "heart" ? 0.93 : 0; G.dk = G.dk == null ? dk : G.dk + (dk - G.dk) * Math.min(1, (dt || 0.016) * 1.6); const D = G.dk; if (D > 0.01 && W.def !== undefined && G.W.dive !== 3) { f = mix3(f, [0.004, 0.012, 0.028], D); f2 = mix3(f2, [0.001, 0.002, 0.006], D); }
  const deep = W.endless ? 0 : clamp((G.k + 1) / Math.max(1, W.N) * 0.35, 0, 0.35); out.fog = mix3(f, f2, deep); out.fog2 = f2; out.A = A; out.B = B; out.C = Cc; out.L = L; out.dark = D; out.sun = norm([0.45, 0.8, 0.35]);
  buf.bA.fill(0); buf.bB.fill(0); const qs = [], t = G.T, foc = out.foc; let bi = 0;
  const beam = (a, b, k, fl) => { if (bi > 3) return; buf.bA.set([...a, k], bi * 4); buf.bB.set([...b, fl], bi * 4); bi++; };
  const nx = W.shells[up ? G.k : G.k + 1]; // 빛이 새어 나오는 틈
  if (nx && !nx.heart && G.phase !== "heart") { const k = (0.5 + 0.4 * nx.open) * (D > 0.5 ? 0.55 : 0.8); if (up) beam(mul(axis(nx, 0.62), 0.62), mul(axis(nx, 0.5), 0.36), k, -3); else if (nx.mir) for (const sx of [1, -1]) for (const sy of [1, -1]) { const g = [nx.g[0] * sx, nx.g[1] * sy, nx.g[2]], real = sx > 0 && sy > 0; beam(mul(g, 0.2), mul(g, 0.42), k, real ? 7 : -7); } else beam(mul(axis(nx, 1), 0.2), mul(axis(nx, 1.7), 0.42), k, 3); }
  if (nx && nx.lk && !up) for (const l of nx.lk) if (!l.open) { const R = l.r, p = mul(axis(nx, R), R * S), s = R * S * (R < 1 ? 0.2 : 0.24) * (1 + 0.04 * Math.sin(t * 4)); qs.push([...p, s, l.k === "S" ? 3 : 4, 0, 0, 0, 1, 1, 1, 0.92]); }
  const cs = W.shells[G.k]; if (cs && cs.lk && !up) for (const l of cs.lk) if (!l.open) { const p = mul(axis(cs, l.r), l.r); qs.push([...p, l.r * 0.2, l.k === "S" ? 3 : 4, 0, 0, 0, 1, 1, 1, 0.92]); }
  const co = cs && cs.mir && nx !== cs ? 0 : 0;
  for (const it of W.items) { if (it.got || Math.abs(it.c - G.k) > 1) continue; const p = itemPos(G, it), l = len(p), s = S ** (it.c - G.k) * (it.kind ? 0.034 : 0.026) * (1 + 0.1 * Math.sin(t * 3 + it.ph)); if (l > 4 * r + 1) continue; qs.push([...p, s, it.kind ? 2 : 1, it.kind ? 0 : 0.25 * Math.sin(t * 1.7 + it.ph), 0, 0, 1, 1, 1, 1]); }
  if (G.mo) for (const m of G.mo) { const d = len(add(m.p, out.cam, -1)) / r; qs.push([...m.p, r * 0.0032 * m.s, 0, 0, 0, 0, ...(D > 0.5 ? L : [1, 1, 1]), clamp(d * 3 - 0.2, 0, 1) * (D > 0.5 ? 0.35 : 0.75)]); }
  for (const b of G.bub || []) { const z = len(add(b.p, out.cam, -1)) / v.size; qs.push([...b.p, b.s * (1 + b.t) * 0.7, b.i, 0, 0, 0, ...b.c, (1 - b.t / b.d) * clamp(z * 0.45 - 0.9, 0, 1)]); }
  const back = add(G.p, mul(v.sz || [0, 0, 1], -(v.size || 0) * 1.5)); out.back = back;
  const cz = (q) => (q[0] - out.cam[0]) * out.f[0] + (q[1] - out.cam[1]) * out.f[1] + (q[2] - out.cam[2]) * out.f[2]; qs.forEach((q) => (q.z = cz(q))); for (const q of qs) if (q[4] > 0 && q[4] < 5) q[11] *= clamp((q.z / r - 0.1) * (q[4] > 2 ? 3 : 7), 0, 1); out.quads = qs.filter((q) => q.z > 0).sort((a, b) => b.z - a.z); return out;
}
/** 다음 틈이 화면 어디에 있는지(0~1). 화면 밖이면 가장자리 방향 */
export function project(v, p, w, h) { const d = add(p, v.cam, -1), z = dot(d, v.f), m = Math.min(h, w * 1.2) / 2; let x = dot(d, v.x), y = dot(d, v.y); const front = z > 0.001 * v.R, sx = w / 2 + ((x * v.foc) / Math.max(z, 1e-6)) * m, sy = h / 2 - ((y * v.foc) / Math.max(z, 1e-6)) * m; return { front, x: sx, y: sy, dx: x, dy: -y }; }
