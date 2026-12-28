(() => {
  const canvas = document.querySelector('#rain');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%&*+-<>/';
  const pinks = ['#4b102d', '#76133e', '#aa1b58', '#d82775', '#f0529a', '#ff86bb', '#ffd0e5'];
  const introDelay = reducedMotion ? 0 : 550;
  let width = 0;
  let height = 0;
  let scale = 1;
  let columns = [];
  let previous = 0;
  let startedAt = 0;
  let raf = 0;

  function resize() {
    scale = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // Narrow spacing creates the dense, continuous field while keeping work in a single canvas.
    const cell = width < 500 ? 15 : 18;
    const count = Math.ceil(width / cell);
    columns = Array.from({ length: count }, (_, index) => ({
      x: index * cell + Math.random() * 3,
      y: -Math.random() * height * 1.5,
      speed: 45 + Math.random() * 115,
      size: width < 500 ? 10 + Math.random() * 3 : 11 + Math.random() * 4,
      trail: 9 + Math.floor(Math.random() * 17),
      chars: [],
      changeIn: Math.random() * 0.3,
      tint: Math.random()
    }));
    for (const stream of columns) {
      stream.chars = Array.from({ length: stream.trail }, () => glyph());
    }
  }

  function glyph() {
    return glyphs[Math.floor(Math.random() * glyphs.length)];
  }

  function draw(now) {
    if (!startedAt) startedAt = now;
    const dt = Math.min((now - previous) / 1000 || 0.016, 0.04);
    previous = now;

    if (now - startedAt < introDelay) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
      raf = requestAnimationFrame(draw);
      return;
    }

    // A near black wash leaves a short luminous trace behind each falling stream.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.19)';
    ctx.fillRect(0, 0, width, height);

    for (const stream of columns) {
      const step = stream.size * 1.5;
      stream.y += stream.speed * dt;
      stream.changeIn -= dt;
      if (stream.changeIn <= 0) {
        // Refresh a few glyphs at a time so each stream has a living, irregular texture.
        const changes = Math.random() < 0.55 ? 1 : 2;
        for (let i = 0; i < changes; i++) {
          const at = Math.floor(Math.random() * stream.chars.length);
          stream.chars[at] = glyph();
        }
        stream.changeIn = 0.08 + Math.random() * 0.32;
      }

      if (stream.y - stream.chars.length * step > height) {
        stream.y = -Math.random() * height * 0.65;
        stream.x = Math.floor(Math.random() * Math.ceil(width / step)) * (width < 500 ? 15 : 18);
        stream.speed = 45 + Math.random() * 115;
        stream.trail = 9 + Math.floor(Math.random() * 17);
        stream.chars = Array.from({ length: stream.trail }, () => glyph());
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${stream.size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      for (let i = 0; i < stream.chars.length; i++) {
        const y = stream.y - i * step;
        if (y < -step || y > height + step) continue;
        const fade = 1 - i / stream.chars.length;
        const isHead = i === 0;
        const colorIndex = isHead ? 6 : Math.min(5, Math.floor((fade * 5 + stream.tint) % 6));
        ctx.globalAlpha = isHead ? 0.96 : 0.18 + fade * 0.58;
        ctx.fillStyle = pinks[colorIndex];
        if (isHead) {
          ctx.shadowColor = '#ff5da8';
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillText(stream.chars[i], stream.x, y);
      }
      // Occasionally brighten a glyph in the trail, like a signal catching the light.
      if (Math.random() < 0.018) {
        const at = 2 + Math.floor(Math.random() * Math.max(1, stream.chars.length - 3));
        const y = stream.y - at * step;
        if (y > 0 && y < height) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = '#ffd9eb';
          ctx.shadowColor = '#ff62ac';
          ctx.shadowBlur = 8;
          ctx.fillText(stream.chars[at], stream.x, y);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    raf = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf), { once: true });
  raf = requestAnimationFrame(draw);
})();
