/* =====================================================================
   8. POST — WebGL: volumetric sky, shutter blur, depth of field, distortion,
   bloom, lens, grade
   ===================================================================== */
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS_SKY = `precision highp float;varying vec2 v;uniform vec4 uWn;uniform vec4 uM;uniform vec4 uC;uniform vec4 uP;uniform vec4 uF;uniform vec4 uV;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){ // uM moon x,y,r,intensity  uC horizon,roll,yaw,camx  uP time,red,dawn,storm  uF flash,x,cool,_  uV vortex x,y,k,_
 vec2 q=uWn.xy+vec2(v.x,1.-v.y)*uWn.zw-vec2(960.,540.);float c=cos(-uC.y),s=sin(-uC.y);q=mat2(c,s,-s,c)*q+vec2(960.,540.);
 float e=(uC.x-q.y)/1080.,ee=max(e,0.);float k=1./(ee+.2);
 vec2 sp=q;vec2 d=(q-uV.xy)*vec2(1.,2.1);float R=length(d)/1080.;float a=uV.z*(1.9/(R+.22)+uP.x*.35/(R+.3));float ca=cos(a),sa=sin(a);if(uV.z>.001)sp=uV.xy+(mat2(ca,sa,-sa,ca)*d)/vec2(1.,2.1);
 float e2=uV.z>.001?mix(ee,max((uC.x-sp.y)/1080.,0.),min(1.,uV.z)*exp(-R*1.4)):ee;float k2=1./(e2+.2);
 vec2 cp=vec2(((sp.x-960.)/1080.)*k2*1.15+uC.z*2.2+uC.w*.00016*k2,k2*1.9)+vec2(uP.x*.035,uP.x*.012);
 float w=fb(cp*.9+4.);float f=fb(cp*1.5+w*1.3);float dn=smoothstep(.36,.78,f);
 vec2 md=q-uM.xy;float m=length(md)/uM.z;float mg=exp(-max(m-1.,0.)*1.15);
 vec3 hot=mix(vec3(.62,.09,.075),vec3(.3,.42,.56),uP.z);
 vec3 sky=mix(vec3(.016,.014,.03),mix(vec3(.21,.045,.062),vec3(.2,.23,.29),uP.z),exp(-ee*(2.6-uP.z)));
 sky+=hot*mg*.34*uM.w;sky+=hot*exp(-m*.42)*.12*uM.w;
 float disc=smoothstep(1.012,.985,m),cr=0.,limb=0.;if(m<1.02){vec2 mu=md/uM.z;cr=fb(mu*2.6+7.)*.62+fb(mu*7.+2.)*.38;limb=sqrt(max(0.,1.-m*m));}
 vec3 mc=mix(vec3(.93,.2,.12),vec3(.74,.8,.88),uP.z*.85)*(.42+.95*smoothstep(.25,.72,cr))*(.5+.5*limb);
 sky=mix(sky,mc*1.12*uM.w+sky*(1.-uM.w),disc);
 float cov=dn*mix(.5,.95,clamp(uP.w,0.,1.))*smoothstep(-.02,.1,e)*(1.-.55*disc);
 vec3 lit=mix(vec3(.05,.03,.05),hot*.62,mg*.8*uM.w)+vec3(.13,.02,.03)*uP.y+hot*.12*exp(-ee*3.);
 float ed=smoothstep(.36,.5,f)-smoothstep(.5,.8,f);lit+=hot*ed*mg*.55*uM.w;
 sky=mix(sky,lit*(.45+.8*(1.-f)),cov);
 sky+=vec3(.12,.24,.42)*uF.z*(.16*dn+.05);
 float fl=uF.x*(exp(-pow((q.x/1920.-uF.y)*2.6,2.))*.9+.12);sky+=vec3(.5,.62,.95)*fl*(.18+dn*.85);
 sky+=vec3(.55,.03,.06)*uV.z*exp(-R*1.5)*(.2+.9*dn*dn);sky*=1.-.8*min(1.,uV.z)*exp(-R*R*26.);
 if(e<.24){float mx=(q.x-960.)/1080.+uC.z*1.3+uC.w*.00006;float rg=.035+.13*fb(vec2(mx*1.7+20.,1.))*(.6+.8*n(vec2(mx*.8+3.,5.)));rg+=.016*n(vec2(mx*19.,2.));float mt=smoothstep(rg+.004,rg-.004,e);
 vec3 mcx=mix(mix(vec3(.125,.03,.045),vec3(.15,.175,.22),uP.z),mix(vec3(.3,.07,.075),vec3(.34,.38,.44),uP.z),smoothstep(rg,-.01,e));sky=mix(sky,mcx,mt*.94);}
 if(e<0.)sky*=exp(e*5.);
 gl_FragColor=vec4(sky,1.);}`;
