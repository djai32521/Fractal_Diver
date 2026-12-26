/* sdf.js — 프랙탈 거리 함수(자바스크립트판). shader.js의 GLSL과 한 줄씩 짝을 이룬다. 충돌은 여기서 계산한다.
 *
 * 세계의 짜임: 프랙탈 껍질(shell) 안에 빈 공간(hollow)이 있고, 그 한가운데 1/5 크기의 다음 프랙탈이 떠 있다.
 * 좌표는 지금 있는 층을 기준으로 다시 잡으므로(반지름 0.144~0.72) 아무리 깊이 들어가도 값이 작아지지 않는다. */
export const S = 0.2, RM = 0.72, RIN = RM * S, INV = 0.58, GAP_R = 0.8;
const { abs, min, max, sin, cos, acos, atan2, sqrt, log, pow, hypot } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const TYPES = ["bulb", "menger", "box", "star", "pebble"];

function bulb(x, y, z, n, ph) {
  const cx = x, cy = y, cz = z; let dr = 1, r = 0;
  for (let i = 0; i < 5; i++) {
    r = sqrt(x * x + y * y + z * z); if (r > 2) break;
    const th = acos(clamp(y / max(r, 1e-6), -1, 1)) * n + ph, fi = atan2(x, z) * n, rp = pow(max(r, 1e-6), n - 1);
    dr = rp * n * dr + 1; const zr = rp * r; x = zr * sin(th) * sin(fi) + cx; y = zr * cos(th) + cy; z = zr * sin(th) * cos(fi) + cz;
  }
  return 0.5 * log(max(r, 1e-6)) * r / dr;
}
const mod2 = (x) => x - 2 * Math.floor(x / 2);
function menger(x, y, z, w) {
  const h = 0.735; x /= h; y /= h; z /= h;
  const qx = abs(x) - 1, qy = abs(y) - 1, qz = abs(z) - 1;
  let d = hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, max(qy, qz)), 0), s = 1;
  for (let i = 0; i < 3; i++) {
    const ax = mod2(x * s) - 1, ay = mod2(y * s) - 1, az = mod2(z * s) - 1; s *= 3;
    const rx = abs(1 - 3 * abs(ax)), ry = abs(1 - 3 * abs(ay)), rz = abs(1 - 3 * abs(az));
    d = max(d, (min(max(rx, ry), min(max(ry, rz), max(rz, rx))) - w) / s);
  }
  return d * h;
}
function box(x, y, z, sc, mr) {
  const K = (2 * (sc + 1)) / (sc - 1) / 0.76; x *= K; y *= K; z *= K; const cx = x, cy = y, cz = z; let dr = 1;
  for (let i = 0; i < 8; i++) {
    x = clamp(x, -1, 1) * 2 - x; y = clamp(y, -1, 1) * 2 - y; z = clamp(z, -1, 1) * 2 - z;
    const r2 = x * x + y * y + z * z, k = clamp(1 / max(r2, 1e-9), 1, 1 / mr); x = x * k * sc + cx; y = y * k * sc + cy; z = z * k * sc + cz; dr = dr * k * sc + 1;
  }
  return (hypot(x, y, z) - 2) / dr / K;
}
/** 접고 돌리고 키우기(KIFS). oz에 따라 각진 결정(0.5)이나 둥근 조약돌(1)이 된다 */
function kifs(x, y, z, a, K, oz, q) {
  x /= K; y /= K; z /= K; const c = cos(a), s = sin(a); let k = 1, t;
  for (let i = 0; i < 7; i++) {
    x = abs(x); y = abs(y); z = abs(z); if (x < y) { t = x; x = y; y = t; } if (x < z) { t = x; x = z; z = t; } if (y < z) { t = y; y = z; z = t; }
    t = c * x - s * y; y = s * x + c * y; x = t * 2 - 1; y = y * 2 - 1; z = z * 2 - oz; k *= 2;
  }
  return ((hypot(x, y, z) - q) / k) * K;
}
/** 한 껍질의 프랙탈 모양(반지름 약 1). sh = { t, a, b } */
export function fractal(x, y, z, sh) {
  const r = hypot(x, y, z); let d;
  switch (sh.t) { case 0: d = bulb(x, y, z, sh.a, sh.b); break; case 1: d = menger(x, y, z, sh.a); break; case 2: d = box(x, y, z, sh.a, sh.b); break; case 3: d = kifs(x, y, z, sh.a, 0.8, 0.5, 1.5); break; default: d = kifs(x, y, z, sh.a, 0.8, 1, 1.7); }
  return min(max(d, r - 1.25), r - RM);
}
/** 틈: 중심을 향해 좁아지는 원뿔. 양수면 틈 안쪽 벽까지의 거리. 좌표는 그 껍질 기준 */
export function gapDist(x, y, z, r, sh) {
  const g = sh.g, u = log(r / GAP_R), tw = sh.tw;
  if (tw) { const a = tw * u, c = cos(a), s = sin(a), t = c * x + s * z; z = c * z - s * x; x = t; }
  let fake = false; if (sh.mir) { fake = x * g[0] < 0 || y * g[1] < 0; x = abs(x) * (g[0] < 0 ? -1 : 1); y = abs(y) * (g[1] < 0 ? -1 : 1); }
  const cx = y * g[2] - z * g[1], cy = z * g[0] - x * g[2], cz = x * g[1] - y * g[0], ang = atan2(hypot(cx, cy, cz), x * g[0] + y * g[1] + z * g[2]);
  const w = smooth(0.04, 0.34, abs(u)), n = 0.5 + 0.5 * sin(x / r * 24 + u * 9) * sin(y / r * 24) * sin(z / r * 24), al = sh.at + (sh.aw - sh.at) * w + 0.035 * n * w;
  let d = r * sin(clamp(al - ang, -1.5, 1.5)) * 0.7 / sqrt(1 + tw * tw); if (fake) d = min(d, r - 0.93); return d;
}
/** 틈의 축 방향(껍질 기준 반지름 r에서) */
export function axis(sh, r) { const g = sh.g; if (!sh.tw) return g.slice(); const a = -sh.tw * log(r / GAP_R), c = cos(a), s = sin(a); return [c * g[0] + s * g[2], g[1], c * g[2] - s * g[0]]; }

