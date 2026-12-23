/* Light you can see. The scene is drawn to a buffer, then every pixel marches through the haze and asks
   each lamp's shadow map whether that point is lit, so the shirts cut real shafts out of the beams. */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false });

export class Haze {
  constructor(renderer, lamps, steps = 30) {
    this.r = renderer; this.lamps = lamps; this.steps = steps; this.lite = false; const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
    this.vol = new THREE.WebGLRenderTarget(4, 4, o); this.vol2 = this.vol.clone(); this.b1 = this.vol.clone(); this.b2 = this.vol.clone();
    this.q = new FullScreenQuad(); const L = lamps.length;
    this.mVol = mat(`
precision highp float;precision highp sampler2DShadow;varying vec2 vUv;uniform sampler2D tD;uniform mat4 iPV;uniform vec3 cam;uniform float t,a0,b0;uniform int sn;
uniform highp sampler2DShadow sh0;uniform mat4 sm[${L}];uniform vec3 lp[${L}],ld[${L}],lc[${L}],lw[${L}],lk[${L}];uniform vec2 la[${L}];uniform float lg[${L}];
float n3(vec3 p){return sin(p.x*3.1+sin(p.y*2.3+t*.11))*sin(p.y*2.7+t*.09+sin(p.z*3.3))*sin(p.z*2.9-t*.07+sin(p.x*1.9));}
void main(){float z=texture2D(tD,vUv).r;vec4 w=iPV*vec4(vUv*2.-1.,z*2.-1.,1.);vec3 P=w.xyz/w.w,rd=P-cam;float far=length(rd);rd/=far;
 float a=a0,b=min(far,b0);vec3 acc=vec3(0);
 float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float dl=(b-a)/float(sn);
 if(dl>0.)for(int i=0;i<${steps};i++){if(i>=sn)break;vec3 p=cam+rd*(a+(float(i)+ig)*dl);float den=(1.+.32*n3(p*1.5)+.18*n3(p*4.1+3.))*smoothstep(-1.45,-.75,p.y);
  for(int k=0;k<${L};k++){vec3 v=p-lp[k];float d=length(v);v/=d;float c=dot(v,ld[k]);if(c<la[k].x)continue;
   float cone=smoothstep(la[k].x,la[k].y,c);vec4 s=sm[k]*vec4(p,1.);s.xyz/=s.w;s.z-=.0012;float vis=texture(sh0,s.xyz);
   if(vis<.01)continue;float mu=dot(rd,-v);float g=lg[k];float ph=(1.-g*g)/pow(max(1.+g*g-2.*g*mu,.02),1.5)*.25;
   vec3 off=v-ld[k]*c;float up=clamp(dot(off,normalize(cross(cross(ld[k],vec3(0,1,0)),ld[k])))/sqrt(max(1.-la[k].x*la[k].x,1e-4)),-1.,1.);
   vec3 tint=mix(lc[k],up>0.?lw[k]:lk[k],smoothstep(.72,1.,abs(up))*.55);
   acc+=tint*cone*vis*ph*den*dl/(.35+d*d*.55);}}
 gl_FragColor=vec4(acc,1.);}`, { tD: { value: this.scene.depthTexture }, iPV: { value: new THREE.Matrix4() }, cam: { value: new THREE.Vector3() }, t: { value: 0 }, sn: { value: steps }, a0: { value: 1.9 }, b0: { value: 5.7 }, sh0: { value: null }, sm: { value: lamps.map(l => l.shadow.matrix) }, lp: { value: lamps.map(l => l.position) }, ld: { value: lamps.map(() => new THREE.Vector3()) }, lc: { value: lamps.map(l => l.userData.beam) }, lw: { value: lamps.map(l => l.userData.warm) }, lk: { value: lamps.map(l => l.userData.cool) }, la: { value: lamps.map(l => new THREE.Vector2(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra)))) }, lg: { value: lamps.map(l => l.userData.g) } });
    const blur = `varying vec2 vUv;uniform sampler2D tI;uniform vec2 d;void main(){vec4 s=texture2D(tI,vUv)*.196;s+=(texture2D(tI,vUv+d*1.41)+texture2D(tI,vUv-d*1.41))*.297;s+=(texture2D(tI,vUv+d*3.29)+texture2D(tI,vUv-d*3.29))*.094;s+=(texture2D(tI,vUv+d*5.2)+texture2D(tI,vUv-d*5.2))*.011;gl_FragColor=s;}`;
    this.mBlur = mat(blur, { tI: { value: null }, d: { value: new THREE.Vector2() } });
    this.mSoft = mat(`varying vec2 vUv;uniform sampler2D tI,tD;uniform vec2 d;float Z(vec2 q){float z=texture2D(tD,q).r*2.-1.;return 2.24/(14.08-z*13.92);}
void main(){float z0=Z(vUv),w=1.;vec4 s=texture2D(tI,vUv);for(int i=-4;i<5;i++){if(i==0)continue;vec2 q=vUv+d*float(i);float k=exp(-float(i*i)*.09)*exp(-abs(Z(q)-z0)*9./z0);s+=texture2D(tI,q)*k;w+=k;}gl_FragColor=s/w;}`, { tI: { value: null }, tD: { value: this.scene.depthTexture }, d: { value: new THREE.Vector2() } });
    this.mHi = mat(`varying vec2 vUv;uniform sampler2D tI;uniform vec2 d;void main(){vec3 s=vec3(0);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec3 c=texture2D(tI,vUv+vec2(x,y)*d).rgb;float m=max(c.r,max(c.g,c.b));s+=min(c,vec3(4.))*smoothstep(.75,1.8,m);}gl_FragColor=vec4(s/9.,1.);}`, { tI: { value: null }, d: { value: new THREE.Vector2() } });
    this.mOut = mat(`varying vec2 vUv;uniform sampler2D tS,tV,tB,tD;uniform float t,ex,hz,dv;uniform vec2 res;float Z(vec2 q){float z=texture2D(tD,q).r*2.-1.;return 2.24/(14.08-z*13.92);}
vec3 haze(){vec2 hr=ceil(res/dv);vec2 g=vUv*hr-.5,b=floor(g),f=g-b;float z0=Z(vUv),W=0.;vec3 s=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1);vec2 q=(b+o+.5)/hr;float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.02;w/=.004+abs(Z(q)-z0)/z0;s+=texture2D(tV,q).rgb*w;W+=w;}return s/W;}
vec3 neutral(vec3 c){float s=.8-.04,ds=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float d=1.-s;float np=1.-d*d/(p+d-s);c*=np/p;float g=1.-1./(ds*(p-np)+1.);return mix(c,vec3(np),g);}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 crisp(){vec2 e=1./res;vec3 c=texture2D(tS,vUv).rgb,n=texture2D(tS,vUv+vec2(0.,e.y)).rgb,s=texture2D(tS,vUv-vec2(0.,e.y)).rgb,w=texture2D(tS,vUv-vec2(e.x,0.)).rgb,q=texture2D(tS,vUv+vec2(e.x,0.)).rgb;vec3 lo=min(c,min(min(n,s),min(w,q))),hi=max(c,max(max(n,s),max(w,q)));vec3 o=c+(c-(n+s+w+q)*.25)*.75;return clamp(o,lo*.92,hi*1.04);}
void main(){vec3 c=crisp()+haze()*hz+texture2D(tB,vUv).rgb*.10;vec2 q=(vUv-.5)*vec2(min(res.x/res.y,1.6),1.);c*=1.-.42*smoothstep(.35,1.05,length(q));
 c=enc(neutral(c*ex));float g=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.014;
 vec3 bg=vec3(13.,13.,15.)/255.;gl_FragColor=vec4(1.-(1.-clamp(c,0.,1.))*(1.-bg),1.);}`, { tS: { value: this.scene.texture }, tV: { value: this.vol2.texture }, tB: { value: this.b2.texture }, tD: { value: this.scene.depthTexture }, t: { value: 0 }, ex: { value: 1.04 }, hz: { value: 1 }, dv: { value: 2 }, res: { value: new THREE.Vector2(1, 1) } });
  }
  size(w, h) { this.w = w; this.h = h; this.scene.setSize(w, h); const v = this.lite ? 3 : 2; this.mVol.uniforms.sn.value = this.lite ? Math.round(this.steps * .6) : this.steps; this.mOut.uniforms.dv.value = v; const a = [Math.ceil(w / v), Math.ceil(h / v)], b = [Math.ceil(w / 6), Math.ceil(h / 6)]; this.vol.setSize(...a); this.vol2.setSize(...a); this.b1.setSize(...b); this.b2.setSize(...b); this.mOut.uniforms.res.value.set(w, h); }
  pass(m, target) { this.q.material = m; this.r.setRenderTarget(target); this.q.render(this.r); }
  render(scene, cam, t) {
    const r = this.r; r.setRenderTarget(this.scene); r.render(scene, cam);
    const u = this.mVol.uniforms; u.iPV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); u.cam.value.setFromMatrixPosition(cam.matrixWorld); u.t.value = t;
    this.lamps.forEach((l, i) => { u.ld.value[i].copy(l.target.position).sub(l.position).normalize(); u['sh' + i].value = l.shadow.map.depthTexture; });
    this.pass(this.mVol, this.vol);
    const a = this.vol, f = this.mSoft.uniforms, b = this.mBlur.uniforms;
    f.tI.value = a.texture; f.d.value.set(1 / a.width, 0); this.pass(this.mSoft, this.vol2); f.tI.value = this.vol2.texture; f.d.value.set(0, 1 / a.height); this.pass(this.mSoft, this.vol);
    f.tI.value = a.texture; f.d.value.set(1.7 / a.width, 1.1 / a.height); this.pass(this.mSoft, this.vol2);
    const H = this.mHi.uniforms; H.tI.value = this.scene.texture; H.d.value.set(2 / this.w, 2 / this.h); this.pass(this.mHi, this.b1);
    for (const s of [1, 2.2]) { b.tI.value = this.b1.texture; b.d.value.set(s / this.b1.width, 0); this.pass(this.mBlur, this.b2); b.tI.value = this.b2.texture; b.d.value.set(0, s / this.b1.height); this.pass(this.mBlur, this.b1); }
    b.tI.value = this.b1.texture; b.d.value.set(0, 0); this.pass(this.mBlur, this.b2);
    this.mOut.uniforms.t.value = t; this.pass(this.mOut, null);
  }
}
