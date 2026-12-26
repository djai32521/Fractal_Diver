/* shader.js — WebGL2 렌더러. ① 프랙탈 레이마칭(해상도 가변) ② 확대·보정 ③ 빛 조각과 물방울 ④ 잠수정(항상 원래 해상도)
 * GLSL의 map()은 sdf.js의 map()과 같은 식이다. 고칠 때는 둘을 함께 고친다. */
export const SDF = `
#define S 0.2
#define RM 0.72
uniform vec4 uS[6];   // 종류, a, b, 상태(0 껍질, 1 심장, 2 없음)
uniform vec4 uG[6];   // 틈 방향, 목 너비
uniform vec4 uH[6];   // 꼬임, 입구 너비, 거울, -
vec2 trap;
float bulb(vec3 p,float n,float ph){ vec3 z=p; float dr=1.,r=0.; trap=vec2(9.);
  for(int i=0;i<5;i++){ r=length(z); if(r>2.) break; trap=min(trap,vec2(r,abs(z.y)));
    float th=acos(clamp(z.y/max(r,1e-6),-1.,1.))*n+ph, fi=atan(z.x,z.z)*n, rp=pow(max(r,1e-6),n-1.); dr=rp*n*dr+1.;
    z=rp*r*vec3(sin(th)*sin(fi),cos(th),sin(th)*cos(fi))+p; }
  trap=clamp((trap-vec2(.55,.0))*vec2(2.1,1.6),0.,1.); return .5*log(max(r,1e-6))*r/dr; }
float menger(vec3 p,float w){ const float h=.735; p/=h; vec3 q=abs(p)-1.; float d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.),s=1.; trap=vec2(0.,1.);
  for(int i=0;i<3;i++){ vec3 a=mod(p*s,2.)-1.; s*=3.; vec3 r=abs(1.-3.*abs(a)); float c=(min(max(r.x,r.y),min(max(r.y,r.z),max(r.z,r.x)))-w)/s; if(c>d){ d=c; trap=vec2(float(i+1)/3.,.5); } trap.y=min(trap.y,min(r.x,min(r.y,r.z))*.5+.15*float(i)); }
  return d*h; }
float box(vec3 p,float sc,float mr){ float K=(2.*(sc+1.))/(sc-1.)/.76; p*=K; vec3 z=p; float dr=1.; trap=vec2(9.);
  for(int i=0;i<8;i++){ z=clamp(z,-1.,1.)*2.-z; float r2=dot(z,z); if(i<5) trap=min(trap,vec2(r2,abs(z.x))); float k=clamp(1./max(r2,1e-9),1.,1./mr); z=z*k*sc+p; dr=dr*k*sc+1.; }
  trap=clamp(vec2(sqrt(trap.x)*.75,trap.y*1.4),0.,1.); return (length(z)-2.)/dr/K; }
float kifs(vec3 p,float a,float K,float oz,float q){ p/=K; float c=cos(a),s=sin(a),k=1.; trap=vec2(9.);
  for(int i=0;i<7;i++){ p=abs(p); if(p.x<p.y) p.xy=p.yx; if(p.x<p.z) p.xz=p.zx; if(p.y<p.z) p.yz=p.zy; p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y); p=p*2.-vec3(1.,1.,oz); k*=2.; if(i<4) trap=min(trap,vec2(length(p)*.5,abs(p.z)+.2*float(i))); }
  trap=clamp(trap*.9,0.,1.); return (length(p)-q)/k*K; }
float fractal(vec3 p,vec4 s){ float r=length(p),d; int t=int(s.x+.5);
  if(t==0) d=bulb(p,s.y,s.z); else if(t==1) d=menger(p,s.y); else if(t==2) d=box(p,s.y,s.z); else d=kifs(p,s.y,.8,t==3?.5:1.,t==3?1.5:1.7);
  return min(max(d,r-1.25),r-RM); }
float gapAng,gapU;
float gapDist(vec3 p,float r,int i){ vec3 g=uG[i].xyz; float at=uG[i].w,tw=uH[i].x,u=log(r/.8);
  if(tw!=0.){ float a=tw*u,c=cos(a),s=sin(a); p.xz=vec2(c*p.x+s*p.z,c*p.z-s*p.x); }
  bool fake=false; if(uH[i].z>.5){ fake=p.x*g.x<0.||p.y*g.y<0.; p.xy=abs(p.xy)*vec2(g.x<0.?-1.:1.,g.y<0.?-1.:1.); }
  float ang=atan(length(cross(p,g)),dot(p,g)),w=smoothstep(.04,.34,abs(u)); vec3 q=p/r*24.; float n=.5+.5*sin(q.x+u*9.)*sin(q.y)*sin(q.z);
  float al=mix(at,uH[i].y,w)+.035*n*w,d=r*sin(clamp(al-ang,-1.5,1.5))*.7/sqrt(1.+tw*tw); gapAng=ang; gapU=u; if(fake){ d=min(d,r-.93); gapAng=9.; } return d; }
float cellR,cellSc; bool isWall; int cellI;
float map(vec3 p){ float r=length(p),sc=1.; int id=0;
  for(int i=0;i<2;i++) if(r>RM){ p*=S; r*=S; sc/=S; id--; }
  for(int i=0;i<2;i++) if(r<RM*S){ p/=S; r/=S; sc*=S; id++; }
  bool wall=r>=.35; int i=clamp(id+2+(wall?0:1),0,5); float other=max(wall?r-.25:.45-r,.05),d; vec4 s=uS[i]; cellSc=sc; isWall=wall; cellI=i;
  if(s.w>1.5) return min(wall?1.:.35,other)*sc;
  vec3 z; float R; if(wall){ z=p*.58/(r*r); R=r; } else { z=p/S; R=r/S; p=z; }
  cellR=R; d=fractal(z,s);
  if(wall){ float rr=.58/r; d=min(d,rr-.83); d=d>0.?r*d/(rr+d):d*r/rr; }
  if(s.w<.5) d=max(d,gapDist(p,R,i));
  if(!wall) d*=S; return min(d,other)*sc; }
`;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform float uFoc,uTime,uR,uDark,uPing,uWarm; uniform int uSteps;
uniform vec3 uCam,uF,uX,uY,uSub,uFog,uFog2,uA,uB,uC,uL,uSun;
uniform vec4 uBA[4],uBB[4];
out vec4 o;
${SDF}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.y,uRes.x*1.2); vec3 rd=normalize(uF*uFoc+uv.x*uX+uv.y*uY),ro=uCam;
  float pix=1.3/(min(uRes.y,uRes.x*1.2)*uFoc),t=0.,far=uR*9.,d=0.; int n=0; bool hit=false;
  for(int i=0;i<200;i++){ if(i>=uSteps) break; d=map(ro+rd*t); n=i; if(d<t*pix*.8+uR*2e-5){ hit=true; break; } t+=d*.92; if(t>far) break; }
  float dep=t/uR; vec3 up=vec3(0.,1.,0.); float hz=.5+.5*rd.y; vec3 fog=mix(uFog2,uFog,smoothstep(.0,1.,hz)),col=fog;
  if(!hit&&t<far) hit=true;
  if(hit&&t<far){
    vec3 p=ro+rd*t; map(p); vec2 tr=trap; bool wall=isWall; float ga=gapAng,gu=gapU,kind=uS[cellI].w; if(kind>.5) ga=9.;
    float e=max(t*pix*1.4,uR*4e-4),ao=0.; vec3 nn=vec3(0.);
    for(int i=0;i<5;i++){ vec3 k=i==0?vec3(1.,-1.,-1.):i==1?vec3(-1.,-1.,1.):i==2?vec3(-1.,1.,-1.):vec3(1.); vec3 q; float h; if(i<4){ q=p+k*e; } else { h=uR*.05; q=p+normalize(nn)*h; } float v=map(q); if(i<4) nn+=k*v; else ao=clamp(v/h,0.,1.); }
    nn=normalize(nn); if(dot(nn,rd)>0.) nn=normalize(nn-rd*dot(nn,rd)*1.02);
    vec3 alb=mix(uA,uB,smoothstep(.3,.95,tr.x)); alb=mix(alb,uC,smoothstep(.62,.0,tr.y)*.55);
    float occ=(1.-.6*float(n)/float(uSteps))*mix(.35,1.,ao);
    vec3 ls=uSub-p; float ld=length(ls); ls/=ld; float head=pow(max(dot(nn,ls),0.),.8)/(1.+3.5*ld*ld/(uR*uR));
    float key=max(dot(nn,uSun),0.),sky=.5+.5*nn.y; float am=1.-uDark;
    vec3 li=(mix(uFog2,uFog,.25+sky*.75)*.95+uL*key*.95)*occ*am+uL*head*mix(.55,1.6,uDark)*mix(.6,1.,ao);
    col=alb*li; float fr=pow(1.-max(dot(nn,-rd),0.),4.); col+=fog*fr*.35*occ*am;
    if(ga<1.){ float g=exp(-gu*gu*26.)*smoothstep(.55,.2,ga); col=mix(col,uL*(.55+.45*sin(gu*70.+uTime*3.)),g*.75*mix(1.,.6,uDark)); }
    if(kind>.5&&kind<1.5) col=mix(col,uL*(.75+.5*smoothstep(.2,.9,tr.x)),.72);
    float pr=abs(ld-uPing*uR); col+=uL*smoothstep(.16,0.,pr/uR)*(.10+uDark*.5)*max(0.,1.-uPing/3.2)*step(.001,uPing);
    float f=1.-exp(-pow(dep*mix(.27,.5,uDark),1.6)); col=mix(col,fog,f);
  }
  for(int i=0;i<4;i++){ if(uBA[i].w<=0.) continue; vec3 a=uBA[i].xyz,b=uBB[i].xyz-a; float L=length(b); b/=L; vec3 w=a-ro; float bd=dot(b,rd),k=1.-bd*bd; float s=clamp((dot(w,rd)*bd-dot(w,b))/max(k,1e-4),0.,L),tt=max(dot(w+b*s,rd),0.); float q=length(w+b*s-rd*tt),wd=uR*(.05+.16*s/L); float v=smoothstep(t+uR*.12,t-uR*.02,tt)*(1.-s/L)*smoothstep(uR*.1,uR*.7,tt); float st=.72+.28*sin(s/L*26.+uTime*uBB[i].w); col=mix(col,uL,clamp(uBA[i].w*v*st/(1.+q*q/(wd*wd)*3.),0.,.9)); }
  col=mix(vec3(dot(col,vec3(.3,.59,.11))),col*1.1,1.26); o=vec4(sqrt(clamp(col,0.,1.)),1./(1.+dep)); }`;
const FS2 = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uRes,uTR; uniform float uFlash,uFade; uniform vec3 uTint; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy/uRes,e=1./uTR; vec3 c=texture(uT,u).rgb,b=(texture(uT,u+vec2(e.x,0.)).rgb+texture(uT,u-vec2(e.x,0.)).rgb+texture(uT,u+vec2(0.,e.y)).rgb+texture(uT,u-vec2(0.,e.y)).rgb)*.25;
  c=clamp(c+(c-b)*.45,0.,1.); vec2 q=u-.5; c*=1.-dot(q,q)*.42; c=mix(c,uTint,uFlash); c*=1.-uFade; o=vec4(c,1.); }`;
