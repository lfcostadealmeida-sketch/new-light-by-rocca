/* =============================================
   GRADIENT BARS — background for #paineis-led
   Ported from React GradientBars to vanilla JS
   ============================================= */
(function () {
  const container = document.getElementById('led-bars');
  if (!container) return;

  const NUM_BARS        = 9;
  const GRADIENT_FROM   = 'rgb(200, 80, 192)';   // neon magenta — site palette
  const GRADIENT_TO     = 'transparent';
  const ANIM_DURATION   = 2;                       // seconds

  /* ---- Height formula (mirrors React component) ---- */
  function calcHeight(index, total) {
    const position          = index / (total - 1);
    const center            = 0.5;
    const distFromCenter    = Math.abs(position - center);
    const heightPct         = Math.pow(distFromCenter * 2, 1.2);
    const minH = 30, maxH = 100;
    return minH + (maxH - minH) * heightPct;
  }

  /* ---- Inject keyframes once ---- */
  if (!document.getElementById('led-bars-style')) {
    const style = document.createElement('style');
    style.id = 'led-bars-style';
    style.textContent = `
      @keyframes pulseBar {
        0%   { transform: scaleY(var(--init-scale)); }
        100% { transform: scaleY(calc(var(--init-scale) * 0.7)); }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---- Build bars ---- */
  container.innerHTML = '';
  container.style.cssText = `
    position: absolute;
    inset: 0;
    display: flex;
    width: 100%;
    height: 100%;
    z-index: 0;
    overflow: hidden;
  `;

  for (let i = 0; i < NUM_BARS; i++) {
    const h     = calcHeight(i, NUM_BARS);
    const scale = h / 100;
    const delay = (i * 0.1).toFixed(2);

    const bar = document.createElement('div');
    bar.style.cssText = `
      flex: 1 0 calc(100% / ${NUM_BARS});
      max-width: calc(100% / ${NUM_BARS});
      height: 100%;
      background: linear-gradient(to top, ${GRADIENT_FROM}, ${GRADIENT_TO});
      transform: scaleY(${scale});
      transform-origin: bottom;
      animation: pulseBar ${ANIM_DURATION}s ease-in-out ${delay}s infinite alternate;
      --init-scale: ${scale};
    `;
    container.appendChild(bar);
  }
})();
