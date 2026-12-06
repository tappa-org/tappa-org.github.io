/* Decorative festoons. Each span is pinned at both ends; a lamp pivots at
   its own point on the moving cable. All dimensions below are CSS pixels. */
(() => {
  const colors = {
    honey: '#ffb452', pearl: '#ffe6ad', ruby: '#fa625a',
    rose: '#ef94a5', pine: '#4c8059', blue: '#8bb7e9'
  };
  // Palette, distance between pins, depth of drape, nominal bulb spacing.
  const designs = {
    cover:     ['ruby honey pine pearl', 310, 29, 49],
    colophon:  ['ruby pine pearl',       360, 28, 52]
  };

  function bulb(ctx, x, y, angle, drop, tint) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.save();
    ctx.translate(2, drop + 13);
    ctx.scale(1.35, 0.76);
    const spill = ctx.createRadialGradient(0, 0, 0, 0, 0, 21);
    spill.addColorStop(0, tint + '85');
    spill.addColorStop(0.35, tint + '40');
    spill.addColorStop(0.72, tint + '12');
    spill.addColorStop(1, tint + '00');
    ctx.fillStyle = spill;
    ctx.fillRect(-21, -21, 42, 42);
    ctx.restore();

    ctx.fillStyle = '#354139';
    ctx.fillRect(-0.65, 0, 1.3, drop);
    ctx.translate(0, drop);
    ctx.fillRect(-2, 0, 4, 3.8);
    const glass = ctx.createRadialGradient(-0.7, 7.5, 0, 0, 8, 6);
    glass.addColorStop(0, '#fffdf0');
    glass.addColorStop(0.28, '#fff4d9');
    glass.addColorStop(0.68, tint);
    glass.addColorStop(1, tint + 'a0');
    ctx.fillStyle = glass;
    ctx.shadowColor = tint;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(-1.6, 3.6);
    ctx.bezierCurveTo(-3.4, 6, -3.2, 11.6, -0.5, 13);
    ctx.bezierCurveTo(2.2, 13.8, 3.6, 7, 1.6, 3.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function makeStrand(host, key, index) {
    const [names, pinSpacing, depth, spacing] = designs[key];
    const palette = names.split(' ').map(name => colors[name]);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = 'hanging-lights';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    let width, spans;
    function resize() {
      width = canvas.clientWidth;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      spans = Math.max(1, Math.round(width / pinSpacing));
    }
    function draw(time, swing = 0, follow = 0) {
      ctx.clearRect(0, 0, width, canvas.clientHeight);
      // Inset the end hooks so the first and last fittings are visible.
      const inset = 5;
      const hookY = 7;
      const spanWidth = (width - 2 * inset) / spans;
      let lamp = index;
      for (let n = 0; n < spans; n++) {
        const start = inset + n * spanWidth;
        const phase = n * 1.35 + index * 2.1;
        const breeze = time * (0.85 + index * 0.025) + phase;
        const sag = depth + 3 * Math.cos(phase) + 3.5 * Math.sin(breeze) + swing * 6 * Math.cos(phase);
        const drift = 12 * Math.sin(breeze * 0.83) + 32 * swing;
        const mid = start + spanWidth / 2 + drift;
        ctx.beginPath();
        ctx.moveTo(start, hookY);
        ctx.quadraticCurveTo(mid, hookY + 2 * sag, start + spanWidth, hookY);
        ctx.strokeStyle = '#35443a';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        const count = Math.max(2, Math.round(spanWidth / spacing));
        for (let j = 0; j < count; j++, lamp++) {
          const t = (j + 0.5 + 0.12 * Math.sin(lamp * 2.3)) / count;
          const weight = 2 * t * (1 - t);
          const x = start + spanWidth * t + weight * drift;
          const y = hookY + weight * 2 * sag;
          const angle = 0.24 * Math.sin(breeze - t * 1.3) + 0.65 * follow + 0.08 * Math.sin(lamp);
          bulb(ctx, x, y, angle, 6 + 8 * (0.5 + 0.5 * Math.cos(lamp * 1.7)), palette[lamp % palette.length]);
        }
      }
      // Screw eyes drop from the section rule; each cable meets the eye.
      ctx.strokeStyle = '#706657';
      ctx.lineWidth = 1.3;
      for (let n = 0; n <= spans; n++) {
        const x = inset + n * spanWidth;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, hookY - 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, hookY - 2, 2, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
    const observer = new ResizeObserver(() => { resize(); draw(0); });
    observer.observe(canvas);
    resize();
    draw(0);
    return { canvas, draw };
  }

  const strands = new Map();
  document.querySelectorAll('.cover, .colophon').forEach((host, index) => {
    const key = host.className;
    if (!designs[key]) return;
    const strand = makeStrand(host, key, host.matches('.colophon') ? 11 : index);
    if (strand) strands.set(strand.canvas, strand);
  });

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let frame;
  let previousTime = 0;
  let previousScroll = window.scrollY;
  let swing = 0, speed = 0;
  let follow = 0, followSpeed = 0;

  // A scroll impulse pulls the cable. The hanging bulbs follow on a
  // second, softer spring and keep swinging briefly after scrolling stops.
  window.addEventListener('scroll', () => {
    const delta = window.scrollY - previousScroll;
    previousScroll = window.scrollY;
    if (still.matches || document.hidden) return;
    speed = Math.max(-7, Math.min(7, speed + delta * 0.025));
  }, { passive: true });

  function paint(now) {
    const dt = Math.min((now - previousTime) / 1000, 1 / 30);
    previousTime = now;
    speed -= (23 * swing + 4.5 * speed) * dt;
    swing += speed * dt;
    followSpeed += (38 * (swing - follow) - 5.5 * followSpeed) * dt;
    follow += followSpeed * dt;
    visible.forEach(strand => strand.draw(now / 1000, Math.tanh(swing), Math.tanh(follow)));
    frame = requestAnimationFrame(paint);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (document.hidden || still.matches) swing = speed = follow = followSpeed = 0;
    previousTime = performance.now();
    if (document.hidden || !visible.size) return;
    if (still.matches) visible.forEach(strand => strand.draw(0));
    else frame = requestAnimationFrame(paint);
  }
  const visibility = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const strand = strands.get(entry.target);
      if (entry.isIntersecting) visible.add(strand);
      else visible.delete(strand);
    });
    update();
  });
  strands.forEach(strand => visibility.observe(strand.canvas));
  still.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
})();