/* 빛 조각·표지판·물방울: 화면을 향한 네모 */
const VSQ = `#version 300 es
in vec2 c; in vec4 aP; in vec4 aQ; in vec4 aC; uniform vec3 uCam,uF,uX,uY; uniform float uFoc,uR; uniform vec2 uRes; out vec2 v; out vec4 col; flat out float id; out float dep; out vec2 suv;
void main(){ vec3 d=aP.xyz-uCam; float z=dot(d,uF); vec2 q=vec2(dot(d,uX),dot(d,uY))*uFoc; float s=aP.w*uFoc,cs=cos(aQ.y),sn=sin(aQ.y); vec2 cc=vec2(c.x*cs-c.y*sn,c.x*sn+c.y*cs); vec2 k=min(uRes.y,uRes.x*1.2)/uRes; v=c; id=aQ.x; col=aC; dep=length(d)/uR; vec4 P=vec4((q+cc*s)*k,0.,z); if(z<uR*.01) P=vec4(2.,2.,0.,1.); suv=P.xy/P.w*.5+.5; gl_Position=P; }`;
const FSQ = `#version 300 es
precision highp float; in vec2 v; in vec4 col; flat in float id; in float dep; in vec2 suv; uniform sampler2D uT,uA; uniform float uFogK; uniform vec3 uFog; out vec4 o;
void main(){ float dz=1./max(texture(uT,suv).a,.004)-1.; float vis=smoothstep(-.02,.03,dz*1.012-dep); if(vis<=0.) discard; vec4 c;
  if(id<.5){ float r=length(v); c=vec4(col.rgb,col.a*smoothstep(1.,.2,r)); } else { vec2 u=vec2((v.x*.5+.5+floor(id-1.+.5))/8.,.5-v.y*.5); c=texture(uA,u); c.rgb/=max(c.a,.01); c.rgb*=col.rgb; c.a*=col.a; }
  c.rgb=mix(c.rgb,uFog,(1.-exp(-dep*dep*uFogK))*.7); o=vec4(c.rgb,1.)*c.a*vis; }`;
