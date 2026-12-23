// GPU half of the picture. The 2D canvases (scene, glow, light) are layered over a procedural sky:
//   final = sky * (1 - scene.a) + scene * (ambient + light) + glow + bloom
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }`;
const SKY = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec3 top,mid,bot,sunC,cloudC,n1,n2,amb,lay0,lay1,lay2; uniform vec4 sun,moon,planet,hole; uniform vec2 cam; uniform float t,asp,stars,clouds,aurora,neb,back,night,comet,space,flare,span;
uniform sampler2D L0,L1,L2;
${NOISE}
vec3 starf(vec2 p,float dens,float tw){ vec2 i=floor(p),f=fract(p)-.5; float r=h1(i); if(r<dens) return vec3(0); vec2 q=f-(vec2(h1(i+3.1),h1(i+9.7))-.5)*.7; float d=length(q),m=h1(i+5.5);
  float s=smoothstep(.09*m+.03,.0,d)+.012*m/(d*d+.012)*.12; s*=.55+.45*sin(t*(1.+3.*m)+r*90.)*tw; return s*mix(vec3(1.,.75,.6),vec3(.65,.82,1.),h1(i+1.7))*(.5+m); }
void main(){
  vec2 q=vec2((uv.x-.5)*asp,uv.y-.5); vec2 sp=q; vec3 bh=vec3(0); float cover=0.;
  if(hole.z>0.){ vec2 d=q-hole.xy; float r=length(d),R=hole.z; sp=q-d*min(1.6,(R*R*1.5)/(r*r+1e-5));      // light bends round the hole
    float disc=0.; vec3 dc=vec3(0); vec2 e=mat2(.966,-.259,.259,.966)*d;
    for(int k=0;k<2;k++){ vec2 g=k==0?vec2(e.x,e.y/.24):e; float rr=length(g)/R; float ring=k==0?smoothstep(1.35,1.75,rr)*smoothstep(4.6,2.1,rr):smoothstep(1.08,1.2,rr)*smoothstep(1.75,1.2,rr)*.85;
      float an=atan(g.y,g.x),sw=fbm(vec2(rr*3.4,an*1.2+t*.9/rr))*.6+fbm(vec2(rr*9.,cos(an+t*.7/rr)*2.))*.7; float dop=1.-.62*e.x/(length(e)+1e-4);
      float v=ring*sw*dop; if(k==0&&e.y>0.&&r<R) v=0.; dc+=v*mix(vec3(1.,.28,.12),vec3(1.,.86,.62),smoothstep(3.2,1.2,rr)+.15*dop); disc=max(disc,ring); }
    float ph=exp(-pow((r/R-1.07)*22.,2.)); bh=dc*2.1+vec3(1.,.8,.62)*ph*1.3+vec3(.9,.3,.2)*.05*R/(r+.02); cover=smoothstep(R*1.02,R*.98,r); }
  float y=sp.y+.5; vec3 c=mix(bot,mid,smoothstep(0.,.48,y)); c=mix(c,top,smoothstep(.36,1.02,y));
  vec2 s=sp+cam*.05;
  if(neb>0.){ vec2 w=s*1.5+vec2(t*.006,0); float a=fbm(w*1.3+4.),b=fbm(w*2.+vec2(a*2.3,-a*1.7)+t*.01),d=fbm(w*3.1+b*2.+9.); float m=smoothstep(.38,.85,b);
    c+=neb*(n1*m*1.05+n2*smoothstep(.42,.9,d)*smoothstep(.25,.7,a)*1.1+vec3(1.,.95,.9)*pow(m*d*1.5,4.)*.7); c*=1.-.45*smoothstep(.55,.75,fbm(w*2.6+20.))*min(1.,neb); }
  if(stars>.01){ vec3 st=starf(s*26.,.86,1.)+starf(s*15.+cam*.25+40.,.9,.7)*1.5+starf(s*48.+9.,.8,.4)*.5; c+=st*stars*(1.-smoothstep(.0,.75,dot(c,vec3(.33)))); }
  if(comet>0.) { vec2 e=mat2(.985,.17,-.17,.985)*s; float f=fbm(vec2(e.x*1.1+t*.35,e.y*11.)); c+=vec3(.35,.8,.95)*pow(f,2.6)*.95*smoothstep(-.95,.6,s.x+.35); }
  if(aurora>.01){ float A=0.; vec3 ac=vec3(0); for(int i=0;i<3;i++){ float k=float(i),x=s.x*(1.2+k*.35)+k*3.; float by=.62+.12*k*.6+.13*sin(x*1.6+t*.13+k)+.1*fbm(vec2(x*1.4,t*.07+k)); float h=y-by+.12; float ray=.45+.55*vn(vec2(x*17.+sin(t*.3+k)*1.5,t*.35+k*7.));
      float v=smoothstep(0.,.025,h)*exp(-h*(4.6+k))*ray; ac+=v*mix(vec3(.15,1.,.55),vec3(.55,.2,1.),smoothstep(.02,.38,h)); } c+=ac*aurora*.72; }
  vec2 a2=vec2(asp,1.);
  if(sun.w>0.){ vec2 d=q-(sun.xy-.5)*a2; float r=length(d); float disc=smoothstep(sun.z,sun.z*.93,r); c+=sunC*(disc*2.6+.09*sun.z/(r*r*3.+.006)*(1.-disc)+.32*exp(-r*2.6))*sun.w; if(flare>0.){ float an=atan(d.y,d.x); c+=sunC*flare*(.55*exp(-r*1.4)+.5*pow(vn(vec2(an*5.,t*3.)),3.)*exp(-r*1.8)); } }
  if(moon.w>0.){ vec2 d=q-(moon.xy-.5)*a2; float r=length(d)/moon.z; if(r<1.){ float cr=fbm(d/moon.z*2.6+3.); float sh=smoothstep(-.25,.6,dot(normalize(vec3(d/moon.z,sqrt(1.-r*r))),normalize(vec3(-.6,.35,.6)))); c=mix(c,vec3(.95,.93,.86)*(.62+.5*cr)*sh+.03,moon.w*smoothstep(1.,.96,r)); } c+=vec3(.55,.6,.9)*.028/(r*r+.12)*moon.w*step(.9,r); }
  if(planet.w>0.){ vec2 pc=(planet.xy-.5)*a2-cam*.03; vec2 d=(q-pc)/planet.z; float r=length(d); vec3 ld=normalize(vec3((sun.w>0.?(sun.xy-.5)*a2-pc:vec2(-.6,.7)),.35));
    vec3 pa=planet.w<1.5?vec3(.16,.38,.72):planet.w<2.5?vec3(.62,.36,.38):vec3(.75,.6,.42), pb=planet.w<1.5?vec3(.35,.52,.36):planet.w<2.5?vec3(.3,.16,.26):vec3(.42,.28,.36), at=planet.w<1.5?vec3(.35,.68,1.):planet.w<2.5?vec3(1.,.5,.42):vec3(1.,.82,.55);
    float ringv=0.; if(planet.w>2.5){ vec2 g=mat2(.94,-.34,.34,.94)*d; g.y/=.22; float rr=length(g); ringv=smoothstep(1.35,1.42,rr)*smoothstep(2.3,2.2,rr)*(.45+.55*vn(vec2(rr*26.,0.)))*(g.y<0.||r>1.?1.:0.); }
    if(r<1.){ vec3 n=vec3(d,sqrt(1.-r*r)); vec2 m=vec2(n.x*(planet.w<1.5?6.:2.2)+t*.004,n.y*(planet.w<1.5?6.:7.)); float f=fbm(m+fbm(m*1.7)*1.1); float li=smoothstep(-.12,.5,dot(n,ld)); vec3 pcx=mix(pa,pb,smoothstep(.42,.62,f)); if(planet.w<1.5) pcx=mix(pcx,vec3(.95),smoothstep(.5,.75,fbm(m*1.4+t*.01+30.))*.8);
      vec3 col=pcx*(li*1.05+.02); if(planet.w<1.5) col+=vec3(1.,.72,.38)*smoothstep(.72,.8,vn(m*16.))*smoothstep(.5,.62,f)*(1.-li)*.7; col+=at*pow(1.-n.z,3.)*(.12+li*.95); c=mix(c,col,smoothstep(1.,1.-.006/planet.z,r)); }
    else c+=at*exp(-(r-1.)*26.*max(.35,planet.z))*.55*smoothstep(-.7,.7,dot(normalize(d),ld.xy)); c=mix(c,at*vec3(.9,.8,.75),ringv*.75); }
  if(clouds>.01){ vec2 w=vec2(q.x+cam.x*.16+t*.008,(q.y+cam.y*.05)*2.1); float n=fbm(w*2.2+fbm(w*3.+t*.01)*.5); float d=smoothstep(.78-clouds*.42,.98-clouds*.2,n+.14*(y-.4)); float ed=fbm(w*2.2+vec2(.09,.14)); vec3 cc=mix(cloudC*.62+top*.2,cloudC*1.12,smoothstep(-.12,.16,n-ed)); c=mix(c,cc,d*.8*smoothstep(.02,.3,y)); }
  if(back>0.){ for(int i=0;i<3;i++){ float k=float(i),dp=.13+k*.12; float hh=.46-.03*k, base=.2-.075*k+cam.y*dp*.42; vec2 u=vec2((q.x+cam.x*dp*2.2)*.33+k*.37,(uv.y-base)/hh); vec4 x=i==0?texture(L0,u):i==1?texture(L1,u):texture(L2,u);
      vec3 lc=i==0?lay0:i==1?lay1:lay2; float al=x.a; vec3 sh=lc*amb*(.62+.75*x.r/max(al,.01)); vec3 hz=mix(bot,mid,.35); vec3 cc=mix(sh,hz,(.56-.2*k)+.32*smoothstep(.75,0.,u.y)); cc+=vec3(1.,.72,.4)*x.g*night*(.5+.3*k); c=mix(c,cc,al);
      float fog=fbm(vec2(u.x*5.+t*.015*(k+1.),u.y*2.+k*4.)); c=mix(c,hz*1.04,smoothstep(.55,.0,u.y)*fog*.55); } }
  c=c*(1.-cover)+bh; o=vec4(c,1.); }`;
