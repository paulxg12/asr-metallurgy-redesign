// Scroll stories: each .story pins its .stage while the page scrolls past, and draws from that progress.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('.top');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ramp = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Calls draw(progress, seconds) on every frame while the story is on screen
  function story(id, draw) {
    const el = document.getElementById(id);
    if (!el) return;
    const stage = el.querySelector('.stage');
    const out = (k, v) => { const n = el.querySelector(`[data-o=${k}]`); if (n.textContent !== v) n.textContent = v; };
    let p = -1, raf = 0, last = 0, fixed = 1;
    const goal = () => still ? fixed : clamp((header.offsetHeight - el.getBoundingClientRect().top) / (el.offsetHeight - stage.offsetHeight));
    const frame = (now) => {
      const dt = Math.min(0.3, (now - last) / 1000); last = now;
      const g = goal();
      p = p < 0 ? g : p + (g - p) * (1 - Math.exp(-dt * 16));
      if (Math.abs(g - p) < 0.0005) p = g;
      draw({ el, stage, out }, p, now / 1000);
      raf = still ? 0 : requestAnimationFrame(frame);
    };
    const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) start(); else { cancelAnimationFrame(raf); raf = 0; }
    }).observe(el);
    if (still) addEventListener('resize', start);
    return (at) => {
      if (still) { fixed = at; p = -1; raf = 0; start(); return; }
      const top = el.getBoundingClientRect().top + scrollY - header.offsetHeight;
      scrollTo({ top: top + at * (el.offsetHeight - stage.offsetHeight), behavior: 'smooth' });
    };
  }

  // Sizes a canvas to its box and returns its drawing size
  function fit(canvas, cap) {
    const d = Math.min(devicePixelRatio || 1, cap);
    const w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    const changed = canvas.width !== w || canvas.height !== h;
    if (changed) { canvas.width = w; canvas.height = h; }
    return { w, h, d, changed };
  }

  // --- Microscope: polished steel is etched, its grains counted along a line, then magnified to 800x ---
  const FS = `precision highp float;
uniform vec2 res,look;uniform float etch,zoom,line,shade;
vec2 h2(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float h1(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
const vec2 HOME=vec2(20.,20.);
vec2 seed(vec2 c){return .5+.42*(h2(c)*2.-1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy-res*look)/res.y;
 float px=14./zoom/res.y;
 vec2 x=HOME+seed(HOME)+uv*14./zoom;
 vec2 q=x+(vec2(n(x*2.3),n(x*2.3+40.))-.5)*.34*smoothstep(0.,.5,length(x-HOME-seed(HOME)))+(vec2(n(x*9.),n(x*9.+9.))-.5)*.05;
 vec2 g=floor(q),f=q-g,mr,mg;float md=9.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 r=o+seed(g+o)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=o;}}
 float b=9.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=mg+vec2(float(i),float(j));vec2 r=o+seed(g+o)-f;vec2 k=r-mr;if(dot(k,k)>1e-4)b=min(b,dot(.5*(mr+r),normalize(k)));}
 vec2 id=g+mg;vec2 rnd=h2(id+3.);
 float pearl=step(.7,rnd.x);if(distance(id,HOME)<.5)pearl=1.;
 vec3 fer=mix(vec3(.60,.63,.66),vec3(.80,.78,.73),rnd.y);
 fer=mix(fer,vec3(.42,.53,.66),step(.66,fract(rnd.x*7.3))*.75);
 fer*=.95+.05*n(mat2(.8,.6,-.6,.8)*x*13.)+.05*n(mat2(.5,.87,-.87,.5)*x*31.);
 float an=rnd.y*6.283;vec2 dir=vec2(cos(an),sin(an));
 float s=dot(q,dir)*24.+n(q*3.)*2.6+n(q*11.)*.7;
 float w=24.*px;
 float lam=mix(.5,smoothstep(.5-.22-w,.5-.22+w,abs(fract(s)-.5)),1.-smoothstep(.06,.2,w));
 vec3 per=mix(vec3(.13,.15,.19),vec3(.70,.68,.63),lam*.82);
 vec3 met=mix(fer,per,pearl);
 float bw=.022;
 met*=mix(.22,1.,smoothstep(bw*.3,bw+px*1.5,b));
 vec3 c=met;
 if(etch<1.){
  float scr=n(vec2(uv.x*3.+uv.y*.4,uv.y*420.))*.5+n(vec2(uv.x*2.,uv.y*150.))*.5;
  vec3 pol=vec3(.50,.53,.56)*(.72+.42*scr)*(.72+.6*exp(-pow((uv.x*.7+uv.y-.15)*1.7,2.)));
  c=mix(pol,met,smoothstep(-.12,.12,etch*1.5-.2-length(uv)*.55-n(uv*5.)*.25));}
 float yl=abs(uv.y)*res.y;
 float along=step(gl_FragCoord.x/res.x,line)*step(.001,line)*shade;
 c=mix(c,vec3(1.),along*(1.-smoothstep(1.,2.2,yl)));
 c=mix(c,vec3(.10,.42,.95),along*(1.-smoothstep(7.,8.5,yl))*(1.-smoothstep(.02,.06,b)));
 c*=1.-.4*dot(uv,uv);
 gl_FragColor=vec4(c,1.);}`;
  function shader(canvas, FS) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true });
    if (!gl) return null;
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, FS]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
    }
    gl.bindAttribLocation(pr, 0, 'a');
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const places = {};
    return { gl, u: (k) => (places[k] ??= gl.getUniformLocation(pr, k)) };
  }
  const micro = document.querySelector('#micro canvas');
  const mg = micro && shader(micro, FS);
  let drawnAt = -1, before = 0, detail = 1.25;
  story('micro', ({ out }, p, t) => {
    const etch = ramp(p, 0, 0.14), line = clamp((p - 0.14) / 0.12), zoom = Math.pow(8, ramp(p, 0.29, 0.52));
    if (mg) {
      // Slow graphics: trade sharpness for smooth motion
      if (p !== drawnAt && t - before > 0.026 && t - before < 0.25 && detail > 0.6) detail = Math.max(0.6, detail * 0.9);
      before = t;
      const { w, h, changed } = fit(micro, detail);
      if (changed || p !== drawnAt) {
        drawnAt = p;
        const { gl, u } = mg;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(u('res'), w, h);
        gl.uniform2f(u('look'), w > h ? 0.62 : 0.5, w > h ? 0.55 : 0.62);
        gl.uniform1f(u('etch'), etch);
        gl.uniform1f(u('zoom'), zoom);
        gl.uniform1f(u('line'), line);
        gl.uniform1f(u('shade'), 1 - ramp(p, 0.28, 0.33));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    out('mag', Math.round(100 * zoom) + '×');
    out('see', p < 0.03 ? 'Polished surface' : p < 0.14 ? 'Etching reveals the grains' : p < 0.29 ? 'Counting grain boundaries' : p < 0.5 ? 'Moving in on one grain' : 'Pearlite: layers of iron and carbide');
  });

  // --- XRF scanner: three tubes look the same and are all marked 316L. The analyser finds the one that is not ---
  const TUBES = `precision highp float;
uniform vec2 res,mid,nose,hit;uniform float S,rot,beam,edge;uniform vec3 scan;
const float R=.43,H=2.55,C=1.02,DISC=1.72;const vec3 BG=vec3(.925,.933,.941);
float h1(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float place(float k){return .35-rot+k*2.0944;}
vec2 at(float k){float a=place(k);return C*vec2(cos(a),sin(a));}
// Studio light: a bright room with dark cards that draw the long streaks on polished tube
vec3 room(vec3 d){
 float a=atan(d.x,d.z);
 float l=.80+.16*d.y;
 l-=.66*smoothstep(.30,.42,a)*(1.-smoothstep(.62,.95,a));
 l-=.55*smoothstep(-1.25,-1.02,a)*(1.-smoothstep(-.80,-.72,a));
 l-=.38*smoothstep(1.5,1.9,abs(a))*(1.-smoothstep(2.3,2.7,abs(a)));
 l+=.35*smoothstep(-.30,-.12,a)*(1.-smoothstep(.05,.22,a));
 return vec3(.97,.985,1.)*max(l,.05);}
// Nearest tube along a ray. m: 0 none, 1 outside, 2 inside wall, 3 rim
float tubes(vec3 o,vec3 d,out vec3 nn,out float m,out float id){
 float best=1e3;m=0.;id=0.;nn=vec3(0.);
 for(int i=0;i<3;i++){float k=float(i);vec2 c=at(k),q=o.xz-c;
  float A=dot(d.xz,d.xz),B=dot(q,d.xz),D=B*B-A*(dot(q,q)-R*R);
  if(D>0.){float sq=sqrt(D),t=(-B-sq)/A,y=o.y+t*d.y;
   if(t>.001&&y>0.&&y<H&&t<best){best=t;m=1.;id=k;nn=vec3((q+t*d.xz)/R,0.).xzy;}
   t=(-B+sq)/A;y=o.y+t*d.y;
   if(t>.001&&y>0.&&y<H&&t<best){best=t;m=2.;id=k;nn=-vec3((q+t*d.xz)/R,0.).xzy;}}
  float t=(H-o.y)/d.y;if(t>.001&&t<best){float r=length(q+t*d.xz);if(r<R&&r>R*.84){best=t;m=3.;id=k;nn=vec3(0,1,0);}}
 }return best;}
float shadow(vec2 p){float s=1.;for(int i=0;i<3;i++){float e=length(p-at(float(i)))-R;s*=1.-.62*exp(-max(e,0.)*5.);}return s;}
vec3 floorCol(vec3 p){
 float r=length(p.xz);
 if(r<DISC){float a=atan(p.z,p.x)+rot;
  float g=.60+.05*n(vec2(r*150.,2.))+.10*pow(abs(cos(a*1.+.5)),6.);
  g*=1.-.35*smoothstep(DISC-.05,DISC-.035,r)*(1.-smoothstep(DISC-.03,DISC-.015,r));
  return vec3(.96,.98,1.)*g*shadow(p.xz);}
 float e=length(p.xz-vec2(0.,.05))-DISC;
 return BG*(1.-.38*exp(-max(e,0.)*4.5));}
vec3 glance(vec3 o,vec3 d){vec3 q;float m,k;float t=tubes(o,d,q,m,k);
 if(m>.5)return m>2.5?vec3(.9):room(reflect(d,q))*.82;
 if(d.y<-.001){vec3 p=o+d*(-o.y/d.y);return mix(floorCol(p),room(d),smoothstep(DISC-.25,DISC+1.1,length(p.xz)));}
 return room(d);}
// Element of each dot, drawn in proportion to the composition
vec3 element(float r,float k){
 float cr=k>1.5?.182:.168,mn=.015,ni=k>1.5?.081:.101,mo=k>1.5?0.:.021;
 if(r<cr)return vec3(.10,.42,.90);r-=cr;
 if(r<mn)return vec3(.52,.34,.80);r-=mn;
 if(r<ni)return vec3(.05,.62,.50);r-=ni;
 if(r<mo)return vec3(1.,.50,.05);
 return vec3(.44,.49,.54);}
vec3 shoot(vec2 fc){
 vec2 uv=(fc-mid)/S/1.4;
 vec3 o=vec3(0.,2.,6.4),f=normalize(vec3(0.,-.95,-6.4)),u=vec3(0.,-f.z,f.y);
 vec3 d=normalize(f+uv.x*vec3(1,0,0)+uv.y*u);
 vec3 q;float m,k;float t=tubes(o,d,q,m,k);
 if(m<.5){
  if(d.y>=0.)return BG;
  vec3 p=o+d*(-o.y/d.y);
  if(p.z<-6.)return BG;
  vec3 c=floorCol(p);
  if(length(p.xz)<DISC){vec3 g=reflect(d,normalize(vec3((n(vec2(length(p.xz)*150.,2.))-.5)*.03,1.,0.)));c=mix(c,glance(p+g*.002,g),.34);}
  return c;}
 vec3 p=o+d*t;
 if(m>2.5)return vec3(.93,.95,.97);
 if(m>1.5)return room(reflect(d,q))*(.16+.42*smoothstep(H-1.2,H,p.y));
 float w=atan(q.z,q.x);
 vec3 nb=normalize(q+vec3(0.,(n(vec2(w*60.,p.y*2.))-.5)*.02,0.)+vec3(q.z,0.,-q.x)*(n(vec2(w*95.+k*31.,p.y*.8))-.5)*.10);
 vec3 r=reflect(d,nb);
 vec3 c=glance(p+q*.003,r)*vec3(.90,.92,.94);
 c*=mix(.62,1.,smoothstep(0.,.35,p.y));
 // What the analyser has read, as a dot for each atom sampled
 float sc=k<.5?scan.x:k<1.5?scan.y:scan.z;
 if(sc>0.){
  float da=mod(w-place(k)-.15+3.14159,6.28318)-3.14159;
  vec2 s=vec2(da*R,p.y-1.55);
  float cell=max(.052,38./S);vec2 g=s/cell;g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),l=fract(g)-.5;
  vec2 ctr=(id+.5)*cell;
  float reach=sc*1.55,dd=length(ctr*vec2(1.,.92));
  float on=smoothstep(0.,.10,reach-dd)*(1.-smoothstep(.62,1.28,dd));
  float px=1./(S*1.4/t*cell);
  float dot_=1.-smoothstep(.34-px,.34+px,length(l));
  vec3 e=element(h1(id+k*57.+11.),k);
  float dome=.72+.5*clamp(dot(vec3(l*2.2,.7),normalize(vec3(-.4,.6,.7))),0.,1.);
  c=mix(c,c*.42+vec3(.05,.07,.10),on*.62);
  c=mix(c,e*dome*1.12,on*dot_);
  float ring=exp(-pow((length(s*vec2(1.,.92))-reach)/.022,2.))*(1.-smoothstep(.85,1.,sc));
  c+=vec3(.25,.6,1.)*ring;
 }
 if(sc>=1.){ // painted mark: blue passes, orange is quarantined
  float band=smoothstep(.0,.008,p.y-.34)*(1.-smoothstep(.0,.008,p.y-.50));
  vec3 paint=k>1.5?vec3(.93,.40,.05):vec3(.07,.29,.56);
  c=mix(c,paint*(.55+.55*clamp(dot(q,normalize(vec3(-.25,.2,.9))),0.,1.)),band*.96);}
 return c;}
void main(){
 vec2 f=gl_FragCoord.xy;
 vec3 c=(shoot(f+vec2(-.125,-.375))+shoot(f+vec2(.375,-.125))+shoot(f+vec2(.125,.375))+shoot(f+vec2(-.375,.125)))*.25;
 if(beam>0.){
  vec2 ab=hit-nose,ap=f-nose;float t=clamp(dot(ap,ab)/dot(ab,ab),0.,1.);
  float w=mix(.006,.030,t)*S,d=length(ap-ab*t);
  float a=(1.-smoothstep(w*.55,w,d))*mix(.85,.42,t)+.30*exp(-d/(.022*S));
  c=mix(c,vec3(.12,.47,.95),clamp(a*beam,0.,1.));
  float g=length(f-hit)/S;
  c+=vec3(.55,.80,1.)*beam*(exp(-g*g*2600.)+.35*exp(-g*17.));}
 c=mix(BG,c,smoothstep(0.,edge,f.x));
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
  // K-alpha energies in keV with peak heights; composition in % by weight, typical values
  const LINES = { Cr: [5.41, 0.55 / 16.8], Mn: [5.9, 0.13 / 1.4], Fe: [6.4, 1 / 69.2], Ni: [7.47, 0.33 / 10.1], Mo: [17.48, 0.42 / 2.1] };
  const MIX = [
    { Cr: 16.8, Mn: 1.4, Fe: 69.2, Ni: 10.1, Mo: 2.1 },
    { Cr: 16.6, Mn: 1.3, Fe: 69.6, Ni: 10.2, Mo: 2.1 },
    { Cr: 18.2, Mn: 1.5, Fe: 71.9, Ni: 8.1, Mo: 0 },
  ];
  const spectrum = (mix, amount, noise) => {
    let path = '';
    for (let i = 0; i <= 300; i++) {
      const e = 4 + i / 20;
      let v = 0.02 + 0.035 * Math.exp(-Math.pow((e - 13) / 4, 2));
      for (const k in mix) v += mix[k] * LINES[k][1] * Math.exp(-Math.pow((e - LINES[k][0]) / 0.13, 2));
      v += ((Math.sin(i * 12.9898) * 43758.5453) % 1) * noise;
      path += `${i ? 'L' : 'M'}${(i / 3).toFixed(1)} ${(40 - 38 * Math.max(0, v) * (0.02 + 0.98 * amount)).toFixed(2)}`;
    }
    return path;
  };
  const TURN = [0, 0.27, 0.54], ENTER = 0.06, READ = 0.11;
  const pmi = document.querySelector('#pmi'), pcv = pmi && pmi.querySelector('canvas');
  const pg = pcv && shader(pcv, TUBES), gun = pmi && pmi.querySelector('.gun');
  if (pmi) pmi.querySelector('.ref').setAttribute('d', spectrum(MIX[0], 1, 0));
  // Same camera as the shader. Returns canvas pixels, y up
  const project = (x, y, z, S, mx, my) => {
    const L = Math.hypot(0.95, 6.4), fy = -0.95 / L, fz = -6.4 / L, dy = y - 2, dz = z - 6.4;
    const depth = dy * fy + dz * fz;
    return [mx + (1.4 * S * x) / depth, my + (1.4 * S * (dy * -fz + dz * fy)) / depth];
  };
  let fine = innerWidth > 980 ? 1.5 : 2, was = 0;
  const pick = story('pmi', ({ el, out }, p, t) => {
    let i = 0;
    while (i < 2 && p >= TURN[i + 1]) i++;
    const read = TURN.map((s) => clamp((p - s - ENTER) / READ));
    const spin = ramp(p, TURN[1], TURN[1] + ENTER) + ramp(p, TURN[2], TURN[2] + ENTER);
    const scan = read[i], done = scan >= 1;
    if (t - was > 0.026 && t - was < 0.25 && scan > 0 && !done && fine > 0.75) fine = Math.max(0.75, fine * 0.92);
    was = t;
    const { w, h, d } = fit(pcv, fine), roomy = innerWidth > 980 || (innerWidth > 760 && innerWidth > innerHeight), S = Math.min(h * 1.25, w * 0.9), mx = w * 0.5 - S * 0.13, my = h * 0.5;
    const hit = project(1.02 * Math.cos(0.35) + 0.43 * Math.cos(0.5), 1.55, 1.02 * Math.sin(0.35) + 0.43 * Math.sin(0.5), S, mx, my);
    // The analyser backs away while the table turns, then closes in to read
    const near = i ? 1 - Math.sin(Math.PI * clamp((p - TURN[i]) / (ENTER * 1.15))) : 1;
    const nx = hit[0] + S * (0.075 + 0.07 * (1 - near)) + (1 - ramp(p, 0, ENTER)) * w * 0.7, ny = hit[1] + S * 0.004;
    const gh = (S / d) * 0.52;
    gun.style.height = gh + 'px';
    gun.style.transform = `translate(${nx / d - gh * 0.75 * 0.12}px,${(h - ny) / d - gh * 0.2}px)`;
    if (pg) {
      const { gl, u } = pg;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u('res'), w, h); gl.uniform2f(u('mid'), mx, my); gl.uniform1f(u('S'), S); gl.uniform1f(u('edge'), roomy ? 34 * d : 0.01);
      gl.uniform2f(u('nose'), nx, ny); gl.uniform2f(u('hit'), hit[0], hit[1]);
      gl.uniform1f(u('rot'), spin * 2.0944);
      gl.uniform3f(u('scan'), read[0], read[1], read[2]);
      gl.uniform1f(u('beam'), scan > 0 && !done ? (still ? 1 : 0.86 + 0.14 * Math.sin(t * 31)) : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    el.querySelector('.bars').setAttribute('d', spectrum(MIX[i], scan, 0.02));
    for (const k in LINES) out(k, (MIX[i][k] * Math.min(1, scan * 1.15)).toFixed(1));
    out('sec', String(Math.round(20 * scan)));
    out('grade', !done ? (scan > 0 ? `Reading tube ${i + 1}` : i ? `Turning to tube ${i + 1}` : 'All three are marked 316L') : i < 2 ? '316L confirmed' : 'Wrong alloy: this is 304');
    el.classList.toggle('ok', done && i < 2);
    el.classList.toggle('bad', done && i === 2);
    el.querySelectorAll('.tubes button').forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('read', read[k] >= 1);
    });
  });
  document.querySelectorAll('.tubes button').forEach((b, k) => b.addEventListener('click', () => pick(TURN[k] + 0.2)));

  // --- One pipe weld, five inspection methods. Each shows a flaw the one before could not ---
  const WELD = `precision highp float;
uniform vec2 res;uniform float from,to,wipe,show,rot;
float h1(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
const float R=.76,W=.19;
// Distance to a jagged crack running along the weld toe
float crack(vec2 s,float x0,float a,float b){
 float jag=(n(vec2(s.y*16.,x0*50.))-.5)*.05+(n(vec2(s.y*55.,3.))-.5)*.016;
 float past=max(0.,max(a-s.y,s.y-b));
 return length(vec2(s.x-x0-jag,past));}
float pore(vec2 s){float d=9.;
 for(int i=0;i<11;i++){float k=float(i);vec2 c=vec2((h1(vec2(k,1.))-.5)*.2,-.02+(h1(vec2(k,2.))-.5)*.42);
  d=min(d,length(s-c)-(.007+.013*h1(vec2(k,3.))));}
 return d;}
vec3 env(vec3 r){float y=r.y;
 vec3 c=mix(vec3(.07,.08,.095),vec3(.36,.39,.43),smoothstep(-1.,.1,y));
 c+=vec3(.95,.96,.98)*smoothstep(.2,.62,y)*(1.-smoothstep(.72,1.,y));
 c+=vec3(.20,.25,.33)*smoothstep(-.9,-.6,y)*(1.-smoothstep(-.55,-.2,y));
 return c;}
vec3 heat(float t){return clamp(vec3(1.5-abs(4.*t-3.2),1.5-abs(4.*t-2.1),1.35-abs(4.*t-.9)),0.,1.);}
vec3 view(float m,float r,vec2 s,vec2 p,float v,float bead,vec3 steel,float lit){
 float px=2./res.y;
 if(m<.5)return steel;
 if(m<1.5){ // liquid penetrant: white developer, red bleed-out
  mat2 T=mat2(.8,.6,-.6,.8);float coat=.84+.07*n(T*s*4.)+.05*n(T*T*s*11.)+.04*n(T*s*29.)+.05*n(s*120.);
  vec3 c=mix(steel,vec3(.93,.93,.91)*coat*(.30+.86*lit),.93);
  float d=crack(s,W+.012,-.24,.2);float w=.004+.017*r;
  float bleed=(1.-smoothstep(w*.35,w+.012*r+px,d+(n(s*38.)-.5)*.02))*smoothstep(0.,.25,r);
  c=mix(c,vec3(.95,.62,.62)*(.3+.8*lit),.55*r*(1.-smoothstep(0.,.075,d)));
  return mix(c,vec3(.78,.03,.08)*(.4+.75*lit),bleed);}
 if(m<2.5){ // fluorescent magnetic particle under ultraviolet
  vec3 c=steel*vec3(.10,.07,.30)+vec3(.07,.02,.22)*lit;
  float d=min(crack(s,W+.012,-.24,.2),crack(s,-W-.03,-.34,.02));
  float g=n(s*150.);
  c+=vec3(.42,1.,.12)*r*(1.25*(1.-smoothstep(.002,.010,d+(g-.5)*.008))+.55*exp(-d*38.)+.10*exp(-d*9.));
  c+=vec3(.3,.8,.1)*smoothstep(.93,1.,n(s*70.))*.35*r;
  return c;}
 if(m<3.5){ // ultrasonic: a map builds up behind the probe
  vec3 c=steel*.55;
  float line=mix(.98,-.62,r)*R;
  vec2 q=(floor(s*46.)+.5)/46.;
  float e=.13+.13*n(q*13.)+.10*exp(-pow(q.x/W,2.))+.95*exp(-pow((q.x-.075)/.05,2.)-pow((q.y+.03)/.17,2.));
  float on=smoothstep(-px,px,p.y-line)*(1.-smoothstep(.44,.445,abs(s.x)));
  vec2 cell=abs(fract(s*46.)-.5);
  c=mix(c,heat(e)*(.35+.75*lit)*(1.-.22*step(.44,max(cell.x,cell.y))),on*.86);
  vec2 b=abs(p-vec2(0.,line))-vec2(.47,.062);
  float box=max(b.x,b.y);
  float sd=smoothstep(.10,0.,length(max(abs(p-vec2(0.,line-.035))-vec2(.47,.062),0.)));
  c*=1.-.65*sd*step(0.,box);
  float k=(p.y-line)/.062;
  vec3 body=mix(vec3(.16,.18,.20),vec3(.88,.90,.92),smoothstep(-1.,.8,k));
  body=mix(body,vec3(.07,.29,.56),step(abs(k+.35),.22));
  body=mix(body,vec3(.03),step(abs(abs(p.x)-.40),.018)*step(abs(k-.25),.3));
  return mix(c,body,1.-smoothstep(-px,px,box));}
 // radiograph: thicker metal reads lighter, gaps read dark
 float o=R*R-p.y*p.y,i=.58*.58-p.y*p.y;
 float t=2.*(sqrt(max(o,0.))-sqrt(max(i,0.)));
 float d=.10+.56*(1.-exp(-t*1.5))+.20*bead+.035*bead*sin(s.y*46.+pow(s.x/W,2.)*3.);
 d-=.40*(1.-smoothstep(-.003,.008,pore(s)))*show;
 float lof=length(vec2(s.x-.075-(n(vec2(s.y*22.,8.))-.5)*.016,max(0.,abs(s.y+.03)-.17)));
 d-=.34*(1.-smoothstep(.004,.013,lof))*show;
 d-=.17*(1.-smoothstep(.002,.009,crack(s,W+.012,-.24,.2)));
 d+=(h1(floor(gl_FragCoord.xy*.7))-.5)*.05;
 return vec3(.86,.95,1.05)*clamp(d,0.,1.);}
void main(){
 vec2 g=(gl_FragCoord.xy*2.-res)/res.y;float A=res.x/res.y;float px=2./res.y;
 float tilt=min(.075,.19/A);float cs=cos(tilt),sn=sin(tilt);vec2 p=mat2(cs,-sn,sn,cs)*g;
 float k=p.x/W,bead=sqrt(max(0.,1.-k*k));
 float r=R+.042*bead;
 float a=1.-smoothstep(-px,px,abs(p.y)-r);
 if(a<=0.){gl_FragColor=vec4(0.);return;}
 float v=clamp(p.y/r,-1.,1.),th=asin(v);
 vec2 s=vec2(p.x,(th+rot)*R);
 float in_=smoothstep(0.,.35,bead);
 vec3 nn=vec3(0.,v,sqrt(1.-v*v));
 // bead: rounded, with the stacked crescents a welder leaves
 float ph=s.y*30.+k*k*2.4+(n(s*vec2(6.,5.))-.5)*1.6,rip=fract(ph);
 nn.x+=k*.62*step(abs(k),1.);
 nn.y+=in_*(rip-.5)*.62;
 nn.x+=in_*k*(rip-.5)*.5;
 nn.y+=(1.-in_)*((n(vec2(s.x*1.6,s.y*150.))-.5)*.11+(n(vec2(s.x*3.5+9.,s.y*46.))-.5)*.07+(n(s*vec2(2.2,3.))-.5)*.06);
 nn.xy+=(vec2(n(s*170.),n(s*170.+5.))-.5)*.03;
 nn=normalize(nn);
 vec3 rf=2.*nn.z*nn-vec3(0,0,1);
 float lit=clamp(dot(nn,normalize(vec3(-.15,.62,.77))),0.,1.);
 vec3 steel=env(rf)*(.86+.10*n(vec2(s.x*2.,s.y*90.))+.12*n(s*vec2(2.6,4.)))*.78+.10*lit;
 float hz=exp(-pow((abs(p.x)-W-.07)/.075,2.))*(1.-in_);
 steel*=mix(vec3(1.),vec3(.62,.66,.86),hz*.75);
 float hz2=exp(-pow((abs(p.x)-W-.20)/.05,2.));
 steel*=mix(vec3(1.),vec3(1.05,.88,.66),hz2*.45);
 steel=mix(steel,steel*(.72+.5*smoothstep(0.,.5,rip)),in_);
 steel*=1.-.55*exp(-pow((abs(p.x)-W)/.014,2.));
 float front=mix(-A-.35,A+.35,wipe)+(p.y)*.12;
 float side=smoothstep(-px,px,front-p.x);
 vec3 c=side>.5?view(to,show,s,p,v,bead,steel,lit):view(from,1.,s,p,v,bead,steel,lit);
 float e=(front-p.x);
 if(wipe<1.&&wipe>0.)c+=vec3(.62,.82,1.)*(1.1*exp(-e*e*9000.)+.35*exp(-abs(e)*12.)*step(0.,e));
 c*=1.-.35*smoothstep(A*.35,A*1.05,abs(g.x));
 gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`;
  const weld = document.querySelector('#weld canvas');
  const wg = weld && shader(weld, WELD);
  const STARTS = [0, 0.05, 0.27, 0.49, 0.71];
  let sharp = 1.5, prior = 0, shown = -1;
  const jump = story('weld', ({ el }, p, t) => {
    let i = 0;
    while (i < 4 && p >= STARTS[i + 1]) i++;
    const into = p - STARTS[i];
    if (wg && el) {
      if (p !== shown && t - prior > 0.026 && t - prior < 0.25 && sharp > 0.75) sharp = Math.max(0.75, sharp * 0.9);
      prior = t;
      const { w, h, changed } = fit(weld, sharp);
      if (changed || p !== shown) {
        shown = p;
        const { gl, u } = wg;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(u('res'), w, h);
        gl.uniform1f(u('from'), Math.max(0, i - 1));
        gl.uniform1f(u('to'), i);
        gl.uniform1f(u('wipe'), i ? ramp(into, 0, 0.075) : 1);
        gl.uniform1f(u('show'), i ? ramp(into, 0.035, 0.13) : 1);
        gl.uniform1f(u('rot'), (p - 0.5) * 0.34);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    el.dataset.view = i;
    el.querySelectorAll('.methods li').forEach((li, k) => {
      li.classList.toggle('seen', k < i || (k === i && (!i || into > 0.06)));
      const b = li.firstElementChild;
      if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  });
  document.querySelectorAll('.methods button').forEach((b, k) => b.addEventListener('click', () => jump(k ? STARTS[k] + 0.15 : 0.01)));

  // --- Training: the class photo opens out while the route to certification advances ---
  story('train', ({ el, stage }, p) => {
    stage.style.setProperty('--open', ramp(p, 0, 0.3).toFixed(4));
    stage.style.setProperty('--p', p.toFixed(4));
    el.querySelectorAll('.route li').forEach((li, i) => li.classList.toggle('on', p >= [0.05, 0.25, 0.45][i]));
  });
})();
