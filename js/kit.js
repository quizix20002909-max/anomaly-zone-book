/* Воксельный конструктор и картинка: блоки, небо, частицы, свечение, лучи.
   Все сцены собираются из коробок, как в самом моде. */
(() => {
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
const lin = h => new T.Color(h).convertSRGBToLinear();
let seed = 1;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const pick = a => a[Math.floor(rnd(a.length))];
const n2 = (x, z) => { // плавный шум для рельефа
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
};

/* Туман с прижатием к земле и пиксельный рисунок блоков, общие для всех материалов */
const U = { uFogY: { value: 0 }, uFogH: { value: .25 }, uFogK: { value: 0 }, uTime: { value: 0 } };
function patch(m, noise) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wq = vec4(transformed,1.); vec3 wn = normal;
        #ifdef USE_INSTANCING
          wq = instanceMatrix*wq; wn = mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
        #endif
        vW = (modelMatrix*wq).xyz; vWN = normalize(mat3(modelMatrix)*wn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; varying vec3 vWN; uniform float uFogY,uFogH,uFogK;
      float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${noise ? 'vec3 cell=floor((vW-vWN*.02)*8.); float nn=h13(cell); float n3=h13(floor(cell/4.)+7.); diffuseColor.rgb*=.78+.34*nn+.14*(n3-.5);' : ''}`)
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          float hf=exp(-max(vW.y-uFogY,0.)*uFogH);
          float ff=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*(1.+uFogK*hf));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(ff,0.,1.));
        #endif`);
  };
  return m;
}
const G = new T.BoxGeometry(1, 1, 1);
const solidM = patch(new T.MeshLambertMaterial({ color: 0xffffff }), true);
const glowM = () => patch(new T.MeshBasicMaterial({ color: 0xffffff }), false);

