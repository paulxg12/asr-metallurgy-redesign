// Scroll-driven tensile test: a lathe-turned specimen shaded in WebGL, plus its stress-strain curve.
(() => {
  const root = document.querySelector('#rig');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const q = (s) => root.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Typical handbook values, for illustration. Strain in %, stress in MPa.
  // y yield, plat end of yield plateau, u peak, eu strain at peak, ef strain at fracture, neck depth
  const METALS = {
    mild: { y: 250, plat: 2, u: 410, eu: 18, ef: 28, neck: 0.42, tint: [0.93, 0.95, 1.0] },
    stainless: { y: 230, plat: 0.2, u: 580, eu: 42, ef: 55, neck: 0.46, tint: [1.0, 0.99, 0.96] },
    aluminium: { y: 276, plat: 0.6, u: 310, eu: 8, ef: 12, neck: 0.28, tint: [1.12, 1.13, 1.16] },
    iron: { y: 0, plat: 0, u: 200, eu: 0.6, ef: 0.6, neck: 0, tint: [0.62, 0.64, 0.68] },
  };
  const EY = 0.15; // strain at yield, %
  let m = METALS.mild, p = 0, broken = false, breakT = 0, gap = 0, drift = 0, raf = 0, last = 0, sweep = still ? 1 : 0, lamp = 0, aim = 0;
  const track = root.parentElement, header = document.querySelector('.top');
  const BREAK_AT = 0.33; // share of the pinned scroll at which the sample fails. Early, so a fast flick still lands on the result

  // Scroll beats, the same for every ductile metal: yields at once, stretches evenly, then necks until it tears
  const YIELD_AT = 0.04, NECK_AT = 0.55;
  function strain(p) {
    if (!m.neck) return m.ef * p;
    if (p < YIELD_AT) return (EY * p) / YIELD_AT;
    if (p < NECK_AT) return EY + ((m.eu - EY) * (p - YIELD_AT)) / (NECK_AT - YIELD_AT);
    return m.eu + ((m.ef - m.eu) * (p - NECK_AT)) / (1 - NECK_AT);
  }
  function stress(e) {
    if (!m.neck) return m.u * (1 - Math.pow(1 - e / m.ef, 1.7));
    if (e <= EY) return (m.y * e) / EY;
    if (e <= m.plat) return m.y;
    if (e <= m.eu) return m.u - (m.u - m.y) * Math.pow((m.eu - e) / (m.eu - m.plat), 2.4);
    return m.u * (1 - 0.24 * Math.pow((e - m.eu) / (m.ef - m.eu), 1.8));
  }

  // --- metal ---
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  let U = null;
  if (gl) {
    const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const fs = `precision highp float;
uniform vec2 res;uniform float e,D,gap,brk,brittle,sweep,cam,bt,lamp;uniform vec3 tint;
float h(float x){return fract(sin(x*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float L;
float rad(float X){
 float a=abs(X);
 float g=.33/sqrt(1.+e);
 g*=1.-D*exp(-pow(X/.3,2.));
 float r=mix(g,.68,smoothstep(L,L+.34,a));
 float t=a-(L+.62);
 if(t>0.){float w=abs(fract(t*9.)-.5)*2.;r=.62+.075*smoothstep(.1,.9,w);r=mix(.6,r,smoothstep(0.,.05,t));}
 return r;}
float edge(float y,float r){
 float v=abs(y)/r;
 float cone=.11*(smoothstep(.72,.5,v)-.5);
 float j=(n1(y*38.)-.5)*.05+(n1(y*110.+7.)-.5)*.025;
 return mix(cone+j*.7,j*1.3+y*.12,brittle);}
vec3 env(vec3 R){
 float y=R.y+lamp*.16;
 vec3 c=mix(vec3(.07,.08,.095),vec3(.42,.44,.47),smoothstep(-1.,-.1,y));
 c=mix(c,vec3(.07,.075,.085),.88*smoothstep(-.3,.02,y)*(1.-smoothstep(.08,.42,y)));
 c+=vec3(.78,.78,.77)*smoothstep(.16,.55,y)*(1.-smoothstep(.66,1.,y))*(.86+.14*sin(R.x*4.));
 c+=vec3(.26,.28,.31)*smoothstep(-.8,-.55,y)*(1.-smoothstep(-.5,-.22,y));
 return c;}
vec4 piece(float X,float y,float side,float px){
 float r=rad(X);
 float a=smoothstep(-px,px,r-abs(y));
 float d=9.;
 if(brk>.5){d=side*(X-edge(y,rad(0.)));a*=smoothstep(-px,px,d);}
 else a*=step(0.,side*X);
 if(a<=0.)return vec4(0.);
 float dr=(rad(X+.004)-rad(X-.004))/.008;
 float v=clamp(y/r,-1.,1.);
 vec3 n=vec3(-dr*side*sign(side),v,sqrt(max(0.,1.-v*v)));
 float inG=1.-smoothstep(L-.05,L+.05,abs(X));
 float lathe=(n1(X*260.)-.5)*.10+(n1(X*90.)-.5)*.05;
 n.x+=lathe;
 float peel=min(e*2.6,1.)*inG*(1.-brittle);
 n.xy+=(vec2(n2(vec2(X*60.,v*17.)),n2(vec2(X*60.+9.,v*17.+4.)))-.5)*.09*peel;
 if(brittle>.5)n.xy+=(vec2(n2(vec2(X*70.,v*26.)),n2(vec2(X*70.+5.,v*26.)))-.5)*.14;
 n=normalize(n);
 vec3 R=2.*n.z*n-vec3(0,0,1);
 vec3 c=env(R)*tint;
 c*=.88+.24*n1(X*180.);
 c+=vec3(.12,.13,.15)*pow(1.-n.z,3.);
 float gm=abs(abs(X)-L*.78);
 c=mix(vec3(.05,.055,.06),c,smoothstep(.006,.006+px*1.5,gm));
 if(brk>.5){
  float w=mix(.10,.05,brittle);
  float f=1.-smoothstep(0.,w,d+(n2(vec2(X*60.,y*60.))-.5)*.04);
  float g=n2(vec2(X*120.,y*120.))*.6+n2(vec2(X*50.,y*50.))*.4;
  c=mix(c,vec3(.34,.36,.42)*(.45+1.1*g)*(.75+.5*v),f);}
 return vec4(pow(clamp(c,0.,1.),vec3(.86))*a,a);}
void main(){
 vec2 p=(gl_FragCoord.xy*2.-res)/res.y;float A=res.x/res.y;float px=2./res.y;
 float sx=(p.x+A)/(2.*A);p/=cam;px/=cam;
 L=min(A*.44,2.7)*(1.+e*.62);
 vec4 l=piece(p.x+gap*.5,p.y,-1.,px),r=piece(p.x-gap*.5,p.y,1.,px);
 vec4 c=l+r*(1.-l.a);
 float front=sweep*1.5-.25-sx;
 c.rgb*=mix(.07,1.,smoothstep(-.05,.25,front));
 c.rgb+=vec3(.75,.85,1.)*exp(-front*front*260.)*c.a*(1.-smoothstep(.85,1.,sweep));
 if(bt>0.&&bt<1.3)for(int i=0;i<26;i++){
  float k=float(i);vec2 v=vec2(h(k)-.5,h(k+40.)-.38)*vec2(2.6,1.9);
  vec2 q=p-vec2((h(k+9.)-.5)*.12,(h(k+70.)-.5)*.3)-v*bt+vec2(0.,1.5*bt*bt);
  float an=bt*(h(k+3.)-.5)*30.;q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
  float s=.005+.012*h(k+21.);
  float a=(1.-smoothstep(s,s+px*1.5,abs(q.x)+abs(q.y)*2.))*(1.-smoothstep(.7,1.3,bt));
  c=mix(c,vec4(vec3(.55+.45*sin(an*2.)),1.),a);}
 gl_FragColor=c;}`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(pr, 0, 'a');
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
      U = {};
      for (const n of ['res', 'e', 'D', 'gap', 'brk', 'brittle', 'tint', 'sweep', 'cam', 'bt', 'lamp']) U[n] = gl.getUniformLocation(pr, n);
    } else console.error(gl.getProgramInfoLog(pr) || 'Specimen shader failed');
  }
  if (!U) root.classList.add('no-gl');

  function draw() {
    const e = strain(p), s = stress(e);
    if (U) {
      const d = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.e, e / 100);
      gl.uniform1f(U.D, m.neck && e > m.eu ? m.neck * Math.pow((e - m.eu) / (m.ef - m.eu), 1.5) : 0);
      gl.uniform1f(U.gap, gap);
      gl.uniform1f(U.brk, broken || gap ? 1 : 0);
      gl.uniform1f(U.brittle, m.neck ? 0 : 1);
      gl.uniform3fv(U.tint, m.tint);
      gl.uniform1f(U.sweep, sweep);
      gl.uniform1f(U.lamp, lamp);
      gl.uniform1f(U.bt, broken && !still ? breakT : 0);
      // Move in on the neck as load builds, with a kick when it lets go
      gl.uniform1f(U.cam, 1 + 0.26 * p * p + (broken && !still ? 0.09 * Math.exp(-7 * breakT) : 0));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const X = (v) => (v / (m.ef * 1.08)) * 400, Y = (v) => 160 - (v / 620) * 155;
    let path = 'M0 160';
    for (let i = 1; i <= 90; i++) { const k = strain((p * i) / 90); path += `L${X(k).toFixed(1)} ${Y(stress(k)).toFixed(1)}`; }
    q('.trace').setAttribute('d', path);
    const dot = q('.dot');
    dot.style.left = X(e) / 4 + '%';
    dot.style.top = Y(s) / 1.6 + '%';
    dot.classList.toggle('broken', broken);
    q('[data-out=stress]').textContent = broken ? m.u : Math.round(s);
    q('[data-label=stress]').textContent = broken ? 'MPa at peak' : 'MPa stress';
    q('[data-out=strain]').textContent = e < 1 ? e.toFixed(2) : e.toFixed(1);
  }

  const HINT = 'Scroll to apply load.';
  // 0 when the rig pins under the header, 1 when it lets go
  function scrolled() {
    if (still) return BREAK_AT;
    const travel = track.offsetHeight - root.offsetHeight;
    const done = header.offsetHeight - track.getBoundingClientRect().top;
    return Math.min(1, Math.max(0, done / travel));
  }
  function setBroken(on) {
    broken = on; breakT = still ? 9 : 0;
    q('#verdict').textContent = !on ? HINT : m.neck
      ? 'Ductile fracture. The metal necked before it failed.'
      : 'Brittle fracture. The metal failed with almost no elongation.';
  }
  function tick(now) {
    const dt = Math.min(0.3, (now - last) / 1000 || 0.016); last = now;
    lamp += (aim - lamp) * (1 - Math.exp(-dt * 7));
    const at = scrolled();
    // The light crosses once on load, and finishes early if the reader is already scrolling
    sweep = Math.min(1, Math.max(sweep + dt / 1.5, at / (BREAK_AT * 0.5)));
    const goal = Math.min(1, at / BREAK_AT);
    // After the break, scrolling draws the halves apart
    const apart = Math.max(0, at - BREAK_AT) / (1 - BREAK_AT);
    // Once broken, small scroll jitter must not rejoin the sample
    if (broken && goal < 0.97) setBroken(false);
    if (!broken) {
      p += (goal - p) * (still ? 1 : 1 - Math.exp(-dt * 24));
      // Fail the moment the pull arrives, without waiting for the easing to settle
      if (Math.abs(goal - p) < (goal === 1 ? 0.04 : 0.002)) p = goal;
      if (p >= 1) setBroken(true);
      gap = gap > 0.004 ? gap * Math.exp(-dt * 22) : 0;
    } else breakT += dt;
    drift += ((broken ? apart : 0) - drift) * (1 - Math.exp(-dt * 24));
    if (broken) gap = 0.45 * drift + 0.3 * (1 - Math.exp(-9 * breakT) * Math.cos(26 * breakT));
    draw();
    const busy = sweep < 1 || Math.abs(aim - lamp) > 0.004 || (!broken && (p !== goal || gap > 0)) || (broken && (breakT < 1.35 || Math.abs(apart - drift) > 0.002));
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  if (!still) root.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { aim = (e.clientY / innerHeight - 0.5) * 2; wake(); } });
  addEventListener('scroll', wake, { passive: true });
  root.querySelectorAll('input[name=metal]').forEach((r) => r.addEventListener('change', () => {
    m = METALS[r.value]; setBroken(false); wake();
  }));

  addEventListener('resize', () => { draw(); wake(); });
  draw();
  wake();
})();