/* 잠수정: 자기만의 작은 거리 함수 */
const FSS = `#version 300 es
precision highp float; uniform vec2 uRes; uniform float uFoc,uTime,uDark,uHurt,uSq; uniform vec3 uCam,uF,uX,uY,uSx,uSy,uSz,uFog,uFog2,uL,uSun; out vec4 o; float m;
float cap(vec3 p,float h,float r){ p.z-=clamp(p.z,-h,h); return length(p)-r; }
float sm(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float M(vec3 p){ vec3 q=p; q.y*=1.06; float d=cap(q,.38,.52); m=1.; if(abs(p.y+.02)<.045&&d<.05) m=3.;
  float e=length(p-vec3(0.,.44,.12))-.30; d=sm(d,e,.08);
  float g=length(p-vec3(0.,.02,.74))-.40; if(g<d){ d=g; m=2.; }
  float ri=length(vec2(length(p.xy-vec2(0.,.02))-.40,p.z-.72))-.055; if(ri<d){ d=ri; m=4.; }
  vec3 w=vec3(abs(p.x),p.yz); float po=length(vec2(length(vec2(w.y-.10,w.z-.05))-.17,w.x-.515))-.045; if(po<d){ d=po; m=4.; } float pg=max(length(w-vec3(.40,.10,.05))-.19,.0-w.x); if(pg<d){ d=pg; m=2.; }
  vec3 f=vec3(abs(p.x),p.y,p.z+.62); vec3 b=abs(f-vec3(.52,-.02,.0))-vec3(.24,.03,.16-.25*(f.x-.4)); float fi=length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.02; vec3 b2=abs(p-vec3(0.,.52,-.66))-vec3(.03,.24,.15); fi=min(fi,length(max(b2,0.))+min(max(b2.x,max(b2.y,b2.z)),0.)-.02); if(fi<d){ d=fi; m=5.; }
  float ro=length(vec2(length(p.xy)-.33,(p.z+1.02)*.7))-.05; if(ro<d){ d=ro; m=4.; } float a=uTime*14.; vec2 pr=vec2(cos(a)*p.x+sin(a)*p.y,cos(a)*p.y-sin(a)*p.x); pr=abs(pr); if(pr.x<pr.y) pr=pr.yx; float bl=max(max(pr.y-.055,pr.x-.30),abs(p.z+1.02)-.025); if(bl<d){ d=bl; m=6.; }
  float pe=max(length(p.xy-vec2(0.,.44))-.05,abs(p.y-.82)-.0); vec3 ps=p-vec3(0.,.44,.12); float per=max(length(ps.xz)-.045,abs(ps.y-.34)-.14); if(per<d){ d=per; m=4.; } float la=length(p-vec3(0.,-.46,.52))-.13; if(la<d){ d=la; m=7.; } return d; }
void main(){ vec2 uv=(gl_FragCoord.xy*2.-uRes)/min(uRes.y,uRes.x*1.2); vec3 w=normalize(uF*uFoc+uv.x*uX+uv.y*uY),rd=vec3(dot(w,uSx),dot(w,uSy),dot(w,uSz)),ro=uCam;
  float b=dot(ro,rd),c=dot(ro,ro)-1.7,h=b*b-c; if(h<0.) discard; h=sqrt(h); float t=max(-b-h,0.),t1=-b+h,d=1.; float mn=9.; for(int i=0;i<56;i++){ d=M(ro+rd*t); mn=min(mn,d/max(t,.1)); if(d<.0015*t||t>t1) break; t+=d*.85; }
  float pix=1.5/(min(uRes.y,uRes.x*1.2)*uFoc); if(t>t1){ float a=smoothstep(pix*2.,0.,mn)*.7; if(a<.02) discard; o=vec4(vec3(.09,.10,.18)*a,a); return; }
  vec3 p=ro+rd*t; M(p); float id=m; vec2 e=vec2(.003,0.); vec3 n=normalize(vec3(M(p+e.xyy)-M(p-e.xyy),M(p+e.yxy)-M(p-e.yxy),M(p+e.yyx)-M(p-e.yyx)));
  vec3 al=id<1.5?vec3(1.,.70,.07):id<2.5?vec3(.10,.30,.42):id<3.5?vec3(1.,.97,.88):id<4.5?vec3(.93,.90,.82):id<5.5?vec3(.93,.25,.16):id<6.5?vec3(.35,.33,.36):vec3(1.,.98,.8);
  vec3 su=vec3(dot(uSun,uSx),dot(uSun,uSy),dot(uSun,uSz)),up=vec3(uSx.y,uSy.y,uSz.y); float k=max(dot(n,su),0.),sk=.5+.5*dot(n,up),fr=pow(1.-max(dot(n,-rd),0.),3.);
  vec3 col=al*(mix(uFog2,uFog,sk)*.55+.22+uL*k*.62)*mix(1.,.5,uDark); vec3 hv=normalize(su-rd); col+=pow(max(dot(n,hv),0.),id<2.5&&id>1.5?70.:28.)*(id<2.5&&id>1.5?.9:.28)*uL; col+=fr*uFog*.3*mix(1.,.3,uDark); if(id>1.5&&id<2.5) col+=vec3(1.,.75,.35)*.28*(1.-fr); if(id>6.5) col=vec3(1.,.97,.8)*1.1;
  col=mix(col,vec3(1.,.25,.15),uHurt*.55); o=vec4(sqrt(clamp(col,0.,1.)),1.); }`;

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** 컴파일을 기다리는 동안 화면이 멈추지 않게 비동기로 확인한다 */
export async function createRenderer(canvas, atlas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false }); if (!gl) throw new Error("webgl2");
  const par = gl.getExtension("KHR_parallel_shader_compile"), mk = (v, f) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); return { p, sh, u: {} }; };
  const P = [mk(VS, FS), mk(VS, FS2), mk(VSQ, FSQ), mk(VS, FSS)], t0 = performance.now();
  if (par) while (!P.every((x) => gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR))) { if (performance.now() - t0 > 60000) break; await new Promise((r) => setTimeout(r, 30)); }
  for (const x of P) { if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) throw new Error("shader: " + (gl.getProgramInfoLog(x.p) || "") + x.sh.map((s) => gl.getShaderInfoLog(s)).join(" ").slice(0, 600)); const n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(x.p, i), k = a.name.replace("[0]", ""); x.u[k] = gl.getUniformLocation(x.p, a.name); } }
  const [A, B, Qd, Sb] = P, tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const vao = (pr) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, tri); const l = gl.getAttribLocation(pr.p, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return v; }, vA = vao(A), vB = vao(B), vS = vao(Sb);
  const vQ = gl.createVertexArray(), cb = gl.createBuffer(), ib = gl.createBuffer(), MAXQ = 420, inst = new Float32Array(MAXQ * 12); gl.bindVertexArray(vQ); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); let l = gl.getAttribLocation(Qd.p, "c"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); ["aP", "aQ", "aC"].forEach((n, i) => { l = gl.getAttribLocation(Qd.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(l, 1); });
  const tex = gl.createTexture(), fb = gl.createFramebuffer(), at = gl.createTexture(); let tw = 0, th = 0;
  gl.bindTexture(gl.TEXTURE_2D, at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const size = (w, h) => { if (w === tw && h === th) return; tw = w; th = h; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); };
  const cam = (u, v, w, h) => { gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uFoc, v.foc); gl.uniform3fv(u.uF, v.f); gl.uniform3fv(u.uX, v.x); gl.uniform3fv(u.uY, v.y); };
  /** v = 카메라와 세계 상태, scale = 해상도 배율, steps = 최대 걸음 */
  function draw(v, scale, steps) {
    const W = canvas.width, H = canvas.height, w = Math.max(16, Math.round(W * scale)), h = Math.max(16, Math.round(H * scale)); size(w, h); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(A.p); let u = A.u; cam(u, v, w, h); gl.uniform3fv(u.uCam, v.cam); gl.uniform1i(u.uSteps, steps); const f = (k, x) => gl.uniform1f(u[k], x), c = (k, x) => gl.uniform3fv(u[k], x);
    f("uTime", v.time % 600); f("uR", v.R); f("uDark", v.dark); f("uPing", v.ping); c("uSub", v.sub); c("uFog", v.fog); c("uFog2", v.fog2); c("uA", v.A); c("uB", v.B); c("uC", v.C); c("uL", v.L); c("uSun", v.sun);
    gl.uniform4fv(u.uS, v.uS); gl.uniform4fv(u.uG, v.uG); gl.uniform4fv(u.uH, v.uH); gl.uniform4fv(u.uBA, v.bA); gl.uniform4fv(u.uBB, v.bB); gl.bindVertexArray(vA); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(B.p); u = B.u; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uT, 0); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uTR, w, h); f("uFlash", v.flash); f("uFade", v.fade); c("uTint", v.tint); gl.bindVertexArray(vB); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const q = v.quads.slice(0, MAXQ); if (q.length) { q.forEach((a, i) => inst.set(a, i * 12)); gl.useProgram(Qd.p); u = Qd.u; cam(u, v, W, H); gl.uniform3fv(u.uCam, v.cam); f("uR", v.R); f("uFogK", v.dark > 0.5 ? 0.05 : 0.09); c("uFog", v.fog.map(Math.sqrt)); gl.uniform1i(u.uT, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, at); gl.uniform1i(u.uA, 1); gl.bindVertexArray(vQ); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst.subarray(0, q.length * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.length); }
    if (v.showSub) { const d = sub3(v.sub, v.cam), z = dot(d, v.f), r = v.size * 1.35; if (z > r * 0.2) { const m = Math.min(H, W * 1.2), sx = (dot(d, v.x) * v.foc / z) * m / 2 + W / 2, sy = (dot(d, v.y) * v.foc / z) * m / 2 + H / 2, sr = Math.ceil((r * v.foc / Math.max(z - r, r * 0.3)) * m / 2);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(sx - sr), Math.floor(sy - sr), sr * 2, sr * 2); gl.useProgram(Sb.p); u = Sb.u; cam(u, v, W, H); const o = sub3(v.cam, v.sub).map((x) => x / v.size); gl.uniform3f(u.uCam, dot(o, v.sx), dot(o, v.sy), dot(o, v.sz)); c("uSx", v.sx); c("uSy", v.sy); c("uSz", v.sz); c("uFog", v.fog); c("uFog2", v.fog2); c("uL", v.L); c("uSun", v.sun); f("uTime", v.time % 600); f("uDark", v.dark); f("uHurt", v.hurt); gl.bindVertexArray(vS); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); } }
    gl.bindVertexArray(null);
  }
  /** 검증용: 같은 점들을 셰이더로 계산해 돌려준다 */
  function probe(pts, v) {
    if (!gl.getExtension("EXT_color_buffer_float")) return null; const N = pts.length / 3, pr = mk(VS, `#version 300 es
precision highp float; precision highp int; uniform sampler2D uP; out vec4 o; ${SDF}
void main(){ vec3 p=texelFetch(uP,ivec2(int(gl_FragCoord.x),0),0).xyz; o=vec4(map(p),0.,0.,1.); }`); if (!gl.getProgramParameter(pr.p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(pr.sh[1]));
    const T = (d) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 1, 0, gl.RGBA, gl.FLOAT, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; }, d = new Float32Array(N * 4); for (let i = 0; i < N; i++) d.set(pts.slice(i * 3, i * 3 + 3), i * 4);
    const out = T(null), src = T(d), F = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); gl.viewport(0, 0, N, 1); gl.disable(gl.BLEND); gl.useProgram(pr.p); gl.uniform1i(gl.getUniformLocation(pr.p, "uP"), 0); for (const k of ["uS", "uG", "uH"]) gl.uniform4fv(gl.getUniformLocation(pr.p, k), v[k]); const va = vao(pr); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, 0, 3); const o = new Float32Array(N * 4); gl.readPixels(0, 0, N, 1, gl.RGBA, gl.FLOAT, o); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return Array.from({ length: N }, (_, i) => o[i * 4]);
  }
  const ri = gl.getExtension("WEBGL_debug_renderer_info");
  return { gl, draw, probe, compileMs: performance.now() - t0, gpu: ri ? gl.getParameter(ri.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
}
