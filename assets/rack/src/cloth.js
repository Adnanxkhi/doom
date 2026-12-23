/* A simulated tee and its cotton. Geometry comes from a cloth simulation of a flat pattern on a hanger,
   so every vertex still knows where it sits on that pattern: prints, seams and stitches are drawn there. */
import * as THREE from 'three';

/* files are byte planes, delta coded and gzipped; the index holds the full shirt, then a light one for shadows and the back of the rail */
export async function loadTee(url) {
  const r = await fetch(new URL(url, import.meta.url)); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), [n, m, l] = new Uint32Array(b.buffer, 0, 3); let o = 16;
  const p16 = (a, size, k, len = n) => { const L = b.subarray(o, o + len), H = b.subarray(o + len, o + len * 2); o += len * 2; let p = 0; for (let i = 0, j = k; i < len; i++, j += size) { const z = L[i] | H[i] << 8; p += (z >>> 1) ^ -(z & 1); a[j] = p; } };
  const p8 = (a, size, k) => { let p = 0; for (let i = 0, j = k; i < n; i++, j += size) { p = p + b[o + i] & 255; a[j] = p; } o += n; };
  const g = new THREE.BufferGeometry(), all = (T, size, from, fn) => { const a = new T(n * size); for (let k = 0; k < from; k++) fn(a, size, k); return a; };
  const add = (name, arr, size) => g.setAttribute(name, new THREE.BufferAttribute(arr, size, true));
  add('position', all(Int16Array, 4, 3, p16), 4); add('aPat', all(Int16Array, 2, 2, p16), 2); add('aField', all(Int16Array, 4, 4, p16), 4); add('normal', all(Int8Array, 4, 3, p8), 4); add('aOcc', all(Uint8Array, 4, 4, p8), 4);
  const idx = new Uint16Array(m + l); p16(idx, 1, 0, m); p16(idx.subarray(m), 1, 0, l); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.userData = { full: [0, m], light: [m, l] };
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -.38, 0), .70); g.boundingBox = new THREE.Box3(new THREE.Vector3(-.5, -.8, -.2), new THREE.Vector3(.5, .05, .2));
  return g;
}

/* cloth lags behind the hanger: lower fabric turns later than the shoulders */
const SWAY = `
uniform float uTwist,uSway,uT;
vec3 sway(vec3 p){float d=clamp(-p.y/.75,0.,1.);float a=uTwist*pow(d,1.25)*(1.+.25*abs(p.x));float s=sin(a),c=cos(a);
 p.xz=mat2(c,-s,s,c)*p.xz;p.z+=uSway*d*d*.12+sin(uT*.7+p.x*5.)*.0016*d*d;return p;}
vec3 swayN(vec3 q,vec3 p){float d=clamp(-p.y/.75,0.,1.);float a=uTwist*pow(d,1.25);float s=sin(a),c=cos(a);q.xz=mat2(c,-s,s,c)*q.xz;return q;}`;