/* geometry shared by the lens passes: which depth does a scenery pixel lie at? road below the horizon, city above */
const GEO = `precision highp float;varying vec2 v;uniform vec4 uG0,uG1;uniform vec2 uG2;uniform vec4 uWn;
vec2 flat_(vec2 p){float c=cos(uG1.x),s=sin(uG1.x);vec2 d=p-vec2(960.,540.)-uG2;return vec2(c*d.x+s*d.y,-s*d.x+c*d.y)+vec2(960.,540.);}
float dep(vec2 q){float g=q.y-uG0.x;return g>.5?min(-uG0.y*uG0.z/g,uG1.y):uG1.y;}
float coc(vec2 q){float z=dep(q);return uG1.z*abs(z-uG0.w)/z;}`;
/* shutter: every scenery pixel is averaged along the path it travelled while the frame was exposed */
const FS_MOT = GEO + `uniform sampler2D uB;uniform vec4 uV0,uV1;uniform vec2 uV2;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 p=uWn.xy+vec2(v.x,1.-v.y)*uWn.zw,q=flat_(p);float z=dep(q),s=uG0.z/z,rd=uV0.w-uV0.z/z+uV0.y*(q.x-960.)/uG0.z;
 vec2 m=vec2(s*(uV0.x+uV0.y*(z-uG0.w))+(q.x-960.)*rd,uV1.x-uV1.y*s+(q.y-uG0.x)*rd);float c=cos(uG1.x),n=sin(uG1.x);m=vec2(c*m.x-n*m.y,n*m.x+c*m.y)+uV1.z*vec2(540.-p.y,p.x-960.)+uV2;
 float l=length(m);if(l>190.)m*=190./l;if(l<1.){gl_FragColor=texture2D(uB,v);return;}
 vec4 a=vec4(0.);float j=h(gl_FragCoord.xy)-.5;for(int i=0;i<11;i++){vec2 o=m*((float(i)+j)/11.-.4545);a+=texture2D(uB,v+vec2(o.x/uWn.z,-o.y/uWn.w));}gl_FragColor=a/11.;}`;
/* depth of field: a separable blur whose width follows the circle of confusion of each pixel */
const FS_DOF = GEO + `uniform sampler2D uB,uS;uniform vec2 uD;uniform float uM;
void main(){float c=coc(flat_(uWn.xy+vec2(v.x,1.-v.y)*uWn.zw));vec3 a=vec3(0.);float w=0.;
 for(int i=-4;i<=4;i++){float f=float(i)/4.;vec2 u=v+uD*f*c;float g=exp(-f*f*1.7);vec4 b=texture2D(uB,u);a+=(uM>.5?b.rgb+texture2D(uS,u).rgb*(1.-b.a):b.rgb)*g;w+=g;}gl_FragColor=vec4(a/w,1.);}`;
