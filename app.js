(async () => {
  await Promise.all([window.rainConfigReady, window.orientationReady]);
  const config = window.rainConfig || {};
  const canvas = document.querySelector('#rain');
  const ctx = canvas.getContext('2d', { alpha: false });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glyphs = config.characters || '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const colors = config.colors || ['#76133e', '#aa1b58', '#d82775', '#f0529a', '#ff86bb', '#ffd0e5'];
  const introDelay = reducedMotion ? 0 : (config.introDelayMs ?? 550);
  let width = 0, height = 0, scale = 1, columns = [];
  let previous = 0, startedAt = 0, rainStartedAt = 0, raf = 0, cellGap = 18;

  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const randomInt = (min, max) => Math.floor(randomBetween(min, max + 1));
  let nextGlyphIndex = 0;
  function nextGlyph() {
    const char = glyphs[nextGlyphIndex % glyphs.length];
    nextGlyphIndex++;
    return char;
  }

  function resize() {
    scale = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const mobile = width <= (config.mobile?.maxWidth ?? 499);
    const settings = mobile ? (config.mobile || {}) : (config.desktop || {});
    cellGap = settings.columnGap ?? 18;
    const count = Math.ceil(width / cellGap);
    columns = Array.from({ length: count }, (_, index) => {
      const trail = randomInt(config.trailLengthMin ?? 9, config.trailLengthMax ?? 25);
      const size = randomBetween(settings.fontSizeMin ?? 11, settings.fontSizeMax ?? 15);
      const step = size * 1.5;
      const visibleAtStart = Math.random() < (config.initialVisibleFraction ?? 0.3);
      const initialY = visibleAtStart
        ? randomBetween(-trail * step, height)
        : -trail * step - Math.random() * height * 0.12;
      return {
        x: index * cellGap + Math.random() * 3,
        y: initialY,
        speed: randomBetween(config.speedMin ?? 45, config.speedMax ?? 160),
        size,
        chars: Array.from({ length: trail }, nextGlyph),
        tint: Math.random(),
        startDelay: reducedMotion ? 0 : Math.random() * (config.startupStaggerMs ?? 2200),
        respawnAt: 0,
        sway: Math.random() * Math.PI * 2,
      };
    });
  }

  function resetAmbientStream(stream, elapsed) {
    stream.speed = randomBetween(config.speedMin ?? 45, config.speedMax ?? 160);
    const trailLength = randomInt(config.trailLengthMin ?? 9, config.trailLengthMax ?? 25);
    stream.chars = Array.from({ length: trailLength }, nextGlyph);
    const step = stream.size * 1.5;
    stream.y = -stream.chars.length * step - Math.random() * height * 0.2;
    stream.startDelay = 0;
    stream.respawnAt = elapsed + (reducedMotion ? 0 : Math.random() * (config.respawnStaggerMs ?? 900) / 1000);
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
    if (!rainStartedAt) rainStartedAt = now;
    const rainElapsed = (now - rainStartedAt) / 1000;

    ctx.fillStyle = `rgba(0, 0, 0, ${config.tailFade ?? 0.19})`;
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const stream of columns) {
      if (rainElapsed < stream.startDelay / 1000 || rainElapsed < stream.respawnAt) continue;
      const step = stream.size * 1.5;
      stream.y += stream.speed * dt;
      if (stream.y > height + stream.chars.length * step) {
        resetAmbientStream(stream, rainElapsed);
        continue;
      }

      ctx.font = `${stream.size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
      const streamX = stream.x + Math.sin(rainElapsed * 0.7 + stream.sway) * 1.2;
      for (let i = 0; i < stream.chars.length; i++) {
        // Draw the configured sequence downward: first character on top, next below.
        const y = stream.y + i * step;
        if (y < -step || y > height + step) continue;
        const fade = 1 - i / stream.chars.length;
        const isHead = i === 0;
        const colorIndex = isHead ? colors.length - 1 : Math.min(colors.length - 2, Math.floor((fade * (colors.length - 2) + stream.tint) % (colors.length - 1)));
        ctx.globalAlpha = isHead ? 0.96 : 0.18 + fade * 0.58;
        ctx.fillStyle = colors[colorIndex];
        ctx.shadowColor = isHead ? '#ff5da8' : 'transparent';
        ctx.shadowBlur = isHead ? 10 : 0;
        ctx.fillText(stream.chars[i], streamX, y);
      }

      if (Math.random() < (config.highlightChance ?? 0.018) && stream.chars.length > 3) {
        const at = randomInt(2, stream.chars.length - 2);
        const y = stream.y + at * step;
        if (y > 0 && y < height) {
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = colors[colors.length - 1];
          ctx.shadowColor = '#ff62ac';
          ctx.shadowBlur = 8;
          ctx.fillText(stream.chars[at], streamX, y);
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
