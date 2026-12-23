// everything that happens to the picture after it is drawn: light, blur, broken blocks, grain
import * as THREE from "three";
const VS = "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }", val = (value) => ({ value }), pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false }), PICTURE = `
  uniform sampler2D tex,glow,streak,pic;
  uniform vec2 c,rc,res;
  uniform vec3 ta,tb;
  uniform float neg,zoom,split,dots,slip,time,dpr,lit,flash,ring,ringOn,blocks,cut;
  varying vec2 u;
  float h(vec2 p){
    return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
  }
  void main(){
    float asp=res.x/res.y;
    vec2 fc=gl_FragCoord.xy/dpr, v=u, m=(u-.5)*vec2(asp,1.);
    v+=(u-.5)*(dot(m,m)-.25)*.028;
    vec2 dc=(v-rc)*vec2(asp,1.);
    float len=length(dc)+1e-4, wave=exp(-pow((len-ring)/.085,2.))*ringOn;
    v-=dc/len/vec2(asp,1.)*wave*.075;
    float tick=floor(time*18.), row=floor(v.y*26.+time*3.);
    v.x+=(h(vec2(row,tick))-.5)*slip*step(.6,h(vec2(row,tick+7.)));
    // the picture breaks into blocks of three sizes
    float kind=0.;
    vec2 cell=vec2(0.), in_=vec2(0.);
    if(blocks>.01){
      vec2 s=vec2(300.,84.);
      vec2 id=floor(fc/s);
      for(int i=0;i<2;i++) if(h(id+float(i)*3.1)>.5){
        s*=.5;
        id=floor(fc/s)+float(i+1)*57.;
      }
      vec2 z=floor(fc/vec2(300.,168.));
      float g=mix(h(id+floor(time*9.)*.13),h(z+floor(time*4.)*.71),.72);
      if(g<blocks*.5){
        kind=1.+floor(h(id*1.7+floor(time*9.))*5.6);
        if(kind>3.5&&kind<4.5) kind=1.;
        cell=id;
        in_=fc;
        if(kind<3.) v+=(vec2(h(id+2.),h(id+4.))-.5)*vec2(.26,.18);
      }
    }
    vec2 to=v-c;
    vec3 s=vec3(0.);
    float j=h(gl_FragCoord.xy+fract(time)*61.), edge=.0022*dot(m,m);
    for(int i=0;i<14;i++){
      float k=(float(i)+j)/14.;
      vec2 p=c+to*(1.-zoom*k), d=to*(split*(.4+k)+wave*.02)+(v-.5)*edge;
      s+=vec3(texture2D(tex,p+d).r,texture2D(tex,p).g,texture2D(tex,p-d).b);
    }
    s/=14.;
    s=mix(s,1.-clamp(s,0.,1.),neg);
    if(cut>.01){
      vec2 q=(u-.5)*vec2(min(1.,asp/1.7778),min(1.,1.7778/asp))+.5;
      vec3 p=texture2D(pic,q).rgb;
      s=mix(s,p*1.1,cut);
    }
    if(kind>2.5&&kind<3.5) s=mix(s*.2,ta*1.2,step(.5,fract((in_.x+in_.y)/7.)));
    else if(kind>3.5&&kind<4.5) s=mix(s*.25,vec3(1.),1.-smoothstep(.26,.34,length(fract(in_/8.)-.5)));
    else if(kind>4.5) s=1.-s;
    if(dots>.01){
      float z=7.;
      vec2 g=mat2(.921,-.389,.389,.921)*fc/z;
      float l=clamp(dot(s,vec3(.3,.55,.15)),0.,1.), w=length(fract(g)-.5), k=dots*smoothstep(.12,.6,length(to*vec2(asp,1.)));
      s=mix(s,mix(s*.15,vec3(max(s.r,max(s.g,s.b)))*.4+s*.6+.12,1.-smoothstep(sqrt(l)*.72-.08,sqrt(l)*.72+.08,w)),k);
    }
    vec3 gl=texture2D(glow,v).rgb, st=texture2D(streak,v).rgb;
    s+=(gl*.55+st*(.38+flash*.9))*lit;
    vec3 tint=mix(ta,tb,u.x);
    s+=wave*.5*mix(tint,vec3(1.),.3)*mix(-.7,1.,lit);
    float y=abs(u.y-c.y), x=abs(u.x-.5);
    s+=flash*flash*(exp(-y*110.)*2.4+exp(-y*10.)*.55*exp(-x*1.4))*mix(vec3(1.),tint,.5)*mix(.35,1.,lit);
    s=mix(s,1.-exp(-max(s,0.)*1.35),lit*step(.8,max(s.r,max(s.g,s.b)))*.35);
    s*=.982+.018*sin(fc.y*2.09);
    s*=1.-mix(.08,.36,lit)*pow(length((u-.5)*vec2(1.05,1.1)),2.4)*1.5;
    s+=(h(gl_FragCoord.xy*.7+fract(time)*37.)-.5)*mix(.03,.06,lit);
    gl_FragColor=vec4(s,1.);
  }
`;
export function createLook(r) {
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), full = new THREE.Scene(), G = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
  quad.frustumCulled = false;
  full.add(quad);
  const run = (m, to) => {
    quad.material = m;
    r.setRenderTarget(to);
    r.render(full, flat);
  };
  const bright = pass({ tex: val(null), px: val(new THREE.Vector2()) }, `
    uniform sampler2D tex;
    uniform vec2 px;
    varying vec2 u;
    void main(){
      vec3 c=vec3(0.);
      for(int x=0;x<2;x++) for(int y=0;y<2;y++) c+=min(texture2D(tex,u+(vec2(x,y)*2.-1.)*px).rgb,4.);
      c*=.25;
      float l=max(c.r,max(c.g,c.b));
      gl_FragColor=vec4(c*smoothstep(1.,1.7,l),1.);
    }
  `), blur = pass({ tex: val(null), d: val(new THREE.Vector2()) }, `
    uniform sampler2D tex;
    uniform vec2 d;
    varying vec2 u;
    void main(){
      vec3 c=texture2D(tex,u).rgb*.1964;
      c+=(texture2D(tex,u+d*1.41).rgb+texture2D(tex,u-d*1.41).rgb)*.2969;
      c+=(texture2D(tex,u+d*3.29).rgb+texture2D(tex,u-d*3.29).rgb)*.0945;
      c+=(texture2D(tex,u+d*5.18).rgb+texture2D(tex,u-d*5.18).rgb)*.0104;
      gl_FragColor=vec4(c,1.);
    }
  `);
  const U = { tex: val(null), glow: val(null), streak: val(null), pic: val(null), c: val(new THREE.Vector2(0.5, 0.5)), rc: val(new THREE.Vector2(0.5, 0.5)), res: val(new THREE.Vector2()), ta: val(new THREE.Vector3()), tb: val(new THREE.Vector3()), dpr: val(1) };
  for (const n of ["zoom", "split", "dots", "slip", "time", "lit", "flash", "ring", "ringOn", "blocks", "cut", "neg"]) U[n] = val(0);
  const picture = pass(U, PICTURE), smear = (from, a, b, steps) => {
    for (const [x, y] of steps) {
      const to = from === a ? b : a;
      blur.uniforms.tex.value = from.texture;
      blur.uniforms.d.value.set(x / to.width, y / to.height);
      run(blur, to);
      from = to;
    }
    return from;
  };
  return {
    U,
    size(w, h, dpr) {
      U.res.value.set(w, h);
      U.dpr.value = dpr;
      G[0].setSize(w >> 2, h >> 2);
      G[1].setSize(w >> 2, h >> 2);
      G[2].setSize(w >> 3, h >> 2);
      G[3].setSize(w >> 3, h >> 2);
      bright.uniforms.px.value.set(1 / w, 1 / h);
    },
    draw(source) {
      U.tex.value = source.texture;
      if (U.lit.value > 0.01) {
        bright.uniforms.tex.value = source.texture;
        run(bright, G[0]);
        const g = smear(G[0], G[0], G[1], [[1.4, 0], [0, 1.4], [3, 0], [0, 3]]);
        U.glow.value = g.texture;
        U.streak.value = smear(g, G[2], G[3], [[4, 0], [10, 0], [18, 0]]).texture;
      }
      run(picture, null);
    }
  };
}