const FS_COMP = GEO + `uniform sampler2D uC,uB,uD,uS;uniform vec4 uH[4];uniform vec4 uL[2];uniform vec4 uZ;uniform float uT,uK,uQ;
void main(){vec2 p=uWn.xy+vec2(v.x,1.-v.y)*uWn.zw;vec2 o=vec2(0.);
 for(int i=0;i<4;i++){if(uH[i].w!=0.){vec2 d=p-uH[i].xy;float L=length(d)+.01;float w=26.+uH[i].z*.16;float k=(L-uH[i].z)/w;o-=d/L*exp(-k*k)*uH[i].w;}}
 for(int i=0;i<2;i++){if(uL[i].w!=0.){vec2 d=p-uL[i].xy;float r=length(d)/uL[i].z;float g=uL[i].w*exp(-r*r*1.6);o+=d*g*.9+vec2(-d.y,d.x)*g*.55;}}
 if(uZ.w>0.){vec2 d=(p-uZ.xy)/vec2(uZ.z,uZ.z*1.5);float g=uZ.w*exp(-dot(d,d));o+=g*vec2(sin(p.y*.055+uT*11.)+sin(p.y*.021-uT*7.+p.x*.013),.5*sin(p.x*.05+uT*9.));}
 vec2 rm=min(p-uWn.xy,uWn.xy+uWn.zw-p)/(abs(o)+1.);o*=clamp(min(rm.x,rm.y),0.,1.);p+=o;vec2 u=vec2((p.x-uWn.x)/uWn.z,1.-(p.y-uWn.y)/uWn.w);vec4 c=texture2D(uC,u);if(uK<.5){gl_FragColor=vec4(c.rgb,1.);return;}
 vec4 b=texture2D(uB,u);vec3 g=b.rgb+texture2D(uS,u).rgb*(1.-b.a);if(uQ>.5)g=mix(g,texture2D(uD,u).rgb,smoothstep(.7,2.6,coc(flat_(p))));
 gl_FragColor=vec4(c.rgb+g*(1.-c.a),1.);}`;
/* a whip pan streaks the whole picture, performers included */
const FS_WHIP = `precision highp float;varying vec2 v;uniform sampler2D uC;uniform vec2 uD;void main(){vec3 a=vec3(0.);for(int i=0;i<8;i++)a+=texture2D(uC,v+uD*((float(i)+.5)/8.-.5)).rgb;gl_FragColor=vec4(a/8.,1.);}`;
const FS_BRT = `precision mediump float;varying vec2 v;uniform sampler2D uC;uniform vec2 uD;void main(){vec3 c=(texture2D(uC,v+uD*vec2(1.,1.)).rgb+texture2D(uC,v+uD*vec2(-1.,1.)).rgb+texture2D(uC,v+uD*vec2(1.,-1.)).rgb+texture2D(uC,v+uD*vec2(-1.,-1.)).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.46,1.,l),1.);}`;
const FS_BLR = `precision mediump float;varying vec2 v;uniform sampler2D uC;uniform vec2 uD;void main(){vec3 c=texture2D(uC,v).rgb*.227;c+=(texture2D(uC,v+uD*1.3846).rgb+texture2D(uC,v-uD*1.3846).rgb)*.3162;c+=(texture2D(uC,v+uD*3.2308).rgb+texture2D(uC,v-uD*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}`;
/* the grade takes colour out of the picture but keeps ZERO's: this says how much of his colour a pixel has (blue minus red, turned with PAINT) */
const KEEP = TURN.z ? `dot(c,vec3(${[-1, 0, 1].map((k, i) => { const a = (TURN.z.to - TURN.z.from) * TAU; return (TURN.z.s * (k * Math.cos(a) + [1, -2, 1][i] / Math.sqrt(3) * Math.sin(a))).toFixed(4); })}))` : 'c.b-c.r';
const FS_FIN = blur => `precision highp float;varying vec2 v;uniform sampler2D uC,uB1,uB2,uB3;uniform vec4 uWn;uniform vec4 uA;uniform vec4 uG;uniform vec4 uW;uniform vec4 uR;uniform float uT,uI;
// uA mbx,mby,radial,ca  uG sat,red,cool,dawn  uW white,fade,bloom,vig  uR grain,bar,_,_
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 p=uWn.xy+vec2(v.x,1.-v.y)*uWn.zw;vec2 q=p-uWn.xy-uWn.zw*.5;
 vec2 m=uA.xy+q*uA.z;vec2 ab=q*(.0016+uA.w*.011);vec3 c;float al=dot(ab,ab);
${blur ? '' : ' vec2 d=vec2(ab.x/uWn.z,-ab.y/uWn.w);c=vec3(texture2D(uC,v+d).r,texture2D(uC,v).g,texture2D(uC,v-d).b);'}
${blur ? ` {vec3 s=vec3(0.),ws=vec3(0.);float jt=(h(p+uT)-.5)*.1,sp=step(1.,al);for(int i=0;i<9;i++){float f=float(i)/8.-.5;vec2 o=m*(f+jt)-ab*f*2.*sp;vec3 wt=mix(vec3(1.),vec3(.56-f,1.12-2.*abs(f),.56+f),sp);s+=texture2D(uC,v+vec2(o.x/uWn.z,-o.y/uWn.w)).rgb*wt;ws+=wt;}c=s/ws;}` : ''}
 if(uI<.5){
 vec3 b=texture2D(uB1,v).rgb*.55+texture2D(uB2,v).rgb*.62+texture2D(uB3,v).rgb*.6;c+=b*uW.z;
 float l=dot(c,vec3(.3,.55,.15));float kb=smoothstep(.06,.32,${KEEP});
 c=mix(mix(vec3(l)*vec3(.86,.96,1.1),c,max(uG.x,kb*(1.-step(.24,uG.x)*(1.-uG.x)))),c,uG.x);
 c=mix(c,vec3(l*1.25+c.r*.2,l*.42+c.g*.1,l*.44+c.b*.12),uG.y*(1.-kb));
 c=mix(c,c*vec3(.84,1.,1.22)+vec3(0.,.004,.014),uG.z*.8);c=mix(c,vec3(l)*vec3(.88,.98,1.1)*1.16+c*.12,uG.w*.7);
 c=mix(c,.7+.3*(1.-exp(-(c-.7)/.3)),step(.7,c));c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.3);float vg=dot(q/(${TALL ? 'uWn.zw*vec2(.78,.62)' : 'vec2(1180.,820.)'}),q/(${TALL ? 'uWn.zw*vec2(.78,.62)' : 'vec2(1180.,820.)'}));c*=1.-uW.w*smoothstep(.18,1.25,vg);
 }
 c+=(h(gl_FragCoord.xy+fract(uT)*917.)-.5)*uR.x;c=mix(c*(1.+5.*uW.x),vec3(1.),uW.x*uW.x);c=min(c,1.)*uW.y;
 float bar=step(uR.y,p.y)*step(p.y,1080.-uR.y);gl_FragColor=vec4(c*bar,1.);}`;

