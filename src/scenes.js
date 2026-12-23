import * as THREE from "three";
import { word, arrange, WARP } from "./type.js";
// seven scenes: the name in big letters, and something of each project moving around it
export const H = 6, D = H / 2 / Math.tan(Math.PI / 12), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const TINT = [[[1, 0.42, 0.16], [0.25, 0.4, 1]], [[0.35, 0.95, 0.2], [1, 0.35, 0.62]], [[0.1, 0.55, 1], [1, 0.5, 0.35]], [[0.62, 0.25, 1], [1, 0.6, 0.12]], [[1, 0.72, 0.15], [0.1, 0.85, 0.8]], [[0.48, 0.32, 1], [0.2, 0.7, 1]], [[1, 0.42, 0.16], [0.25, 0.4, 1]]].map((p) => p.map((c) => new THREE.Vector3(...c)));
const WHITE = 0.965, SPEC = [{ rows: ["not", "sag"], door: 1, ink: 1 }, { rows: ["bugo", "blin"], door: 3, ink: 1 }, { rows: ["casta", "ways"], door: 6, ink: 1 }, { rows: ["little", "big"], door: 6, ink: 1 }, { rows: ["unlo", "cked"], door: 3, ink: 1 }, { rows: ["stea", "lth"], door: 2, ink: 1 }, { rows: ["say hi"], one: "say hi", door: -1, ink: 0 }];
export const DARK = SPEC.map((s) => s.ink === 1);
const v3 = (v) => `vec3(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)})`, V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const SCREEN = `
  varying vec2 u;
  varying float vz;
  uniform sampler2D map;
  uniform float focus,soft,gain,fade;
  uniform vec4 crop;
  vec3 look(vec2 v){
    float r=clamp((abs(vz-focus)-1.6)*soft,0.,1.);
    vec2 q=crop.xy+v*crop.zw;
    vec3 c=texture2D(map,q).rgb;
    if(r>.02){
      c=vec3(0.);
      for(int i=0;i<12;i++){
        float f=float(i);
        float a=f*2.39996;
        c+=textureLod(map,clamp(q+vec2(cos(a),sin(a)*1.7)*sqrt((f+.5)/12.)*r*.03,crop.xy+.002,crop.xy+crop.zw-.002),r*3.2).rgb;
      }
      c/=12.;
    }
    return c;
  }
`;
export function createScenes(ready) {
  const setup = (t) => {
    t.colorSpace = THREE.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    return t;
  }, videos = [];
  // the page starts right away and every picture shows up as soon as it is here
  const load = (name) => setup(new THREE.TextureLoader().load(`media/${name}.webp`, ready));
  const video = (name) => {
    const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto", src: `media/${name}.mp4` });
    videos.push(v);
    const t = setup(new THREE.VideoTexture(v));
    v.addEventListener("loadeddata", () => {
      t.needsUpdate = true;
    });
    return t;
  };
  const [Gob, C1, C2, C3, Lb, Lo, T1, T2, T3, Shop, St, B2, Lr] = ["bugoblin", "castaways-1", "castaways-2", "castaways-3", "littlebig-screen", "logo-littlebig", "toast-1", "toast-2", "toast-3", "shop", "stealth", "bugoblin-2", "littlebigrecomp"].map(load), B = video("bugoblin"), C = video("castaways"), U = video("unlocked");
  const inkMat = (k) => new THREE.ShaderMaterial({ side: 2, uniforms: { mode: { value: k }, time: { value: 0 }, amp: { value: 1 }, arrive: { value: 1 }, set: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, age: { value: 99 }, sweep: { value: -9 }, tint: { value: TINT[k][0] }, deep: { value: 1 }, ptr: { value: V2() }, on: { value: 0 }, ink: { value: SPEC[k].ink ? 1.06 : 0 }, cut: { value: 9 } }, vertexShader: `
    ${WARP} varying vec3 vp;
    varying float vid;
    void main(){
      vec3 p=warp(position);
      vp=p;
      vid=info.x;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `, fragmentShader: `
    uniform float ink,cut,age,sweep;
    uniform vec3 tint;
    varying vec3 vp;
    varying float vid;
    void main(){
      if(vp.x>cut||age<.12+vid*.055) discard;
      float fresh=exp(-(age-.12-vid*.055)*5.);
      float l=smoothstep(.05,0.,abs(vp.x+vp.y*.5-sweep)-.012);
      vec3 c=vec3(ink);
      if(ink>.5) c+=l*1.3*mix(vec3(1.),tint,.35)+fresh*(tint*1.2+.3);
      else c+=tint*(l*.55+fresh*.9);
      gl_FragColor=vec4(c,1.);
    }
  ` });
  const share = (m, frag, extra) => new THREE.ShaderMaterial({ side: 2, uniforms: { ...m.uniforms, ...extra }, vertexShader: m.vertexShader, fragmentShader: frag });
  const screen = (map, w, h, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, o.nx ?? 24, o.ny ?? 14), new THREE.ShaderMaterial({ side: 2, transparent: !!o.clear, uniforms: { map: { value: map }, focus: { value: D }, soft: { value: o.soft ?? 0.16 }, gain: { value: o.gain ?? 1 }, fade: { value: 0 }, crop: { value: new THREE.Vector4(0, 0, 1, 1) }, time: { value: 0 }, bend: { value: o.bend ?? 0 } }, vertexShader: o.vert ?? `
      varying vec2 u;
      varying float vz;
      uniform float bend;
      void main(){
        u=uv;
        vec3 p=position;
        p.z-=bend*(uv.x-.5)*(uv.x-.5);
        vec4 e=modelViewMatrix*vec4(p,1.);
        vz=-e.z;
        gl_Position=projectionMatrix*e;
      }
    `, fragmentShader: `
      ${SCREEN} ${o.frag ?? (o.both ? "void main(){ gl_FragColor=vec4(look(gl_FrontFacing?u:vec2(1.-u.x,u.y))*gain,1.); }" : "void main(){ gl_FragColor=vec4(look(u)*gain,1.); }")}
    ` }));
    m.frustumCulled = false;
    return m;
  };
  let W = 10, thin = null;
  const S = SPEC.map((s, k) => {
    const scene = new THREE.Scene(), g = new THREE.Group(), ink = inkMat(k), n = SPEC[k + 1];
    scene.background = new THREE.Color().setScalar(s.ink ? 0 : WHITE);
    scene.add(g);
    const letters = new THREE.Mesh(new THREE.BufferGeometry(), ink);
    letters.frustumCulled = false;
    g.add(letters);
    const o = { k, scene, g, ink, letters, items: [], word: null, widths: new Float32Array(12) };
    o.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { time: ink.uniforms.time, asp: { value: 1 }, a: { value: TINT[k][0] }, b: { value: TINT[k][1] } }, vertexShader: "varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,1.,1.); }", fragmentShader: `
      varying vec2 u;
      uniform float time,asp;
      uniform vec3 a,b;
      void main(){
        vec2 p=u*vec2(asp,1.);
        vec2 q=p-vec2(-asp*.85-.15+.2*sin(time*.23),-.5+.25*sin(time*.31)), r=p-vec2(asp*.8+.2+.2*sin(time*.19),.45+.25*cos(time*.27));
        float x=exp(-dot(q,q)*1.5), y=exp(-dot(r,r)*1.5);
        ${s.ink ? "gl_FragColor=vec4((a*x+b*y)*.2,1.);" : "gl_FragColor=vec4(vec3(.965),1.);"}
      }
    ` }));
    o.back.frustumCulled = false;
    o.back.renderOrder = -20;
    scene.add(o.back);
    o.lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...ink.uniforms, node: { value: 4e-3 } }, vertexShader: `
      ${WARP} attribute vec2 nudge;
      uniform float node;
      varying vec3 vp;
      varying float vid;
      void main(){
        vec3 p=warp(position);
        p.xy+=nudge*node;
        p.z=.004;
        vp=p;
        vid=info.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `, fragmentShader: `
      uniform float age,on,arrive;
      uniform vec2 ptr;
      uniform vec3 tint;
      varying vec3 vp;
      varying float vid;
      void main(){
        float d=length(vp.xy-ptr);
        float k=max(1.-smoothstep(1.1,2.3,age-vid*.07),on*(1.-smoothstep(.10,.17,d)));
        if(k*arrive<.02) discard;
        gl_FragColor=vec4(tint*${s.ink ? "1.5+.15" : ".8"},k);
      }
    ` }));
    o.lines.frustumCulled = false;
    g.add(o.lines);
    if (k === 3) {
      o.sew = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...ink.uniforms, node: { value: 0 } }, vertexShader: o.lines.material.vertexShader, fragmentShader: `
        uniform float age;
        varying float vid;
        void main(){
          gl_FragColor=vec4(.42,.16,.62,smoothstep(.5,1.1,age-vid*.07));
        }
      ` }));
      o.sew.frustumCulled = false;
      g.add(o.sew);
    }
    {
      const n2 = 420, p = [], e = [];
      for (let i = 0; i < n2; i++) {
        const v = [(hash(i) - 0.5) * 26, (hash(i + 0.3) - 0.5) * 15, hash(i + 0.7) * 30];
        p.push(...v, ...v);
        e.push(0, hash(i + 0.9), 1, hash(i + 0.9));
      }
      const q = new THREE.BufferGeometry();
      q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      q.setAttribute("end", new THREE.Float32BufferAttribute(e, 2));
      o.dust = new THREE.LineSegments(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: ink.uniforms.time, pull: { value: 0 }, a: { value: TINT[k][0] }, b: { value: TINT[k][1] } }, vertexShader: `
        attribute vec2 end;
        uniform float time,pull;
        varying float w,s;
        void main(){
          vec3 p=position;
          float z=mod(p.z+time*(.35+end.y*.5),30.)-19.;
          w=smoothstep(-19.,-10.,z)*(1.-smoothstep(8.,10.5,z));
          s=end.y;
          p.z=z-end.x*(.035+pull*4.5);
          p.x+=.3*sin(time*.4+end.y*40.);
          p.xy+=end.x*.012;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }
      `, fragmentShader: `
        uniform vec3 a,b;
        varying float w,s;
        void main(){
          vec3 c=s<.5?vec3(${s.ink ? "1." : "0."}):s<.75?a:b;
          gl_FragColor=vec4(c*${s.ink ? "1.5" : ".8"},w*(.3+s*.6));
        }
      ` }));
      o.dust.frustumCulled = false;
      scene.add(o.dust);
    }
    if (n) {
      const next = n.ink ? 0 : WHITE;
      o.tunnel = new THREE.Mesh(new THREE.BufferGeometry(), share(ink, `
        uniform float time;
        varying vec3 vp;
        void main(){
          float z=-vp.z/${"DEEP"};
          float a=smoothstep(.30,.36,fract(z*7.+time*.35))*(1.-smoothstep(.64,.70,fract(z*7.+time*.35)));
          vec3 lamp=mix(${v3(TINT[k][0])},${v3(TINT[k + 1][1])},z);
          gl_FragColor=vec4(${s.ink ? "a*(lamp*1.6+.55)*(.5+z)" : "mix(vec3(.965),lamp*.35,a)"},1.);
        }
      `.replace("DEEP", "0.09")));
      o.door = new THREE.Mesh(new THREE.BufferGeometry(), share(ink, `
        uniform sampler2D view;
        uniform vec2 res;
        uniform float open,flat0;
        void main(){
          gl_FragColor=vec4(open>.5?texture2D(view,gl_FragCoord.xy/res).rgb:vec3(flat0),1.);
        }
      `, { view: { value: null }, res: { value: V2() }, open: { value: 0 }, flat0: { value: next } }));
      for (const m of [o.tunnel, o.door]) {
        m.frustumCulled = false;
        g.add(m);
      }
    }
    return o;
  });
  const add = (k, m, f) => {
    S[k].scene.add(m);
    S[k].items.push({ m, f });
    return m;
  }, up = (m, c, t) => {
    m.material.uniforms.focus.value = c.f;
    m.material.uniforms.time.value = t;
  };
  // 0: the work drifts past the name, out of focus when it is close
  [[B, 0], [C, 1], [Lb, 2], [U, 3], [St, 4], [C3, 5], [Gob, 6]].forEach(([t, i]) => {
    const m = screen(t, 3.2, 1.8, { soft: 0.2, bend: 0.5 });
    add(0, m, (t2, c) => {
      const z = ((i / 7 + t2 * 0.028) % 1 + 1) % 1, a = i * 2.4 + 0.5, at = [[0.4, -0.36], [-0.36, 0.42], [0.42, 0.34], [0.12, -0.42], [-0.08, 0.44], [0.44, -0.05], [0.24, 0.43]][i];
      m.position.set(at[0] * W * (1 + 0.12 * z), at[1] * H * (thin && at[1] < 0 ? 0.55 : 1), mix(-20, 8.5, z));
      m.position.x *= 1 + c.dive * 1.5;
      m.rotation.set(Math.sin(a + t2 * 0.3) * 0.25, -Math.cos(a) * 0.5 + 0.1 * Math.sin(t2 * 0.4 + i), Math.sin(t2 * 0.2 + i) * 0.12);
      m.scale.setScalar((thin ? 0.6 : 1) * ease(z * 8) * ease(c.a * 2 - 0.4));
      m.visible = m.scale.x > 0.01 && m.position.z < c.z - 0.6;
    });
  });
  // 1: a page laid out like a floor. Every hit throws pieces of it into the air
  {
    const cols = 12, rows = 8, pos = [], uv = [], cen = [], idx = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const n = pos.length / 3, w = 1 / cols, h = 1 / rows;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        pos.push((i + a) * w - 0.5, (j + b) * h - 0.5, 0);
        uv.push((i + a) * w, (j + b) * h);
        cen.push((i + 0.5) * w - 0.5, (j + 0.5) * h - 0.5, hash(i * 7.3 + j * 31.7));
      }
      idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    const m = screen(B, 1, 1, { soft: 0.07, vert: `
      attribute vec3 cen;
      uniform float time,fade;
      uniform vec3 poke;
      varying vec2 u;
      varying float vz;
      float h(float n){
        return fract(sin(n*91.7)*4375.5);
      }
      void main(){
        u=uv;
        vec3 p=position;
        float lift=0.,sp=0.;
        for(int i=0;i<3;i++){
          float b=time/1.7+float(i)*.333, n=floor(b)*3.+float(i), x=fract(b)*1.7;
          vec2 at=vec2(h(n)-.5,h(n+.5)-.5)*.9;
          float d=length((cen.xy-at)*vec2(1.6,1.));
          float k=smoothstep(.34,.0,d);
          float y=max(0.,x-d*.5);
          lift+=k*max(0.,(.6+cen.z)*y*3.2-y*y*3.1);
          sp+=k*step(.001,lift)*y;
        }
        {
          float d=length((cen.xy-poke.xy)*vec2(1.6,1.)), x=time-poke.z, k=smoothstep(.40,.0,d), y=max(0.,x-d*.4);
          lift+=k*max(0.,(.9+cen.z)*y*3.8-y*y*3.1);
          sp+=k*y;
        }
        vec3 q=p-vec3(cen.xy,0.);
        float a=min(lift,1.)*(cen.z-.5)*4.;
        q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
        q.yz=mat2(cos(a*.7),-sin(a*.7),sin(a*.7),cos(a*.7))*q.yz;
        p=vec3(cen.xy,0.)+q;
        p.z+=lift*.22+fade*(cen.z*1.4+.2);
        p.xy+=cen.xy*fade*1.2;
        vec4 e=modelViewMatrix*vec4(p,1.);
        vz=-e.z;
        gl_Position=projectionMatrix*e;
      }
    ` });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("cen", new THREE.Float32BufferAttribute(cen, 3));
    g.setIndex(idx);
    m.geometry = g;
    m.material.fragmentShader = m.material.fragmentShader.replace("void main(){ gl_FragColor=vec4(look(u)*gain,1.); }", "void main(){ gl_FragColor=vec4(gl_FrontFacing?look(u)*.95:vec3(.34,.82,.2),1.); }");
    m.material.uniforms.poke = { value: new THREE.Vector3(0, 0, -99) };
    S[1].page = m;
    add(1, m, (t, c) => {
      up(m, c, t);
      const w = thin ? W * 1.7 : W * 0.92;
      m.scale.set(w, w * 0.5625, w * 0.5625);
      m.position.set(thin ? 0.2 : W * 0.03, thin ? -0.15 : -1.75 - (1 - c.a) * 3, thin ? -0.4 : -0.2);
      m.rotation.set(thin ? -0.75 : -0.98, 0, thin ? 0.22 : 0.16 + 0.03 * Math.sin(t * 0.4));
      m.material.uniforms.fade.value = c.dive + (1 - c.a) * 0.7;
    });
  }
  // 2: the game itself, moving like the sea
  {
    const m = screen(C, 1, 1, { nx: 90, ny: 50, soft: 0.05, vert: `
      uniform float time;
      varying vec2 u;
      varying float vz;
      varying float vh;
      void main(){
        u=uv;
        vec3 p=position;
        float k=smoothstep(.75,.0,uv.y);
        float w=sin(uv.x*8.-time*1.1+uv.y*3.)*.5+sin(uv.x*17.+time*.9-uv.y*9.)*.22;
        vh=w*k;
        p.z+=vh*.09;
        p.y+=vh*.022;
        vec4 e=modelViewMatrix*vec4(p,1.);
        vz=-e.z;
        gl_Position=projectionMatrix*e;
      }
    `, frag: `
      varying float vh;
      void main(){
        vec3 c=pow(look(vec2(u.x,.14+u.y*.72)),vec3(.80))*1.25;
        c*=1.+vh*.55;
        float d=smoothstep(.0,.16,u.x)*smoothstep(1.,.84,u.x)*smoothstep(0.,.30,u.y)*smoothstep(1.,.86,u.y);
        gl_FragColor=vec4(c*d,1.);
      }
    ` });
    add(2, m, (t, c) => {
      up(m, c, t);
      const w = Math.max(W * 1.45, H * 2.1);
      m.scale.set(w, w * 0.45, w * 0.45);
      m.position.set(thin ? -w * 0.05 : 0, thin ? -0.3 : 0.55, -2.4 - (1 - c.a) * 3);
      m.rotation.set(-0.16, 0.06 * Math.sin(t * 0.25), 0.025 * Math.sin(t * 0.5));
    });
  }
  // the green diamond of the game hops from letter to letter, and goes to the one under the pointer
  {
    const geo = new THREE.CylinderGeometry(0, 0.2, 0.42, 6, 1, true).toNonIndexed(), low = geo.clone().rotateX(Math.PI);
    geo.translate(0, 0.21, 0);
    low.translate(0, -0.21, 0);
    const m = new THREE.Group(), mat = new THREE.ShaderMaterial({ side: 2, vertexShader: `
      varying vec3 n,w;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        w=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `, fragmentShader: `
      varying vec3 w;
      void main(){
        vec3 n=normalize(cross(dFdx(w),dFdy(w)));
        if(n.z<0.) n=-n;
        float l=max(0.,dot(n,normalize(vec3(-.5,.6,.7))));
        gl_FragColor=vec4(mix(vec3(.02,.34,.06),vec3(.45,1.5,.35),l*l)+pow(l,14.)*1.4,1.);
      }
    ` });
    for (const g of [geo, low]) {
      g.computeVertexNormals();
      m.add(new THREE.Mesh(g, mat));
    }
    let x = null, y = 0;
    add(2, m, (t, c) => {
      const o = S[2], set = o.ink.uniforms.set.value, n = o.word.L.length, lx = (c.ptr.x * W * 0.5 - o.at.x) / o.at.w;
      let i = Math.floor(t / 1.7) % n;
      if (c.ptr.on > 0.5) {
        let best = 9;
        for (let j = 0; j < n; j++) {
          const d = Math.abs(set[j].z - lx) + (thin && o.word.L[j].row ? 9 : 0);
          if (d < best) {
            best = d;
            i = j;
          }
        }
      }
      o.pick = i;
      const g = o.word.L[i], top = Math.max(...g.raw.flat().map((p) => p[3])), ax = o.at.x + set[i].z * o.at.w, ay = o.at.y + top * o.at.w + 0.62 * (thin ? 0.7 : 1);
      if (x === null || Math.abs(t - o.was) > 1) {
        x = ax;
        y = ay;
      }
      const k = 1 - Math.exp(-(t - (o.was ?? t)) * 7);
      o.was = t;
      x += (ax - x) * k;
      y += (ay - y) * k;
      m.position.set(x, y + 0.07 * Math.sin(t * 2.4) + Math.min(0.5, Math.abs(ax - x) * 0.5) + (1 - c.a) * 3, 0.5);
      m.rotation.y = t * 1.6;
      m.scale.setScalar((thin ? 0.7 : 1) * (1 - c.dive));
    });
  }
  // 3: a pop-up book, its pages turning
  [Lb, Lo, Lr, Lb, Lo].forEach((t, i) => {
    const w = 4.4, h = i % 5 === 1 || i === 4 ? 4.4 * 0.529 : 2.2, m = screen(t, w, h, { soft: 0.1, bend: 0.5, both: true });
    m.geometry.translate(w / 2, 0, 0);
    add(3, m, (t2, c) => {
      up(m, c, t2);
      const s = thin ? 0.6 : 0.84, turn = ((i / 5 + t2 * 0.045 + c.q * 0.5 + c.ptr.x * c.ptr.on * 0.09) % 1 + 1) % 1, a = turn * Math.PI * 2;
      m.position.set(thin ? 0 : 0, thin ? -0.15 : -0.5, -1.7 - (1 - c.a) * 2);
      m.rotation.set(0.12, a, 0.05);
      m.scale.setScalar(s * (1 + c.dive * 1.5));
    });
  });
  // 4: the popups themselves, one every couple of seconds, pushing the rest away
  {
    const wall = screen(U, 1, 1, { soft: 0.12, frag: `
      void main(){
        vec3 c=look(vec2(u.x,.2+u.y*.8));
        vec2 q=abs(u-.5)*2.;
        gl_FragColor=vec4(c*.62*(1.-smoothstep(.35,1.,length(q))),1.);
      }
    ` });
    add(4, wall, (t, c) => {
      up(wall, c, t);
      const w = Math.max(W * 1.5, H * 1.9);
      wall.scale.set(w, w * 0.5625, 1);
      wall.position.set(thin ? 0 : W * 0.12, 0.2, -5 - (1 - c.a) * 4);
      wall.rotation.set(0, 0.12 * Math.sin(t * 0.3), 0.03 * Math.sin(t * 0.23));
    });
  }
  {
    const list = [T1, T3, T2];
    for (let i = 0; i < 7; i++) {
      const m = screen(T1, 5.4, 5.4 * 0.248, { soft: 0.11, nx: 2, ny: 2, frag: `
        void main(){
          vec3 c=look(u)*1.55+.012;
          vec2 e=min(u,1.-u)*vec2(4.03,1.);
          float b=1.-smoothstep(.0,.022,min(e.x,e.y));
          gl_FragColor=vec4(c+b*vec3(1.1,.82,.3)*.75,1.);
        }
      ` });
      add(4, m, (t, c) => {
        up(m, c, t);
        const step = 1.5, q = t / step, n = Math.floor(q), f = q - n, age = ((n - i) % 7 + 7) % 7, k = age + (1 - Math.pow(1 - clamp(f / 0.45), 4)) - 1, born = n - age;
        m.material.uniforms.map.value = list[(born % 3 + 3) % 3];
        const top = thin ? 3.1 : 5.6, s = (thin ? 0.6 : 0.82) * (1 - ease((k - top + 0.9) / 0.9));
        m.position.set((thin ? 0.3 : W * 0.245) + k * (thin ? 0.2 : 0.24), (thin ? -0.95 : -1.3) + k * (thin ? 0.6 : 0.84), 1.7 - k * 1.5);
        if (k < 0) m.position.y -= -k * 2.6;
        m.rotation.set(-0.1, -0.42, 0.06);
        m.position.x += c.dive * 5 + (1 - c.a) * 6;
        m.scale.setScalar(s);
        m.visible = s > 0.01;
      });
    }
  }
  // 5: a script rolling away. Right of the line is what everyone else sees
  {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1536;
    const x = c.getContext("2d");
    const LINES = ["Good morning.", "Thanks for coming.", "Nobody in this call", "can see these words.", "Breathe. Slow down.", "Look at the camera.", "Now the numbers.", "Share your screen.", "They still see", "only the slides.", "Smile. Next one."], t = setup(new THREE.CanvasTexture(c));
    t.wrapT = THREE.RepeatWrapping;
    const write = () => {
      x.fillStyle = "#000";
      x.fillRect(0, 0, 1024, 1536);
      x.fillStyle = "#fff";
      x.font = "600 88px Archivo, sans-serif";
      LINES.forEach((l, i) => x.fillText(l, 40, 110 + i * 139.6));
      t.needsUpdate = true;
    };
    write();
    document.fonts.load("600 88px Archivo").then(write, () => {
    });
    const m = screen(t, 6.6, 9.9, { nx: 1, ny: 1, frag: `
      uniform float time,bend;
      varying float wx;
      void main(){
        if(wx>bend) discard;
        vec2 q=vec2(u.x,u.y-time*.03);
        float r=clamp((abs(vz-focus)-1.4)*.22,0.,1.);
        vec3 c=textureLod(map,q,r*3.).rgb;
        float d=smoothstep(0.,.25,u.y)*smoothstep(1.,.7,u.y);
        gl_FragColor=vec4(c*d*.95,1.);
        if(c.r*d<.02) discard;
      }
    `, vert: `
      varying vec2 u;
      varying float vz,wx;
      void main(){
        u=uv;
        vec4 w=modelMatrix*vec4(position,1.);
        wx=w.x;
        vec4 e=viewMatrix*w;
        vz=-e.z;
        gl_Position=projectionMatrix*e;
      }
    ` });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.025, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.52, 0.42, 1) }));
    add(5, m, (t2, c2) => {
      up(m, c2, t2);
      m.position.set(thin ? -0.15 : -W * 0.17, thin ? -0.45 : -1.55, -1.6);
      m.rotation.set(-0.95, 0, 0);
      m.scale.setScalar(thin ? 0.42 : 1.05);
    });
    add(5, line, (t2, c2) => {
      const auto = Math.sin(t2 * 0.7) * W * (thin ? 0.3 : 0.15) + W * (thin ? 0.1 : -0.02), x2 = mix(auto, c2.ptr.x * W * 0.5, c2.ptr.on), cut = mix(x2, W, ease(c2.dive * 3));
      line.scale.y = thin ? 0.6 : 1;
      line.position.set(cut, thin ? 2.55 : 0, 0.02);
      m.material.uniforms.bend.value = cut;
      S[5].ink.uniforms.cut.value = (cut - S[5].g.position.x) / S[5].g.scale.x;
    });
  }
  const place = (k) => {
    const h = S[k].word.h, pad = Math.max(0.16, W * 0.034), fit = (w2, tall) => Math.min(w2, tall / h);
    if (thin) {
      const w2 = fit(W - pad * 2, k === 0 ? H * 0.62 : k === 6 ? H * 0.5 : H * 0.29);
      return { w: w2, x: k === 0 || k === 3 || k === 6 ? 0 : -W / 2 + pad + w2 / 2, y: k === 0 ? 0.55 : k === 6 ? 0.8 : H / 2 - (k === 2 ? 0.85 : 0.35) - w2 * h / 2 };
    }
    const L = (w2) => -W / 2 + pad + w2 / 2, T = (w2) => H / 2 - pad * 1.1 - w2 * h / 2, Bt = (w2) => -H / 2 + pad * 1.1 + w2 * h / 2;
    let w;
    switch (k) {
      case 0:
        w = fit(W * 0.93, H * 0.62);
        return { w, x: 0, y: 0.55 };
      case 1:
        w = fit(W * 0.6, H * 0.42);
        return { w, x: L(w), y: T(w) };
      case 2:
        w = fit(W - pad * 2, H * 0.44);
        return { w, x: L(w), y: Bt(w) };
      case 3:
        w = fit(W * 0.72, H * 0.4);
        return { w, x: 0, y: 1.72 };
      case 4:
        w = fit(W * 0.5, H * 0.44);
        return { w, x: L(w), y: Bt(w) };
      case 5:
        w = fit(W * 0.6, H * 0.42);
        return { w, x: L(w), y: T(w) };
      default:
        w = fit(W * 0.78, H * 0.5);
        return { w, x: 0, y: 0.6 };
    }
  };
  const cams = [0, 1].map(() => new THREE.PerspectiveCamera(30, 1, 0.02, 80)), P = new THREE.Vector3();
  return {
    S,
    videos,
    cuts: [[Gob, C2, Lb], [Gob, B2, Shop], [C1, C3, C2], [Lb, Lo, Lr], [U, T2, U], [St, St, St], [Gob, C1, Lb]],
    get thin() {
      return thin;
    },
    size(vw, vh, rw, rh) {
      W = H * vw / vh;
      const t = vw / vh < 1;
      for (const c of cams) {
        c.aspect = vw / vh;
        c.updateProjectionMatrix();
      }
      if (t !== thin) {
        thin = t;
        S.forEach((o, k) => {
          const s = SPEC[k];
          o.word = word(t ? s.rows : [s.one ?? s.rows.join("")], s.door);
          o.letters.geometry = o.word.letters;
          o.lines.geometry = o.word.lines;
          if (o.sew) o.sew.geometry = o.word.sew;
          if (o.tunnel) {
            o.tunnel.geometry = o.word.tunnel;
            o.door.geometry = o.word.door;
          }
        });
      }
      S.forEach((o, k) => {
        const p = place(k);
        o.at = p;
        o.back.material.uniforms.asp.value = vw / vh;
        o.lines.material.uniforms.node.value = 3.2 / vh * H / p.w;
        o.g.position.set(p.x, p.y, 0);
        o.g.scale.setScalar(p.w);
        o.ink.uniforms.deep.value = 0.09;
        if (o.door) o.door.material.uniforms.res.value.set(rw, rh);
      });
    },
    // a click on the page of the first project breaks it right there
    poke(x, y, t) {
      const m = S[1].page, ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x, y), cams[0]);
      const inv = m.matrixWorld.clone().invert(), a = ray.ray.origin.clone().applyMatrix4(inv), b = ray.ray.origin.clone().add(ray.ray.direction).applyMatrix4(inv).sub(a), k = -a.z / b.z;
      m.material.uniforms.poke.value.set(a.x + b.x * k, a.y + b.y * k, t);
    },
    // a: how much the scene has arrived, f: how far the camera has gone into the hole
    pose(slot, k, t, a, f, ptr, q, age, v) {
      const o = S[k], cam = cams[slot], lx = (ptr.x * W * 0.5 - o.at.x) / o.at.w, ly = (ptr.y * H * 0.5 - o.at.y) / o.at.w, set = o.ink.uniforms.set.value, door = o.word.hole?.id ?? -1, open = ease(f * 2.2), n = o.word.L.length;
      for (let i = 0; i < n; i++) {
        const l = o.word.L[i], wave = Math.pow(0.5 + 0.5 * Math.sin(t * 1.15 - i * (6.283 / Math.max(5, n)) * 1 - k), 2.2), d = (set[i].z || 0) - lx, near2 = ptr.on * Math.exp(-d * d * 60) * (Math.abs(ly) < o.word.h ? 1 : 0);
        let w = mix(wave * 0.95, near2 * 1.25, ptr.on * (Math.abs(ly) < o.word.h ? 1 : 0));
        if (k === 2 && o.pick === i) w += 0.55;
        w = mix(w, i === door ? 1.5 : -0.05, open * 0.8);
        w = mix(i % 2 ? 1 : 0, w, ease(a));
        o.widths[i] = w;
      }
      const hole = arrange(o.word, o.widths, set), dive = ease(f / 0.55), base = D * (1 + (1 - ease(a)) * 0.9), hx = hole ? o.at.x + hole.x * o.at.w : 0, hy = hole ? o.at.y + hole.y * o.at.w : 0, end = hole ? -0.09 * o.at.w + hole.r * o.at.w * 0.5 : 0, k2 = f <= 0 ? 0 : Math.pow(clamp(f), 1.15), z = f <= 0 ? base : end + (base - end) * Math.pow(0.02, k2) * (1 - ease((f - 0.75) / 0.25)), near = f <= 0 ? 0 : 1 - Math.pow((z - end) / (base - end), 1.25), sway = 1 - near;
      cam.position.set(mix(ptr.x * 0.55 + 0.18 * Math.sin(t * 0.37), hx, near), mix(ptr.y * 0.35 + 0.1 * Math.sin(t * 0.29), hy, near), z);
      cam.rotation.set(0, 0, 0);
      cam.rotation.y = Math.atan2(cam.position.x, base) * sway * 0.9 * (1 - near);
      cam.rotation.x = -Math.atan2(cam.position.y, base) * sway * 0.9;
      cam.rotation.z = 0.35 * ease(f) * (k % 2 ? -1 : 1) + (1 - ease(a)) * 0.35 * (k % 2 ? 1 : -1) * (k ? 1 : 0);
      cam.updateMatrixWorld();
      const u = o.ink.uniforms;
      u.time.value = t;
      u.arrive.value = a;
      u.amp.value = 1 - ease(f * 4);
      u.on.value = ptr.on * (1 - ease(f * 5));
      u.ptr.value.set(lx, ly);
      u.age.value = age;
      u.sweep.value = -0.9 + (t * 0.32 + k * 0.3) % 1.6 * 1.9;
      o.dust.material.uniforms.pull.value = clamp(Math.abs(v) * 0.9) * (f > 0 ? Math.sin(Math.PI * clamp(f * 1.1)) : 1 - ease(a));
      const c = { a: ease(a), dive, z, f: base, q: q - k, ptr };
      for (const it of o.items) {
        it.f(t, c);
        if (it.m.material?.uniforms?.focus) it.m.material.uniforms.focus.value = base;
      }
      P.set(hx, hy, -0.05).project(cam);
      return { cam, x: P.x * 0.5 + 0.5, y: P.y * 0.5 + 0.5 };
    }
  };
}
