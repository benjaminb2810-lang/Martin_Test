(() => {
  const canvas = document.getElementById("modell");
  const gl = canvas.getContext("webgl");
  if (!gl) return canvas.replaceWith("Die 3D-Ansicht wird von diesem Browser nicht unterstützt.");
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
  const P = new Int16Array(bytes(MODELL.p));
  const daten = [];
  for (const [farbe, b] of MODELL.g) {
    const rgb = [1, 3, 5].map((i) => parseInt(farbe.substr(i, 2), 16) / 255);
    const I = new Uint32Array(bytes(b));
    for (let t = 0; t < I.length; t += 3) {
      const [a, c, d] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => P[I[t + k] * 3 + j] / 32000));
      const u = c.map((v, j) => v - a[j]), w = d.map((v, j) => v - a[j]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n) || 1;
      for (const v of [a, c, d]) daten.push(...v, n[0] / l, n[1] / l, n[2] / l, ...rgb);
    }
  }
  const programm = gl.createProgram();
  const shader = (typ, code) => {
    const s = gl.createShader(typ);
    gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(programm, s);
  };
  shader(gl.VERTEX_SHADER, `attribute vec3 p,n,f;uniform float a,b,s;varying vec3 vn,vf;
    void main(){mat3 y=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
    mat3 x=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
    vec3 q=x*y*p;vn=x*y*n;vf=f;float m=.92*min(1.,s/.9);gl_Position=vec4(q.x*m/s,q.y*m,-q.z*.5,1.);}`);
  shader(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 vn,vf;
    void main(){vec3 n=normalize(vn);if(!gl_FrontFacing)n=-n;
    float d=max(dot(n,normalize(vec3(-.5,.6,.8))),0.);
    float g=pow(abs(sin(n.x*4.+n.y*1.5)),12.)*.35;
    gl_FragColor=vec4(vf*(.35+.75*d)+g+pow(d,24.)*.5,1.);}`);
  gl.linkProgram(programm); gl.useProgram(programm);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(daten), gl.STATIC_DRAW);
  ["p", "n", "f"].forEach((name, i) => {
    const ort = gl.getAttribLocation(programm, name);
    gl.enableVertexAttribArray(ort);
    gl.vertexAttribPointer(ort, 3, gl.FLOAT, false, 36, i * 12);
  });
  gl.enable(gl.DEPTH_TEST);
  const u = (n) => gl.getUniformLocation(programm, n);
  const [ua, ub, us] = [u("a"), u("b"), u("s")];
  let a = 0.6, b = 0.2, zieht = null;
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  canvas.onpointerdown = (e) => { zieht = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointerup = canvas.onpointercancel = () => (zieht = null);
  canvas.onpointermove = (e) => {
    if (!zieht) return;
    a += (e.clientX - zieht[0]) * 0.01;
    b += (e.clientY - zieht[1]) * 0.01;
    zieht = [e.clientX, e.clientY];
  };
  canvas.onkeydown = (e) => {
    const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
    if (d) { e.preventDefault(); a += d[0]; b += d[1]; }
  };
  (function zeichne() {
    requestAnimationFrame(zeichne);
    const w = canvas.clientWidth * devicePixelRatio, h = canvas.clientHeight * devicePixelRatio;
    if (!w) return;
    if (canvas.width !== Math.round(w)) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, canvas.width, canvas.height); }
    if (!zieht && !ruhig) a += 0.005;
    gl.uniform1f(ua, a); gl.uniform1f(ub, b); gl.uniform1f(us, w / h);
    gl.drawArrays(gl.TRIANGLES, 0, daten.length / 9);
  })();
})();