const BRIGHT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D E,K,S; void main(){ vec3 e=texture(E,uv).rgb; vec3 k=texture(K,uv).rgb*(1.-texture(S,uv).a); o=vec4(e*.95+max(k-.86,0.)*.42,1.); }`;
const BLUR = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D T; uniform vec2 d; void main(){ vec3 c=texture(T,uv).rgb*.227; c+=(texture(T,uv+d*1.385).rgb+texture(T,uv-d*1.385).rgb)*.316; c+=(texture(T,uv+d*3.231).rgb+texture(T,uv-d*3.231).rgb)*.07; o=vec4(c,1.); }`;
const FINAL = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D K,S,E,L,B1,B2; uniform vec3 amb,grade; uniform vec4 w[4]; uniform vec4 haze; uniform float asp,t,flash,hurt,warp,sat;
${NOISE}
void main(){ vec2 u=uv; float ab=0.;
  for(int i=0;i<4;i++) if(w[i].w>0.){ vec2 d=(uv-w[i].xy)*vec2(asp,1.); float r=length(d),k=(r-w[i].z)*17.; float a=exp(-k*k)*w[i].w; u-=normalize(d+1e-5)*a*.045/vec2(asp,1.); ab+=a; }
  if(haze.w>0.){ float m=smoothstep(haze.z,0.,abs(uv.x-haze.x)); u.x+=sin(uv.y*70.-t*9.)*.0016*m*haze.w; }
  vec2 c0=uv-.5; float ca=.0011*dot(c0,c0)*4.+ab*.006+warp*.012+hurt*.006; vec2 cd=c0*ca*2.;
  vec4 s=texture(S,u); vec3 l=texture(L,u).rgb; vec3 k=texture(K,u).rgb;
  if(ca>.0012){ k.r=texture(K,u+cd).r; k.b=texture(K,u-cd).b; vec4 a=texture(S,u+cd),b=texture(S,u-cd); s.r=mix(s.r,a.r,step(.5,s.a)*step(.5,a.a)); s.b=mix(s.b,b.b,step(.5,s.a)*step(.5,b.a)); }
  vec3 c=k*(1.-s.a)+s.rgb*(amb+l*1.75); c+=l*.07; c+=texture(E,u).rgb; c+=texture(B1,u).rgb*.62+texture(B2,u).rgb*.75;
  c+=flash*vec3(.8,.85,1.); c=c*grade; float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,sat);
  c=mix(c,.78+.22*(1.-exp(-(c-.78)/.22)),step(.78,c)); float v=dot(c0,c0); c*=1.-v*.5; c=mix(c,vec3(.9,.1,.2),hurt*v*1.5); c+=(h1(uv*vec2(917.,613.)+fract(t))-.5)*.022; o=vec4(c,1.); }`;

class Renderer {
  constructor(cv) {
    this.cv = cv; this.S = document.createElement('canvas'); this.E = document.createElement('canvas'); this.L = document.createElement('canvas');
    this.s = this.S.getContext('2d'); this.e = this.E.getContext('2d'); this.l = this.L.getContext('2d');
    const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!g) { this.c2 = cv.getContext('2d'); return; }
    this.setup();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => { this.setup(); this.lost = false; this.W = 0; if (this.lastLayers) this.setLayers(this.lastLayers); });
  }
  setup() {
    const g = this.g;
    const prog = fs => { const p = g.createProgram(); for (const [ty, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s)); g.attachShader(p, s); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p);
      const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = [g.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
    this.P = { sky: prog(SKY), bright: prog(BRIGHT), blur: prog(BLUR), final: prog(FINAL) };
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.T = {}; for (const k of ['S', 'E', 'L', 'l0', 'l1', 'l2']) this.T[k] = this.tex(k[0] === 'l'); this.F = {};
  }
  tex(rep) { const g = this.g, x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, rep ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return x; }
  target(k, w, h) { const g = this.g; let f = this.F[k]; if (!f) { f = this.F[k] = { t: this.tex(), f: g.createFramebuffer() }; } if (f.w !== w || f.h !== h) { f.w = w; f.h = h; g.bindTexture(g.TEXTURE_2D, f.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, f.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, f.t, 0); } return f; }
  setLayers(cs) { this.lastLayers = cs; if (!this.g) return; cs.forEach((c, i) => this.up('l' + i, c)); }
  up(k, c) { const g = this.g; g.bindTexture(g.TEXTURE_2D, this.T[k]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); }
  size(w, h, q) {
    w = Math.max(2, Math.round(w * q)); h = Math.max(2, Math.round(h * q)); if (w === this.W && h === this.H) return; this.W = w; this.H = h;
    this.cv.width = w; this.cv.height = h; this.S.width = w; this.S.height = h; this.E.width = w >> 1 || 1; this.E.height = h >> 1 || 1; this.L.width = w >> 2 || 1; this.L.height = h >> 2 || 1;
  }
  begin(cam) {                                                    // hand back three contexts, all drawing in world units
    const k = this.W / cam.w; for (const [c, d] of [[this.s, 1], [this.e, 2], [this.l, 4]]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 9999, 9999); c.setTransform(k / d, 0, 0, k / d, -cam.x * k / d, -cam.y * k / d); }
    this.e.globalCompositeOperation = this.l.globalCompositeOperation = 'lighter';
  }
  run(P, out, un, tx) {
    const g = this.g; g.useProgram(P.p); g.bindFramebuffer(g.FRAMEBUFFER, out ? out.f : null); g.viewport(0, 0, out ? out.w : this.W, out ? out.h : this.H);
    let i = 0; for (const k in tx) { if (!P.u[k]) continue; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tx[k]); g.uniform1i(P.u[k][0], i++); } g.activeTexture(g.TEXTURE0);
    for (const k in un) { const u = P.u[k]; if (!u) continue; const v = un[k]; if (u[1] === g.FLOAT) g.uniform1f(u[0], v); else if (u[1] === g.FLOAT_VEC2) g.uniform2fv(u[0], v); else if (u[1] === g.FLOAT_VEC3) g.uniform3fv(u[0], v); else g.uniform4fv(u[0], v); }
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  end(sky, post, skyQ) {
    if (!this.g) return this.flat(sky);
    if (this.lost) return; const { P, T, W, H } = this;
    this.up('S', this.S); this.up('E', this.E); this.up('L', this.L);
    const K = this.target('K', Math.round(W * skyQ), Math.round(H * skyQ)), a = this.target('a', W >> 2 || 1, H >> 2 || 1), b = this.target('b', W >> 2 || 1, H >> 2 || 1), c = this.target('c', W >> 4 || 1, H >> 4 || 1), d = this.target('d', W >> 4 || 1, H >> 4 || 1);
    this.run(P.sky, K, sky, { L0: T.l0, L1: T.l1, L2: T.l2 }); this.run(P.bright, a, {}, { E: T.E, K: K.t, S: T.S });
    this.run(P.blur, b, { d: [1.2 / a.w, 0] }, { T: a.t }); this.run(P.blur, a, { d: [0, 1.2 / a.h] }, { T: b.t });
    this.run(P.blur, c, { d: [1 / c.w, 0] }, { T: a.t }); this.run(P.blur, d, { d: [0, 1 / c.h] }, { T: c.t }); this.run(P.blur, c, { d: [2 / c.w, 0] }, { T: d.t }); this.run(P.blur, d, { d: [0, 2 / c.h] }, { T: c.t });
    this.run(P.final, null, post, { K: K.t, S: T.S, E: T.E, L: T.L, B1: a.t, B2: d.t });
  }
  flat(k) {                                                       // no WebGL2: simple sky, same game
    const c = this.c2, css = v => `rgb(${v.map(x => clamp(x, 0, 1) * 255 | 0)})`, g = c.createLinearGradient(0, 0, 0, this.H); g.addColorStop(0, css(k.top)); g.addColorStop(.5, css(k.mid)); g.addColorStop(1, css(k.bot));
    c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    if (k.hole[2]) { c.fillStyle = '#000'; c.beginPath(); c.arc((k.hole[0] / k.asp + .5) * this.W, (.5 - k.hole[1]) * this.H, k.hole[2] * this.H, 0, TAU); c.fill(); }
    const s = this.s; s.setTransform(1, 0, 0, 1, 0, 0); s.globalAlpha = 1; s.globalCompositeOperation = 'source-atop'; s.fillStyle = `rgba(8,6,30,${clamp(1 - k.amb[1], 0, .7)})`; s.fillRect(0, 0, this.W, this.H); s.globalCompositeOperation = 'source-over';
    c.drawImage(this.S, 0, 0); c.globalCompositeOperation = 'lighter'; c.drawImage(this.E, 0, 0, this.W, this.H); c.globalAlpha = .3; c.drawImage(this.L, 0, 0, this.W, this.H); c.globalAlpha = 1;
  }
}

// ---- time of day -------------------------------------------------------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const HOURS = [
  [0, '#050818', '#0c1436', '#1d2656', [.27, .31, .52], '#ffffff', '#2a3260'], [4.6, '#0b1236', '#2a2a60', '#5a3f74', [.34, .34, .52], '#ffb080', '#4a4478'], [6, '#2b3f80', '#b56a8c', '#ffb27c', [.66, .54, .6], '#ff9a5c', '#f0a08c'],
  [7.6, '#3f7fca', '#9cc4e6', '#ffe0b4', [.95, .87, .82], '#ffd9a0', '#fff0dc'], [10, '#2a7fd4', '#74bcf0', '#d8f0f6', [1.05, 1.03, 1], '#fff4d8', '#ffffff'], [14, '#2273cc', '#69b4ec', '#d2edf4', [1.06, 1.03, .98], '#fff2d0', '#ffffff'],
  [16.8, '#3a78be', '#d8b89a', '#ffd694', [1.02, .9, .76], '#ffd080', '#ffe6c0'], [18.4, '#34377e', '#cf5c78', '#ff9654', [.8, .58, .6], '#ff7a45', '#ff9a80'], [19.8, '#151a4c', '#5a3078', '#b8557a', [.46, .4, .6], '#ff6040', '#7a4a86'],
  [21.5, '#070b26', '#141a4a', '#2c3068', [.3, .33, .54], '#ffffff', '#30386c'], [24, '#050818', '#0c1436', '#1d2656', [.27, .31, .52], '#ffffff', '#2a3260']];
function skyState(W, cam, t) {
  const L = W.L, k = L.sky, asp = cam.w / cam.h, h = mod(W.hour, 24); let i = 0; while (HOURS[i + 1][0] <= h) i++;
  const A = HOURS[i], B = HOURS[i + 1], f = (h - A[0]) / (B[0] - A[0]), m = (n, conv = hex) => mixv(conv(A[n]), conv(B[n]), f), id = x => x;
  const tint = k.tint || [1, 1, 1], tv = v => v.map((x, j) => x * tint[j]), night = 1 - smooth(5.4, 7.2, h) + smooth(17.8, 19.6, h);
  const o = { t, asp, top: tv(m(1)), mid: tv(m(2)), bot: tv(m(3)), amb: tv(m(4, id)), sunC: m(5), cloudC: tv(m(6)), stars: night * (1 - (k.clouds || 0) * .5), clouds: k.clouds || 0, aurora: (k.aurora || 0) * night, neb: 0, n1: [0, 0, 0], n2: [0, 0, 0], back: k.back ? 1 : 0, night, comet: k.comet || 0, space: k.space || 0, flare: Math.max(W.flare, W.flareWarn * .5),
    sun: [0, 0, .05, 0], moon: [0, 0, .045, 0], planet: [0, 0, 0, 0], hole: [0, 0, 0, 0], cam: [(cam.x + cam.w / 2 - L.W / 2) / cam.h, -(cam.y + cam.h / 2 - L.H / 2) / cam.h], lay0: [0, 0, 0], lay1: [0, 0, 0], lay2: [0, 0, 0] };
  if (k.space) {
    o.top = hex(k.top); o.mid = hex(k.mid); o.bot = hex(k.bot); o.stars = k.stars; o.night = 1; o.amb = L.amb; o.sunC = [1, .9, .74]; if (W.flip) { o.amb = o.amb.map(x => x * .72); }
    if (k.neb) { o.neb = k.neb[0]; o.n1 = hex(k.neb[1]); o.n2 = hex(k.neb[2]); if (W.flip) [o.n1, o.n2] = [o.n2.map(x => x * .8), o.n1]; }
    if (k.planet) o.planet = k.planet; if (k.sun) o.sun = [...k.sun, .035, .8];
    if (L.name === 'Halo Station') { const r = clamp((W.hour - L.hours[0]) / (L.hours[1] - L.hours[0]), 0, 1); o.sun = [.86, lerp(.42, .8, smooth(0, .5, r)), .04, lerp(.55, 1, r)]; o.amb = L.amb.map((x, j) => x * lerp([.8, .66, .72][j], 1.12, smooth(0, .5, r))); }
    if (W.hole) o.hole = [((W.hole.x - cam.x) / cam.w - .5) * asp, .5 - (W.hole.y - cam.y) / cam.h, W.hole.r / cam.h, 1];
  } else {
    const d = (h - 6) / 12.6; if (d > -.06 && d < 1.06) o.sun = [.12 + .76 * d, .25 + .6 * Math.sin(clamp(d, -.06, 1.06) * Math.PI), .045 + .03 * (1 - Math.sin(clamp(d, 0, 1) * Math.PI)), (1 - (k.clouds || 0) * .35)];
    const n = mod(h - 18.6, 24) / 11.5; if (n < 1.05) o.moon = [.14 + .7 * n, .3 + .52 * Math.sin(clamp(n, 0, 1) * Math.PI), .05, smooth(0, .08, n) * smooth(1.05, .95, n)];
    [o.lay0, o.lay1, o.lay2] = L.lay.map(hex);
  }
  return o;
}
