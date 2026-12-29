(() => {
  const canvas = document.querySelector('#countdown');
  const ctx = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const particleCount = 260;
  const colors = ['#ff86bb', '#ffd0e5', '#f0529a', '#ffffff'];
  let width = 0;
  let height = 0;
  let scale = 1;
  let particles = [];
  let targets = {};
  let raf = 0;
  let lastTime = 0;
  let elapsed = 0;
  let scattered = false;

  const rand = (min, max) => min + Math.random() * (max - min);
  const ease = t => {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  };

  function makeTargets(number) {
    const fontSize = Math.min(width * 0.46, height * 0.66, 430);
    const sample = document.createElement('canvas');
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sample.width = Math.ceil(fontSize * 0.9);
    sample.height = Math.ceil(fontSize * 1.15);
    sampleCtx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    sampleCtx.textAlign = 'center';
    sampleCtx.textBaseline = 'middle';
    sampleCtx.fillStyle = '#fff';
    sampleCtx.fillText(number, sample.width / 2, sample.height / 2);
    const pixels = sampleCtx.getImageData(0, 0, sample.width, sample.height).data;
    const points = [];
    for (let y = 0; y < sample.height; y += 5) {
      for (let x = 0; x < sample.width; x += 5) {
        if (pixels[(y * sample.width + x) * 4 + 3] > 100) {
          points.push({ x: width / 2 + x - sample.width / 2, y: height / 2 + y - sample.height / 2 });
        }
      }
    }
    return Array.from({ length: particleCount }, (_, i) => points[Math.floor(i * points.length / particleCount)] || { x: width / 2, y: height / 2 });
  }

  function resize() {
    scale = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    targets = { 3: makeTargets('3'), 2: makeTargets('2'), 1: makeTargets('1') };
    if (!particles.length) {
      particles = Array.from({ length: particleCount }, () => ({
        x: rand(0, width), y: rand(0, height),
        driftX: rand(-34, 34), driftY: rand(-34, 34),
        scatterX: rand(0, width), scatterY: rand(0, height),
        radius: rand(1.7, 3.5), color: colors[Math.floor(Math.random() * colors.length)],
        glow: rand(2, 9)
      }));
    }
  }

  function draw(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += reducedMotion ? 0.05 : dt;
    ctx.clearRect(0, 0, width, height);

    // Let the loose cloud roam before it gathers into the countdown.
    const gatherStart = reducedMotion ? 0 : 2.5;
    const gatherDuration = reducedMotion ? 0 : 0.9;
    const numberWindow = 1.25;
    const transitionDuration = reducedMotion ? 0 : 0.5;
    let destination = targets[3];
    let fromTargets = null;
    let moveProgress = 1;
    let scatterProgress = null;
    const afterGather = elapsed - gatherStart - gatherDuration;
    const stageSpan = transitionDuration + numberWindow;
    if (afterGather >= numberWindow) {
      const afterThree = afterGather - numberWindow;
      if (afterThree < transitionDuration) {
        fromTargets = targets[3]; destination = targets[2]; moveProgress = ease(afterThree / transitionDuration);
      } else if (afterThree < stageSpan) {
        destination = targets[2];
      } else {
        const afterTwo = afterThree - stageSpan;
        if (afterTwo < transitionDuration) {
          fromTargets = targets[2]; destination = targets[1]; moveProgress = ease(afterTwo / transitionDuration);
        } else if (afterTwo < stageSpan) {
          destination = targets[1];
        } else {
          destination = targets[1];
          scatterProgress = ease((afterTwo - stageSpan) / 0.85);
        }
      }
    }
    const gatherProgress = elapsed < gatherStart ? 0 : ease((elapsed - gatherStart) / gatherDuration);
    particles.forEach((particle, i) => {
      let x, y;
      if (elapsed < gatherStart) {
        particle.x += particle.driftX * dt;
        particle.y += particle.driftY * dt;
        if (particle.x < 0 || particle.x > width) particle.driftX *= -1;
        if (particle.y < 0 || particle.y > height) particle.driftY *= -1;
        particle.x = Math.max(0, Math.min(width, particle.x));
        particle.y = Math.max(0, Math.min(height, particle.y));
        x = particle.x + Math.sin(elapsed * 1.4 + i) * 5;
        y = particle.y + Math.cos(elapsed * 1.2 + i * 0.7) * 5;
      } else if (fromTargets) {
        x = fromTargets[i].x + (destination[i].x - fromTargets[i].x) * moveProgress;
        y = fromTargets[i].y + (destination[i].y - fromTargets[i].y) * moveProgress;
      } else if (scatterProgress !== null && !scattered) {
        x = destination[i].x + (particle.scatterX - destination[i].x) * scatterProgress;
        y = destination[i].y + (particle.scatterY - destination[i].y) * scatterProgress;
        particle.x = x;
        particle.y = y;
        if (scatterProgress >= 1 && i === particleCount - 1) scattered = true;
      } else if (scattered) {
        if (elapsed >= gatherStart + gatherDuration + numberWindow + stageSpan * 2 + 0.85) {
          particle.x += particle.driftX * dt;
          particle.y += particle.driftY * dt;
          if (particle.x < 0 || particle.x > width) particle.driftX *= -1;
          if (particle.y < 0 || particle.y > height) particle.driftY *= -1;
          particle.x = Math.max(0, Math.min(width, particle.x));
          particle.y = Math.max(0, Math.min(height, particle.y));
        }
        x = particle.x;
        y = particle.y;
      } else {
        x = particle.x + (destination[i].x - particle.x) * gatherProgress;
        y = particle.y + (destination[i].y - particle.y) * gatherProgress;
      }
      ctx.globalAlpha = 0.78 + 0.22 * Math.sin(now * 0.003 + i);
      ctx.fillStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = particle.glow;
      ctx.beginPath();
      ctx.arc(x, y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    raf = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf), { once: true });
  raf = requestAnimationFrame(draw);
})();
