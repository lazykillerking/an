(() => {
  const canvas = document.querySelector('#countdown');
  const ctx = canvas.getContext('2d');
  const settings = window.rainConfig?.countdown || {};
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const particleCount = settings.particleCount ?? 900;
  const sequence = (settings.sequence?.length ? settings.sequence : ['3', '2', '1', 'HAPPY', 'BIRTHDAY', 'TO', '[NAME]'])
    .map(value => String(value));
  const colors = ['#ff86bb', '#ffd0e5', '#f0529a', '#ffffff'];
  let width = 0, height = 0, scale = 1;
  let particles = [], targets = [], scatterPoints = [];
  let raf = 0, lastTime = 0, elapsed = 0;

  const rand = (min, max) => min + Math.random() * (max - min);
  const ease = t => {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  };

  function makeTargets(word) {
    const longestWord = Math.max(...sequence.map(item => item.length));
    const fontSize = Math.min(width * 0.86 / Math.max(1, longestWord * 0.62), height * 0.6, 430);
    const sample = document.createElement('canvas');
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    sampleCtx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    const textWidth = Math.ceil(sampleCtx.measureText(word).width);
    sample.width = Math.max(1, textWidth + 20);
    sample.height = Math.ceil(fontSize * 1.3);
    sampleCtx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    sampleCtx.textAlign = 'center';
    sampleCtx.textBaseline = 'middle';
    sampleCtx.fillStyle = '#fff';
    sampleCtx.fillText(word, sample.width / 2, sample.height / 2);
    const pixels = sampleCtx.getImageData(0, 0, sample.width, sample.height).data;
    const points = [];
    for (let y = 0; y < sample.height; y += 4) {
      for (let x = 0; x < sample.width; x += 4) {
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
    targets = sequence.map(makeTargets);
    scatterPoints = sequence.slice(1).map(() => Array.from({ length: particleCount }, () => ({ x: rand(0, width), y: rand(0, height) })));
    if (!particles.length) {
      particles = Array.from({ length: particleCount }, () => ({
        x: rand(0, width), y: rand(0, height),
        driftX: rand(-34, 34), driftY: rand(-34, 34),
        radius: rand(1.15, 2.65), color: colors[Math.floor(Math.random() * colors.length)],
        glow: rand(2, 8)
      }));
    }
  }

  function roam(particle, dt) {
    particle.x += particle.driftX * dt;
    particle.y += particle.driftY * dt;
    if (particle.x < 0 || particle.x > width) particle.driftX *= -1;
    if (particle.y < 0 || particle.y > height) particle.driftY *= -1;
    particle.x = Math.max(0, Math.min(width, particle.x));
    particle.y = Math.max(0, Math.min(height, particle.y));
  }

  function draw(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += reducedMotion ? 0.05 : dt;
    ctx.clearRect(0, 0, width, height);

    const roamMs = reducedMotion ? 0 : (settings.initialRoamMs ?? 2500) / 1000;
    const gather = reducedMotion ? 0 : (settings.gatherMs ?? 900) / 1000;
    const hold = (settings.holdMs ?? 1000) / 1000;
    const scatter = reducedMotion ? 0 : (settings.scatterMs ?? 380) / 1000;
    const regroup = reducedMotion ? 0 : (settings.regroupMs ?? 550) / 1000;
    const afterRoam = elapsed - roamMs;
    const afterGather = afterRoam - gather;

    particles.forEach((particle, i) => {
      let x, y;
      if (elapsed < roamMs) {
        roam(particle, dt);
        x = particle.x + Math.sin(elapsed * 1.4 + i) * 5;
        y = particle.y + Math.cos(elapsed * 1.2 + i * 0.7) * 5;
      } else if (afterRoam < gather) {
        const amount = ease(afterRoam / gather);
        x = particle.x + (targets[0][i].x - particle.x) * amount;
        y = particle.y + (targets[0][i].y - particle.y) * amount;
      } else {
        const transitionLength = hold + scatter + regroup;
        const transitionIndex = Math.floor(Math.max(0, afterGather) / transitionLength);
        const transitionTime = Math.max(0, afterGather) - transitionIndex * transitionLength;
        const currentIndex = Math.min(transitionIndex, sequence.length - 1);
        if (currentIndex >= sequence.length - 1 || sequence.length === 1) {
          x = targets[sequence.length - 1][i].x;
          y = targets[sequence.length - 1][i].y;
        } else if (transitionTime < hold) {
          x = targets[currentIndex][i].x;
          y = targets[currentIndex][i].y;
        } else if (transitionTime < hold + scatter) {
          const amount = ease((transitionTime - hold) / scatter);
          const cloud = scatterPoints[currentIndex][i];
          x = targets[currentIndex][i].x + (cloud.x - targets[currentIndex][i].x) * amount;
          y = targets[currentIndex][i].y + (cloud.y - targets[currentIndex][i].y) * amount;
        } else {
          const amount = ease((transitionTime - hold - scatter) / regroup);
          const cloud = scatterPoints[currentIndex][i];
          x = cloud.x + (targets[currentIndex + 1][i].x - cloud.x) * amount;
          y = cloud.y + (targets[currentIndex + 1][i].y - cloud.y) * amount;
        }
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
