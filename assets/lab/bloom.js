import { canvas2d, loop, pointer, reduce, INK } from './core.js';

const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform float MA;
uniform float L,G,P,N,SEED,SC;
float h(float n){return fract(sin(n)*43758.5453);}
float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer8(vec2 a){return bayer2(.25*a)*.0625+bayer2(.5*a)*.25+bayer2(a);}
float flower(vec2 p,float i){
  float cyc=16.+h(i*7.1+SEED)*10.;
  float tt=T+h(i+3.+SEED)*cyc;
  float k=floor(tt/cyc),ph=fract(tt/cyc);
  float s=i*17.+k*3.17+SEED*11.;
  vec2 c=vec2(((i+.15+.7*h(s))/N)*R.x,(.15+.7*h(s+1.))*R.y-ph*R.y*.06);
  float sc=min(R.y*(.14+.14*h(s+2.)),R.x*(.1+.08*h(s+2.)))*SC;
  float pet=floor(P+h(s+4.)*5.);
  float grow=smoothstep(0.,.5,ph),fade=1.-smoothstep(.55,1.,ph);
  float rad=sc*(.25+.95*grow+.45*ph);
  vec2 d=p-c;float r=length(d),a=atan(d.y,d.x);
  float rot=h(s+6.)*6.283+T*.06*(h(s+5.)-.5);
  float rr=rad*(.6+.4*cos(pet*a+rot)+.07*sin(3.*a-T*.4+s));
  return exp(-pow(r/rr,2.))*fade*(.55+.45*h(s+7.));
}
float field(vec2 p){
  vec2 dm=p-M;float m=exp(-dot(dm,dm)/(90.*90.))*MA;
  p+=normalize(dm+.001)*34.*m;
  float f=0.;
  for(int i=0;i<12;i++){if(float(i)>=N)break;f+=flower(p,float(i));}
  return 1.-exp(-f*1.3);
}
void main(){
  vec2 p=floor(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y))+.5;
  float f=field(p);
  vec2 g=vec2(field(p+vec2(1.,0.))-field(p-vec2(1.,0.)),field(p+vec2(0.,1.))-field(p-vec2(0.,1.)))*.5;
  float v=f*L,fr=fract(v);
  float dd=min(fr,1.-fr)/max(length(g)*L,1e-4);
  float line=(1.-smoothstep(.15,.85,dd))*smoothstep(.02,.08,f);
  float I=max(line*pow(clamp(.2+f,0.,1.),G),.05*smoothstep(.1,1.,f));
  float b=step(bayer8(p)+.001,I);
  gl_FragColor=vec4(vec3(b),1.);
}`;

export default {
  controls: [
    { type: 'range', id: 'count', label: 'Flowers', min: 1, max: 12, step: 1, value: 6 },
    { type: 'range', id: 'petals', label: 'Petals', min: 2, max: 12, step: 1, value: 4 },
    { type: 'range', id: 'levels', label: 'Contour lines', min: 2, max: 14, step: 1, value: 5 },
    { type: 'range', id: 'gamma', label: 'Gamma', min: 0.4, max: 3, step: 0.05, value: 1.25 },
    { type: 'range', id: 'cell', label: 'Pixel size', min: 1, max: 8, step: 1, value: 3 },
    { type: 'range', id: 'scale', label: 'Size', min: 0.4, max: 2.5, step: 0.05, value: 1 },
    { type: 'range', id: 'speed', label: 'Speed', min: 0, max: 4, step: 0.05, value: 1 },
    INK,
    { type: 'buttons', items: [['seed', 'New garden']] },
  ],
  mount(stage, p) {
    const s = canvas2d(stage);
    const ptr = pointer(stage);
    const gc = document.createElement('canvas');
    const gl = gc.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(pr, n);
    const U = { R: u('R'), T: u('T'), M: u('M'), MA: u('MA'), L: u('L'), G: u('G'), P: u('P'), N: u('N'), SEED: u('SEED'), SC: u('SC') };
    let seed = Math.random() * 100, t = 8, ma = 0;
    const stop = loop(() => {
      const cell = p.cell, W = Math.max(1, Math.ceil(s.w / cell)), H = Math.max(1, Math.ceil(s.h / cell));
      if (gc.width !== W || gc.height !== H) { gc.width = W; gc.height = H; gl.viewport(0, 0, W, H); }
      if (!reduce) t += .016 * p.speed;
      ma += ((ptr.inside ? 1 : 0) - ma) * .08;
      gl.uniform2f(U.R, W, H); gl.uniform1f(U.T, t); gl.uniform2f(U.M, ptr.x / cell, ptr.y / cell); gl.uniform1f(U.MA, ma);
      gl.uniform1f(U.L, p.levels); gl.uniform1f(U.G, p.gamma); gl.uniform1f(U.P, p.petals); gl.uniform1f(U.N, p.count);
      gl.uniform1f(U.SEED, seed); gl.uniform1f(U.SC, p.scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const { ctx } = s;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(gc, 0, 0, W * cell, H * cell);
      s.present(p.ink);
    });
    return {
      action(a) { if (a === 'seed') { seed = Math.random() * 100; t = 8; } },
      destroy() { stop(); s.ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
    };
  }
};