class Kit {
  constructor() { this.g = {}; }
  put(m, col, grp = 'solid') { (this.g[grp] = this.g[grp] || []).push([m, col]); return this; }
  /* коробка: центр по x,z, низ по y */
  box(x, y, z, w, h, d, col, grp, ry = 0, j = .06) {
    const m = new T.Matrix4().compose(V(x, y + h / 2, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(w, h, d));
    const c = lin(col); if (j && !(grp && grp[0] === '*')) c.multiplyScalar(1 + rnd(-j, j)); return this.put(m, c, grp);
  }
  rot(x, y, z, w, h, d, rx, ry, rz, col, grp) {
    return this.put(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(w, h, d)), lin(col), grp);
  }
  beam(a, b, t, col, grp) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
    return this.put(new T.Matrix4().compose(A.add(B).multiplyScalar(.5), q, V(t, d.length(), t)), lin(col), grp);
  }
  light(x, y, z, w, h, d, col, k = 3, grp = '*g') { const m = new T.Matrix4().compose(V(x, y + h / 2, z), new T.Quaternion(), V(w, h, d)); return this.put(m, lin(col).multiplyScalar(k), grp); }
  build() {
    const o = new T.Group(); o.userData.g = {};
    for (const k in this.g) {
      const L = this.g[k], glow = k[0] === '*', me = new T.InstancedMesh(G, glow ? glowM() : solidM, L.length);
      L.forEach(([m, c], i) => { me.setMatrixAt(i, m); me.setColorAt(i, c); });
      me.castShadow = !glow; me.receiveShadow = !glow; me.frustumCulled = false; o.add(me); o.userData.g[k] = me;
    }
    return o;
  }
  /* ───── детали ───── */
  ground(R, fn, cols, step = 1, cx = 0, cz = 0) {
    for (let x = -R; x <= R; x += step) for (let z = -R; z <= R; z += step) {
      const r = Math.hypot(x, z); if (r > R) continue;
      const h = Math.round(fn(x + cx, z + cz) * 2) / 2; this.box(x + cx, h - 3, z + cz, step, 3, step, typeof cols === 'function' ? cols(x + cx, z + cz, h) : pick(cols), 'solid', 0, .1);
    } return this;
  }
  pine(x, y, z, h = 8, c = ['#1d2b22', '#22332a', '#18241d']) {
    this.box(x, y, z, .6, h * .5, .6, '#3a2c22');
    for (let i = 0, n = Math.floor(h * .8); i < n; i++) { const r = (1 - i / n) * h * .3 * (i % 2 ? .7 : 1) + .5; this.box(x, y + h * .22 + i, z, r * 2, 1, r * 2, pick(c)); }
    return this;
  }
  birch(x, y, z, h = 7, c = ['#8a4a1c', '#a35a20', '#74401c']) {
    this.box(x, y, z, .5, h, .5, '#cfccc2'); for (let i = 0; i < 4; i++) this.box(x, y + rnd(h), z, .52, .25, .52, '#2a2a28');
    for (let i = 0; i < 9; i++) this.box(x + rnd(-1.8, 1.8), y + h * .55 + rnd(h * .5), z + rnd(-1.8, 1.8), rnd(1, 2.4), rnd(.8, 1.6), rnd(1, 2.4), pick(c)); return this;
  }
  dead(x, y, z, h = 7, c = '#241f1c') {
    this.box(x, y, z, .5, h, .5, c);
    for (let i = 0; i < 6; i++) { const a = rnd(6.28), hh = rnd(h * .4, h), l = rnd(1, 2.6); this.beam([x, y + hh, z], [x + Math.cos(a) * l, y + hh + rnd(.4, 1.4), z + Math.sin(a) * l], .18, c); } return this;
  }
  /* фигура: рост 1.8 блока. pose: stand, sit, count, give, sign, tired */
  man(x, y, z, ry = 0, o = {}) {
    const s = o.s || 1, body = o.body || '#2c302c', leg = o.leg || '#23262a', skin = o.skin || '#b98f74', head = o.head || (o.mask ? '#1b1d1c' : skin), g = o.grp;
    const sit = o.pose === 'sit' || o.pose === 'tired', c = Math.cos(ry), n = Math.sin(ry), dy = sit ? -.45 * s : 0;
    const P = (px, py, pz, w, h, d, col, gr = g, rx = 0) => this.put(new T.Matrix4().compose(V(x + (px * c + pz * n) * s, y + py * s + dy, z + (-px * n + pz * c) * s), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0, 'YXZ')), V(w * s, h * s, d * s)), gr && gr[0] === '*' ? lin(col).multiplyScalar(2.5) : lin(col), gr);
    if (sit) { P(-.14, .62, .28, .24, .24, .75, leg); P(.14, .62, .28, .24, .24, .75, leg); P(-.14, .3, .6, .22, .6, .22, leg); P(.14, .3, .6, .22, .6, .22, leg); }
    else { P(-.14, .38, 0, .25, .76, .26, leg); P(.14, .38, 0, .25, .76, .26, leg); }
    P(0, 1.1, 0, .54, .72, .32, body); P(0, o.pose === 'tired' ? 1.62 : 1.71, o.pose === 'tired' ? .12 : 0, .46, .46, .46, head);
    if (!o.mask && o.hair) P(0, 1.9, -.03, .5, .14, .5, o.hair);
    if (o.beard) P(0, 1.55, .2, .4, .24, .14, o.beard);
    if (o.mask) { P(0, 1.55, .3, .18, .2, .22, '#111312'); P(-.12, 1.74, .235, .13, .12, .03, o.eye || '#6f7a74', o.eye ? '*eye' : g); P(.12, 1.74, .235, .13, .12, .03, o.eye || '#6f7a74', o.eye ? '*eye' : g); }
    const p = o.pose;
    if (p === 'count') { P(-.2, 1.52, .3, .18, .5, .2, body, g, .5); P(.2, 1.52, .3, .18, .5, .2, body, g, .5); }
    else if (p === 'give') { P(-.3, 1.2, .3, .18, .2, .66, body); P(.3, 1.2, .3, .18, .2, .66, body); }
    else if (p === 'sign') { P(-.36, 1.08, 0, .18, .7, .22, body); P(.16, 1.42, .3, .17, .46, .18, body, g, .4); }
    else { P(-.37, 1.08, sit ? .12 : 0, .18, .7, .22, body, g, sit ? -.4 : 0); P(.37, 1.08, sit ? .12 : 0, .18, .7, .22, body, g, sit ? -.4 : 0); }
    if (o.gun) this.rot(x + (.1 * c + .28 * n) * s, y + 1.1 * s, z + (-.1 * n + .28 * c) * s, .08, .08, 1, .5, ry + 1, 0, '#0f1010');
    return this;
  }
  /* решётчатая мачта */
  lattice(x, y, z, w, h, col, t = .16, st = 3) {
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2, z + b * w / 2]);
    q.forEach(([a, b]) => this.box(a, y, b, t * 1.4, h, t * 1.4, col));
    for (let k = 0; k < h - st * .5; k += st) for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], up = Math.min(st, h - k); this.beam([A[0], y + k, A[1]], [B[0], y + k + up, B[1]], t * .7, col); this.beam([A[0], y + k, A[1]], [B[0], y + k, B[1]], t * .7, col); }
    return this;
  }
  /* труба: круглая, из блоков; r(t) радиус по высоте */
  round(x, y, z, h, r, col, dy = 1, seg, grp, th = .8) {
    for (let k = 0; k < h; k += dy) { const R = typeof r === 'function' ? r(k / h) : r, n = seg || Math.max(10, Math.round(R * 6.28 / 1.05)), w = 6.4 * R / n * 1.04, c = typeof col === 'function' ? col(k / h, k) : col;
      for (let i = 0; i < n; i++) { const a = i / n * 6.2832; this.box(x + Math.cos(a) * R, y + k, z + Math.sin(a) * R, th, dy * 1.01, w, c, grp, -a); } } return this;
  }
  /* коробка дома с окнами по фасаду z+ и бокам */
  house(x, y, z, w, d, h, o = {}) {
    const c = o.col || '#4b4a47', fh = o.fh || 3, lit = o.lit === undefined ? .2 : o.lit, wc = o.win || '#ffb45a', k = o.k || 2.2;
    this.box(x, y, z, w, h, d, c, 'solid', 0, .03);
    if (o.cap !== false) this.box(x, y + h, z, w + .6, .5, d + .6, o.roof || '#2a2826');
    for (let f = 0; f * fh + 2.2 < h; f++) for (let i = 0; i < Math.floor(w / 2.6); i++) {
      const px = x - w / 2 + 1.6 + i * 2.6 * (w - 1) / (Math.floor(w / 2.6) * 2.6), py = y + f * fh + .9, on = rnd() < lit;
      if (o.skip && o.skip(i, f)) continue;
      on ? this.light(px, py, z + d / 2 + .03, 1.2, 1.4, .1, wc, k * rnd(.5, 1.2), o.grp || '*win') : this.box(px, py, z + d / 2 + .03, 1.2, 1.4, .1, '#0d0f11');
      this.box(px, py - .16, z + d / 2 + .1, 1.5, .14, .25, o.sill || '#6a6964');
    }
    for (const s of [-1, 1]) for (let f = 0; f * fh + 2.2 < h; f++) for (let i = 0; i < Math.floor(d / 3); i++) { const pz = z - d / 2 + 1.6 + i * 3, on = rnd() < lit * .7; on ? this.light(x + s * (w / 2 + .03), y + f * fh + .9, pz, .1, 1.4, 1.2, wc, k * .8, o.grp || '*win') : this.box(x + s * (w / 2 + .03), y + f * fh + .9, pz, .1, 1.4, 1.2, '#0d0f11'); }
    return this;
  }
  fire(x, y, z, s = 1, grp = '*fire') { for (let i = 0; i < 15; i++) { const a = rnd(6.28), q = Math.sqrt(rnd()) * .42, h = rnd(.3, 1.35) * (1.15 - q * 1.7); this.light(x + Math.cos(a) * q * s, y, z + Math.sin(a) * q * s, rnd(.1, .26) * s, h * s, rnd(.1, .26) * s, q < .16 ? '#ffb84a' : pick(['#ff6a14', '#ff4208', '#ff8a24']), rnd(1.1, 2.6), grp); } return this; }
  grass(R, n, y, c, hmax = .8) { for (let i = 0; i < n; i++) { const a = rnd(6.28), r = Math.sqrt(rnd()) * R, X = Math.cos(a) * r, Z = Math.sin(a) * r; this.rot(X, (typeof y === 'function' ? y(X, Z) : y) + hmax * .4, Z, .08, rnd(.3, hmax), .08, rnd(-.25, .25), rnd(3), rnd(-.25, .25), pick(c)); } return this; }
}