const FRAG_PARS = `
varying vec2 vPat;varying vec4 vField;varying vec4 vOcc;
uniform vec3 uCol;uniform float uKit,uHS,uPatch;uniform sampler2D uPF,uPB;uniform vec4 uRF,uRB;uniform float uPrint;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 ink(vec2 p,float side){vec4 r=side<.5?uRF:uRB;vec2 q=vec2((side<.5?p.x-r.x:r.x-p.x)/r.z+.5,1.-(r.y-p.y)/r.w);
 vec2 dx=dFdx(q),dy=dFdy(q);if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1))))return vec4(0);
 /* four half-footprint reads per pixel hold fine lines that one mip level would smear */
 vec2 u=dx*.5,v=dy*.5;vec4 s=vec4(0);for(int i=0;i<4;i++){vec2 o=i==0?vec2(-.125,-.375):i==1?vec2(.375,-.125):i==2?vec2(-.375,.125):vec2(.125,.375);vec2 t=q+dx*o.x+dy*o.y;s+=side<.5?textureGrad(uPF,t,u,v):textureGrad(uPB,t,u,v);}return s*.25;}
float groove(float d,float w){d/=w;return exp(-d*d);}
float stitch(float d,float along,float near){return groove(d,.0006)*mix(.45,smoothstep(.12,.3,abs(fract(along/.0031)-.5)),near);}
/* height of the cloth surface in metres at pattern point p */
float cloth(vec2 p,vec4 f,float knit,float fab){
 float dn=f.x*.0655,dc=f.y*.0655*uHS,dh=f.z*.0655*uHS,da=f.w*.0655,h=0.;
 float rib=uKit>.5?0.:1.-smoothstep(.0205,.0212,dn);if(uKit>.5)dn=.06;
 vec2 k=p/vec2(.0011,.0015);float wale=abs(fract(k.x)-.5)*2.;float loop=sin((k.y+wale*.55)*6.2832);
 h+=knit*(1.-rib)*(.00009*wale+.00005*loop);
 h+=fab*.00012*(vn(p*vec2(420.,300.))-.5)+.00013*(vn(p*vec2(150.,60.)+7.)-.5);
 float sd_=vOcc.z*255./60.;float an=(sd_>.5&&(sd_<1.5||p.y>-.05))?p.x*1.02:atan(p.x,-(p.y-.01))*.092;
 h+=rib*(.00034*sin(an/.00215*6.2832)*mix(.15,1.,fab));
 h-=.0011*groove(dn-.0213,.0011);h-=.0005*stitch(dn-.0262,an,fab);
 if(uKit>.5){float cf=1.-smoothstep(.0292,.0300,dc);h+=cf*.00016*sin(dot(p,vec2(sign(p.x)*-.697,-.717))/.0021*6.2832)*fab;h-=.0011*groove(dc-.0302,.0011);dc=.06;}
 float e=min(dc,dh);h+=.0005*(1.-smoothstep(.0212,.0226,e));
 float al=dh<dc?p.x:p.y-p.x*.9;h-=.00040*(stitch(e-.0196,al,fab)+stitch(e-.0243,al,fab));
 h-=.0010*groove(da,.0011);h+=.0004*smoothstep(-.001,.001,da);h-=.0004*stitch(da-.0045,p.y,fab);
 h-=.0009*groove(vOcc.w*.05,.0010)*step(.0212,dn);
 if(uPatch>.5&&vOcc.z*255.<30.){vec2 q=abs(vec2(p.x-uRF.x,p.y-(uRF.y-uRF.w*.5)))-uRF.zw*.5;float e=-max(q.x,q.y);h+=.0011*smoothstep(-.0002,.0012,e)+.0005*groove(e-.0022,.0015);h+=step(0.,e)*fab*.00016*sin((e<.0042?(q.x>q.y?p.y:p.x):p.x+p.y*.35)/.00075*6.2832);}
 return h;}`;

