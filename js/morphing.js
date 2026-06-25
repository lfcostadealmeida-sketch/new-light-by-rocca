/* =============================================
   MORPHING LIGHT — background for #outros
   Ported from React/Three.js to vanilla WebGL
   ============================================= */
(function () {
  const canvas = document.getElementById('outros-canvas');
  if (!canvas) return;

  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) return;

  const section = document.getElementById('outros');

  const vert = `
    attribute vec2 a_position;
    void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
  `;

  const frag = `
    precision highp float;
    uniform vec2  u_resolution;
    uniform float u_time;

    void main() {
      vec2 uv = (gl_FragCoord.xy - u_resolution * 0.5) / u_resolution.yy;

      float angle = -1.5708;
      mat2 rotation = mat2(cos(angle), -sin(angle),
                           sin(angle),  cos(angle));
      uv = rotation * uv;

      float c = distance(uv, vec2(0.0));
      float a = u_time * 2.5;

      vec3 light = vec3(
        0.5 - acos(sin(c * 4.0 + a)),
        0.5 - acos(sin(c * 8.0 + a)),
        0.0
      );
      vec3 source = mix(light, vec3(5.0), 0.5 - c);
      vec3 hue = mix(
        vec3(1.0, 0.41, 0.71),
        vec3(0.0, 1.0, 1.0),
        (uv.y - sin(u_time)) * 0.5
      );
      vec3 color = mix(source, hue, uv.x);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      console.error('Morphing shader error:', gl.getShaderInfoLog(s));
    return s;
  }

  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1,  -1,  1,
    -1,  1,  1, -1,   1,  1
  ]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const U = {
    res  : gl.getUniformLocation(prog, 'u_resolution'),
    time : gl.getUniformLocation(prog, 'u_time'),
  };

  function resize() {
    const w = section.offsetWidth;
    const h = section.offsetHeight;
    canvas.width  = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  let raf;
  const startTime = performance.now();
  function render() {
    raf = requestAnimationFrame(render);
    const t = (performance.now() - startTime) * 0.001;
    gl.uniform2f(U.res,  canvas.width, canvas.height);
    gl.uniform1f(U.time, t);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  render();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else render();
  });
})();