/* ───── небо ───── */
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: lin('#000') }, hor: { value: lin('#111') }, gl: { value: lin('#333') }, dir: { value: V(0, .1, -1) }, pw: { value: 8 }, st: { value: 0 }, em: { value: 0 }, emc: { value: lin('#ff2200') }, t: U.uTime },
  vertexShader: 'varying vec3 d; void main(){d=normalize(position); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader: `varying vec3 d; uniform vec3 top,hor,gl,dir,emc; uniform float pw,st,em,t;
  float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fb(vec3 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125+n(p*8.7)*.06;}
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.6));
    float s=max(dot(v,normalize(dir)),0.); c+=gl*pow(s,pw);
    float cl=fb(vec3(v.xz/(y+.18)*1.3,t*.012)); c*=.82+.42*cl;
    if(st>0.){vec3 q=v*170.;float r=h(floor(q));vec3 f=fract(q)-.5;c+=st*step(.9965,r)*smoothstep(.32,.05,length(f))*(.6+.4*sin(t*1.7+r*900.))*smoothstep(.03,.3,y);}
    if(em>0.){float w=fb(vec3(v.xz/(y+.12)*1.1+vec2(t*.09,0.),t*.06)); float w2=fb(vec3(v.xz/(y+.12)*2.6-vec2(t*.2,t*.1),t*.1)); c=mix(c,emc*(.25+3.2*pow(w,2.)+1.6*pow(w2,3.)),em*smoothstep(-.05,.22,v.y));
      float vein=pow(max(0.,1.-abs(w-w2)*2.4),14.); c+=em*emc*vein*1.4*smoothstep(.02,.3,y);}
    gl_FragColor=vec4(c,1.);}` });
const sky = new T.Mesh(new T.SphereGeometry(1, 48, 32), skyM); sky.frustumCulled = false; sky.renderOrder = -1;

/* ───── частицы: снег, пепел, искры, пыль ───── */
const PN = 1600, pg = new T.BufferGeometry(), pa = new Float32Array(PN * 3), pr = new Float32Array(PN * 2);
for (let i = 0; i < PN * 3; i++) pa[i] = Math.random(); for (let i = 0; i < PN * 2; i++) pr[i] = Math.random();
pg.setAttribute('position', new T.BufferAttribute(pa, 3)); pg.setAttribute('r', new T.BufferAttribute(pr, 2));
const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false,
  uniforms: { t: U.uTime, c: { value: lin('#fff') }, vel: { value: V(0, -1, 0) }, box: { value: V(40, 24, 40) }, ce: { value: V(0, 0, 0) }, sz: { value: 1 }, al: { value: 1 }, sw: { value: .6 }, ph: { value: 600 }, frac: { value: 1 } },
  vertexShader: `attribute vec2 r; uniform vec3 vel,box,ce; uniform float t,sz,sw,ph,frac; varying float a; void main(){ vec3 p=position*box+vel*t*(.6+.8*r.x); p.x+=sin(t*(.4+r.y)+r.x*40.)*sw; p.z+=cos(t*(.3+r.x)+r.y*40.)*sw; p=mod(p,box)-box*.5+ce; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(sz*(.4+r.y)*ph/max(-m.z,.3),46.); a=step(r.x*.999,frac)*smoothstep(.4,2.2,-m.z)*smoothstep(46.,14.,-m.z)*(.55+.45*sin(t*2.*r.y+r.x*30.)); }`,
  fragmentShader: 'uniform vec3 c; uniform float al; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(c,al*a*smoothstep(.5,.12,d)); }' });
const parts = new T.Points(pg, pm); parts.frustumCulled = false; parts.renderOrder = 5;

/* ───── купол: тонкая светящаяся плёнка ───── */
const film = (r, col, k = 1) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  uniforms: { c: { value: lin(col) }, k: { value: k }, t: U.uTime },
  vertexShader: 'varying vec3 n,v,w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; n=normalize(mat3(modelMatrix)*normal); v=normalize(cameraPosition-q.xyz); gl_Position=projectionMatrix*viewMatrix*q; }',
  fragmentShader: `varying vec3 n,v,w; uniform vec3 c; uniform float k,t; void main(){ float f=pow(1.-abs(dot(normalize(n),v)),2.6); float b=.5+.5*sin(w.y*1.3+t*.7+sin(w.x*.35+t*.3)*2.); float hx=smoothstep(.96,1.,max(sin(w.y*2.1+w.x),sin(w.y*2.1-w.z)))*.12; gl_FragColor=vec4(c*k*(f*1.25+.03+.05*b+hx*f*3.),1.); }` });
  const s = new T.Mesh(new T.SphereGeometry(r, 64, 48), m); s.renderOrder = 4; return s; };

/* ───── картинка ───── */
const FS = 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}';
class Stage {
  constructor(cv) {
    this.cv = cv; const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', alpha: false });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.autoClear = false; r.toneMapping = T.NoToneMapping; r.outputEncoding = T.LinearEncoding;
    this.cam = new T.PerspectiveCamera(50, 1, .05, 900); this.cam2 = new T.PerspectiveCamera(46, 1.6, .05, 900);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.q); this.qc = new T.Camera();
    const sh = (f, un) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: FS, fragmentShader: 'varying vec2 u;' + f, uniforms: un });
    const t = () => ({ value: null });
    this.mDown = sh('uniform sampler2D a; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=min(texture2D(a,u+vec2(i,j)*px).rgb,vec3(14.)); c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(th,th+.6,l),1.); }', { a: t(), px: { value: new T.Vector2() }, th: { value: .75 } });
    this.mBlur = sh('uniform sampler2D a; uniform vec2 d; void main(){ vec3 c=texture2D(a,u).rgb*.227; c+=(texture2D(a,u+d*1.38).rgb+texture2D(a,u-d*1.38).rgb)*.316; c+=(texture2D(a,u+d*3.23).rgb+texture2D(a,u-d*3.23).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { a: t(), d: { value: new T.Vector2() } });
    this.mFin = sh(`uniform sampler2D a,b1,b2; uniform vec2 sun,res; uniform vec3 tint; uniform float bl,ray,sat,ex,fade,t,dim,soft,print,vig;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);} float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){ vec2 c0=u-.5; float ca=.0016*dot(c0,c0)*4.; vec3 c=vec3(texture2D(a,u+c0*ca).r,texture2D(a,u).g,texture2D(a,u-c0*ca).b);
        vec3 B1=texture2D(b1,u).rgb,B2=texture2D(b2,u).rgb;
        if(soft>0.){ vec3 s=vec3(0.); for(int i=0;i<12;i++){float an=float(i)*2.4,r=sqrt(float(i)+.5)*.0042*soft; s+=min(texture2D(a,u+vec2(cos(an),sin(an)*res.x/res.y)*r).rgb,vec3(6.));} c=mix(c,s/12.,min(soft,1.)); }
        c+=(B1*.55+B2*.9)*bl;
        if(ray>0.){ vec2 dl=(sun-u)/26.; vec2 q=u; float w=1.; vec3 s=vec3(0.); q+=dl*h(u*res+t); for(int i=0;i<26;i++){ s+=texture2D(b1,q).rgb*w; q+=dl; w*=.94; } c+=s/26.*ray; }
        c=aces(c*ex); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat)*tint; c=pow(c,vec3(1./2.2));
        if(print>.5){ l=dot(c,vec3(.3,.59,.11)); l=pow(clamp(l*1.18+.015,0.,1.),.82); vec2 g=u*res; vec2 r=mat2(.8,-.6,.6,.8)*g/3.1; float dt=(sin(r.x*3.1416)*sin(r.y*3.1416))*.5+.5; float k=smoothstep(-.22,.22,l*1.05-dt*.92+.03); k=mix(k,l,.42); gl_FragColor=vec4(mix(vec3(.075,.072,.07),vec3(.855,.843,.81),k)-h(g)*.035,1.); return; }
        float v=1.-vig*smoothstep(.25,.95,length(c0*vec2(1.1,1.))); c*=v*dim; c+=(h(u*res+fract(t)*91.)-.5)*.034; gl_FragColor=vec4(c*fade,1.); }`,
      { a: t(), b1: t(), b2: t(), sun: { value: new T.Vector2(.5, .5) }, res: { value: new T.Vector2() }, tint: { value: V(1, 1, 1) }, bl: { value: 1 }, ray: { value: 0 }, sat: { value: 1 }, ex: { value: 1 }, fade: { value: 1 }, t: U.uTime, dim: { value: 1 }, soft: { value: 0 }, print: { value: 0 }, vig: { value: .75 } });
    this.scale = 1; this.enter = 0; this.time = 0; this.mx = 0; this.my = 0; this.sx = 0; this.sy = 0; this.shake = 0; this.size();
  }
  rt(w, h, s = 0) { const r = new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: T.HalfFloatType, samples: s }); r.texture.generateMipmaps = false; return r; }
  size() {
    const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight, p = Math.min(devicePixelRatio || 1, 1.5) * this.scale;
    this.w = Math.round(w * p); this.h = Math.round(h * p); this.r.setPixelRatio(1); this.r.setSize(this.w, this.h, false);
    for (const k of ['A', 'B', 'C', 'D', 'E', 'P', 'Q', 'R']) this[k] && this[k].dispose();
    this.A = this.rt(this.w, this.h, 4); this.B = this.rt(this.w / 4, this.h / 4); this.C = this.rt(this.w / 4, this.h / 4); this.D = this.rt(this.w / 12, this.h / 12); this.E = this.rt(this.w / 12, this.h / 12);
    this.pw = Math.min(900, this.w); this.ph = Math.round(this.pw * .56); this.P = this.rt(this.pw, this.ph, 4); this.Q = this.rt(this.pw / 4, this.ph / 4); this.R = this.rt(this.pw / 4, this.ph / 4);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.cam2.aspect = this.pw / this.ph; this.cam2.updateProjectionMatrix();
  }
  use(name, step) {
    if (this.s) { this.s.scene.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== G && o !== sky && o !== parts) o.geometry.dispose(); }); }
    seed = 7 + name.length * 131 + name.charCodeAt(0) * 17; const b = window.SCENES[name] || window.SCENES.forest, s = this.s = { scene: new T.Scene(), name };
    const o = b(new Kit(), s) || {}; Object.assign(s, { cam: [0, 3, 12], from: null, look: [0, 2, 0], fov: 50, bloom: 1, rays: 0, sun: null, sat: 1, ex: 1, tint: [1, 1, 1], vig: .75, th: .75, tick: null, dyn: false }, o);
    const S = o.sky || {}; skyM.uniforms.top.value.copy(lin(S.top || '#050608')); skyM.uniforms.hor.value.copy(lin(S.hor || '#15181c')); skyM.uniforms.gl.value.copy(lin(S.glow || '#000')).multiplyScalar(S.gk || 1); skyM.uniforms.dir.value.set(...(S.dir || [0, .1, -1])); skyM.uniforms.pw.value = S.pw || 8; skyM.uniforms.st.value = S.stars || 0; skyM.uniforms.em.value = S.em || 0; skyM.uniforms.emc.value.copy(lin(S.emc || '#ff2a08'));
    s.scene.add(sky); const f = o.fog || ['#15181c', .02]; s.scene.fog = new T.FogExp2(0, f[1]); s.scene.fog.color.copy(lin(f[0])); U.uFogY.value = f[2] || 0; U.uFogH.value = f[3] || .25; U.uFogK.value = f[4] || 0;
    const am = o.amb || ['#39424d', '#14110f', .9]; const hl = new T.HemisphereLight(0, 0, am[2]); hl.color.copy(lin(am[0])); hl.groundColor.copy(lin(am[1])); s.scene.add(hl);
    if (o.key) { const [c, k, x, y, z, R = 34] = o.key, d = new T.DirectionalLight(0xffffff, k); d.color.copy(lin(c)); d.position.set(x, y, z); d.target.position.set(...s.look); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const q = d.shadow.camera; q.left = q.bottom = -R; q.right = q.top = R; q.near = 1; q.far = 240; d.shadow.bias = -.0006; d.shadow.normalBias = .06; s.scene.add(d, d.target); s.keyL = d; }
    s.pts = (o.pts || []).map(([x, y, z, c, k, r]) => { const p = new T.PointLight(0xffffff, k, r, 1.8); p.color.copy(lin(c)); p.position.set(x, y, z); p.userData.k = k; s.scene.add(p); return p; });
    const p = o.part; if (p) { s.scene.add(parts); const q = pm.uniforms; q.c.value.copy(lin(p.c || '#fff')).multiplyScalar(p.k || 1); q.vel.value.set(...(p.v || [0, -1, 0])); q.box.value.set(...(p.box || [44, 26, 44])); q.sz.value = p.s || .06; q.al.value = p.a === undefined ? .8 : p.a; q.sw.value = p.sw === undefined ? .6 : p.sw; q.frac.value = p.n === undefined ? 1 : p.n; pm.blending = p.add ? T.AdditiveBlending : T.NormalBlending; pm.needsUpdate = true; }
    this.r.shadowMap.needsUpdate = true; this.enter = 0; this.shake = 0; s.t0 = this.time;
  }
  place(cam, dt, plate) {
    const s = this.s, e = 1 - Math.pow(1 - Math.min(1, this.enter), 3), a = s.from || [s.cam[0], s.cam[1] + .6, s.cam[2] + 3], t = this.time, L = s.look;
    let x = a[0] + (s.cam[0] - a[0]) * e, y = a[1] + (s.cam[1] - a[1]) * e, z = a[2] + (s.cam[2] - a[2]) * e; const D = Math.hypot(x - L[0], y - L[1], z - L[2]);
    x += Math.sin(t * .13) * D * .018 + (plate ? 0 : this.sx * D * .035); y += Math.cos(t * .17) * D * .01 - (plate ? 0 : this.sy * D * .02);
    const k = this.shake; if (k) { x += (Math.random() - .5) * k; y += (Math.random() - .5) * k; }
    cam.position.set(x, y, z); let f = s.fov; if (!plate && cam.aspect < 1) f = Math.min(88, 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.75, 1.05 / cam.aspect)) * 57.2958); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
    cam.lookAt(L[0], L[1], L[2]); cam.updateMatrixWorld(); pm.uniforms.ph.value = (plate ? this.ph : this.h) / (2 * Math.tan(f * Math.PI / 360)); pm.uniforms.ce.value.set(x, y, z).add(cam.getWorldDirection(V(0, 0, 0)).multiplyScalar(9));
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  post(cam, A, B, C, D, E, w, h, out, print) {
    const s = this.s, r = this.r, F = this.mFin.uniforms, d = this.mBlur.uniforms;
    r.setRenderTarget(A); r.clear(); r.render(s.scene, cam);
    this.mDown.uniforms.a.value = A.texture; this.mDown.uniforms.px.value.set(1 / w, 1 / h); this.mDown.uniforms.th.value = s.th; this.pass(this.mDown, B);
    for (const k of [1, 2]) { d.a.value = B.texture; d.d.value.set(k * 4 / w, 0); this.pass(this.mBlur, C); d.a.value = C.texture; d.d.value.set(0, k * 4 / h); this.pass(this.mBlur, B); }
    if (D) { d.a.value = B.texture; d.d.value.set(12 / w, 0); this.pass(this.mBlur, D); for (const k of [1, 2]) { d.a.value = D.texture; d.d.value.set(0, k * 12 / h); this.pass(this.mBlur, E); d.a.value = E.texture; d.d.value.set(k * 12 / w, 0); this.pass(this.mBlur, D); } }
    F.a.value = A.texture; F.b1.value = B.texture; F.b2.value = (D || B).texture; F.res.value.set(w, h); F.bl.value = print ? s.bloom * .28 : s.bloom; F.sat.value = s.sat; F.ex.value = s.ex; F.tint.value.set(...s.tint); F.vig.value = s.vig; F.print.value = print ? 1 : 0;
    F.ray.value = 0; if (s.rays && s.sun) { const v = V(...s.sun).project(cam); if (v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6) { F.sun.value.set(v.x * .5 + .5, v.y * .5 + .5); F.ray.value = s.rays * Math.max(0, 1 - Math.max(0, Math.max(Math.abs(v.x), Math.abs(v.y)) - 1) * 1.6); } }
    r.setRenderTarget(null); r.setViewport(0, 0, out ? this.pw : this.w, out ? this.ph : this.h); this.q.material = this.mFin; r.render(this.qs, this.qc);
  }
  /* кадр: plate — холст живой гравюры на странице */
  frame(dt, o = {}) {
    const s = this.s; if (!s) return; this.time += dt; U.uTime.value = this.time; this.enter = Math.min(1, this.enter + dt / (o.enterT || 7)); this.sx += (this.mx - this.sx) * Math.min(1, dt * 2.5); this.sy += (this.my - this.sy) * Math.min(1, dt * 2.5);
    if (s.tick) s.tick(this.time - s.t0, dt, s); if (s.dyn) this.r.shadowMap.needsUpdate = true;
    const F = this.mFin.uniforms;
    if (o.plate) { this.place(this.cam2, dt, true); const sv = [F.fade.value, F.dim.value, F.soft.value]; F.fade.value = F.dim.value = 1; F.soft.value = 0; this.post(this.cam2, this.P, this.Q, this.R, null, null, this.pw, this.ph, true, true); const c = o.plate.getContext('2d'); if (o.plate.width !== this.pw) { o.plate.width = this.pw; o.plate.height = this.ph; } c.drawImage(this.cv, 0, this.h - this.ph, this.pw, this.ph, 0, 0, this.pw, this.ph); [F.fade.value, F.dim.value, F.soft.value] = sv; }
    F.fade.value = o.fade === undefined ? 1 : o.fade; F.dim.value = o.dim === undefined ? 1 : o.dim; F.soft.value = o.soft || 0;
    this.place(this.cam, dt, false); this.post(this.cam, this.A, this.B, this.C, this.D, this.E, this.w, this.h, false, false);
  }
}
window.ZKit = { Kit, Stage, film, rnd, pick, n2, V, lin, T };
window.SCENES = {};
})();
