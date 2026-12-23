// words drawn from two masters, narrow and wide. Every letter has its own width at every moment
import * as THREE from "three";
import GLYPHS from "./glyphs.json";
const area = (c) => c.reduce((a, p, i) => {
  const q = c[(i + 1) % c.length];
  return a + p[2] * q[3] - q[2] * p[3];
}, 0) / 2, lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t).slice(0, 4), REST = 0.4;
function trace(c) {
  const n = c.length, s = c.findIndex((p) => p[4]), out = [];
  let at = c[s];
  for (let i = 1; i <= n; i++) {
    const p = c[(s + i) % n], a = at;
    if (p[4]) {
      const k = Math.max(1, Math.ceil(Math.max(Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(p[2] - a[2], p[3] - a[3])) / 34));
      for (let j = 1; j <= k; j++) out.push(lerp(a, p, j / k));
      at = p;
      continue;
    }
    const q = c[(s + i + 1) % n], e = q[4] ? q : lerp(p, q, 0.5);
    for (let j = 1; j <= 10; j++) out.push(lerp(lerp(a, p, j / 10), lerp(p, e, j / 10), j / 10));
    at = e;
    if (q[4]) i++;
  }
  return out;
}
export function word(rows, door) {
  const wide = rows.map((r) => [...r].reduce((a, ch) => a + GLYPHS[ch].a + (GLYPHS[ch].b - GLYPHS[ch].a) * REST, 0)), big = Math.max(...wide), L = [];
  let y = 0, low = 0;
  rows.forEach((r, k) => {
    const s = 1 / wide[k], row = [...r].map((ch) => {
      const g = GLYPHS[ch];
      return { ch, row: k, a: g.a * s, b: g.b * s, raw: g.c.map((c) => c.map((p) => [...p.slice(0, 4).map((v) => v * s), p[4]])) };
    }), ys = row.flatMap((l) => l.raw.flat().map((p) => p[3])), hi = Math.max(...ys);
    if (k) y = low - hi - 0.035;
    low = y + Math.min(...ys.filter((v, i) => v > -0.05 * s || true));
    if (k < rows.length - 1) low = y + Math.min(...ys) * 0.55;
    for (const l of row) {
      for (const c of l.raw) for (const p of c) {
        p[1] += y;
        p[3] += y;
      }
      L.push(l);
    }
  });
  const all = L.flatMap((l) => l.raw.flat()), y0 = Math.min(...all.map((p) => p[3])), y1 = Math.max(...all.map((p) => p[3])), h = y1 - y0;
  for (const p of all) {
    p[1] -= y0 + h / 2;
    p[3] -= y0 + h / 2;
  }
  const mesh = () => ({ p: [], a: [], i: [], x: [] }), build = (m, extra) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(m.p, 3));
    g.setAttribute("thin", new THREE.Float32BufferAttribute(m.a, 2));
    g.setAttribute("info", new THREE.Float32BufferAttribute(m.i, 2));
    if (extra) g.setAttribute("nudge", new THREE.Float32BufferAttribute(m.n, 2));
    if (m.x.length) g.setIndex(m.x);
    return g;
  }, put = (m, v, z, tag) => {
    m.p.push(v[2], v[3], z);
    m.a.push(v[0], v[1]);
    m.i.push(...tag);
  };
  const sew = { ...mesh(), n: [] }, fill = mesh(), lines = { ...mesh(), n: [] };
  let hole = null;
  const mid = (c) => c.map((v) => new THREE.Vector2((v[0] + v[2]) / 2, (v[1] + v[3]) / 2)), box = (c, o = 2) => [Math.min(...c.map((p) => p[o])), Math.max(...c.map((p) => p[o])), Math.min(...c.map((p) => p[o + 1])), Math.max(...c.map((p) => p[o + 1]))];
  L.forEach((l, id) => {
    if (!l.raw.length) return;
    const cs = l.raw.map(trace), base = Math.min(...cs.flat().map((p) => p[3])), tag = [id, base], A = cs.map(area), lead = A[A.map(Math.abs).indexOf(Math.max(...A.map(Math.abs)))], outer = cs.filter((_, i) => A[i] * lead > 0), inner = cs.filter((_, i) => A[i] * lead < 0);
    for (const o of outer) {
      const b = box(o), H = inner.filter((c) => {
        const q = box(c);
        return q[0] >= b[0] && q[1] <= b[1] && q[2] >= b[2] && q[3] <= b[3];
      }), T = THREE.ShapeUtils.triangulateShape(mid(o), H.map(mid)), n = fill.p.length / 3;
      for (const p of [o, ...H].flat()) put(fill, p, 0, tag);
      for (const t of T) fill.x.push(n + t[0], n + t[1], n + t[2]);
    }
    const seg = (a, b, na = [0, 0], nb = [0, 0]) => {
      put(lines, a, 4e-3, tag);
      put(lines, b, 4e-3, tag);
      lines.n.push(...na, ...nb);
    };
    // a seam that follows the edge from the inside
    cs.forEach((c) => {
      const way = lead > 0 ? 1 : -1;
      let run = 0;
      const inn = c.map((p, i) => {
        const a = c[(i + c.length - 2) % c.length], b = c[(i + 2) % c.length], out2 = [];
        for (const o of [0, 2]) {
          const x = b[o] - a[o], y2 = b[o + 1] - a[o + 1], m = Math.hypot(x, y2) || 1, k = o ? 62e-4 : 46e-4;
          out2.push(p[o] - y2 / m * k * way, p[o + 1] + x / m * k * way);
        }
        return out2;
      });
      inn.forEach((p, i) => {
        const q = inn[(i + 1) % inn.length], len = Math.hypot(q[2] - p[2], q[3] - p[3]);
        if (len < 0.03 && Math.floor(run / 85e-4) % 2 === 0) {
          put(sew, p, 3e-3, tag);
          put(sew, q, 3e-3, tag);
          sew.n.push(0, 0, 0, 0);
        }
        run += len;
      });
    });
    for (const c of cs) c.forEach((p, i) => seg(p, c[(i + 1) % c.length]));
    for (const c of l.raw) c.forEach((p, i) => {
      const q = c[(i + 1) % c.length], r = p[4] ? 1 : 0.7;
      if (!p[4] || !q[4]) seg(p, q);
      const k = p[4] ? [[-r, -r], [r, -r], [r, r], [-r, r]] : [[0, -r], [r, 0], [0, r], [-r, 0]];
      k.forEach((v, j) => seg(p, p, v, k[(j + 1) % 4]));
    });
    if (id === door) {
      const c = inner.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
      hole = { c, id, tag, A: box(c, 0), B: box(c, 2) };
    }
  });
  const out = { h, L, hole, rows: rows.length, letters: build(fill), lines: build(lines, true), sew: build(sew, true) };
  if (hole) {
    const c = hole.c, n = c.length, w = mesh(), d = mesh(), N = 14;
    for (let k = 0; k <= N; k++) for (const v of c) put(w, v, -k / N, hole.tag);
    for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + (i + 1) % n;
      w.x.push(a, b, a + n, a + n, b, b + n);
    }
    for (const v of c) put(d, v, -1, hole.tag);
    d.x = THREE.ShapeUtils.triangulateShape(mid(c), []).flat();
    out.tunnel = build(w);
    out.door = build(d);
  }
  return out;
}
// where every letter sits. widths: 0 narrow, 1 wide; the row always keeps the same length
export function arrange(W, widths, out) {
  for (let r = 0; r < W.rows; r++) {
    let total = 0, room = 0;
    W.L.forEach((l, i) => {
      if (l.row === r) {
        total += l.a + (l.b - l.a) * widths[i];
        room += l.b - l.a;
      }
    });
    const more = (1 - total) / room;
    let x = -0.5;
    W.L.forEach((l, i) => {
      if (l.row !== r) return;
      const m = widths[i] + more, w = l.a + (l.b - l.a) * m;
      out[i].set(x, m, x + w / 2, w);
      x += w;
    });
  }
  const h = W.hole;
  if (!h) return null;
  const o = out[h.id], b = h.A.map((v, i) => v + (h.B[i] - v) * o.y);
  return { x: o.x + (b[0] + b[1]) / 2, y: (b[2] + b[3]) / 2, r: Math.min(b[1] - b[0], b[3] - b[2]) / 2 };
}
export const WARP = `
  attribute vec2 thin,info;
  uniform vec4 set[12];
  uniform float mode,time,amp,arrive,deep;
  float h1(float n){
    return fract(sin(n*91.7)*4375.5);
  }
  vec3 warp(vec3 p){
    int k=int(info.x+.5);
    vec4 s=set[k];
    float id=info.x;
    p.xy=mix(thin,p.xy,s.y);
    p.x+=s.x;
    float e=clamp(arrive*1.9-id*.1,0.,1.), o=1.-pow(1.-e,4.);
    vec2 c=vec2(s.z,info.y);
    if(mode<.5||mode>5.5){
      p.y=c.y+(p.y-c.y)*mix(.0,1.,o);
    }
    else if(mode<1.5){
      float b=time/3.2+h1(id), x=fract(b)*3.2, q0=(h1(floor(b)+id)>.45?1.:0.)*amp;
      float a=q0*.3*exp(-2.6*x)*sin(x*15.)*(h1(id+3.)>.5?1.:-1.);
      vec2 q=p.xy-c;
      a+=(1.-o)*1.4*(h1(id)-.5);
      p.xy=c+vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));
      p.y+=(1.-o)*.6;
    }
    else if(mode<2.5){
      p.y+=amp*(.014*sin(p.x*9.-time*1.7)+.006*sin(p.x*21.+time*2.1))-(1.-o)*.3;
      p.x+=amp*.005*sin(p.y*26.+time*1.5);
    }
    else if(mode<3.5){
      float u=p.x*amp*.8;
      vec2 q=vec2(sin(u)*(1.25+p.y),cos(u)*(1.25+p.y)-1.25);
      p.xy=mix(p.xy,q,amp);
      p.xy=mix(c+vec2(0.,-.4),p.xy,o);
    }
    else if(mode<4.5){
      p.x+=(1.-o)*1.2;
    }
    else {
      p.y+=(1.-o)*.12*(mod(id,2.)*2.-1.);
    }
    p.z*=deep;
    return p;
  }
`;
