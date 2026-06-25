/* =============================================
   CHROME BUTTON — liquid chrome WebGL effect
   for .carousel-footer .btn ("Ver Todos")
   Ported from ChromeButton + LiquidChrome (OGL)
   ============================================= */
(function () {
  const vert = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;

  const frag = `
    precision highp float;
    uniform vec2  u_res;
    uniform float u_time;
    uniform float u_amp;
    uniform float u_speed;

    float random(vec2 st) {
      return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453);
    }
    float noise(vec2 st) {
      vec2 i = floor(st); vec2 f = fract(st);
      float a = random(i);
      float b = random(i + vec2(1.0, 0.0));
      float c = random(i + vec2(0.0, 1.0));
      float d = random(i + vec2(1.0, 1.0));
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(a,b,u.x) + (c-a)*u.y*(1.0-u.x) + (d-b)*u.y*u.x;
    }
    float fbm(vec2 st) {
      float v = 0.0; float amp = 0.5;
      for (int i = 0; i < 5; i++) { v += amp * noise(st); st *= 2.0; amp *= 0.5; }
      return v;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res;
      float t  = u_time * u_speed;

      vec2 warp = vec2(
        fbm(uv * 3.0 + vec2(t * 0.4, 0.0)),
        fbm(uv * 3.0 + vec2(0.0, t * 0.3))
      ) - 0.5;
      vec2 d = uv + warp * u_amp;

      float chrome = fbm(d * 5.0 + t * 0.15);
      chrome = pow(chrome, 0.6);

      // dark base (0.039 ≈ 10/255) with bright chrome streaks
      vec3 base    = vec3(0.04, 0.04, 0.04);
      vec3 bright  = vec3(0.75, 0.78, 0.82);
      vec3 color   = mix(base, bright, chrome * 0.7);

      // subtle blue-silver iridescence
      float irid = sin(d.x * 12.0 - t * 0.5) * 0.03 + 0.03;
      color += vec3(irid * 0.3, irid * 0.4, irid);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  }

  function initChrome(btn) {
    if (btn.querySelector('.chrome-canvas')) return;

    // Remove any liquid-glass layers first
    btn.querySelectorAll('.lg-shadow,.lg-bg').forEach(el => el.remove());
    const lgText = btn.querySelector('.lg-text');
    if (lgText) {
      while (lgText.firstChild) btn.insertBefore(lgText.firstChild, lgText);
      lgText.remove();
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'chrome-canvas';
    btn.insertBefore(canvas, btn.firstChild);

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER,   vert));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog); gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1
    ]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {
      res  : gl.getUniformLocation(prog, 'u_res'),
      time : gl.getUniformLocation(prog, 'u_time'),
      amp  : gl.getUniformLocation(prog, 'u_amp'),
      speed: gl.getUniformLocation(prog, 'u_speed'),
    };
    gl.uniform1f(U.amp,   0.18);
    gl.uniform1f(U.speed, 2.0);

    function resize() {
      const r = btn.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width));
      const h = Math.max(1, Math.round(r.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    const start = performance.now();
    function render() {
      resize();
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.time, (performance.now() - start) * 0.001);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      requestAnimationFrame(render);
    }
    render();
  }

  document.querySelectorAll('.carousel-footer .btn').forEach(initChrome);
})();
