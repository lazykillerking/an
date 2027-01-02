(() => {
  const number = (values, key, fallback) => {
    const parsed = Number(values[key]);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const list = (values, key, fallback, separator = ',') =>
    (values[key] || fallback).split(separator).map(value => value.trim()).filter(Boolean);

  window.rainConfigReady = fetch('/api/config', { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error(`Could not load server config (${response.status})`);
      return response.json();
    })
    .then(values => {
      window.rainConfig = {
        characters: values.RAIN_CHARACTERS || '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        colors: list(values, 'RAIN_COLORS', '#4b102d,#76133e,#aa1b58,#d82775,#f0529a,#ff86bb,#ffd0e5'),
        mobile: {
          maxWidth: number(values, 'MOBILE_MAX_WIDTH', 499),
          columnGap: number(values, 'MOBILE_COLUMN_GAP', 15),
          fontSizeMin: number(values, 'MOBILE_FONT_SIZE_MIN', 10),
          fontSizeMax: number(values, 'MOBILE_FONT_SIZE_MAX', 13)
        },
        desktop: {
          columnGap: number(values, 'DESKTOP_COLUMN_GAP', 18),
          fontSizeMin: number(values, 'DESKTOP_FONT_SIZE_MIN', 11),
          fontSizeMax: number(values, 'DESKTOP_FONT_SIZE_MAX', 15)
        },
        speedMin: number(values, 'RAIN_SPEED_MIN', 45),
        speedMax: number(values, 'RAIN_SPEED_MAX', 160),
        trailLengthMin: number(values, 'RAIN_TRAIL_LENGTH_MIN', 9),
        trailLengthMax: number(values, 'RAIN_TRAIL_LENGTH_MAX', 25),
        introDelayMs: number(values, 'RAIN_INTRO_DELAY_MS', 550),
        tailFade: number(values, 'RAIN_TAIL_FADE', 0.19),
        highlightChance: number(values, 'RAIN_HIGHLIGHT_CHANCE', 0.018),
        startupStaggerMs: number(values, 'RAIN_STARTUP_STAGGER_MS', 2200),
        respawnStaggerMs: number(values, 'RAIN_RESPAWN_STAGGER_MS', 900),
        initialVisibleFraction: number(values, 'RAIN_INITIAL_VISIBLE_FRACTION', 0.3),
        countdown: {
          particleCount: number(values, 'COUNTDOWN_PARTICLE_COUNT', 1600),
          sequence: list(values, 'COUNTDOWN_SEQUENCE', '3|2|1|HAPPY|BIRTHDAY|TO|ANEESHA', '|'),
          colors: list(values, 'COUNTDOWN_COLORS', '#ff86bb,#ffd0e5,#f0529a,#ffffff'),
          initialRoamMs: number(values, 'COUNTDOWN_INITIAL_ROAM_MS', 2500),
          gatherMs: number(values, 'COUNTDOWN_GATHER_MS', 900),
          holdMs: number(values, 'COUNTDOWN_HOLD_MS', 1000),
          scatterMs: number(values, 'COUNTDOWN_SCATTER_MS', 380),
          regroupMs: number(values, 'COUNTDOWN_REGROUP_MS', 550),
          scatterFraction: number(values, 'COUNTDOWN_SCATTER_FRACTION', 1),
          scatterRadiusPx: number(values, 'COUNTDOWN_SCATTER_RADIUS_PX', 42),
          initialOffscreenFraction: number(values, 'COUNTDOWN_INITIAL_OFFSCREEN_FRACTION', 0.92),
          finalHoldMs: number(values, 'COUNTDOWN_FINAL_HOLD_MS', 3000),
          finalScatterMs: number(values, 'COUNTDOWN_FINAL_SCATTER_MS', 900),
          finalScatterFraction: number(values, 'COUNTDOWN_FINAL_SCATTER_FRACTION', 0.96)
        },
        message: {
          text: values.MESSAGE_TEXT || 'Some days arrive wrapped in ordinary moments, then turn into something worth remembering. May this year bring you warm laughter, kind surprises, and little adventures that make every day feel special.',
          speedMs: number(values, 'MESSAGE_TYPEWRITER_SPEED_MS', 55),
          fontSize: number(values, 'MESSAGE_FONT_SIZE_PX', 32),
          continueText: values.MESSAGE_CONTINUE_TEXT || 'Continue',
          font: ['love_2', 'love_3', 'love_8'].includes((values.MESSAGE_FONT || '').trim().toLowerCase())
            ? values.MESSAGE_FONT.trim().toLowerCase()
            : 'love_2'
        }
      };
    })
    .catch(error => {
      console.error('Animation settings were not loaded from .env. Serve this folder over HTTP and check that .env is accessible.', error);
      window.rainConfig = {};
    });
})();
