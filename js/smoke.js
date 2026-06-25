/* =============================================
   INTERACTIVE SHADER — background for #maquina-fumaca
   Ported from React to vanilla WebGL
   ============================================= */
(function () {
  const canvas = document.getElementById('smoke-canvas');
  if (!canvas) return;

  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) return;

  const section = document.getElementById('maquina-fumaca');

  /* ---- Shaders ---- */
  const vert = `
    attribute vec2 a_position;
    void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
  `;

  const frag = `
    precision highp float;
    uniform vec2  u_resolution;
    uniform float u_time;
    uniform vec2  u_mouse;
    uniform float u_hue;
    uniform float u_speed;
    uniform float u_intensity;
    uniform float u_complexity;

    vec3 hsv2rgb(vec3 c) {
      vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
      vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
      return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
    }

    float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
    }

    float noise(vec2 st) {
      vec2 i = floor(st);
      vec2 f = fract(st);
      float a = random(i);
      float b = random(i + vec2(1.0, 0.0));
      float c = random(i + vec2(0.0, 1.0));
      float d = random(i + vec2(1.0, 1.0));
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.y * u.x;
    }

    float fbm(vec2 st) {
      float value = 0.0;
      float amplitude = 0.5;
      for (int i = 0; i < 10; i++) {
        if (float(i) >= u_complexity) break;
        value += amplitude * noise(st);
        st *= 2.0;
        amplitude *= 0.5;
      }
      return value;
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / min(u_resolution.x, u_resolution.y);
      float t = u_time * u_speed * 0.1;
      float mouse_dist = distance(uv, u_mouse);
      float warp = smoothstep(0.5, 0.0, mouse_dist) * 0.5;
      vec2 p = uv * 2.0 + vec2(t, t * 0.5) + warp;
      float noise_pattern = fbm(p);
      float vignette = 1.0 - smoothstep(0.8, 1.5, length(uv));
      float saturation = 0.6 + noise_pattern * 0.4;
      float value = 0.2 + (noise_pattern * 0.8) * u_intensity * vignette;
      vec3 color = hsv2rgb(vec3(u_hue / 360.0, saturation, value));
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  /* ---- Compile & link ---- */
  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      console.error('Smoke shader error:', gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  /* ---- Geometry ---- */
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1,  -1,  1,
    -1,  1,  1, -1,   1,  1
  ]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  /* ---- Uniforms ---- */
  const U = {
    res        : gl.getUniformLocation(prog, 'u_resolution'),
    time       : gl.getUniformLocation(prog, 'u_time'),
    mouse      : gl.getUniformLocation(prog, 'u_mouse'),
    hue        : gl.getUniformLocation(prog, 'u_hue'),
    speed      : gl.getUniformLocation(prog, 'u_speed'),
    intensity  : gl.getUniformLocation(prog, 'u_intensity'),
    complexity : gl.getUniformLocation(prog, 'u_complexity'),
  };

  /* Fixed params — smoky blue/cyan palette */
  gl.uniform1f(U.hue,        210.0);
  gl.uniform1f(U.speed,      0.4);
  gl.uniform1f(U.intensity,  1.2);
  gl.uniform1f(U.complexity, 5.0);

  /* ---- Resize ---- */
  function resize() {
    const w = section.offsetWidth;
    const h = section.offsetHeight;
    canvas.width  = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---- Mouse (throttled ~60fps) ---- */
  let mx = 0, my = 0, lastMove = 0;
  window.addEventListener('mousemove', (e) => {
    const now = performance.now();
    if (now - lastMove < 16) return;
    lastMove = now;
    const rect = canvas.getBoundingClientRect();
    mx = ((e.clientX - rect.left) / rect.width)  * 2 - 1;
    my = -(((e.clientY - rect.top)  / rect.height) * 2 - 1);
  });

  /* ---- Render loop ---- */
  let raf;
  const startTime = performance.now();
  function render() {
    raf = requestAnimationFrame(render);
    const t = (performance.now() - startTime) * 0.001;
    gl.uniform2f(U.res,   canvas.width, canvas.height);
    gl.uniform1f(U.time,  t);
    gl.uniform2f(U.mouse, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  render();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else render();
  });
})();
