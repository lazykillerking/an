// Customize the character rain here.
window.rainConfig = {
  // Each stream advances through these characters in order, then loops to the start.
  characters: "HAPPYBIRTHDAYhappybirthday",

  colors: [
    "#4b102d",
    "#76133e",
    "#aa1b58",
    "#d82775",
    "#f0529a",
    "#ff86bb",
    "#ffd0e5"
  ],

  mobile: {
    maxWidth: 499,
    columnGap: 15,
    fontSizeMin: 10,
    fontSizeMax: 13
  },
  desktop: {
    columnGap: 18,
    fontSizeMin: 11,
    fontSizeMax: 15
  },

  speedMin: 45,
  speedMax: 160,
  trailLengthMin: 9,
  trailLengthMax: 25,
  introDelayMs: 550,
  tailFade: 0.19,
  highlightChance: 0.018,
  startupStaggerMs: 2200,
  respawnStaggerMs: 900,

  // Edit this list to change the particle countdown and message sequence.
  countdown: {
    particleCount: 900,
    sequence: ["3", "2", "1", "HAPPY", "BIRTHDAY", "TO", "[NAME]"],
    initialRoamMs: 2500,
    gatherMs: 900,
    holdMs: 1000,
    scatterMs: 380,
    regroupMs: 550,
    scatterFraction: 1,
    scatterRadiusPx: 42,
    initialOffscreenFraction: 0.92,
    finalHoldMs: 3000,
    finalScatterMs: 900,
    finalScatterFraction: 0.78
  }
};
