/* =============================================
   AURA CORE — background shader for #iluminacao
   Ported from React/OGL to vanilla WebGL2
   ============================================= */
(function () {
  const canvas = document.getElementById('aura-canvas');
  if (!canvas) return;

  const gl = canvas.getContext('webgl2');
  if (!gl) return;

  const dpr = Math.min(window.devicePixelRatio, 2);
  const section = document.getElementById('iluminacao');

  /* ---- Shaders ---- */
  const vert = `#version 300 es
    in vec2 position;
    in vec2 uv;
    out vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position, 0, 1); }
  `;

  const frag = `#version 300 es
    precision highp float;
    uniform float uTime;
    uniform vec2  uResolution;
    uniform vec2  uMouse;
    uniform vec3  uColor;
    uniform float uPower;
    uniform float uFocus;
    uniform float uDistortion;
    in vec2 vUv;
    out vec4 fragColor;

    vec3 hsv2rgb(vec3 c) {
      vec4 K = vec4(1.0, 2.0/3.0, 1.0/3.0, 3.0);
      vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
      return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
    }
    float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123); }
    float noise(vec2 st) {
      vec2 i = floor(st); vec2 f = fract(st);
      float a = random(i);
      float b = random(i + vec2(1.0, 0.0));
      float c = random(i + vec2(0.0, 1.0));
      float d = random(i + vec2(1.0, 1.0));
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.y * u.x;
    }
    float fbm(vec2 st) {
      float v = 0.0; float amp = 0.5;
      for (int i = 0; i < 5; i++) { v += amp * noise(st); st *= 2.0; amp *= 0.5; }
      return v;
    }
    void main() {
      vec2 uv = (vUv - 0.5) * uResolution / min(uResolution.x, uResolution.y);
      float mouseDist   = distance(uv, uMouse);
      float mouseEffect = smoothstep(1.0, 0.0, mouseDist) * uPower;
      float dist = length(uv);

      float core = smoothstep(0.2, 0.18, dist);
      vec2 dUv = uv + vec2(fbm(uv * 2.0 + uTime * 0.1), fbm(uv * 2.0 - uTime * 0.1)) * 0.1 * uDistortion;
      core *= fbm(dUv * 5.0 + uTime * 0.2) * (1.0 + mouseEffect);

      float angle = atan(uv.y, uv.x);
      float rays = 0.0;
      for (int i = 0; i < 10; i++) {
        float ao = float(i) * (3.14159 * 2.0 / 10.0);
        rays += pow(abs(sin(angle * 5.0 + uTime * 0.5 + ao)), uFocus);
      }
      rays *= smoothstep(0.8, 0.0, dist) * (1.0 + mouseEffect * 2.0);

      float particles = fbm(uv * 4.0 + uTime * 0.1) * 0.2;
      particles *= smoothstep(0.6, 0.0, dist);

      float fc = core + rays + particles;
      vec3 rgb = hsv2rgb(vec3(uColor.r, 0.7, fc * (0.5 + mouseEffect)));
      fragColor = vec4(rgb, 1.0);
    }
  `;

  /* ---- Compile & link ---- */
  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      console.error('Shader error:', gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  /* ---- Full-screen triangle geometry ---- */
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  function bindAttr(name, data, size) {
    const loc = gl.getAttribLocation(prog, name);
    if (loc < 0) return;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }
  bindAttr('position', new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
  bindAttr('uv',       new Float32Array([0, 0, 2, 0, 0, 2]),      2);
  gl.bindVertexArray(null);

  /* ---- Uniform locations ---- */
  const U = {
    time  : gl.getUniformLocation(prog, 'uTime'),
    res   : gl.getUniformLocation(prog, 'uResolution'),
    mouse : gl.getUniformLocation(prog, 'uMouse'),
    color : gl.getUniformLocation(prog, 'uColor'),
    power : gl.getUniformLocation(prog, 'uPower'),
    focus : gl.getUniformLocation(prog, 'uFocus'),
    dist  : gl.getUniformLocation(prog, 'uDistortion'),
  };

  /* ---- Default values — purple hue (280°) matching site's neon-purple ---- */
  gl.uniform3fv(U.color, [0.78, 0, 0]);
  gl.uniform1f(U.power, 1.5);
  gl.uniform1f(U.focus, 30.0);
  gl.uniform1f(U.dist,  1.0);

  /* ---- Resize ---- */
  function resize() {
    const w = section.offsetWidth;
    const h = section.offsetHeight;
    canvas.width  = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width  = w + 'px';
    canvas.style.height = h + 'px';
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---- Mouse ---- */
  let mx = 0, my = 0;
  document.addEventListener('mousemove', (e) => {
    const r  = canvas.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width  * 2 - 1;
    const ny = -((e.clientY - r.top)  / r.height * 2 - 1);
    mx = nx * (r.width / r.height);
    my = ny;
  });

  /* ---- Render loop ---- */
  let raf;
  function animate(t) {
    raf = requestAnimationFrame(animate);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniform1f(U.time,  t * 0.001);
    gl.uniform2fv(U.res,  [canvas.width, canvas.height]);
    gl.uniform2fv(U.mouse,[mx, my]);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  animate(0);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else animate(performance.now());
  });
})();