export function cotton({ kit = 0, patch = 0, color = '#fff', front = null, back = null, rf = [0, 0, 1, 1], rb = [0, 0, 1, 1] }) {
  const u = { uTwist: { value: 0 }, uSway: { value: 0 }, uT: { value: 0 }, uCol: { value: new THREE.Color(color) }, uPF: { value: front }, uPB: { value: back }, uRF: { value: new THREE.Vector4(...rf) }, uRB: { value: new THREE.Vector4(...rb) }, uPrint: { value: front ? 1 : 0 }, uKit: { value: kit }, uHS: { value: kit ? 1 : .707 }, uPatch: { value: patch } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: .92, sheen: .55, sheenRoughness: .55, side: THREE.DoubleSide, specularIntensity: .35, envMapIntensity: .8 });
  m.sheenColor.set(color).lerp(new THREE.Color('#fff'), .06).multiplyScalar(.55); if (new THREE.Color(color).getHSL({}).l < .2) { m.sheen = .12; m.envMapIntensity = .6; m.specularIntensity = .22; }
  if (kit) { m.roughness = .74; m.sheen = .10; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPat;attribute vec4 aField;attribute vec4 aOcc;varying vec2 vPat;varying vec4 vField;varying vec4 vOcc;' + SWAY)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=swayN(normalize(normal),position);')
      .replace('#include <begin_vertex>', 'vec3 transformed=sway(position);vPat=aPat;vField=aField;vOcc=aOcc;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <map_fragment>', `
 float sd=vOcc.z*255./60.;vec4 pr=vec4(0);bool outer=gl_FrontFacing&&sd<1.5;
 vec4 prA=ink(vPat,sd);if(outer&&uPrint>.5)pr=prA;
 float px=max(length(dFdx(vPat)),length(dFdy(vPat)));
 float knit=1.-smoothstep(.00022,.00060,px),fab=1.-smoothstep(.0006,.0022,px);
 float slub=vn(vPat*vec2(700.,260.))*.6+vn(vPat*vec2(210.,900.))*.4;
 vec3 fabc=uCol*(1.-.10*fab*(slub-.35));
 if(uKit>.5){float dt=vField.x*.0655,dc=vField.y*.0655,aa=fwidth(dt)*.7+1e-5;
  #define BAND(a,b) (smoothstep(a-aa,a+aa,dt)*(1.-smoothstep(b-aa,b+aa,dt)))
  float str=max(BAND(.0205,.0278),BAND(.0306,.0530));str*=step(dt,.063);
  float ca=fwidth(dc)*.7+1e-5;str=max(str,1.-smoothstep(.0300-ca,.0300+ca,dc));
  fabc=mix(fabc,vec3(.905,.93,1.)*(1.-.06*fab*(slub-.35)),max(str,((!gl_FrontFacing||sd>1.5)&&!(sd<2.5&&vField.z*.0655<.03))?1.:0.));pr.a*=1.-str;}
 else if(sd>2.5&&abs(vPat.x)<.022&&vPat.y>-.075&&vPat.y<-.043)fabc=vec3(.86);
 pr.rgb/=max(pr.a,.001);float cover=pr.a*(1.-.10*fab*smoothstep(.55,.95,slub));
 diffuseColor.rgb=mix(fabc,pr.rgb,cover);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.62,pr.a);')
      .replace('#include <normal_fragment_maps>', `
 {vec2 px_=dFdx(vPat),py_=dFdy(vPat);vec4 fx=dFdx(vField),fy=dFdy(vField);float kk=knit*(1.-.6*pr.a);
 float h0=cloth(vPat,vField,kk,fab),hx=cloth(vPat+px_,vField+fx,kk,fab),hy=cloth(vPat+py_,vField+fy,kk,fab);
 if(sd>2.5&&uKit<.5){h0=hx=hy=0.;}
 vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
 vec3 gr=sign(det)*((hx-h0)*r1+(hy-h0)*r2);float g=length(gr)/max(abs(det),1e-12);
 normal=normalize(normal-gr/max(abs(det),1e-12)*min(1.,1.1/max(g,1e-4)));}`)
      .replace('#include <aomap_fragment>', `
 float occ=gl_FrontFacing?vOcc.x:vOcc.y;float seam=groove(vField.x*.0655-.0213,.0016)+groove(vField.w*.0655,.0014);occ*=1.-.30*min(seam,1.);
 reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ;reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.1,.8,occ));
 sheenSpecularDirect*=occ*(1.-pr.a);sheenSpecularIndirect*=occ*(1.-pr.a);`)
      .replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,diffuseColor.rgb*1.7+.03);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'cotton7';
  const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  d.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SWAY).replace('#include <begin_vertex>', 'vec3 transformed=sway(position);'); };
  d.customProgramCacheKey = () => 'cottonDepth1';
  return { material: m, depth: d, u };
}

/* contoured hanger with the same shape the cloth was draped on, and a wire hook that sits on the rail */
export function hangerParts(railY, railR, HL = .215) {
  const N = 72, M = 22, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N * 2 - 1, x = s * (HL + .0115), ax = Math.min(Math.abs(x), HL), over = Math.max(0, Math.abs(x) - HL) / .0118, k = Math.sqrt(Math.max(0, 1 - over * over));
    const v = ax / HL, yc = .014 - .235 * ax - .62 * ax * ax, a = .0088 * k, b = (.0078 + .0135 * v * v) * k, lift = .010 * Math.exp(-((x / .022) ** 2));
    for (let j = 0; j <= M; j++) { const t = j / M * 6.28318, c = Math.cos(t), z = Math.sin(t); pos.push(x, yc + Math.sign(c) * Math.abs(c) ** .8 * a + (c > 0 ? lift * c : 0), Math.sign(z) * Math.abs(z) ** .85 * b); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setIndex(idx); body.computeVertexNormals();
  const R = railR + .0035, P = [[0, .018], [0, .040], [0, railY - R - .024], [.006, railY - R - .012]];
  const pts = P.map(([x, y]) => new THREE.Vector3(x, y, 0));
  for (let a = -50; a <= 200; a += 12) { const t = a * Math.PI / 180; pts.push(new THREE.Vector3(Math.cos(t) * R, railY + Math.sin(t) * R, 0)); }
  const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .0019, 8), tip = new THREE.SphereGeometry(.0031, 12, 8).translate(pts.at(-1).x, pts.at(-1).y, 0);
  return { body, hook, tip };
}
