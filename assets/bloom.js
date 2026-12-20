/* Procedural flowers drawn as contour lines, rendered as a dithered bitmap
   and lit like the rest of the site: a white core with a warm fringe above,
   a cool fringe below and a soft glow. Lives in the top of the page and
   fades out downward. */
document.querySelectorAll('canvas.bloom').forEach((cv, idx) => {
  const up = cv.dataset.dir === 'up';
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (gl) {
    const CELL = 3;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform float MA;uniform float D;
float h(float n){return fract(sin(n)*43758.5453);}
float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer8(vec2 a){return bayer2(.25*a)*.0625+bayer2(.5*a)*.25+bayer2(a);}
float flower(vec2 p,float i){
  float cyc=16.+h(i*7.1)*10.;
  float tt=T+h(i+3.)*cyc;
  float k=floor(tt/cyc),ph=fract(tt/cyc);
  float s=i*17.+k*3.17;
  vec2 c=vec2(((i+.15+.7*h(s))/7.)*R.x,(.08+.55*h(s+1.))*R.y-ph*R.y*.08);
  float sc=min(R.y*(.12+.12*h(s+2.)),R.x*(.09+.07*h(s+2.)));
  float pet=floor(4.+h(s+4.)*7.);
  float grow=smoothstep(0.,.5,ph),fade=1.-smoothstep(.55,1.,ph);
  float rad=sc*(.25+.95*grow+.45*ph);
  vec2 d=p-c;float r=length(d),a=atan(d.y,d.x);
  float rot=h(s+6.)*6.283+T*.06*(h(s+5.)-.5);
  float rr=rad*(.6+.4*cos(pet*a+rot)+.07*sin(3.*a-T*.4+s));
  return exp(-pow(r/rr,2.))*fade*(.55+.45*h(s+7.));
}
float field(vec2 p){
  vec2 dm=p-M;float m=exp(-dot(dm,dm)/(110.*110.))*MA;
  p+=normalize(dm+.001)*38.*m;
  float f=0.;
  for(int i=0;i<7;i++)f+=flower(p,float(i));
  return 1.-exp(-f*1.3);
}
float ink(vec2 p){
  float f=field(p);
  float L=5.;
  float e=1.;
  vec2 g=vec2(field(p+vec2(e,0.))-field(p-vec2(e,0.)),field(p+vec2(0.,e))-field(p-vec2(0.,e)))/(2.*e);
  float v=f*L,fr=fract(v);
  float dd=min(fr,1.-fr)/max(length(g)*L,1e-4);
  float line=(1.-smoothstep(.15,.85,dd))*smoothstep(.02,.08,f);
  float body=.05*smoothstep(.1,1.,f);
  float I=max(line*pow(clamp(.2+f,0.,1.),1.25),body);
  I=pow(I,.85);
  I*=(1.-smoothstep(.12,.72,p.y/R.y))*smoothstep(0.,.14,p.y/R.y);
  return step(bayer8(p)+.001,I);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  if(D>.5)p.y=R.y-p.y;
  p=floor(p)+.5;
  float c=ink(p),w=ink(p+vec2(0.,1.)),k=ink(p-vec2(0.,1.));
  vec3 col=vec3(1.)*c+vec3(1.,.54,.33)*w*(1.-c)*.85+vec3(.37,.47,1.)*k*(1.-c)*.95;
  float a=max(c,max(w*.85,k*.95));
  gl_FragColor=vec4(col,a);
}`;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uM = gl.getUniformLocation(pr, 'M'), uMA = gl.getUniformLocation(pr, 'MA'), uD = gl.getUniformLocation(pr, 'D');

    let mx = -9999, my = -9999, ma = 0, tma = 0, visible = true;
    const size = () => {
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(1, Math.ceil(r.width / CELL)); cv.height = Math.max(1, Math.ceil(r.height / CELL));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    new ResizeObserver(size).observe(cv); size();
    addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      mx = (e.clientX - r.left) / CELL; my = (e.clientY - r.top) / CELL;
      if (up) my = r.height / CELL - my;
      tma = e.clientY > r.top && e.clientY < r.bottom ? 1 : 0;
    });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);

    const t0 = performance.now() - 6000 - idx * 47000;
    let last = 0;
    const draw = now => {
      ma += (tma - ma) * .08;
      gl.uniform2f(uR, cv.width, cv.height);
      gl.uniform1f(uT, (now - t0) / 1000);
      gl.uniform2f(uM, mx, my);
      gl.uniform1f(uMA, ma);
      gl.uniform1f(uD, up ? 1 : 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const frame = now => {
      if (visible && !document.hidden && now - last > 33) { last = now; draw(now); }
      requestAnimationFrame(frame);
    };
    if (reduce) { draw(t0 + 14000); addEventListener('resize', () => draw(t0 + 14000)); }
    else requestAnimationFrame(frame);
  }
});
