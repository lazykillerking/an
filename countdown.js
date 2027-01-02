(async () => {
  await Promise.all([window.rainConfigReady, window.orientationReady]);
  const canvas = document.querySelector('#countdown');
  const ctx = canvas.getContext('2d');
  const settings = window.rainConfig?.countdown || {};
  const messageSettings = window.rainConfig?.message || {};
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const particleCount = settings.particleCount ?? 1600;
  const sequence = (settings.sequence?.length ? settings.sequence : ['3', '2', '1', 'HAPPY', 'BIRTHDAY', 'TO', 'ANEESHA'])
    .map(value => String(value));
  const colors = settings.colors || ['#ff86bb', '#ffd0e5', '#f0529a', '#ffffff'];
  let width = 0, height = 0, scale = 1;
  let particles = [], targets = [], scatterPoints = [], finalScatterPoints = [];
  let raf = 0, lastTime = 0, elapsed = 0, screenReady = false;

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
    const scatterRadius = settings.scatterRadiusPx ?? 42;
    scatterPoints = sequence.slice(1).map((_, transition) => Array.from({ length: particleCount }, (_, i) => {
      const anchor = targets[transition][i];
      const angle = rand(0, Math.PI * 2);
      const distance = rand(scatterRadius * 0.35, scatterRadius);
      return { x: anchor.x + Math.cos(angle) * distance, y: anchor.y + Math.sin(angle) * distance };
    }));
    const finalScatterCount = Math.floor(particleCount * (settings.finalScatterFraction ?? 0.78));
    finalScatterPoints = Array.from({ length: particleCount }, (_, i) => {
      if (i >= finalScatterCount) return { x: rand(0, width), y: rand(0, height) };
      const side = Math.floor(Math.random() * 4);
      if (side === 0) return { x: rand(-width * 0.35, -30), y: rand(0, height) };
      if (side === 1) return { x: rand(width + 30, width * 1.35), y: rand(0, height) };
      if (side === 2) return { x: rand(0, width), y: rand(-height * 0.35, -30) };
      return { x: rand(0, width), y: rand(height + 30, height * 1.35) };
    });
    if (!particles.length) {
      particles = Array.from({ length: particleCount }, () => {
        const isOffscreen = Math.random() < (settings.initialOffscreenFraction ?? 0.92);
        let x = rand(0, width), y = rand(0, height);
        if (isOffscreen) {
          const side = Math.floor(Math.random() * 4);
          if (side === 0) { x = rand(0, width); y = rand(-height * 0.7, -24); }
          else if (side === 1) { x = rand(0, width); y = rand(height + 24, height * 1.7); }
          else if (side === 2) { x = rand(-width * 0.7, -24); y = rand(0, height); }
          else { x = rand(width + 24, width * 1.7); y = rand(0, height); }
        }
        return {
        x, y,
        driftX: rand(-34, 34), driftY: rand(-34, 34),
        radius: rand(1.15, 2.65), colorIndex: Math.floor(Math.random() * colors.length)
        };
      });
    }
    particles.forEach(particle => {
      particle.x = Math.max(-width * 0.75, Math.min(width * 1.75, particle.x));
      particle.y = Math.max(-height * 0.75, Math.min(height * 1.75, particle.y));
    });
  }

  function roam(particle, dt) {
    particle.x += particle.driftX * dt;
    particle.y += particle.driftY * dt;
    if (particle.x < -width * 0.75 || particle.x > width * 1.75) particle.driftX *= -1;
    if (particle.y < -height * 0.75 || particle.y > height * 1.75) particle.driftY *= -1;
    particle.x = Math.max(-width * 0.75, Math.min(width * 1.75, particle.x));
    particle.y = Math.max(-height * 0.75, Math.min(height * 1.75, particle.y));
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
    const scatterCount = Math.floor(particleCount * (settings.scatterFraction ?? 1));
    const finalHold = (settings.finalHoldMs ?? 3000) / 1000;
    const finalScatter = reducedMotion ? 0 : (settings.finalScatterMs ?? 900) / 1000;
    const finalScatterCount = Math.floor(particleCount * (settings.finalScatterFraction ?? 0.78));
    const finalNameStart = roamMs + gather + (sequence.length - 1) * (hold + scatter + regroup);
    screenReady = elapsed >= finalNameStart + finalHold + finalScatter;
    const afterRoam = elapsed - roamMs;
    const afterGather = afterRoam - gather;
    const gatherProgress = gather > 0 ? ease(afterRoam / gather) : 1;
    const buckets = colors.map(() => []);

    particles.forEach((particle, i) => {
      let x, y;
      if (elapsed < roamMs) {
        roam(particle, dt);
        x = particle.x + Math.sin(elapsed * 1.4 + i) * 5;
        y = particle.y + Math.cos(elapsed * 1.2 + i * 0.7) * 5;
      } else if (afterRoam < gather) {
        x = particle.x + (targets[0][i].x - particle.x) * gatherProgress;
        y = particle.y + (targets[0][i].y - particle.y) * gatherProgress;
      } else {
        const transitionLength = hold + scatter + regroup;
        const transitionIndex = Math.floor(Math.max(0, afterGather) / transitionLength);
        const transitionTime = Math.max(0, afterGather) - transitionIndex * transitionLength;
        const currentIndex = Math.min(transitionIndex, sequence.length - 1);
        if (currentIndex >= sequence.length - 1 || sequence.length === 1) {
          const finalElapsed = Math.max(0, afterGather - (sequence.length - 1) * transitionLength);
          const finalTarget = targets[sequence.length - 1][i];
          if (finalElapsed < finalHold || finalScatter === 0) {
            x = finalTarget.x;
            y = finalTarget.y;
          } else {
            const amount = ease((finalElapsed - finalHold) / finalScatter);
            x = finalTarget.x + (finalScatterPoints[i].x - finalTarget.x) * amount;
            y = finalTarget.y + (finalScatterPoints[i].y - finalTarget.y) * amount;
          }
        } else if (transitionTime < hold) {
          x = targets[currentIndex][i].x;
          y = targets[currentIndex][i].y;
        } else if (transitionTime < hold + scatter) {
          if (i < scatterCount) {
            const amount = ease((transitionTime - hold) / scatter);
            const cloud = scatterPoints[currentIndex][i];
            x = targets[currentIndex][i].x + (cloud.x - targets[currentIndex][i].x) * amount;
            y = targets[currentIndex][i].y + (cloud.y - targets[currentIndex][i].y) * amount;
          } else {
            x = targets[currentIndex][i].x;
            y = targets[currentIndex][i].y;
          }
        } else {
          const amount = ease((transitionTime - hold - scatter) / regroup);
          const cloud = scatterPoints[currentIndex][i];
          const startX = i < scatterCount ? cloud.x : targets[currentIndex][i].x;
          const startY = i < scatterCount ? cloud.y : targets[currentIndex][i].y;
          x = startX + (targets[currentIndex + 1][i].x - startX) * amount;
          y = startY + (targets[currentIndex + 1][i].y - startY) * amount;
        }
      }
      if (elapsed >= roamMs + gather && afterGather >= 0) {
        const transitionLength = hold + scatter + regroup;
        const transitionIndex = Math.floor(afterGather / transitionLength);
        const transitionTime = afterGather - transitionIndex * transitionLength;
        const isSettled = transitionIndex >= sequence.length - 1 || transitionTime < hold || transitionTime >= hold + scatter + regroup;
        if (isSettled && (transitionIndex >= sequence.length - 1 || transitionTime < hold)) {
          const wobble = 1.35;
          x += Math.sin(now * 0.012 + i * 1.7) * wobble;
          y += Math.cos(now * 0.011 + i * 1.3) * wobble;
        }
      }
      buckets[particle.colorIndex].push(x, y, particle.radius);
    });
    // Batch circles by color so thousands of particles need only a few glow passes.
    for (let colorIndex = 0; colorIndex < buckets.length; colorIndex++) {
      const points = buckets[colorIndex];
      if (!points.length) continue;
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 3) {
        ctx.moveTo(points[i] + points[i + 2], points[i + 1]);
        ctx.arc(points[i], points[i + 1], points[i + 2], 0, Math.PI * 2);
      }
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = colors[colorIndex];
      ctx.shadowColor = colors[colorIndex];
      ctx.shadowBlur = 5;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    raf = requestAnimationFrame(draw);
  }

  resize();
  document.querySelector('main').addEventListener('pointerdown', () => {
    if (!screenReady) return;
    document.body.classList.add('white-screen');
    cancelAnimationFrame(raf);
  });
  const teddy = document.querySelector('#teddy');
  const message = document.querySelector('#message');
  const continueButton = document.querySelector('#continue');
  continueButton.textContent = messageSettings.continueText || 'Continue';
  const revealContinue = () => {
    window.setTimeout(() => {
      continueButton.setAttribute('aria-hidden', 'false');
      continueButton.classList.add('visible');
    }, 1200);
  };
  let messageStarted = false;
  let typingTimer = 0;
  const messageText = (messageSettings.text || 'Some days arrive wrapped in ordinary moments, then turn into something worth remembering. May this year bring you warm laughter, kind surprises, and little adventures that make every day feel special.')
    .replace(/\\n/g, '\n');
  const messageTokens = messageText.split(/(\\b|\\pause)/g).filter(Boolean);
  const fitMessage = () => {
    if (!messageStarted) return;
    const visibleText = message.textContent;
    message.textContent = messageText || visibleText;
    // MESSAGE_FONT_SIZE_PX is the reference size for a 1200×700 viewport.
    // Scale it both up and down with the usable viewport, then constrain it
    // against the message's actual white-area box below.
    const viewportScale = Math.min(window.innerWidth / 1200, window.innerHeight / 700);
    const preferred = Math.max(8, (messageSettings.fontSize ?? 32) * Math.max(0.3, Math.min(2, viewportScale)));
    let low = 8, high = preferred, best = 8;
    while (high - low > 0.25) {
      const size = (low + high) / 2;
      message.style.fontSize = `${size}px`;
      if (message.scrollHeight <= message.clientHeight + 1 && message.scrollWidth <= message.clientWidth + 1) {
        best = size;
        low = size;
      } else high = size;
    }
    message.style.fontSize = `${best}px`;
    message.textContent = visibleText;
  };
  const typeMessage = async () => {
    if (messageStarted) return;
    messageStarted = true;
    message.style.fontFamily = `${messageSettings.font || 'love_2'}, cursive`;
    message.style.display = 'block';
    message.style.fontSize = `${messageSettings.fontSize ?? 32}px`;
    message.textContent = messageText;
    if (document.fonts?.ready) await document.fonts.ready;
    fitMessage();
    message.textContent = '';
    const caret = document.createElement('span');
    caret.className = 'type-caret';
    caret.setAttribute('aria-hidden', 'true');
    message.append(caret);
    requestAnimationFrame(() => message.classList.add('visible'));
    const tokens = messageTokens.flatMap(token => token === '\\b' || token === '\\pause' ? [token] : Array.from(token));
    let index = 0;
    const typeNext = () => {
      if (index >= tokens.length) {
        caret.remove();
        revealContinue();
        return;
      }
      const token = tokens[index++];
      if (index >= tokens.length && token !== '\\b' && token !== '\\pause') {
        message.insertBefore(document.createTextNode(token), caret);
        caret.remove();
        revealContinue();
        return;
      }
      if (token === '\\b' || token === '\\pause') {
        typingTimer = window.setTimeout(typeNext, 1000);
        return;
      }
      message.insertBefore(document.createTextNode(token), caret);
      typingTimer = window.setTimeout(typeNext, Math.max(1, messageSettings.speedMs ?? 55));
    };
    typeNext();
  };
  window.addEventListener('resize', fitMessage, { passive: true });
  window.visualViewport?.addEventListener('resize', fitMessage, { passive: true });
  continueButton.addEventListener('click', () => {
    document.body.classList.add('blank-screen');
    message.remove();
    teddy.remove();
    continueButton.remove();
  });
  teddy.addEventListener('click', event => {
    event.stopPropagation();
    event.currentTarget.classList.add('moved');
    const onMoveEnd = moveEvent => {
      if (moveEvent.target !== teddy || moveEvent.propertyName !== 'transform') return;
      teddy.removeEventListener('transitionend', onMoveEnd);
      typeMessage();
    };
    teddy.addEventListener('transitionend', onMoveEnd);
    // Covers reduced-motion styles and browsers that skip transitionend.
    window.setTimeout(typeMessage, reducedMotion ? 1 : 1100);
  });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf), { once: true });
  raf = requestAnimationFrame(draw);
})();
