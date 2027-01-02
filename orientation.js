(() => {
  const gate = document.querySelector('#orientation-gate');
  const isPhone = matchMedia('(pointer: coarse)').matches;
  const isLandscape = matchMedia('(orientation: landscape)');

  let resolveReady;
  window.orientationReady = new Promise(resolve => { resolveReady = resolve; });

  if (!isPhone || isLandscape.matches) {
    gate.hidden = true;
    resolveReady();
    return;
  }

  gate.hidden = false;
  let started = false;
  const startWhenLandscape = () => {
    if (!isLandscape.matches || started) return;
    started = true;
    gate.hidden = true;
    resolveReady();
  };
  const status = gate.querySelector('small');
  const requestFullscreen = async () => {
    const root = document.documentElement;
    const enterFullscreen = root.requestFullscreen || root.webkitRequestFullscreen || root.webkitRequestFullScreen;
    if (!enterFullscreen) {
      status.textContent = 'This browser does not support page fullscreen. Rotate to continue; browser controls may stay visible.';
      return;
    }
    try {
      await enterFullscreen.call(root, { navigationUI: 'hide' });
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        status.textContent = 'The browser did not allow fullscreen. Rotate to continue; browser controls may stay visible.';
      }
    } catch {
      status.textContent = 'The browser did not allow fullscreen. Rotate to continue; browser controls may stay visible.';
    }
  };

  // Fullscreen APIs require a user gesture, so request it on the first tap.
  gate.addEventListener('click', requestFullscreen, { once: true });
  isLandscape.addEventListener('change', startWhenLandscape);
  window.addEventListener('resize', startWhenLandscape);
})();
