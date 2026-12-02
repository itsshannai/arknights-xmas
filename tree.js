// A rotating cone carries every glyph on a continuous spiral ribbon.
function createWishTree(canvas, wishes) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { burst() {} };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const text = Array.from(wishes.join("  ✦  "));
  const colors = ["#bfebcc", "#e1f1cf", "#83cdb4", "#ffda96"];
  const count = Math.max(330, text.length);
  const tau = Math.PI * 2;
  const points = Array.from({ length: count }, (_, i) => {
    const t = Math.sqrt((i + 1) / count);
    return { t, angle: t * tau * 10, char: text[i % text.length], color: colors[i % 13 < 3 ? 3 : i % 3] };
  });
  let width, height, frame, last = -100, burstAt = -10000;
  function draw(now) {
    const still = motion.matches;
    const time = still ? 0 : now * .00015;
    const size = Math.min(width / 1.08, height);
    const cx = width * .5, top = (height - size) / 2 + size * .12;
    const age = Math.min(1, Math.max(0, (now - burstAt) / 2150));
    const swell = still ? 0 : Math.sin(Math.PI * age) ** 2;
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [i, p] of points.entries()) {
      const angle = p.angle + time;
      const z = Math.cos(angle);
      const radius = size * .355 * p.t;
      const x = cx + Math.sin(angle) * radius;
      const y = top + size * .69 * p.t + z * radius * .13;
      const drift = p.angle * 4.31 + i * 2.4;
      const spread = size * (.09 + .22 * p.t) * swell;
      ctx.globalAlpha = (.55 + z * .34) * (1 - swell * .24);
      ctx.fillStyle = p.color;
      ctx.font = Math.max(8, size * (.019 + (z + 1) * .005)) + 'px "Songti SC",serif';
      ctx.fillText(p.char, x + Math.cos(drift) * spread, y + Math.sin(drift) * spread);
      if (i % 4 === 0) {
        ctx.fillStyle = i % 3 ? "#ffdd94" : "#fffbea";
        ctx.beginPath();
        ctx.arc(x + Math.cos(drift) * spread, y + 6 + Math.sin(drift) * spread, size * .0026, 0, tau);
        ctx.fill();
      }
    }
    ctx.globalAlpha = .9;
    ctx.fillStyle = "#ffe1a1";
    ctx.shadowColor = "#ffab44";
    ctx.shadowBlur = 14 + swell * 10;
    ctx.font = size * (.09 + swell * .025) + "px Georgia";
    ctx.fillText("✦", cx, top);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = .35;
    ctx.strokeStyle = "#edcd8d";
    ctx.beginPath();
    ctx.ellipse(cx, top + size * .79, size * (.34 + swell * .1), size * .028, 0, 0, tau);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (now - last >= 32) { draw(now); last = now; }
    frame = requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    draw(performance.now());
    if (!motion.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width; height = rect.height;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    restart();
  }
  new ResizeObserver(resize).observe(canvas);
  motion.addEventListener("change", restart);
  document.addEventListener("visibilitychange", restart);
  resize();
  return { burst() { burstAt = performance.now(); } };
}