/* video export: BT.709 limited-range 4:2:0 packed on the graphics card, 2.7 times less to read back than RGBA, first row on top */
const FS_YUV = `precision highp float;uniform sampler2D uC;uniform vec2 uS;vec3 at(float x,float y){return texture2D(uC,vec2(x/uS.x,1.-y/uS.y)).rgb;}float Y(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float luma(float x,float y){return (16.+219.*Y(at(x+.5,y+.5)))/255.;}
void main(){float r=floor(gl_FragCoord.y),x=floor(gl_FragCoord.x)*4.;if(r<uS.y){gl_FragColor=vec4(luma(x,r),luma(x+1.,r),luma(x+2.,r),luma(x+3.,r));return;}
r-=uS.y;float v=step(uS.y*.25,r);r-=v*uS.y*.25;float hf=step(uS.x*.5,x);x-=hf*uS.x*.5;float cy=(r*2.+hf)*2.+1.;vec4 o;for(int i=0;i<4;i++){float cx=(x+float(i))*2.;vec3 c=(at(max(cx,.5),cy)+at(cx+1.,cy))*.5;float l=Y(c),q=v<.5?(c.b-l)/1.8556:(c.r-l)/1.5748;q=(128.+224.*q)/255.;if(i==0)o.x=q;else if(i==1)o.y=q;else if(i==2)o.z=q;else o.w=q;}gl_FragColor=o;}`;
class Post {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('no webgl');
    this.cv = canvas; const nfo = gl.getExtension('WEBGL_debug_renderer_info'); this.light = /intel|uhd|iris|mali|adreno|powervr|swiftshader|basic render/i.test(nfo ? gl.getParameter(nfo.UNMASKED_RENDERER_WEBGL) : ''); const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }; this.made = []; gl.getExtension('KHR_parallel_shader_compile'); // the driver compiles in the background; ready() collects the result
    const prog = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const o = { p, u: {} }; this.made.push(o); return o; };
    this.sky = prog(FS_SKY); this.mot = prog(FS_MOT); this.dof = prog(FS_DOF); this.comp = prog(FS_COMP); this.whip = prog(FS_WHIP); this.brt = prog(FS_BRT); this.blr = prog(FS_BLR); this.fin = prog(FS_FIN(false)); this.finB = prog(FS_FIN(true)); if (OPT.yuv) this.yuv = prog(FS_YUV); if (OPT.fine) this.light = false;
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.src = this.tex(4, 4); this.back = this.tex(4, 4); this.size = ''; gl.flush();
  }
  ready() { const gl = this.gl; for (const { p, u } of this.made) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader'); const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } } return this; }
  tex(w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  target(w, h) { const gl = this.gl, t = this.tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  resize(w, h, bw, bh) {
    const k = w + 'x' + h + 'x' + bw; if (k === this.size) return; const gl = this.gl; if (this.T) for (const q of this.T) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); } this.size = k; this.cv.width = w; this.cv.height = h; const m = (a) => this.target(Math.max(2, Math.round(w / a)), Math.max(2, Math.round(h / a)));
    const sk = OPT.fine ? TALL ? 1.35 : w / 1440 : Math.max(2, w / (this.light ? 672 : 800) * (TALL ? 1.6 : 1)); this.skyT = m(sk); this.scene = this.target(w, h); this.pan = this.target(w, h); this.moved = this.target(bw, bh); this.dofA = m(Math.max(1, w / 860)); this.dofB = m(Math.max(1, w / 860)); this.b = [4, 8, 16].map(d => { const s = TALL && OPT.fine ? d : d * w / (TALL ? 1080 : 1920); return [m(s), m(s)]; }); this.T = [this.skyT, this.scene, this.pan, this.moved, this.dofA, this.dofB, ...this.b.flat()]; if (OPT.yuv) this.T.push(this.outT = this.target(w, h), this.yuvT = this.target(w / 4, h * 1.5));
  }
  draw(pr, tgt, tex, set) { const gl = this.gl; gl.useProgram(pr.p); if (pr.u.uWn) gl.uniform4f(pr.u.uWn, VIEW.x, VIEW.y, VIEW.w, VIEW.h); gl.bindFramebuffer(gl.FRAMEBUFFER, tgt ? tgt.f : null); gl.viewport(0, 0, tgt ? tgt.w : this.cv.width, tgt ? tgt.h : this.cv.height); tex.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u[n], i); }); set(gl, pr.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  render(back, layer, T) {
    const gl = this.gl, w = W(T), c = post.shot, sf = skyFlash(T), mo = c.mo || [960, 330, 200];
    this.resize(layer.width, layer.height, back.width, back.height); gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [t, q] of post.bg ? [[this.src, layer], [this.back, back]] : [[this.src, layer]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q); }
    const HZ = cam.HZ + post.dy, mx = VIEW.mx === null ? 960 + wrap(mo[0] - 960 + cam.yaw * F + post.dx, 8800) : VIEW.mx + post.dx, moonOn = GRADE.moon(T);
    const V = HOOK.skyHole(T, HZ) || [0, 0, 0];
    const inkOn = post.ink > 0;
    if (!inkOn) this.draw(this.sky, this.skyT, [], (g, u) => { g.uniform4f(u.uM, mx, HZ - mo[1] - VIEW.my, mo[2] * VIEW.mr, moonOn); g.uniform4f(u.uC, HZ, cam.r, cam.yaw, cam.x); g.uniform4f(u.uP, w, GRADE.red(T), GRADE.dawn(T), GRADE.storm(T)); g.uniform4f(u.uF, sf[0], sf[1], GRADE.cool(T), 0); g.uniform4f(u.uV, V[0], V[1], V[2], 0); });
    const H = new Float32Array(16), L = new Float32Array(8); let hi = 0;
    if (!inkOn) for (let i = SHK.length - 1; i >= 0 && hi < 4; i--) { const s = SHK[i], a = s.film ? T - s.t : w - W(s.t); if (T < s.t || a < 0 || a > s.life) continue; const p = PT(s.pos); if (!pj(p[0], p[1], p[2])) continue; const q = a / s.life; const rad = s.R * EASE.outC(q) * PS; H.set([PX, PY, rad, s.amp * (1 - q) * Math.min(1.8, .5 + PS * .4) * Math.min(1, rad / 170)], hi++ * 4); }
    const lens = (p, r, k) => { if (k > .004 && pj(p[0], p[1], p[2])) { const o = L[3] ? 4 : 0; L.set([PX, PY, Math.min(r * PS, 640), k], o); } };
    HOOK.lens(T, lens);
    let Z = [0, 0, 1, 0]; const hz = (ch, p) => { const J = ch.raw(T).J; if (p > .3 && pj(J[3], J[4] - 40, J[5])) Z = [PX, PY, 210 * PS, Math.min(5, 1.1 * p * PS)]; }; const hot = HOOK.heat(T) || (zVis(T) ? ZERO : vVis(T) ? VOID : null); if (hot) hz(hot, hot === ZERO ? zPow(T) : vPow(T)); if (inkOn || cam.z > 6) Z[3] = 0;
    if (post.still) { H.fill(0); L.fill(0); Z[3] = 0; } // the poster is a photograph: no heat, no shockwaves
    const q = post.v, geo = (g, u) => { g.uniform4f(u.uG0, cam.HZ, cam.eye, F, cam.D); g.uniform4f(u.uG1, cam.r, post.qf, post.dof, 0); g.uniform2f(u.uG2, post.dx, post.dy); }; let bg = this.back, soft = false;
    if (!inkOn) {
      let mv = Math.abs(q.r) * 900 + Math.hypot(q.dx, q.dy); if (mv < 1.2) for (const [x, y] of TALL ? [.03, .5, .97].flatMap(a => [.05, .35, .65, .95].map(b => [VIEW.x + VIEW.w * a, VIEW.y + VIEW.h * b])) : [[960, 300], [60, 300], [1860, 300], [960, 960], [60, 960], [1860, 960]]) { const g = y - cam.HZ, d = g > .5 ? Math.min(-cam.eye * F / g, post.qf) : post.qf, m = camVel(x, y, d); mv = Math.max(mv, Math.hypot(m[0], m[1])); }
      if (mv >= 1.2) { this.draw(this.mot, this.moved, [['uB', this.back]], (g, u) => { geo(g, u); g.uniform4f(u.uV0, q.A, q.th, q.E, q.lf); g.uniform4f(u.uV1, q.hz, q.ey, q.r, 0); g.uniform2f(u.uV2, q.dx, q.dy); }); bg = this.moved.t; }
      if (post.dof > .8) { soft = true; this.draw(this.dof, this.dofA, [['uB', bg], ['uS', this.skyT.t]], (g, u) => { geo(g, u); g.uniform2f(u.uD, 1 / VIEW.w, 0); g.uniform1f(u.uM, 1); }); this.draw(this.dof, this.dofB, [['uB', this.dofA.t], ['uS', this.skyT.t]], (g, u) => { geo(g, u); g.uniform2f(u.uD, 0, 1 / VIEW.h); g.uniform1f(u.uM, 0); }); }
    }
    this.draw(this.comp, this.scene, [['uC', this.src], ['uB', bg], ['uD', this.dofB.t], ['uS', this.skyT.t]], (g, u) => { geo(g, u); g.uniform4fv(u.uH, H); g.uniform4fv(u.uL, L); g.uniform4f(u.uZ, ...Z); g.uniform1f(u.uT, w); g.uniform1f(u.uK, inkOn ? 0 : 1); g.uniform1f(u.uQ, soft ? 1 : 0); });
    let pic = this.scene, mbx = inkOn ? 0 : post.mb[0], mby = inkOn ? 0 : post.mb[1]; if (Math.hypot(mbx, mby) > 14) { this.draw(this.whip, this.pan, [['uC', this.scene.t]], (g, u) => g.uniform2f(u.uD, mbx / VIEW.w, -mby / VIEW.h)); pic = this.pan; mbx /= 8; mby /= 8; }
    if (!inkOn) { let from = pic; for (const [a, b] of this.b) { this.draw(from === pic ? this.brt : this.blr, a, [['uC', from.t]], (g, u) => g.uniform2f(u.uD, 1 / from.w, 1 / from.h)); for (let r = 0; r < 2; r++) { this.draw(this.blr, b, [['uC', a.t]], (g, u) => g.uniform2f(u.uD, (1 + r) / a.w, 0)); this.draw(this.blr, a, [['uC', b.t]], (g, u) => g.uniform2f(u.uD, 0, (1 + r) / a.h)); } from = a; } }
    const moving = !inkOn && T < CREDITS && (Math.hypot(mbx, mby) > 1 || Math.abs(post.rb) * 1100 > 1);
    this.draw(moving ? this.finB : this.fin, OPT.yuv ? this.outT : null, [['uC', pic.t], ['uB1', this.b[0][0].t], ['uB2', this.b[1][0].t], ['uB3', this.b[2][0].t]], (g, u) => { const cr = T >= CREDITS; g.uniform4f(u.uA, cr ? 0 : mbx, cr ? 0 : mby, inkOn ? 0 : post.rb, inkOn ? 0 : post.ca); g.uniform4f(u.uG, GRADE.sat(T), GRADE.red(T), GRADE.cool(T), GRADE.dawn(T)); g.uniform4f(u.uW, cr ? 0 : inkOn ? 0 : GRADE.white(T), GRADE.fade(T), .7, .62); g.uniform4f(u.uR, OPT.grain ?? .045, TALL ? -1e5 : BARS, 0, 0); g.uniform1f(u.uT, T * 7.3); g.uniform1f(u.uI, inkOn ? 1 : 0); });
    if (OPT.yuv) this.draw(this.yuv, this.yuvT, [['uC', this.outT.t]], (g, u) => g.uniform2f(u.uS, layer.width, layer.height));
  }
}
/* plain 2-D finish for browsers without WebGL */
class Post2D {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); }
  render(back, layer, T) {
    const g = this.g, w = layer.width, h = layer.height; if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } const k = w / VIEW.w, [X, Y, VW, VH] = [VIEW.x, VIEW.y, VIEW.w, VIEW.h], mo = (post.shot && post.shot.mo) || [960, 330, 200], d = GRADE.dawn(T); g.setTransform(k, 0, 0, k, -X * k, -Y * k); g.globalAlpha = 1;
    const s = g.createLinearGradient(0, cam.HZ - 700, 0, cam.HZ); s.addColorStop(0, d > .5 ? '#1a1f2a' : '#07060d'); s.addColorStop(1, d > .5 ? '#5a636f' : '#3a0f16'); g.fillStyle = s; g.fillRect(X, Y, VW, VH); if (!post.ink) { const x = moonX(), y = cam.HZ - mo[1] - VIEW.my; const m = g.createRadialGradient(x, y, 0, x, y, mo[2] * 2.4); const c = d > .5 ? '170,186,206' : '214,52,34'; m.addColorStop(0, `rgba(${c},.95)`); m.addColorStop(.4, `rgba(${c},.85)`); m.addColorStop(.43, `rgba(${c},.3)`); m.addColorStop(1, `rgba(${c},0)`); g.fillStyle = m; g.fillRect(X, Y, VW, VH); }
    if (post.bg) g.drawImage(back, X, Y, VW, VH); g.drawImage(layer, X, Y, VW, VH); const wh = post.ink ? 0 : GRADE.white(T); if (wh) { g.globalAlpha = wh; g.fillStyle = '#fff'; g.fillRect(X, Y, VW, VH); } const f = 1 - GRADE.fade(T); if (f > 0) { g.globalAlpha = f; g.fillStyle = '#000'; g.fillRect(X, Y, VW, VH); } g.globalAlpha = 1; const v = g.createRadialGradient(960, 540, 420, 960, 540, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(X, Y, VW, VH); g.fillStyle = '#000'; if (BARS) { g.fillRect(X, Y, VW, BARS); g.fillRect(X, Y + VH - BARS, VW, BARS); }
  }
}
const POST = (() => { try { return new Post(document.getElementById('screen')); } catch (e) { return null; } })(); // the shaders compile in the background while everything else is prepared