/** 거리 함수. (x,y,z)는 k층 빈 공간 기준. at(i) = 껍질 i의 값, 없으면 null */
export function map(x, y, z, k, at) {
  let r = hypot(x, y, z), sc = 1;
  while (r > RM) { x *= S; y *= S; z *= S; r *= S; sc /= S; k--; }
  while (r < RIN && r > 1e-9) { x /= S; y /= S; z /= S; r /= S; sc *= S; k++; }
  const wall = r >= 0.35, sh = at(wall ? k : k + 1), other = wall ? r - 0.25 : 0.45 - r; let d;
  if (!sh) { d = wall ? 1 : 0.35; return (at(wall ? k + 1 : k) ? min(d, other) : d) * sc; }
  if (wall) {
    const q = INV / (r * r), rr = INV / r, e = min(fractal(x * q, y * q, z * q, sh), rr - 0.83); d = e > 0 ? (r * e) / (rr + e) : (e * r) / rr; d = max(d, gapDist(x, y, z, r, sh));
  } else { const X = x / S, Y = y / S, Z = z / S, R = r / S; d = fractal(X, Y, Z, sh); if (!sh.heart) d = max(d, gapDist(X, Y, Z, R, sh)); d *= S; }
  return min(d, max(other, 0.05)) * sc;
}
export function normal(x, y, z, k, at, e) { const n = [map(x + e, y, z, k, at) - map(x - e, y, z, k, at), map(x, y + e, z, k, at) - map(x, y - e, z, k, at), map(x, y, z + e, k, at) - map(x, y, z - e, k, at)], l = hypot(...n) || 1; return n.map((v) => v / l); }
