/* ==========================================================================
   The Physics of Tokyo Gold — Beginner-Friendly Interactive Biomechanics
   1. Interactive Car-Braking Analogy Visualizer (Inside Phase 5)
   2. Bigger Multi-Stride Phase 1 + Smooth Tracking Camera
   3. Single-Phase Animation Mode + Color-Coded Legs + Per-Phase Callouts
   ========================================================================== */

(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const GROUND_Y = 372;
  const FOUL_X = 1135;       // World-space foul line (smooth tracking camera pans from 0 to 345)
  const WORLD_W = 1480;
  const RELEASE_T = 0.82;
  const MS_TO_KMH = 3.6;

  // Larger, clearer limb segment lengths (~190px tall athletic silhouette)
  const SEG = {
    thigh: 54,
    shin: 52,
    lowerSpine: 33,
    upperSpine: 36,
    neck: 16,
    headR: 13.5,
    upperArm: 34,
    forearm: 33,
    javLength: 256,
    javGripOffset: 116,
  };

  // Athlete biomechanical profiles
  const ATHLETES = {
    neeraj: {
      name: 'Neeraj Chopra',
      style: 'Elastic Bow Style',
      massKg: 86,
      approachSpeed: 7.55,
      idealReleaseSpeed: 29.85,
      idealDistance: 89.4,
      shearThreshold: 0.60,
      slipSensitivity: 0.72,
      bowExtraDeg: 11,
      peakGrfBase: 6.9,
      accent: '#F5B841',
      bodyScale: 0.99,
      muscleBulk: 0.98,
    },
    vetter: {
      name: 'Johannes Vetter',
      style: 'Hard-Stop Power Style',
      massKg: 100,
      approachSpeed: 8.25,
      idealReleaseSpeed: 30.85,
      idealDistance: 94.6,
      shearThreshold: 0.85,
      slipSensitivity: 1.55,
      bowExtraDeg: 0,
      peakGrfBase: 8.4,
      accent: '#38BDF8',
      bodyScale: 1.04,
      muscleBulk: 1.15,
    },
  };

  // Plain-English 6-phase definitions with expanded Phase 1 (0.00 -> 0.25!)
  const PHASES = [
    {
      id: 1,
      min: 0.00,
      max: 0.25,
      pill: 'Phase 1 of 6 · The Run-Up',
      title: 'Building Controlled Forward Speed',
      desc: 'Watch the thrower take rhythmic running strides down the track, building smoothly up to ~27–30 km/h while carrying the spear steady above the shoulder.',
      backLeg: 'Cyan shoe: Driving rhythmically against the runway to build smooth running speed.',
      frontLeg: 'Gold shoe: Cycling forward lightly in a balanced, relaxed sprinting stride.',
    },
    {
      id: 2,
      min: 0.25,
      max: 0.39,
      pill: 'Phase 2 of 6 · Pull Spear Back',
      title: 'Turning Sideways & Lengthening the Pull',
      desc: 'Without slowing down, the chest turns sideways and the throwing arm stretches completely straight behind—creating over 2 meters of extra room to accelerate the spear.',
      backLeg: 'Cyan shoe: Pushing through the transition stride as the upper body rotates sideways.',
      frontLeg: 'Gold shoe: Staying quick and light underneath the hips so running speed never drops.',
    },
    {
      id: 3,
      min: 0.39,
      max: 0.56,
      pill: 'Phase 3 of 6 · Sideways Crossovers',
      title: 'Bounding Sideways to Get the Legs Ahead',
      desc: 'Watch the cyan back leg cross swiftly in front of the gold leg—racing the hips ahead of the shoulders while keeping full momentum alive.',
      backLeg: 'Cyan shoe: Driving rapidly across in front during sideways crossover bounds.',
      frontLeg: 'Gold shoe: Pushing off low and fast so the hips stay well ahead of the upper body.',
    },
    {
      id: 4,
      min: 0.56,
      max: 0.67,
      pill: 'Phase 4 of 6 · Back Leg Push',
      title: 'Twisting the Body Like a Drawn Bow',
      desc: 'The cyan back foot plants first and shoves the right hip forward while the shoulders stay twisted far behind—stretching the core and chest like a spring.',
      backLeg: 'Cyan shoe: Planted firmly! Actively pushing and twisting the right hip forward toward the field.',
      frontLeg: 'Gold shoe: Reaching far out in front in mid-air, getting ready to slam down as the brake.',
    },
    {
      id: 5,
      min: 0.67,
      max: 0.86,
      pill: 'Phase 5 of 6 · Block & Whip Launch',
      title: 'Front Leg Brakes & Human Whip Launches',
      desc: 'Just like car tires locking on solid asphalt, the gold front leg braces straight—halting forward motion so energy whips up the spine and arm past 105 km/h.',
      backLeg: 'Cyan shoe: Pivoting onto the toes as hip and torso energy surges upward into the throwing arm.',
      frontLeg: 'Gold shoe: Locked nearly straight like a car brake, absorbing 6 to 8 times body weight to catapult speed upward.',
      frontLegSlip: 'SLIPPING FORWARD on the soft Tokyo rubber! Just like skidding car tires, the foot slides, the knee softens, and stopping power leaks into the track.',
    },
    {
      id: 6,
      min: 0.86,
      max: 1.00,
      pill: 'Phase 6 of 6 · Stop & Recover',
      title: 'Absorbing Momentum Behind the Foul Line',
      desc: 'With the spear climbing cleanly through the sky, the thrower brakes or dives forward to stop safely behind the white foul line.',
      backLeg: 'Cyan shoe: Swinging forward rapidly to catch the athlete\'s weight before the foul line.',
      frontLeg: 'Gold shoe: Pushing off cleanly as the thrower stops behind the white line.',
      frontLegSlip: 'Throwing the athlete off-balance forward after the foot slide, risking a foul over the line.',
    },
  ];

  // Expanded World-Space Keyframed Pose Timeline (t: 0..1)
  // Phase 1 (0.00..0.25) has 4 distinct athletic sprint strides!
  const KEYFRAMES = [
    // --- PHASE 1: BIGGER MULTI-STRIDE RUN-UP (0.00 -> 0.25) ---
    {
      t: 0.00,
      hipX: 130, hipY: 274,
      lFootX: 90, lFootY: 360, lToeAngle: 22,
      rFootX: 174, rFootY: 356, rToeAngle: -14,
      pelvisLean: 14, chestArch: 16, headPitch: 6,
      rShOffX: 4, rUpperAng: 58, rForeAng: -36,
      lShOffX: 4, lUpperAng: 118, lForeAng: 34,
      javAng: -4,
      backDrive: 0.12, blockForce: 0, bowTension: 0,
    },
    {
      t: 0.065,
      hipX: 215, hipY: 268,
      lFootX: 256, lFootY: 352, lToeAngle: -16,
      rFootX: 174, rFootY: 372, rToeAngle: 18,
      pelvisLean: 13, chestArch: 15, headPitch: 6,
      rShOffX: 4, rUpperAng: 62, rForeAng: -34,
      lShOffX: 4, lUpperAng: 72, lForeAng: 10,
      javAng: -5,
      backDrive: 0.16, blockForce: 0, bowTension: 0,
    },
    {
      t: 0.13,
      hipX: 306, hipY: 272,
      lFootX: 268, lFootY: 372, lToeAngle: 14,
      rFootX: 354, rFootY: 348, rToeAngle: -16,
      pelvisLean: 12, chestArch: 14, headPitch: 6,
      rShOffX: 4, rUpperAng: 60, rForeAng: -35,
      lShOffX: 5, lUpperAng: 122, lForeAng: 38,
      javAng: -5,
      backDrive: 0.16, blockForce: 0, bowTension: 0,
    },
    {
      t: 0.195,
      hipX: 400, hipY: 268,
      lFootX: 446, lFootY: 350, lToeAngle: -15,
      rFootX: 362, rFootY: 372, rToeAngle: 20,
      pelvisLean: 12, chestArch: 14, headPitch: 5,
      rShOffX: 3, rUpperAng: 64, rForeAng: -32,
      lShOffX: 5, lUpperAng: 76, lForeAng: 14,
      javAng: -6,
      backDrive: 0.18, blockForce: 0, bowTension: 0.04,
    },
    // --- PHASE 2: PULL SPEAR BACK / WITHDRAWAL (0.25 -> 0.39) ---
    {
      t: 0.25,
      hipX: 486, hipY: 272,
      lFootX: 462, lFootY: 372, lToeAngle: 8,
      rFootX: 534, rFootY: 352, rToeAngle: -12,
      pelvisLean: 9, chestArch: 6, headPitch: 4,
      rShOffX: -4, rUpperAng: 122, rForeAng: 142,
      lShOffX: 8, lUpperAng: 32, lForeAng: -4,
      javAng: -11,
      backDrive: 0.2, blockForce: 0, bowTension: 0.10,
    },
    {
      t: 0.39,
      hipX: 648, hipY: 276,
      lFootX: 606, lFootY: 372, lToeAngle: 16,
      rFootX: 684, rFootY: 352, rToeAngle: -14,
      pelvisLean: 0, chestArch: -9, headPitch: 2,
      rShOffX: -11, rUpperAng: 164, rForeAng: 174,
      lShOffX: 11, lUpperAng: 2, lForeAng: -16,
      javAng: -20,
      backDrive: 0.24, blockForce: 0, bowTension: 0.22,
    },
    // --- PHASE 3: SIDEWAYS CROSSOVERS (0.39 -> 0.56) ---
    {
      t: 0.47,
      hipX: 736, hipY: 278,
      lFootX: 774, lFootY: 350, lToeAngle: -14,
      rFootX: 706, rFootY: 372, rToeAngle: 18,
      pelvisLean: -5, chestArch: -16, headPitch: 1,
      rShOffX: -12, rUpperAng: 168, rForeAng: 177,
      lShOffX: 11, lUpperAng: -6, lForeAng: -22,
      javAng: -25,
      backDrive: 0.30, blockForce: 0, bowTension: 0.30,
    },
    {
      t: 0.56,
      hipX: 822, hipY: 280,
      lFootX: 772, lFootY: 356, lToeAngle: 26,
      rFootX: 878, rFootY: 356, rToeAngle: -16,
      pelvisLean: -7, chestArch: -21, headPitch: 0,
      rShOffX: -13, rUpperAng: 171, rForeAng: 178,
      lShOffX: 12, lUpperAng: -11, lForeAng: -26,
      javAng: -29,
      backDrive: 0.42, blockForce: 0, bowTension: 0.40,
    },
    // --- PHASE 4: BACK LEG PUSH (0.56 -> 0.67) ---
    {
      t: 0.63,
      hipX: 896, hipY: 286,
      lFootX: 934, lFootY: 348, lToeAngle: -18,
      rFootX: 892, rFootY: 372, rToeAngle: 4,
      pelvisLean: 3, chestArch: -25, headPitch: -4,
      rShOffX: -14, rUpperAng: 172, rForeAng: 179,
      lShOffX: 12, lUpperAng: -14, lForeAng: -30,
      javAng: -32,
      backDrive: 0.94, blockForce: 0.05, bowTension: 0.68,
    },
    // --- PHASE 5: FRONT BLOCK LEG & WHIP LAUNCH (0.67 -> 0.86) ---
    {
      t: 0.70,
      hipX: 944, hipY: 288,
      lFootX: 1020, lFootY: 372, lToeAngle: -10,
      rFootX: 892, rFootY: 372, rToeAngle: 24,
      pelvisLean: 14, chestArch: -26, headPitch: -6,
      rShOffX: -14, rUpperAng: 168, rForeAng: 176,
      lShOffX: 10, lUpperAng: 26, lForeAng: -18,
      javAng: -33,
      backDrive: 0.84, blockForce: 0.88, bowTension: 1.0,
    },
    {
      t: 0.765,
      hipX: 968, hipY: 282,
      lFootX: 1020, lFootY: 372, lToeAngle: 0,
      rFootX: 904, rFootY: 370, rToeAngle: 44,
      pelvisLean: 19, chestArch: 5, headPitch: -8,
      rShOffX: -2, rUpperAng: -112, rForeAng: 172,
      lShOffX: -4, lUpperAng: 118, lForeAng: 54,
      javAng: -35,
      backDrive: 0.40, blockForce: 1.0, bowTension: 0.62,
    },
    {
      // Exact Release at RELEASE_T = 0.82
      t: 0.82,
      hipX: 990, hipY: 274,
      lFootX: 1020, lFootY: 372, lToeAngle: 0,
      rFootX: 924, rFootY: 364, rToeAngle: 52,
      pelvisLean: 23, chestArch: 28, headPitch: -12,
      rShOffX: 8, rUpperAng: -54, rForeAng: -40,
      lShOffX: -8, lUpperAng: 132, lForeAng: 92,
      javAng: -35,
      backDrive: 0.10, blockForce: 0.72, bowTension: 0.12,
    },
    // --- PHASE 6: STOP & RECOVER BEHIND FOUL LINE (0.86 -> 1.00) ---
    {
      t: 0.90,
      hipX: 1026, hipY: 282,
      lFootX: 1022, lFootY: 372, lToeAngle: 12,
      rFootX: 1068, rFootY: 366, rToeAngle: -8,
      pelvisLean: 32, chestArch: 42, headPitch: -6,
      rShOffX: 10, rUpperAng: 18, rForeAng: 44,
      lShOffX: -9, lUpperAng: 148, lForeAng: 122,
      javAng: -33,
      backDrive: 0, blockForce: 0.25, bowTension: 0,
    },
    {
      t: 1.00,
      hipX: 1058, hipY: 294,
      lFootX: 1006, lFootY: 368, lToeAngle: 28,
      rFootX: 1098, rFootY: 372, rToeAngle: 0,
      pelvisLean: 40, chestArch: 48, headPitch: -2,
      rShOffX: 8, rUpperAng: 58, rForeAng: 84,
      lShOffX: -8, lUpperAng: 158, lForeAng: 140,
      javAng: -28,
      backDrive: 0, blockForce: 0.10, bowTension: 0,
    },
  ];

  // Car Analogy State
  const carState = {
    t: 0.62,
    mode: 'firm',
    playing: false,
    lastFrame: null,
  };

  // Javelin Thrower State
  const state = {
    t: 0.72,            // starts right inside Phase 5 Block & Whip
    playing: false,
    playScope: 'full',  // 'full' | 'phase'
    lockedPhaseId: 5,   // used when playScope === 'phase'
    phaseHoldSec: 0,    // brief pause at end of single-phase loop for visual clarity
    speed: 0.35,
    athlete: 'neeraj',
    surface: 'tokyo',
    traction: 0.72,
    showKinetic: true,
    showVectors: true,
    showBow: true,
    showGhost: false,
    lastFrameTime: null,
  };

  // DOM References
  const dom = {
    readProgress: document.getElementById('readProgress'),

    // Car Analogy DOM
    carSvg: document.getElementById('carAnalogySvg'),
    btnCarFirm: document.getElementById('btnCarFirm'),
    btnCarSlip: document.getElementById('btnCarSlip'),
    btnCarPlay: document.getElementById('btnCarPlay'),
    carPlayIcon: document.getElementById('carPlayIcon'),
    carPlayLabel: document.getElementById('carPlayLabel'),
    btnCarReset: document.getElementById('btnCarReset'),
    carSlider: document.getElementById('carSlider'),
    carCaption: document.getElementById('carCaption'),

    // Javelin Thrower DOM
    svg: document.getElementById('biomechSvg'),
    gridLayer: document.getElementById('gridLayer'),
    worldCamera: document.getElementById('worldCamera'),
    trajectoryLayer: document.getElementById('trajectoryLayer'),
    trackLayer: document.getElementById('trackLayer'),
    ghostLayer: document.getElementById('ghostLayer'),
    athleteLayer: document.getElementById('athleteLayer'),
    kineticLayer: document.getElementById('kineticLayer'),
    bowLayer: document.getElementById('bowLayer'),
    vectorsLayer: document.getElementById('vectorsLayer'),
    effectsLayer: document.getElementById('effectsLayer'),
    screenHudLayer: document.getElementById('screenHudLayer'),
    velocityChart: document.getElementById('velocityChart'),

    btnAthleteNeeraj: document.getElementById('btnAthleteNeeraj'),
    btnAthleteVetter: document.getElementById('btnAthleteVetter'),
    btnSurfaceFirm: document.getElementById('btnSurfaceFirm'),
    btnSurfaceTokyo: document.getElementById('btnSurfaceTokyo'),
    gripSlider: document.getElementById('gripSlider'),
    gripValueLabel: document.getElementById('gripValueLabel'),

    phasePill: document.getElementById('phasePill'),
    timePill: document.getElementById('timePill'),
    phaseHeading: document.getElementById('phaseHeading'),
    phaseDesc: document.getElementById('phaseDesc'),
    backLegStatus: document.getElementById('backLegStatus'),
    frontLegStatus: document.getElementById('frontLegStatus'),

    teleJavSpeed: document.getElementById('teleJavSpeed'),
    teleBlockGrf: document.getElementById('teleBlockGrf'),
    teleTransfer: document.getElementById('teleTransfer'),
    teleSlip: document.getElementById('teleSlip'),
    teleDistance: document.getElementById('teleDistance'),
    slipAlert: document.getElementById('slipAlert'),

    timelineSlider: document.getElementById('timelineSlider'),
    phaseRangeHighlight: document.getElementById('phaseRangeHighlight'),
    btnPlay: document.getElementById('btnPlay'),
    playIcon: document.getElementById('playIcon'),
    playLabel: document.getElementById('playLabel'),
    btnStepBack: document.getElementById('btnStepBack'),
    btnStepFwd: document.getElementById('btnStepFwd'),
    btnScopeFull: document.getElementById('btnScopeFull'),
    btnScopePhase: document.getElementById('btnScopePhase'),
    speedPills: Array.from(document.querySelectorAll('.speed-pill')),
    phaseMarks: Array.from(document.querySelectorAll('.phase-mark')),

    toggleKinetic: document.getElementById('toggleKinetic'),
    toggleVectors: document.getElementById('toggleVectors'),
    toggleBow: document.getElementById('toggleBow'),
    toggleGhost: document.getElementById('toggleGhost'),
  };

  /* ------------------------------------------------------------------------
     Shared Math & SVG Helpers
     ------------------------------------------------------------------------ */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (e0, e1, x) => {
    const u = clamp((x - e0) / (e1 - e0), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const deg2rad = (d) => (d * Math.PI) / 180;

  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function lerpAngle(a, b, u) {
    const diff = ((b - a + 540) % 360) - 180;
    return a + diff * u;
  }

  function getPhaseForT(t) {
    return PHASES.find((p) => t >= p.min && t < p.max) || PHASES[PHASES.length - 1];
  }

  function getActivePhase() {
    if (state.playScope === 'phase') {
      return PHASES.find((p) => p.id === state.lockedPhaseId) || getPhaseForT(state.t);
    }
    return getPhaseForT(state.t);
  }

  /* ========================================================================
     CAR-BRAKING ANALOGY VISUALIZER (Inside Phase 5)
     ======================================================================== */
  function renderCarAnalogy() {
    const svg = dom.carSvg;
    clear(svg);

    const t = carState.t;
    const isFirm = carState.mode === 'firm';
    const ROAD_Y = 204;
    const BRAKE_X = 370;
    const BRAKE_T = 0.42;

    const defs = el('defs', {}, svg);
    const carBg = el('linearGradient', { id: 'carBg', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0%', 'stop-color': '#0E1525' }, carBg);
    el('stop', { offset: '100%', 'stop-color': '#080C15' }, carBg);

    const roadGrad = el('linearGradient', { id: 'roadGrad', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0%', 'stop-color': isFirm ? '#1F2937' : '#3B1A2B' }, roadGrad);
    el('stop', { offset: '100%', 'stop-color': '#0B0F19' }, roadGrad);

    const mCyan = el('marker', { id: 'carArrowCyan', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M 0 1.5 L 8.5 5 L 0 8.5 z', fill: '#38BDF8' }, mCyan);

    const mGold = el('marker', { id: 'carArrowGold', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M 0 1.5 L 8.5 5 L 0 8.5 z', fill: '#F5B841' }, mGold);

    const mRed = el('marker', { id: 'carArrowRed', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M 0 1.5 L 8.5 5 L 0 8.5 z', fill: '#F43F5E' }, mRed);

    el('rect', { x: 0, y: 0, width: 920, height: 265, fill: 'url(#carBg)' }, svg);
    for (let x = 60; x < 920; x += 60) {
      el('line', { x1: x, y1: 0, x2: x, y2: ROAD_Y, stroke: '#334155', 'stroke-width': 1, 'stroke-dasharray': '2 6', opacity: 0.18 }, svg);
    }

    el('rect', { x: 0, y: ROAD_Y, width: 920, height: 61, fill: 'url(#roadGrad)' }, svg);
    el('line', {
      x1: 0, y1: ROAD_Y, x2: 920, y2: ROAD_Y,
      stroke: isFirm ? '#64748B' : '#FB7185',
      'stroke-width': 2.5, opacity: 0.85,
    }, svg);

    for (let x = 24; x < 900; x += 54) {
      el('rect', { x, y: ROAD_Y + 26, width: 28, height: 3, rx: 1.5, fill: 'rgba(148,163,184,0.22)' }, svg);
    }

    const roadLbl = el('text', {
      x: 20, y: ROAD_Y + 48,
      fill: isFirm ? '#94A3B8' : '#FDA4AF',
      'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'letter-spacing': '0.08em',
    }, svg);
    roadLbl.textContent = isFirm
      ? 'SOLID DRY ASPHALT · HIGH GRIP'
      : 'SLIPPERY / SOFT ROAD · LOW GRIP';

    el('rect', { x: BRAKE_X - 2, y: ROAD_Y - 2, width: 4, height: 63, fill: '#F5B841', opacity: 0.85 }, svg);
    const brakeLbl = el('text', {
      x: BRAKE_X + 12, y: ROAD_Y + 48,
      fill: '#F5B841', 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': '600', 'text-anchor': 'start',
    }, svg);
    brakeLbl.textContent = 'BRAKE LINE';

    let carX;
    let carPitchDeg = 0;
    let wheelAngle = 0;
    let carSpeedKmh = 27;

    if (t <= BRAKE_T) {
      const u = t / BRAKE_T;
      carX = lerp(95, BRAKE_X - 66, u);
      wheelAngle = u * 720;
      carSpeedKmh = 27;
    } else {
      const dt = (t - BRAKE_T) / (1 - BRAKE_T);
      if (isFirm) {
        const stopU = 1 - Math.pow(1 - clamp(dt * 5.2, 0, 1), 3);
        carX = (BRAKE_X - 66) + 26 * stopU;
        carPitchDeg = 5.5 * Math.sin(clamp(dt * 4.5, 0, 1) * Math.PI);
        wheelAngle = 720 + 45 * stopU;
        carSpeedKmh = Math.max(0, 27 * (1 - clamp(dt * 5.2, 0, 1)));
      } else {
        const skidU = 1 - Math.pow(1 - clamp(dt * 1.15, 0, 1), 2.1);
        carX = (BRAKE_X - 66) + 178 * skidU;
        carPitchDeg = 1.8 * Math.sin(clamp(dt * 2.5, 0, 1) * Math.PI);
        wheelAngle = 720 + 60 * skidU;
        carSpeedKmh = Math.max(0, 27 * (1 - clamp(dt * 1.15, 0, 1)));
      }
    }

    if (!isFirm && t > BRAKE_T) {
      const skidStart = BRAKE_X - 30;
      const skidEnd = carX + 38;
      if (skidEnd > skidStart) {
        el('line', {
          x1: skidStart, y1: ROAD_Y + 2, x2: skidEnd, y2: ROAD_Y + 2,
          stroke: '#F43F5E', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.85,
        }, svg);
        const skidText = el('text', {
          x: BRAKE_X + 12, y: ROAD_Y + 21,
          fill: '#FDA4AF', 'font-family': 'JetBrains Mono, monospace',
          'font-size': 10, 'font-weight': '600', 'text-anchor': 'start',
        }, svg);
        skidText.textContent = 'TIRES SKIDDING FORWARD';
      }
    }

    const ballLaunchX = BRAKE_X - 50;
    const ballLaunchY = ROAD_Y - 62;
    let ballX = carX;
    let ballY = ballLaunchY;

    const arcColor = isFirm ? '#F5B841' : '#F43F5E';
    const vx = isFirm ? 430 : 210;
    const vy = isFirm ? -175 : -78;
    const g = 320;

    if (t > BRAKE_T) {
      let arcD = `M ${ballLaunchX} ${ballLaunchY}`;
      for (let i = 1; i <= 24; i++) {
        const s = (i / 24) * 1.05;
        const ax = ballLaunchX + vx * s;
        const ay = Math.min(ROAD_Y - 12, ballLaunchY + vy * s + 0.5 * g * s * s);
        arcD += ` L ${ax.toFixed(1)} ${ay.toFixed(1)}`;
        if (ay >= ROAD_Y - 12) break;
      }
      el('path', { d: arcD, fill: 'none', stroke: arcColor, 'stroke-width': 2, 'stroke-dasharray': '5 5', opacity: 0.6 }, svg);

      const flightDt = (t - BRAKE_T) / (1 - BRAKE_T);
      const bx = ballLaunchX + vx * flightDt * 1.02;
      const rawBy = ballLaunchY + vy * flightDt * 1.02 + 0.5 * g * Math.pow(flightDt * 1.02, 2);
      ballX = Math.min(868, bx);
      ballY = Math.min(ROAD_Y - 12, rawBy);
    }

    const carGroup = el('g', {
      transform: `translate(${carX.toFixed(1)}, ${ROAD_Y}) rotate(${carPitchDeg.toFixed(2)}, 20, -14)`,
    }, svg);

    el('path', {
      d: 'M -64 -16 L -58 -36 L -28 -52 L 22 -52 L 46 -34 L 66 -28 L 68 -14 L -64 -14 Z',
      fill: '#23314D', stroke: isFirm ? '#94A3B8' : '#FB7185', 'stroke-width': 1.8,
    }, carGroup);
    el('path', {
      d: 'M -24 -48 L 18 -48 L 37 -34 L -38 -34 Z',
      fill: '#0F172A', stroke: 'rgba(148,163,184,0.4)', 'stroke-width': 1.2,
    }, carGroup);

    el('rect', { x: 61, y: -25, width: 7, height: 6, rx: 2, fill: '#FDE68A' }, carGroup);
    if (t >= BRAKE_T) {
      el('rect', { x: -66, y: -26, width: 7, height: 8, rx: 2, fill: '#F43F5E' }, carGroup);
    }
    el('rect', { x: -16, y: -55, width: 32, height: 3, rx: 1.5, fill: '#64748B' }, carGroup);

    [-38, 38].forEach((wx) => {
      el('circle', { cx: wx, cy: -13, r: 13, fill: '#0B0F1A', stroke: '#94A3B8', 'stroke-width': 2.5 }, carGroup);
      el('circle', { cx: wx, cy: -13, r: 5, fill: '#475569' }, carGroup);
      const rRad = deg2rad(wheelAngle);
      el('line', {
        x1: wx - Math.cos(rRad) * 9, y1: -13 - Math.sin(rRad) * 9,
        x2: wx + Math.cos(rRad) * 9, y2: -13 + Math.sin(rRad) * 9,
        stroke: '#CBD5E1', 'stroke-width': 1.6,
      }, carGroup);
    });

    if (t >= BRAKE_T && t <= 0.85) {
      const fx = carX + 38;
      if (isFirm) {
        el('line', {
          x1: fx, y1: ROAD_Y - 10, x2: fx - 64, y2: ROAD_Y - 10,
          stroke: '#38BDF8', 'stroke-width': 3.5, 'marker-end': 'url(#carArrowCyan)',
        }, svg);
        const bTxt = el('text', {
          x: carX - 78, y: ROAD_Y - 22,
          fill: '#38BDF8', 'font-family': 'JetBrains Mono, monospace',
          'font-size': 10, 'font-weight': '600', 'text-anchor': 'end',
        }, svg);
        bTxt.textContent = 'HARD STOP (SOLID GRIP)';
      } else {
        el('line', {
          x1: fx, y1: ROAD_Y - 10, x2: fx + 54, y2: ROAD_Y - 10,
          stroke: '#F43F5E', 'stroke-width': 3.2, 'marker-end': 'url(#carArrowRed)',
        }, svg);
      }
    }

    el('circle', { cx: ballX, cy: ballY, r: 16, fill: arcColor, opacity: 0.2 }, svg);
    el('circle', { cx: ballX, cy: ballY, r: 10.5, fill: arcColor, stroke: '#FFFBEB', 'stroke-width': 1.8 }, svg);

    if (t > BRAKE_T && t < 0.85) {
      el('line', {
        x1: ballX + 12, y1: ballY - 4,
        x2: ballX + (isFirm ? 62 : 34), y2: ballY - (isFirm ? 20 : 8),
        stroke: arcColor, 'stroke-width': 3,
        'marker-end': isFirm ? 'url(#carArrowGold)' : 'url(#carArrowRed)',
      }, svg);
    }

    el('rect', { x: 18, y: 14, width: 214, height: 50, rx: 10, fill: 'rgba(8,12,20,0.82)', stroke: 'rgba(148,163,184,0.22)' }, svg);
    const spdLbl = el('text', { x: 30, y: 31, fill: '#94A3B8', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.5 }, svg);
    spdLbl.textContent = 'CAR SPEEDOMETER';
    const spdVal = el('text', { x: 30, y: 52, fill: '#F8FAFC', 'font-family': 'JetBrains Mono, monospace', 'font-size': 16, 'font-weight': '700' }, svg);
    spdVal.textContent = `${Math.round(carSpeedKmh)} km/h`;

    el('rect', { x: 512, y: 14, width: 390, height: 50, rx: 10, fill: 'rgba(8,12,20,0.82)', stroke: isFirm ? 'rgba(245,184,65,0.45)' : 'rgba(244,63,94,0.5)' }, svg);
    const resTitle = el('text', {
      x: 526, y: 32,
      fill: isFirm ? '#F5B841' : '#FB7185',
      'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': '700',
    }, svg);
    resTitle.textContent = isFirm ? 'RESULT: FULL CATAPULT LAUNCH' : 'RESULT: WEAK LAUNCH (ENERGY LEAKED)';
    const resSub = el('text', {
      x: 526, y: 51,
      fill: '#CBD5E1', 'font-family': 'Space Grotesk, sans-serif', 'font-size': 12.2,
    }, svg);
    resSub.textContent = isFirm
      ? 'Abrupt stop shoots forward speed cleanly into the ball.'
      : 'Skidding tires waste stopping power—ball barely hops.';

    dom.carSlider.value = Math.round(t * 1000);
    dom.carCaption.className = `car-caption${isFirm ? '' : ' slip-caption'}`;
    dom.carCaption.innerHTML = isFirm
      ? '<strong>Solid Asphalt (Firm Block Leg):</strong> The tires lock cleanly at the brake line. Because the car stops abruptly, forward momentum shoots straight into the ball—launching it far ahead.'
      : '<strong>Slippery Surface (Soft Track Slip):</strong> The tires skid forward instead of locking. Without a sudden stop, the slingshot effect collapses—the exact same thing that happens when a javelin thrower\'s front foot slips.';
  }

  function tickCar(now) {
    if (!carState.playing) {
      carState.lastFrame = null;
      return;
    }
    if (carState.lastFrame !== null) {
      const dt = Math.min(0.05, (now - carState.lastFrame) / 1000);
      carState.t += dt / 2.6;
      if (carState.t >= 1) {
        carState.t = 1;
        setCarPlaying(false);
      }
      renderCarAnalogy();
    }
    carState.lastFrame = now;
    if (carState.playing) requestAnimationFrame(tickCar);
  }

  function setCarPlaying(play) {
    carState.playing = play;
    dom.carPlayIcon.textContent = play ? '❚❚' : '▶';
    dom.carPlayLabel.textContent = play ? 'Pause' : 'Watch Brake';
    if (play) {
      if (carState.t >= 0.98) carState.t = 0;
      carState.lastFrame = null;
      requestAnimationFrame(tickCar);
    }
  }

  function setCarMode(mode) {
    carState.mode = mode;
    dom.btnCarFirm.classList.toggle('active', mode === 'firm');
    dom.btnCarSlip.classList.toggle('active', mode === 'slip');
    carState.t = 0;
    renderCarAnalogy();
    setCarPlaying(true);
  }

  /* ========================================================================
     JAVELIN BIOMECHANICS ENGINE (Expanded Phase 1 + Tracking Camera + Single-Phase)
     ======================================================================== */
  function solveLegIK(hip, foot, L1, L2) {
    const dx = foot.x - hip.x;
    const dy = foot.y - hip.y;
    const rawDist = Math.hypot(dx, dy);
    const maxReach = L1 + L2 - 0.6;
    const minReach = Math.abs(L1 - L2) + 4;
    const d = clamp(rawDist, minReach, maxReach);
    const base = Math.atan2(dy, dx);
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const alpha = Math.acos(cosA);
    const thighAng = base - alpha;
    const knee = {
      x: hip.x + Math.cos(thighAng) * L1,
      y: hip.y + Math.sin(thighAng) * L1,
    };
    const actualFoot = rawDist > maxReach
      ? { x: hip.x + (dx / rawDist) * maxReach, y: hip.y + (dy / rawDist) * maxReach }
      : foot;
    return { knee, ankle: actualFoot };
  }

  function limbPath(p1, p2, r1, r2, bulge = 1.0) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    const midX = lerp(p1.x, p2.x, 0.36);
    const midY = lerp(p1.y, p2.y, 0.36);
    const midR = lerp(r1, r2, 0.36) * bulge;

    const a1 = { x: p1.x + nx * r1, y: p1.y + ny * r1 };
    const a2 = { x: p2.x + nx * r2, y: p2.y + ny * r2 };
    const b2 = { x: p2.x - nx * r2, y: p2.y - ny * r2 };
    const b1 = { x: p1.x - nx * r1, y: p1.y - ny * r1 };

    const cA = { x: midX + nx * midR, y: midY + ny * midR };
    const cB = { x: midX - nx * midR, y: midY - ny * midR };

    return [
      `M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)}`,
      `Q ${cA.x.toFixed(1)} ${cA.y.toFixed(1)} ${a2.x.toFixed(1)} ${a2.y.toFixed(1)}`,
      `A ${r2.toFixed(1)} ${r2.toFixed(1)} 0 0 1 ${b2.x.toFixed(1)} ${b2.y.toFixed(1)}`,
      `Q ${cB.x.toFixed(1)} ${cB.y.toFixed(1)} ${b1.x.toFixed(1)} ${b1.y.toFixed(1)}`,
      `A ${r1.toFixed(1)} ${r1.toFixed(1)} 0 0 1 ${a1.x.toFixed(1)} ${a1.y.toFixed(1)}`,
      'Z',
    ].join(' ');
  }

  function computePhysics(athleteKey, traction) {
    const prof = ATHLETES[athleteKey];
    const deficit = Math.max(0, prof.shearThreshold - traction);

    const slipCm = 0.28 + Math.pow(deficit * 4.2, 1.32) * 8.6 * prof.slipSensitivity;
    const isSlipping = slipCm > 2.2;

    const softness = clamp(1 - traction, 0, 0.6);
    const trackDepressionPx = (softness * 15) * (prof.massKg / 88);

    const softMicroLoss = softness * (athleteKey === 'neeraj' ? 0.065 : 0.05);
    const transferEff = clamp(
      (athleteKey === 'neeraj' ? 0.962 : 0.955) - softMicroLoss - deficit * 0.92 * prof.slipSensitivity,
      0.66,
      0.965
    );

    const peakGrf = prof.peakGrfBase * (1 - clamp(deficit * 1.15 * prof.slipSensitivity, 0, 0.34));
    const releaseSpeed = prof.idealReleaseSpeed * (0.76 + 0.24 * (transferEff / 0.96));

    const slipAnglePenalty = isSlipping ? (1 - clamp(deficit * 0.34, 0, 0.075)) : 1.0;
    const projectedDist = prof.idealDistance * Math.pow(releaseSpeed / prof.idealReleaseSpeed, 1.92) * slipAnglePenalty;

    return {
      prof,
      deficit,
      slipCm,
      slipPx: slipCm * 3.8,
      isSlipping,
      softness,
      trackDepressionPx,
      transferEff,
      peakGrf,
      releaseSpeed,
      projectedDist,
    };
  }

  // Updated velocity profile with clear ramp-up across expanded Phase 1 (0.00 -> 0.25)
  function evalVelocities(t, phys) {
    const vMaxRun = phys.prof.approachSpeed;
    const vRel = phys.releaseSpeed;
    const eff = phys.transferEff;
    const bump = (center, width) => Math.exp(-Math.pow((t - center) / width, 2));

    // Smooth acceleration ramp during Phase 1 (from ~3.8 m/s = 14 km/h up to full approachSpeed!)
    const runRamp = 0.50 + 0.50 * smoothstep(0.0, 0.26, t);
    const vCurRun = vMaxRun * runRamp;

    const hipBrake = smoothstep(0.68, 0.84, t);
    const hip = clamp(
      vCurRun * (0.95 + 0.14 * bump(0.63, 0.06)) * (1 - 0.62 * hipBrake * (eff / 0.94)) + 1.8 * smoothstep(0.87, 1.0, t),
      2.2,
      11.5
    );

    const shoulderPeak = 13.8 * (eff / 0.95);
    const shoulder = clamp(
      vCurRun * (1 - 0.35 * smoothstep(0.79, 0.94, t)) + shoulderPeak * bump(0.755, 0.048),
      2.5,
      23.5
    );

    const elbowPeak = (vRel * 0.68 - vMaxRun) * (eff / 0.95);
    const elbow = clamp(
      vCurRun * (1 - 0.4 * smoothstep(0.83, 0.95, t)) + elbowPeak * bump(0.792, 0.038),
      3.0,
      25.5
    );

    let javelin;
    if (t <= RELEASE_T) {
      const prePull = smoothstep(0.60, 0.72, t) * 3.8;
      const whipRamp = Math.pow(smoothstep(0.69, RELEASE_T, t), 1.65) * (vRel - vMaxRun - 3.8);
      javelin = vCurRun + prePull + whipRamp;
    } else {
      javelin = vRel * (1 - 0.12 * smoothstep(RELEASE_T, 1.0, t));
    }

    return { hip, shoulder, elbow, javelin };
  }

  function samplePose(t, athleteKey, phys) {
    const prof = ATHLETES[athleteKey];
    const clampedT = clamp(t, 0, 1);

    let k0 = KEYFRAMES[0];
    let k1 = KEYFRAMES[KEYFRAMES.length - 1];
    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (clampedT >= KEYFRAMES[i].t && clampedT <= KEYFRAMES[i + 1].t) {
        k0 = KEYFRAMES[i];
        k1 = KEYFRAMES[i + 1];
        break;
      }
    }

    const span = Math.max(0.0001, k1.t - k0.t);
    const rawU = (clampedT - k0.t) / span;
    const u = rawU * rawU * (3 - 2 * rawU);

    const p = {
      hipX: lerp(k0.hipX, k1.hipX, u),
      hipY: lerp(k0.hipY, k1.hipY, u),
      lFootX: lerp(k0.lFootX, k1.lFootX, u),
      lFootY: lerp(k0.lFootY, k1.lFootY, u),
      lToeAngle: lerp(k0.lToeAngle, k1.lToeAngle, u),
      rFootX: lerp(k0.rFootX, k1.rFootX, u),
      rFootY: lerp(k0.rFootY, k1.rFootY, u),
      rToeAngle: lerp(k0.rToeAngle, k1.rToeAngle, u),
      pelvisLean: lerp(k0.pelvisLean, k1.pelvisLean, u),
      chestArch: lerp(k0.chestArch, k1.chestArch, u),
      headPitch: lerp(k0.headPitch, k1.headPitch, u),
      rShOffX: lerp(k0.rShOffX, k1.rShOffX, u),
      rUpperAng: lerpAngle(k0.rUpperAng, k1.rUpperAng, u),
      rForeAng: lerpAngle(k0.rForeAng, k1.rForeAng, u),
      lShOffX: lerp(k0.lShOffX, k1.lShOffX, u),
      lUpperAng: lerpAngle(k0.lUpperAng, k1.lUpperAng, u),
      lForeAng: lerpAngle(k0.lForeAng, k1.lForeAng, u),
      javAng: lerp(k0.javAng, k1.javAng, u),
      backDrive: lerp(k0.backDrive, k1.backDrive, u),
      blockForce: lerp(k0.blockForce, k1.blockForce, u),
      bowTension: lerp(k0.bowTension, k1.bowTension, u),
    };

    // Neeraj's deeper thoracic C-bow during Phase 4 -> Phase 5
    if (prof.bowExtraDeg > 0) {
      const bowWindow = smoothstep(0.58, 0.70, clampedT) * (1 - smoothstep(0.76, 0.83, clampedT));
      p.chestArch -= prof.bowExtraDeg * bowWindow;
      p.pelvisLean += 3.5 * bowWindow;
    }

    // Neeraj's athletic forward dive recovery in Phase 6
    if (athleteKey === 'neeraj' && clampedT > 0.87) {
      const diveU = smoothstep(0.87, 1.0, clampedT);
      p.hipY += 17 * diveU;
      p.pelvisLean += 14 * diveU;
      p.chestArch += 16 * diveU;
    }

    // Soft track deformation & front-foot slip during Phase 5
    const blockContact = smoothstep(0.67, 0.71, clampedT);
    const slipProgress = smoothstep(0.695, 0.86, clampedT);
    const activeSlipPx = phys.slipPx * slipProgress;
    const depression = phys.trackDepressionPx * p.blockForce;

    if (blockContact > 0.01) {
      p.lFootX += activeSlipPx;
      p.lFootY = Math.min(GROUND_Y + depression, p.lFootY + depression);

      if (phys.isSlipping) {
        const collapse = smoothstep(0.70, 0.82, clampedT) * clamp(phys.slipCm / 8.5, 0, 1);
        p.hipX += activeSlipPx * 0.72;
        p.hipY += 12 * collapse;
        p.chestArch += 9 * collapse;
        p.javAng += 4.5 * collapse;

        if (clampedT > 0.85) {
          const stumble = smoothstep(0.85, 1.0, clampedT) * clamp(phys.slipCm / 7.5, 0, 1);
          p.hipX += 24 * stumble;
          p.rFootX += 26 * stumble;
          p.hipY += 10 * stumble;
          p.chestArch += 12 * stumble;
        }
      }
    }

    const scale = prof.bodyScale;
    const pelvis = { x: p.hipX, y: p.hipY };
    const lHip = { x: pelvis.x + 5, y: pelvis.y + 3 };
    const rHip = { x: pelvis.x - 5, y: pelvis.y + 3 };

    const lLeg = solveLegIK(lHip, { x: p.lFootX, y: p.lFootY }, SEG.thigh * scale, SEG.shin * scale);
    const rLeg = solveLegIK(rHip, { x: p.rFootX, y: p.rFootY }, SEG.thigh * scale, SEG.shin * scale);

    const pRad = deg2rad(p.pelvisLean - 90);
    const midSpine = {
      x: pelvis.x + Math.cos(pRad) * SEG.lowerSpine * scale,
      y: pelvis.y + Math.sin(pRad) * SEG.lowerSpine * scale,
    };

    const cRad = deg2rad(p.chestArch - 90);
    const shoulderCenter = {
      x: midSpine.x + Math.cos(cRad) * SEG.upperSpine * scale,
      y: midSpine.y + Math.sin(cRad) * SEG.upperSpine * scale,
    };

    const headRad = deg2rad(lerp(p.chestArch, p.headPitch, 0.65) - 90);
    const head = {
      x: shoulderCenter.x + Math.cos(headRad) * (SEG.neck + SEG.headR * 0.45) * scale,
      y: shoulderCenter.y + Math.sin(headRad) * (SEG.neck + SEG.headR * 0.45) * scale,
    };

    const rShoulder = { x: shoulderCenter.x + p.rShOffX, y: shoulderCenter.y + 3 };
    const rUA = deg2rad(p.rUpperAng);
    const rElbow = {
      x: rShoulder.x + Math.cos(rUA) * SEG.upperArm * scale,
      y: rShoulder.y + Math.sin(rUA) * SEG.upperArm * scale,
    };
    const rFA = deg2rad(p.rForeAng);
    const rHand = {
      x: rElbow.x + Math.cos(rFA) * SEG.forearm * scale,
      y: rElbow.y + Math.sin(rFA) * SEG.forearm * scale,
    };

    const lShoulder = { x: shoulderCenter.x + p.lShOffX, y: shoulderCenter.y + 4 };
    const lUA = deg2rad(p.lUpperAng);
    const lElbow = {
      x: lShoulder.x + Math.cos(lUA) * SEG.upperArm * scale,
      y: lShoulder.y + Math.sin(lUA) * SEG.upperArm * scale,
    };
    const lFA = deg2rad(p.lForeAng);
    const lHand = {
      x: lElbow.x + Math.cos(lFA) * SEG.forearm * scale,
      y: lElbow.y + Math.sin(lFA) * SEG.forearm * scale,
    };

    let javGrip = { x: rHand.x, y: rHand.y };
    let javAngleDeg = p.javAng;

    if (clampedT > RELEASE_T) {
      const relPose = sampleReleaseAnchor(athleteKey, phys);
      const dt = (clampedT - RELEASE_T) / (1 - RELEASE_T);
      const speedScale = phys.releaseSpeed / 29.5;
      const launchRad = deg2rad(relPose.javAngleDeg);
      const vx = Math.cos(launchRad) * 350 * speedScale;
      const vy = Math.sin(launchRad) * 350 * speedScale;
      const gravity = 155;
      javGrip = {
        x: relPose.x + vx * dt,
        y: relPose.y + vy * dt + 0.5 * gravity * dt * dt,
      };
      const curVy = vy + gravity * dt;
      javAngleDeg = (Math.atan2(curVy, vx) * 180) / Math.PI;
    }

    return {
      raw: p,
      pelvis, midSpine, shoulderCenter, head,
      lHip, lKnee: lLeg.knee, lAnkle: lLeg.ankle, lToeAngle: p.lToeAngle,
      rHip, rKnee: rLeg.knee, rAnkle: rLeg.ankle, rToeAngle: p.rToeAngle,
      rShoulder, rElbow, rHand,
      lShoulder, lElbow, lHand,
      javGrip, javAngleDeg,
      activeSlipPx, depression, blockContact,
    };
  }

  function sampleReleaseAnchor(athleteKey, phys) {
    const prof = ATHLETES[athleteKey];
    const k = KEYFRAMES[11]; // exact release keyframe at t = 0.82
    const slipProgress = smoothstep(0.695, 0.86, RELEASE_T);
    const activeSlipPx = phys.slipPx * slipProgress;
    const collapse = phys.isSlipping ? clamp(phys.slipCm / 8.5, 0, 1) : 0;

    const hipX = k.hipX + (phys.isSlipping ? activeSlipPx * 0.72 : 0);
    const hipY = k.hipY + (phys.isSlipping ? 12 * collapse : 0);
    const chestArch = k.chestArch + (phys.isSlipping ? 9 * collapse : 0);
    const scale = prof.bodyScale;

    const pRad = deg2rad(k.pelvisLean - 90);
    const midX = hipX + Math.cos(pRad) * SEG.lowerSpine * scale;
    const midY = hipY + Math.sin(pRad) * SEG.lowerSpine * scale;
    const cRad = deg2rad(chestArch - 90);
    const shX = midX + Math.cos(cRad) * SEG.upperSpine * scale + k.rShOffX;
    const shY = midY + Math.sin(cRad) * SEG.upperSpine * scale + 3;

    const rUA = deg2rad(k.rUpperAng);
    const elX = shX + Math.cos(rUA) * SEG.upperArm * scale;
    const elY = shY + Math.sin(rUA) * SEG.upperArm * scale;
    const rFA = deg2rad(k.rForeAng);
    return {
      x: elX + Math.cos(rFA) * SEG.forearm * scale,
      y: elY + Math.sin(rFA) * SEG.forearm * scale,
      javAngleDeg: k.javAng + (phys.isSlipping ? 4.5 * collapse : 0),
    };
  }

  function initStaticGrid() {
    clear(dom.gridLayer);
    for (let x = 60; x < 960; x += 60) {
      el('line', { x1: x, y1: 0, x2: x, y2: GROUND_Y, stroke: '#334155', 'stroke-width': 1, 'stroke-dasharray': '2 6' }, dom.gridLayer);
    }
    for (let y = 72; y < GROUND_Y; y += 60) {
      el('line', { x1: 0, y1: y, x2: 960, y2: y, stroke: '#334155', 'stroke-width': 1, 'stroke-dasharray': '2 6' }, dom.gridLayer);
    }
  }

  function renderTrack(pose, phys, cameraX) {
    clear(dom.trackLayer);
    const g = dom.trackLayer;
    const isTokyo = state.traction < 0.84;

    const fx = pose.lAnkle.x;
    const dep = pose.depression;
    const trackFill = isTokyo ? 'url(#trackSurfaceTokyo)' : 'url(#trackSurfaceFirm)';

    let topPath;
    if (dep > 0.6 && pose.blockContact > 0.05) {
      const w = 54;
      topPath = [
        `M 0 ${GROUND_Y}`,
        `L ${(fx - w).toFixed(1)} ${GROUND_Y}`,
        `C ${(fx - w * 0.45).toFixed(1)} ${GROUND_Y}, ${(fx - w * 0.25).toFixed(1)} ${(GROUND_Y + dep).toFixed(1)}, ${fx.toFixed(1)} ${(GROUND_Y + dep).toFixed(1)}`,
        `C ${(fx + w * 0.25).toFixed(1)} ${(GROUND_Y + dep).toFixed(1)}, ${(fx + w * 0.45).toFixed(1)} ${GROUND_Y}, ${(fx + w).toFixed(1)} ${GROUND_Y}`,
        `L ${WORLD_W} ${GROUND_Y}`,
      ].join(' ');
    } else {
      topPath = `M 0 ${GROUND_Y} L ${WORLD_W} ${GROUND_Y}`;
    }

    el('path', { d: `${topPath} L ${WORLD_W} 440 L 0 440 Z`, fill: trackFill }, g);

    if (isTokyo) {
      for (let x = 20; x < WORLD_W; x += 26) {
        const distToFoot = Math.abs(x - fx);
        const localDep = distToFoot < 52 ? dep * Math.cos((distToFoot / 52) * (Math.PI / 2)) : 0;
        el('line', {
          x1: x, y1: GROUND_Y + 6 + localDep,
          x2: x + 10, y2: GROUND_Y + 18 + localDep * 0.5,
          stroke: 'rgba(255,255,255,0.08)', 'stroke-width': 1.5,
        }, g);
      }
    }

    el('path', {
      d: topPath, fill: 'none',
      stroke: isTokyo ? '#FB7185' : '#94A3B8', 'stroke-width': 2.2, opacity: 0.72,
    }, g);

    // White Foul Line in World Space
    el('rect', { x: FOUL_X - 3, y: GROUND_Y - 2, width: 6, height: 68, fill: '#F8FAFC', opacity: 0.9 }, g);
    const foulLabel = el('text', {
      x: FOUL_X + 12, y: GROUND_Y + 26,
      fill: '#CBD5E1', 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'letter-spacing': '0.08em',
    }, g);
    foulLabel.textContent = 'WHITE FOUL LINE';

    // Track surface label pinned cleanly to visible viewport left edge
    const surfLabel = el('text', {
      x: cameraX + 20, y: GROUND_Y + 26,
      fill: isTokyo ? '#FDA4AF' : '#CBD5E1',
      'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'letter-spacing': '0.06em',
    }, g);
    surfLabel.textContent = isTokyo
      ? `TOKYO SOFT TRACK · ${Math.round(state.traction * 100)}% GRIP (SPONGY RUBBER)`
      : `FIRM TRACK · ${Math.round(state.traction * 100)}% GRIP (SOLID ANCHOR)`;

    // Distance markers scrolling smoothly along the full runway
    for (let m = 1; m <= 12; m++) {
      const tx = FOUL_X - m * 92;
      if (tx < 30) break;
      el('line', { x1: tx, y1: GROUND_Y, x2: tx, y2: GROUND_Y + 8, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 1.2 }, g);
      const tl = el('text', {
        x: tx, y: GROUND_Y + 52,
        fill: 'rgba(148,163,184,0.62)', 'font-family': 'JetBrains Mono, monospace',
        'font-size': 9, 'text-anchor': 'middle',
      }, g);
      tl.textContent = `${m * 2} meters back`;
    }

    // Slip skid mark under front foot when slipping
    if (phys.isSlipping && pose.activeSlipPx > 2) {
      const startX = pose.lAnkle.x - pose.activeSlipPx;
      const endX = pose.lAnkle.x;
      el('line', {
        x1: startX, y1: GROUND_Y + dep * 0.7,
        x2: endX, y2: GROUND_Y + dep * 0.9,
        stroke: '#F43F5E', 'stroke-width': 4.5, 'stroke-linecap': 'round', filter: 'url(#glowRed)',
      }, g);

      const slipTag = el('text', {
        x: (startX + endX) / 2, y: GROUND_Y + 38,
        fill: '#FFE4E6', 'font-family': 'JetBrains Mono, monospace',
        'font-size': 10, 'font-weight': '600', 'text-anchor': 'middle',
      }, g);
      slipTag.textContent = `FOOT SLID ${phys.slipCm.toFixed(1)} CENTIMETERS`;
    }
  }

  function renderTrajectoryPreview(athleteKey, phys) {
    clear(dom.trajectoryLayer);
    if (state.t < 0.78) return;
    const g = dom.trajectoryLayer;
    const anchor = sampleReleaseAnchor(athleteKey, phys);
    const speedScale = phys.releaseSpeed / 29.5;
    const launchRad = deg2rad(anchor.javAngleDeg);
    const vx = Math.cos(launchRad) * 350 * speedScale;
    const vy = Math.sin(launchRad) * 350 * speedScale;
    const gravity = 155;

    let d = `M ${anchor.x.toFixed(1)} ${anchor.y.toFixed(1)}`;
    for (let i = 1; i <= 24; i++) {
      const u = i / 24;
      const px = anchor.x + vx * u * 1.15;
      const py = anchor.y + vy * u * 1.15 + 0.5 * gravity * Math.pow(u * 1.15, 2);
      if (px > WORLD_W || py < 12) break;
      d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
    }

    el('path', {
      d, fill: 'none',
      stroke: phys.isSlipping ? '#F43F5E' : phys.prof.accent,
      'stroke-width': 1.8, 'stroke-dasharray': '5 6',
      opacity: smoothstep(0.78, 0.83, state.t) * 0.65,
    }, g);
  }

  function drawShoe(ankle, toeAngleDeg, fill, stroke, accentStripe, parent) {
    const rad = deg2rad(toeAngleDeg);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rot = (x, y) => ({ x: ankle.x + x * cos - y * sin, y: ankle.y + x * sin + y * cos });

    const heel = rot(-10, 3.5);
    const toe = rot(19, 3.5);
    const bridge = rot(8, -4.5);
    const top = rot(-4, -5.5);

    const d = `M ${heel.x.toFixed(1)} ${heel.y.toFixed(1)} L ${toe.x.toFixed(1)} ${toe.y.toFixed(1)} Q ${bridge.x.toFixed(1)} ${bridge.y.toFixed(1)} ${top.x.toFixed(1)} ${top.y.toFixed(1)} Z`;
    el('path', { d, fill, stroke, 'stroke-width': 1.4 }, parent);

    // Clear color-coded shoe sole stripe (Cyan = Back Leg, Gold/Red = Front Block Leg)
    if (accentStripe) {
      el('line', {
        x1: heel.x, y1: heel.y, x2: toe.x, y2: toe.y,
        stroke: accentStripe, 'stroke-width': 2.6, 'stroke-linecap': 'round',
      }, parent);
    }
  }

  function renderSilhouette(pose, phys, container, isGhost = false) {
    clear(container);
    const bulk = phys.prof.muscleBulk;
    const accent = phys.prof.accent;

    const backFill = isGhost ? 'none' : '#18243A';
    const midFill = isGhost ? 'none' : '#263550';
    const frontFill = isGhost ? 'none' : '#324667';
    const rimStroke = isGhost ? accent : 'rgba(226, 232, 240, 0.36)';
    const strokeW = isGhost ? 1.6 : 1.25;
    const dash = isGhost ? '4 3' : 'none';

    const styleAttr = (fill, customStroke = rimStroke, customW = strokeW) => ({
      fill, stroke: customStroke, 'stroke-width': customW, 'stroke-dasharray': dash,
    });

    // 1. Far Arm (Left non-throwing arm)
    el('path', { d: limbPath(pose.lShoulder, pose.lElbow, 7.6 * bulk, 5.7 * bulk, 1.08), ...styleAttr(backFill) }, container);
    el('path', { d: limbPath(pose.lElbow, pose.lHand, 5.5 * bulk, 3.8 * bulk, 1.04), ...styleAttr(backFill) }, container);

    // 2. Back Leg (Right Leg — Cyan-Coded for Instant Beginner Clarity!)
    const backLegStroke = isGhost ? accent : 'rgba(56, 189, 248, 0.65)';
    el('path', { d: limbPath(pose.rHip, pose.rKnee, 12.0 * bulk, 7.8 * bulk, 1.12), ...styleAttr(backFill, backLegStroke, isGhost ? 1.5 : 1.4) }, container);
    el('path', { d: limbPath(pose.rKnee, pose.rAnkle, 7.8 * bulk, 4.8 * bulk, 1.15), ...styleAttr(backFill, backLegStroke, isGhost ? 1.5 : 1.4) }, container);
    drawShoe(pose.rAnkle, pose.rToeAngle, isGhost ? 'none' : '#0E2A42', backLegStroke, isGhost ? null : '#38BDF8', container);

    // 3. Sculpted Torso
    const dxS = pose.shoulderCenter.x - pose.pelvis.x;
    const dyS = pose.shoulderCenter.y - pose.pelvis.y;
    const sLen = Math.hypot(dxS, dyS) || 1;
    const nx = -dyS / sLen;
    const ny = dxS / sLen;

    const pW = 12.4 * bulk;
    const mW = 11.0 * bulk;
    const cW = 15.5 * bulk;

    const pL = { x: pose.pelvis.x + nx * pW, y: pose.pelvis.y + ny * pW };
    const pR = { x: pose.pelvis.x - nx * pW, y: pose.pelvis.y - ny * pW };
    const mL = { x: pose.midSpine.x + nx * mW, y: pose.midSpine.y + ny * mW };
    const mR = { x: pose.midSpine.x - nx * mW, y: pose.midSpine.y - ny * mW };
    const cL = { x: pose.shoulderCenter.x + nx * cW, y: pose.shoulderCenter.y + ny * cW };
    const cR = { x: pose.shoulderCenter.x - nx * cW, y: pose.shoulderCenter.y - ny * cW };

    const torsoD = [
      `M ${pL.x.toFixed(1)} ${pL.y.toFixed(1)}`,
      `Q ${mL.x.toFixed(1)} ${mL.y.toFixed(1)} ${cL.x.toFixed(1)} ${cL.y.toFixed(1)}`,
      `Q ${pose.shoulderCenter.x.toFixed(1)} ${(pose.shoulderCenter.y - 6).toFixed(1)} ${cR.x.toFixed(1)} ${cR.y.toFixed(1)}`,
      `Q ${mR.x.toFixed(1)} ${mR.y.toFixed(1)} ${pR.x.toFixed(1)} ${pR.y.toFixed(1)}`,
      `Q ${pose.pelvis.x.toFixed(1)} ${(pose.pelvis.y + 8).toFixed(1)} ${pL.x.toFixed(1)} ${pL.y.toFixed(1)}`,
      'Z',
    ].join(' ');
    el('path', { d: torsoD, ...styleAttr(midFill) }, container);

    // Neck & Head with subtle forward-looking visor indicator
    const hR = SEG.headR * phys.prof.bodyScale;
    el('path', { d: limbPath(pose.shoulderCenter, pose.head, 5.6, 4.8, 1.0), ...styleAttr(midFill) }, container);
    el('circle', { cx: pose.head.x, cy: pose.head.y, r: hR, ...styleAttr(midFill) }, container);
    if (!isGhost) {
      el('path', {
        d: `M ${(pose.head.x + hR * 0.45).toFixed(1)} ${(pose.head.y - 4).toFixed(1)} L ${(pose.head.x + hR * 1.12).toFixed(1)} ${(pose.head.y - 1).toFixed(1)} L ${(pose.head.x + hR * 0.45).toFixed(1)} ${(pose.head.y + 3).toFixed(1)}`,
        fill: 'none', stroke: 'rgba(226,232,240,0.45)', 'stroke-width': 1.2,
      }, container);
    }

    // 4. Front Block Leg (Left Leg — Gold-Coded, turning Red when slipping!)
    const blockHighlight = pose.raw.blockForce > 0.3 && !isGhost;
    const frontAccent = (phys.isSlipping && blockHighlight) ? '#F43F5E' : '#F5B841';
    const frontStroke = isGhost ? accent : (blockHighlight ? frontAccent : 'rgba(245, 184, 65, 0.72)');
    el('path', {
      d: limbPath(pose.lHip, pose.lKnee, 12.2 * bulk, 7.9 * bulk, 1.12),
      ...styleAttr(frontFill, frontStroke, blockHighlight ? 2.1 : (isGhost ? 1.5 : 1.45)),
    }, container);
    el('path', {
      d: limbPath(pose.lKnee, pose.lAnkle, 7.9 * bulk, 4.9 * bulk, 1.15),
      ...styleAttr(frontFill, frontStroke, blockHighlight ? 2.1 : (isGhost ? 1.5 : 1.45)),
    }, container);
    drawShoe(pose.lAnkle, pose.lToeAngle, isGhost ? 'none' : '#3A2A12', frontStroke, isGhost ? null : frontAccent, container);

    // 5. Javelin Spear
    const jRad = deg2rad(pose.javAngleDeg);
    const jCos = Math.cos(jRad);
    const jSin = Math.sin(jRad);
    const tailX = pose.javGrip.x - jCos * SEG.javGripOffset;
    const tailY = pose.javGrip.y - jSin * SEG.javGripOffset;
    const tipX = pose.javGrip.x + jCos * (SEG.javLength - SEG.javGripOffset);
    const tipY = pose.javGrip.y + jSin * (SEG.javLength - SEG.javGripOffset);

    if (!isGhost) {
      const speedGlow = smoothstep(0.71, 0.84, state.t);
      if (speedGlow > 0.1) {
        el('line', {
          x1: tailX, y1: tailY, x2: tipX, y2: tipY,
          stroke: phys.isSlipping ? '#F43F5E' : '#F5B841',
          'stroke-width': 6.5, opacity: 0.28 * speedGlow, filter: 'url(#glowGold)',
        }, container);
      }

      const jNx = -jSin;
      const jNy = jCos;
      const midJX = pose.javGrip.x + jCos * 12;
      const midJY = pose.javGrip.y + jSin * 12;
      const spearD = [
        `M ${tailX.toFixed(1)} ${tailY.toFixed(1)}`,
        `L ${(midJX + jNx * 2.7).toFixed(1)} ${(midJY + jNy * 2.7).toFixed(1)}`,
        `L ${tipX.toFixed(1)} ${tipY.toFixed(1)}`,
        `L ${(midJX - jNx * 2.7).toFixed(1)} ${(midJY - jNy * 2.7).toFixed(1)}`,
        'Z',
      ].join(' ');
      el('path', { d: spearD, fill: 'url(#javMetal)' }, container);

      el('line', {
        x1: pose.javGrip.x - jCos * 10, y1: pose.javGrip.y - jSin * 10,
        x2: pose.javGrip.x + jCos * 10, y2: pose.javGrip.y + jSin * 10,
        stroke: accent, 'stroke-width': 4.6, 'stroke-linecap': 'round',
      }, container);
    } else {
      el('line', {
        x1: tailX, y1: tailY, x2: tipX, y2: tipY,
        stroke: accent, 'stroke-width': 1.5, 'stroke-dasharray': '4 3',
      }, container);
    }

    // 6. Throwing Arm (Right Arm)
    el('path', { d: limbPath(pose.rShoulder, pose.rElbow, 8.2 * bulk, 6.0 * bulk, 1.1), ...styleAttr(frontFill) }, container);
    el('path', { d: limbPath(pose.rElbow, pose.rHand, 5.8 * bulk, 4.0 * bulk, 1.06), ...styleAttr(frontFill) }, container);
    if (!isGhost) {
      el('circle', { cx: pose.rHand.x, cy: pose.rHand.y, r: 4.5, fill: frontFill, stroke: rimStroke, 'stroke-width': 1 }, container);
    }
  }

  function renderKineticChain(pose, phys) {
    clear(dom.kineticLayer);
    if (!state.showKinetic) return;
    const g = dom.kineticLayer;

    const chain = [
      { pt: pose.lAnkle, tPeak: 0.70 },
      { pt: pose.lKnee, tPeak: 0.72 },
      { pt: pose.pelvis, tPeak: 0.74 },
      { pt: pose.midSpine, tPeak: 0.76 },
      { pt: pose.rShoulder, tPeak: 0.78 },
      { pt: pose.rElbow, tPeak: 0.80 },
      { pt: pose.rHand, tPeak: 0.82 },
    ];

    const backChain = [pose.rAnkle, pose.rKnee, pose.pelvis];
    const backEnergy = pose.raw.backDrive;
    if (backEnergy > 0.25) {
      const bd = `M ${backChain[0].x} ${backChain[0].y} L ${backChain[1].x} ${backChain[1].y} L ${backChain[2].x} ${backChain[2].y}`;
      el('path', {
        d: bd, fill: 'none', stroke: '#38BDF8',
        'stroke-width': 3.4, opacity: backEnergy * 0.78, filter: 'url(#glowCyan)',
      }, g);
    }

    const chainD = chain.map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.pt.x.toFixed(1)} ${n.pt.y.toFixed(1)}`).join(' ');
    el('path', { d: chainD, fill: 'none', stroke: 'rgba(148, 163, 184, 0.26)', 'stroke-width': 1.5 }, g);

    const waveWindow = smoothstep(0.66, 0.70, state.t) * (1 - smoothstep(0.84, 0.90, state.t));
    if (waveWindow > 0.05) {
      const energyColor = phys.isSlipping ? '#F43F5E' : '#38BDF8';
      const glowFilter = phys.isSlipping ? 'url(#glowRed)' : 'url(#glowCyan)';
      const effScale = phys.isSlipping ? 0.58 : 1.0;

      for (let i = 0; i < chain.length - 1; i++) {
        const a = chain[i];
        const b = chain[i + 1];
        const segCenter = (a.tPeak + b.tPeak) / 2;
        const intensity = Math.exp(-Math.pow((state.t - segCenter) / 0.042, 2)) * waveWindow * effScale;

        if (intensity > 0.06) {
          el('line', {
            x1: a.pt.x, y1: a.pt.y, x2: b.pt.x, y2: b.pt.y,
            stroke: i >= 4 && !phys.isSlipping ? '#F5B841' : energyColor,
            'stroke-width': 2.6 + intensity * 5.2,
            'stroke-linecap': 'round',
            opacity: clamp(intensity * 1.15, 0, 0.95),
            filter: i >= 4 && !phys.isSlipping ? 'url(#glowGold)' : glowFilter,
          }, g);
        }
      }
    }

    chain.forEach((node) => {
      const active = Math.exp(-Math.pow((state.t - node.tPeak) / 0.04, 2));
      const r = 3.2 + active * 3.8;
      const col = phys.isSlipping && active > 0.35 ? '#F43F5E' : (active > 0.35 ? '#F5B841' : '#38BDF8');
      el('circle', {
        cx: node.pt.x, cy: node.pt.y, r,
        fill: col, opacity: 0.35 + active * 0.65,
        filter: active > 0.4 ? 'url(#glowGold)' : 'none',
      }, g);
    });
  }

  function renderBowOverlay(pose, phys) {
    clear(dom.bowLayer);
    if (!state.showBow) return;
    const tension = pose.raw.bowTension;
    if (tension < 0.25) return;

    const g = dom.bowLayer;
    const opacity = smoothstep(0.25, 0.85, tension) * (phys.isSlipping ? 0.55 : 0.92);

    const p0 = pose.lKnee;
    const p1 = { x: pose.midSpine.x + 28, y: pose.midSpine.y + 2 };
    const p2 = pose.rHand;

    el('path', {
      d: `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
      fill: 'none', stroke: 'url(#bowGrad)', 'stroke-width': 4, 'stroke-dasharray': '7 4',
      opacity, filter: 'url(#glowGold)',
    }, g);

    el('line', {
      x1: p0.x, y1: p0.y, x2: p2.x, y2: p2.y,
      stroke: '#F5B841', 'stroke-width': 1.1, 'stroke-dasharray': '3 5', opacity: opacity * 0.55,
    }, g);

    const bowDeg = Math.round((46 + phys.prof.bowExtraDeg) * tension * (phys.isSlipping ? 0.82 : 1));
    const lbl = el('text', {
      x: pose.midSpine.x + 30, y: pose.midSpine.y - 12,
      fill: '#F5B841', 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': '600', opacity,
    }, g);
    lbl.textContent = state.athlete === 'neeraj'
      ? `DRAWN BOW STRETCH · ${bowDeg}°`
      : `BACK ARCH STRETCH · ${bowDeg}°`;
  }

  // Per-Phase Visual Callouts & Force Vectors so EVERY Phase 1-6 is crystal clear!
  function renderForceVectors(pose, phys) {
    clear(dom.vectorsLayer);
    clear(dom.effectsLayer);
    if (!state.showVectors) return;
    const g = dom.vectorsLayer;
    const phase = getPhaseForT(state.t);

    // PHASE 1: Run-Up Speed Streaks & Momentum Arrow!
    if (phase.id === 1) {
      const vKmh = evalVelocities(state.t, phys).javelin * MS_TO_KMH;
      for (let i = 0; i < 3; i++) {
        const sy = pose.pelvis.y - 42 + i * 26;
        const len = 34 + (vKmh / 30) * 44 - i * 8;
        el('line', {
          x1: pose.pelvis.x - 36 - len, y1: sy,
          x2: pose.pelvis.x - 36, y2: sy,
          stroke: '#38BDF8', 'stroke-width': 2, 'stroke-linecap': 'round',
          opacity: 0.45 - i * 0.1,
        }, g);
      }

      // Forward momentum arrow in front of hips
      el('line', {
        x1: pose.pelvis.x + 28, y1: pose.pelvis.y - 8,
        x2: pose.pelvis.x + 92, y2: pose.pelvis.y - 8,
        stroke: '#F5B841', 'stroke-width': 3, 'marker-end': 'url(#arrowGold)', filter: 'url(#glowGold)',
      }, g);
      const runLbl = el('text', {
        x: pose.pelvis.x + 98, y: pose.pelvis.y - 4,
        fill: '#F5B841', 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': '600',
      }, g);
      runLbl.textContent = `BUILDING SPEED · ${Math.round(vKmh)} km/h`;
    }

    // PHASE 2: Pull-Distance Measurement Bracket!
    if (phase.id === 2) {
      const yB = pose.rHand.y + 24;
      const x1 = pose.rHand.x;
      const x2 = pose.shoulderCenter.x + 12;
      if (x2 - x1 > 18) {
        el('line', { x1, y1: yB, x2, y2: yB, stroke: '#F5B841', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }, g);
        el('line', { x1, y1: yB - 5, x2: x1, y2: yB + 5, stroke: '#F5B841', 'stroke-width': 1.8 }, g);
        el('line', { x1: x2, y1: yB - 5, x2, y2: yB + 5, stroke: '#F5B841', 'stroke-width': 1.8 }, g);
        const pullTxt = el('text', {
          x: (x1 + x2) / 2, y: yB + 16,
          fill: '#F5B841', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.8, 'font-weight': '600', 'text-anchor': 'middle',
        }, g);
        pullTxt.textContent = 'LONGER PULLING PATH';
      }
    }

    // PHASE 3: Crossover Drive Callout
    if (phase.id === 3) {
      el('line', {
        x1: pose.pelvis.x + 26, y1: pose.pelvis.y + 8,
        x2: pose.pelvis.x + 88, y2: pose.pelvis.y + 8,
        stroke: '#38BDF8', 'stroke-width': 2.8, 'marker-end': 'url(#arrowCyan)', filter: 'url(#glowCyan)',
      }, g);
      const xLbl = el('text', {
        x: pose.pelvis.x + 94, y: pose.pelvis.y + 12,
        fill: '#38BDF8', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.8, 'font-weight': '600',
      }, g);
      xLbl.textContent = 'HIPS RACING AHEAD';
    }

    // PHASE 4 & EARLY PHASE 5: Back-Leg Drive Arrow
    if (pose.raw.backDrive > 0.35 && phase.id >= 4) {
      const mag = pose.raw.backDrive * 60;
      const start = pose.rAnkle;
      const dx = pose.pelvis.x - start.x;
      const dy = pose.pelvis.y - start.y;
      const len = Math.hypot(dx, dy) || 1;
      const end = { x: start.x + (dx / len) * mag, y: start.y + (dy / len) * mag };

      el('line', {
        x1: start.x, y1: start.y, x2: end.x, y2: end.y,
        stroke: '#38BDF8', 'stroke-width': 3.2, 'marker-end': 'url(#arrowCyan)', filter: 'url(#glowCyan)',
      }, g);

      const t1 = el('text', {
        x: start.x - 16, y: start.y - 30,
        fill: '#38BDF8', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.8, 'font-weight': '600', 'text-anchor': 'end',
      }, g);
      t1.textContent = 'BACK LEG PUSHING HIPS';
    }

    // PHASE 5: Front Block-Leg Braking Arrow + Slip Leak Particles
    if (pose.raw.blockForce > 0.2) {
      const grf = phys.peakGrf * pose.raw.blockForce;
      const mag = (grf / 8.5) * 96;
      const start = pose.lAnkle;
      const dx = pose.lHip.x - start.x;
      const dy = pose.lHip.y - start.y;
      const len = Math.hypot(dx, dy) || 1;
      const end = { x: start.x + (dx / len) * mag, y: start.y + (dy / len) * mag };

      const vecColor = phys.isSlipping ? '#F43F5E' : '#F5B841';
      const marker = phys.isSlipping ? 'url(#arrowRed)' : 'url(#arrowGold)';

      el('line', {
        x1: start.x, y1: start.y, x2: end.x, y2: end.y,
        stroke: vecColor, 'stroke-width': 3.8, 'marker-end': marker,
        filter: phys.isSlipping ? 'url(#glowRed)' : 'url(#glowGold)',
      }, g);

      const lbl = el('text', {
        x: start.x + 16, y: start.y - 52,
        fill: vecColor, 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': '600',
      }, g);
      lbl.textContent = phys.isSlipping
        ? `SLIPPING · WEAK BRAKE (${grf.toFixed(1)}× BODY WEIGHT)`
        : `FRONT LEG BRAKE · ${grf.toFixed(1)}× BODY WEIGHT`;

      if (phys.isSlipping) {
        const ef = dom.effectsLayer;
        for (let i = 0; i < 6; i++) {
          const angle = deg2rad(15 + i * 28);
          const dist = 14 + ((state.t * 140 + i * 11) % 28);
          const px = start.x + Math.cos(angle) * dist;
          const py = Math.min(GROUND_Y + 22, start.y - 4 + Math.sin(angle) * dist * 0.45);
          el('circle', {
            cx: px, cy: py, r: 2.6, fill: '#F43F5E',
            opacity: 1 - dist / 46, filter: 'url(#glowRed)',
          }, ef);
        }
        el('line', {
          x1: start.x - 10, y1: GROUND_Y + 2,
          x2: start.x + 44, y2: GROUND_Y + 2,
          stroke: '#F43F5E', 'stroke-width': 2.6, 'marker-end': 'url(#arrowRed)',
        }, ef);
      }
    }

    // Launch velocity arrow right at whip & release
    if (state.t > 0.77 && state.t < 0.93) {
      const v = evalVelocities(state.t, phys).javelin;
      const rad = deg2rad(pose.javAngleDeg);
      const start = pose.javGrip;
      const len = 54 * (v / 30);
      const end = { x: start.x + Math.cos(rad) * len, y: start.y + Math.sin(rad) * len };

      el('line', {
        x1: start.x, y1: start.y, x2: end.x, y2: end.y,
        stroke: '#38BDF8', 'stroke-width': 3, 'marker-end': 'url(#arrowCyan)', filter: 'url(#glowCyan)',
      }, g);
    }

    // PHASE 6: Braking Behind Foul Line callout
    if (phase.id === 6) {
      const recLbl = el('text', {
        x: pose.pelvis.x - 18, y: pose.pelvis.y - 68,
        fill: '#94A3B8', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.8, 'font-weight': '600', 'text-anchor': 'end',
      }, g);
      recLbl.textContent = 'BRAKING BEHIND FOUL LINE';
    }
  }

  // Screen-Space Legend Key (Back Leg Cyan vs Front Leg Gold + Ghost Legend Pill)
  function renderScreenHud(otherPhys) {
    clear(dom.screenHudLayer);
    const g = dom.screenHudLayer;

    // Compact Leg Color Key pinned cleanly below the top-right telemetry box (open sky across all 6 phases!)
    el('rect', {
      x: 616, y: 74, width: 326, height: 24, rx: 6,
      fill: 'rgba(8, 12, 20, 0.78)', stroke: 'rgba(148, 163, 184, 0.22)', 'stroke-width': 1,
    }, g);

    el('circle', { cx: 630, cy: 86, r: 4, fill: '#38BDF8' }, g);
    const l1 = el('text', {
      x: 639, y: 89.5, fill: '#CBD5E1', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9,
    }, g);
    l1.textContent = 'Back Leg (Right)';

    el('circle', { cx: 760, cy: 86, r: 4, fill: '#F5B841' }, g);
    const l2 = el('text', {
      x: 769, y: 89.5, fill: '#CBD5E1', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9,
    }, g);
    l2.textContent = 'Front Block Leg (Left)';

    // Ghost Comparison Legend pinned bottom-left above the runway when enabled
    if (otherPhys) {
      const ghostLabel = `${otherPhys.prof.name.toUpperCase()} · ${otherPhys.projectedDist.toFixed(1)} meters${otherPhys.isSlipping ? ` (Slid ${otherPhys.slipCm.toFixed(1)} centimeters)` : ''}`;
      el('rect', {
        x: 20, y: 334, width: 416, height: 24, rx: 6,
        fill: 'rgba(8, 12, 20, 0.88)', stroke: otherPhys.prof.accent, 'stroke-width': 1, 'stroke-dasharray': '4 3',
      }, g);
      el('line', {
        x1: 30, y1: 346, x2: 48, y2: 346,
        stroke: otherPhys.prof.accent, 'stroke-width': 2, 'stroke-dasharray': '4 3',
      }, g);
      const gTxt = el('text', {
        x: 56, y: 349.5, fill: '#F1F5F9', 'font-family': 'JetBrains Mono, monospace', 'font-size': 9.2, 'font-weight': '600',
      }, g);
      gTxt.textContent = `COMPARISON: ${ghostLabel}`;
    }
  }

  /* ------------------------------------------------------------------------
     Plain-English Speed Cascade Chart (with Active Phase Highlight!)
     ------------------------------------------------------------------------ */
  function renderVelocityChart(phys) {
    const svg = dom.velocityChart;
    clear(svg);

    const W = 920;
    const H = 160;
    const padL = 56;
    const padR = 18;
    const padT = 28;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxKmh = 122;

    const xOf = (t) => padL + t * plotW;
    const yOf = (kmh) => padT + plotH - (clamp(kmh, 0, maxKmh) / maxKmh) * plotH;

    // Highlight active phase window when playing "This Phase Only"!
    if (state.playScope === 'phase') {
      const ap = getActivePhase();
      el('rect', {
        x: xOf(ap.min), y: padT,
        width: xOf(ap.max) - xOf(ap.min), height: plotH,
        fill: 'rgba(56, 189, 248, 0.13)',
        stroke: 'rgba(56, 189, 248, 0.45)',
        'stroke-width': 1,
      }, svg);
    }

    // Horizontal grid lines (0..120 km/h)
    [0, 30, 60, 90, 120].forEach((val) => {
      const y = yOf(val);
      el('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: 'rgba(148,163,184,0.12)', 'stroke-width': 1 }, svg);
      const lbl = el('text', {
        x: padL - 8, y: y + 3.5, fill: '#64748B',
        'font-family': 'JetBrains Mono, monospace', 'font-size': 9.2, 'text-anchor': 'end',
      }, svg);
      lbl.textContent = `${val}`;
    });

    const unit = el('text', {
      x: 8, y: padT - 10, fill: '#94A3B8', 'font-family': 'JetBrains Mono, monospace', 'font-size': 8.5,
    }, svg);
    unit.textContent = 'km/h';

    // Phase 1 Run-up subtle tint
    el('rect', {
      x: xOf(0), y: padT, width: xOf(0.25) - xOf(0), height: plotH,
      fill: 'rgba(148, 163, 184, 0.04)',
    }, svg);
    const runChartLbl = el('text', {
      x: (xOf(0) + xOf(0.25)) / 2, y: H - 7,
      fill: '#64748B', 'font-family': 'JetBrains Mono, monospace', 'font-size': 8.5, 'text-anchor': 'middle',
    }, svg);
    runChartLbl.textContent = 'PHASE 1: RUN-UP';

    // Shaded Final Brake & Whip Window (Phase 5)
    el('rect', {
      x: xOf(0.67), y: padT, width: xOf(RELEASE_T) - xOf(0.67), height: plotH,
      fill: phys.isSlipping ? 'rgba(244, 63, 94, 0.09)' : 'rgba(245, 184, 65, 0.08)',
    }, svg);

    const winLbl = el('text', {
      x: (xOf(0.67) + xOf(RELEASE_T)) / 2 - 4, y: H - 7,
      fill: phys.isSlipping ? '#FB7185' : '#F5B841',
      'font-family': 'JetBrains Mono, monospace', 'font-size': 8.5, 'font-weight': '600', 'text-anchor': 'middle', opacity: 0.9,
    }, svg);
    winLbl.textContent = phys.isSlipping ? 'FOOT SLIPPING' : 'BRAKE & WHIP';

    const steps = 120;
    const pts = { hip: [], shoulder: [], elbow: [], javelin: [] };
    for (let i = 0; i <= steps; i++) {
      const ti = i / steps;
      const v = evalVelocities(ti, phys);
      pts.hip.push(`${xOf(ti).toFixed(1)},${yOf(v.hip * MS_TO_KMH).toFixed(1)}`);
      pts.shoulder.push(`${xOf(ti).toFixed(1)},${yOf(v.shoulder * MS_TO_KMH).toFixed(1)}`);
      pts.elbow.push(`${xOf(ti).toFixed(1)},${yOf(v.elbow * MS_TO_KMH).toFixed(1)}`);
      pts.javelin.push(`${xOf(ti).toFixed(1)},${yOf(v.javelin * MS_TO_KMH).toFixed(1)}`);
    }

    const curves = [
      { key: 'hip', color: '#94A3B8', w: 1.8 },
      { key: 'shoulder', color: '#A78BFA', w: 2.0 },
      { key: 'elbow', color: '#38BDF8', w: 2.2 },
      { key: 'javelin', color: '#F5B841', w: 2.8 },
    ];

    curves.forEach((c) => {
      el('polyline', {
        points: pts[c.key].join(' '), fill: 'none', stroke: c.color, 'stroke-width': c.w, 'stroke-linejoin': 'round',
      }, svg);
    });

    const rx = xOf(RELEASE_T);
    el('line', { x1: rx, y1: padT, x2: rx, y2: padT + plotH, stroke: 'rgba(245,184,65,0.45)', 'stroke-dasharray': '3 3', 'stroke-width': 1.2 }, svg);
    const relLbl = el('text', {
      x: rx + 6, y: H - 7, fill: '#F5B841', 'font-family': 'JetBrains Mono, monospace',
      'font-size': 9, 'font-weight': '600', 'text-anchor': 'start',
    }, svg);
    relLbl.textContent = 'LAUNCH';

    const curX = xOf(state.t);
    const curV = evalVelocities(state.t, phys);
    el('line', { x1: curX, y1: padT, x2: curX, y2: padT + plotH, stroke: '#F8FAFC', 'stroke-width': 1.5, opacity: 0.9 }, svg);

    curves.forEach((c) => {
      el('circle', {
        cx: curX, cy: yOf(curV[c.key] * MS_TO_KMH),
        r: c.key === 'javelin' ? 4.5 : 3.2, fill: c.color, stroke: '#0B111E', 'stroke-width': 1.4,
      }, svg);
    });

    const pillW = 82;
    const pillH = 19;
    const pillX = clamp(curX - pillW / 2, padL, W - padR - pillW);
    const pillY = 4;
    el('rect', {
      x: pillX, y: pillY, width: pillW, height: pillH, rx: 5,
      fill: '#131D31', stroke: 'rgba(245, 184, 65, 0.6)', 'stroke-width': 1,
    }, svg);
    const vTag = el('text', {
      x: pillX + pillW / 2, y: pillY + 13, fill: '#F5B841',
      'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': '600', 'text-anchor': 'middle',
    }, svg);
    vTag.textContent = `${(curV.javelin * MS_TO_KMH).toFixed(1)} km/h`;
  }

  /* ------------------------------------------------------------------------
     HUD, Single-Phase Highlight & Render Loop
     ------------------------------------------------------------------------ */
  function updatePhaseHighlightUI(phase) {
    if (state.playScope === 'phase') {
      dom.phaseRangeHighlight.classList.add('visible');
      dom.phaseRangeHighlight.style.left = `${(phase.min * 100).toFixed(2)}%`;
      dom.phaseRangeHighlight.style.width = `${((phase.max - phase.min) * 100).toFixed(2)}%`;
    } else {
      dom.phaseRangeHighlight.classList.remove('visible');
    }

    dom.btnScopeFull.classList.toggle('active', state.playScope === 'full');
    dom.btnScopePhase.classList.toggle('active', state.playScope === 'phase');
  }

  function updateHUD(pose, phys) {
    const phase = getActivePhase();
    dom.phasePill.textContent = state.playScope === 'phase'
      ? `${phase.pill} · Looping Phase`
      : phase.pill;
    dom.phaseHeading.textContent = phase.title;
    dom.phaseDesc.textContent = phase.desc;

    dom.backLegStatus.textContent = phase.backLeg;
    dom.frontLegStatus.textContent = (phys.isSlipping && phase.frontLegSlip) ? phase.frontLegSlip : phase.frontLeg;

    const secRel = (state.t - RELEASE_T) * 1.15;
    if (Math.abs(secRel) < 0.01) {
      dom.timePill.textContent = 'Exact Launch Moment';
    } else if (secRel < 0) {
      dom.timePill.textContent = `${Math.abs(secRel).toFixed(2)} seconds before launch`;
    } else {
      dom.timePill.textContent = `${secRel.toFixed(2)} seconds after launch`;
    }

    dom.phaseMarks.forEach((btn) => {
      btn.classList.toggle('active', parseInt(btn.dataset.phase, 10) === phase.id);
    });

    updatePhaseHighlightUI(phase);

    const vel = evalVelocities(state.t, phys);
    const liveGrf = Math.max(0.8, phys.peakGrf * pose.raw.blockForce);

    dom.teleJavSpeed.innerHTML = `${(vel.javelin * MS_TO_KMH).toFixed(1)} <small>km/h</small>`;
    dom.teleBlockGrf.innerHTML = pose.raw.blockForce > 0.1
      ? `${liveGrf.toFixed(1)}× <small>Body Weight</small>`
      : `— <small>Not Planted</small>`;
    dom.teleBlockGrf.className = `tele-val ${phys.isSlipping && pose.raw.blockForce > 0.2 ? 'crimson' : ''}`;

    const effPct = Math.round(phys.transferEff * 100);
    dom.teleTransfer.innerHTML = `${effPct}<small>%</small>`;
    dom.teleTransfer.className = `tele-val ${phys.isSlipping ? 'crimson' : 'gold'}`;

    dom.teleSlip.innerHTML = `${phys.slipCm.toFixed(1)} <small>centimeters</small>`;
    dom.teleSlip.className = `tele-val ${phys.isSlipping ? 'crimson' : ''}`;

    dom.teleDistance.innerHTML = `${phys.projectedDist.toFixed(1)} <small>meters</small>`;
    dom.teleDistance.className = `tele-val ${phys.isSlipping ? 'crimson' : 'gold'}`;

    dom.slipAlert.hidden = !(phys.isSlipping && state.t >= 0.67);
    dom.timelineSlider.value = Math.round(state.t * 1000);
  }

  function render() {
    const phys = computePhysics(state.athlete, state.traction);
    const pose = samplePose(state.t, state.athlete, phys);

    // Smooth horizontal tracking camera keeps thrower large & well-centered from Phase 1 to Phase 6!
    const cameraX = clamp(pose.pelvis.x - 420, 0, 410);
    dom.worldCamera.setAttribute('transform', `translate(${(-cameraX).toFixed(1)}, 0)`);

    renderTrajectoryPreview(state.athlete, phys);
    renderTrack(pose, phys, cameraX);

    let otherPhys = null;
    if (state.showGhost) {
      clear(dom.ghostLayer);
      const otherKey = state.athlete === 'neeraj' ? 'vetter' : 'neeraj';
      otherPhys = computePhysics(otherKey, state.traction);
      const otherPose = samplePose(state.t, otherKey, otherPhys);
      const ghostSil = el('g', { opacity: '0.36' }, dom.ghostLayer);
      renderSilhouette(otherPose, otherPhys, ghostSil, true);
    } else {
      clear(dom.ghostLayer);
    }

    renderSilhouette(pose, phys, dom.athleteLayer, false);
    renderKineticChain(pose, phys);
    renderBowOverlay(pose, phys);
    renderForceVectors(pose, phys);
    renderScreenHud(otherPhys);
    renderVelocityChart(phys);
    updateHUD(pose, phys);
  }

  function tick(now) {
    if (!state.playing) {
      state.lastFrameTime = null;
      return;
    }
    if (state.lastFrameTime !== null) {
      const dtSec = Math.min(0.05, (now - state.lastFrameTime) / 1000);

      if (state.playScope === 'phase') {
        const phase = getActivePhase();
        if (state.phaseHoldSec > 0) {
          state.phaseHoldSec -= dtSec;
          if (state.phaseHoldSec <= 0) {
            state.t = phase.min;
          }
        } else {
          // Slightly gentler pace in single-phase mode so beginners can study every movement
          state.t += (dtSec / 2.8) * state.speed;
          if (state.t >= phase.max) {
            state.t = phase.max - 0.001;
            state.phaseHoldSec = 0.42; // short visual pause before looping this phase again
          }
        }
      } else {
        // Full throw takes ~3.0 seconds at Real Speed (longer now because Phase 1 is expanded!)
        state.t += (dtSec / 3.0) * state.speed;
        if (state.t >= 1) state.t = 0;
        state.lockedPhaseId = getPhaseForT(state.t).id;
      }
      render();
    }
    state.lastFrameTime = now;
    requestAnimationFrame(tick);
  }

  function setPlaying(play) {
    state.playing = play;
    dom.playIcon.textContent = play ? '❚❚' : '▶';
    dom.playLabel.textContent = play ? 'Pause' : (state.playScope === 'phase' ? 'Loop Phase' : 'Play');
    if (play) {
      if (state.playScope === 'phase') {
        const phase = getActivePhase();
        if (state.t < phase.min || state.t >= phase.max - 0.005) {
          state.t = phase.min;
        }
      }
      state.phaseHoldSec = 0;
      state.lastFrameTime = null;
      requestAnimationFrame(tick);
    }
  }

  function setPlayScope(scope) {
    state.playScope = scope;
    if (scope === 'phase') {
      const curPhase = getPhaseForT(state.t);
      state.lockedPhaseId = curPhase.id;
      state.t = clamp(state.t, curPhase.min, curPhase.max - 0.002);
    }
    dom.playLabel.textContent = state.playing ? 'Pause' : (scope === 'phase' ? 'Loop Phase' : 'Play');
    render();
  }

  function selectPhase(phaseId, autoPlaySingle = false) {
    const phase = PHASES.find((p) => p.id === phaseId) || PHASES[0];
    state.lockedPhaseId = phase.id;
    state.phaseHoldSec = 0;
    state.t = phase.min + 0.004;
    if (autoPlaySingle) {
      state.playScope = 'phase';
      setSpeed(0.35);
      render();
      setPlaying(true);
    } else {
      render();
    }
  }

  function setAthlete(key) {
    state.athlete = key;
    dom.btnAthleteNeeraj.classList.toggle('active', key === 'neeraj');
    dom.btnAthleteVetter.classList.toggle('active', key === 'vetter');
    render();
  }

  function setSurface(surface) {
    state.surface = surface;
    dom.btnSurfaceFirm.classList.toggle('active', surface === 'firm');
    dom.btnSurfaceTokyo.classList.toggle('active', surface === 'tokyo');
    state.traction = surface === 'firm' ? 0.96 : 0.72;
    dom.gripSlider.value = Math.round(state.traction * 100);
    dom.gripValueLabel.textContent = `${Math.round(state.traction * 100)}% Grip`;
    render();
  }

  function setSpeed(s) {
    state.speed = s;
    dom.speedPills.forEach((btn) => {
      btn.classList.toggle('active', parseFloat(btn.dataset.speed) === s);
    });
  }

  function applyPreset(name) {
    document.getElementById('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });

    if (name === 'vetterSlip') {
      setAthlete('vetter');
      setSurface('tokyo');
      state.playScope = 'phase';
      state.lockedPhaseId = 5;
      state.t = 0.73;
      state.showVectors = true;
      state.showKinetic = true;
      state.showGhost = false;
      dom.toggleVectors.checked = true;
      dom.toggleKinetic.checked = true;
      dom.toggleGhost.checked = false;
      setSpeed(0.15);
      setPlaying(false);
      render();
    } else if (name === 'vetterFirm') {
      setAthlete('vetter');
      setSurface('firm');
      state.playScope = 'phase';
      state.lockedPhaseId = 5;
      state.t = 0.73;
      setPlaying(false);
      render();
    } else if (name === 'compareGhost') {
      setAthlete('neeraj');
      setSurface('tokyo');
      state.playScope = 'phase';
      state.lockedPhaseId = 5;
      state.t = 0.72;
      state.showGhost = true;
      state.showBow = true;
      dom.toggleGhost.checked = true;
      dom.toggleBow.checked = true;
      setPlaying(false);
      render();
    }
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Car Analogy Events
    dom.btnCarFirm.addEventListener('click', () => setCarMode('firm'));
    dom.btnCarSlip.addEventListener('click', () => setCarMode('slip'));
    dom.btnCarPlay.addEventListener('click', () => setCarPlaying(!carState.playing));
    dom.btnCarReset.addEventListener('click', () => {
      setCarPlaying(false);
      carState.t = 0;
      renderCarAnalogy();
    });
    dom.carSlider.addEventListener('input', (e) => {
      setCarPlaying(false);
      carState.t = parseInt(e.target.value, 10) / 1000;
      renderCarAnalogy();
    });

    // Essay Phase 1-6 Buttons -> Jump & Animate JUST that single phase!
    document.querySelectorAll('[data-jump-phase-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = parseInt(btn.dataset.jumpPhaseId, 10);
        document.getElementById('stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
        setAthlete('neeraj');
        setSurface('tokyo');
        selectPhase(pid, true);
      });
    });

    // Javelin Thrower Controls
    dom.btnAthleteNeeraj.addEventListener('click', () => setAthlete('neeraj'));
    dom.btnAthleteVetter.addEventListener('click', () => setAthlete('vetter'));
    dom.btnSurfaceFirm.addEventListener('click', () => setSurface('firm'));
    dom.btnSurfaceTokyo.addEventListener('click', () => setSurface('tokyo'));

    dom.btnScopeFull.addEventListener('click', () => setPlayScope('full'));
    dom.btnScopePhase.addEventListener('click', () => setPlayScope('phase'));

    dom.gripSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10);
      state.traction = val / 100;
      dom.gripValueLabel.textContent = `${val}% Grip`;
      dom.btnSurfaceFirm.classList.toggle('active', val >= 88);
      dom.btnSurfaceTokyo.classList.toggle('active', val < 88);
      render();
    });

    dom.timelineSlider.addEventListener('input', (e) => {
      setPlaying(false);
      state.t = parseInt(e.target.value, 10) / 1000;
      state.lockedPhaseId = getPhaseForT(state.t).id;
      render();
    });

    // Drag on speed cascade chart to scrub
    let chartDragging = false;
    const scrubChart = (clientX) => {
      const rect = dom.velocityChart.getBoundingClientRect();
      const padLFrac = 56 / 920;
      const padRFrac = 18 / 920;
      const rel = ((clientX - rect.left) / rect.width - padLFrac) / (1 - padLFrac - padRFrac);
      setPlaying(false);
      state.t = clamp(rel, 0, 1);
      state.lockedPhaseId = getPhaseForT(state.t).id;
      render();
    };
    dom.velocityChart.addEventListener('pointerdown', (e) => {
      chartDragging = true;
      scrubChart(e.clientX);
    });
    window.addEventListener('pointermove', (e) => {
      if (chartDragging) scrubChart(e.clientX);
    });
    window.addEventListener('pointerup', () => { chartDragging = false; });

    dom.btnPlay.addEventListener('click', () => setPlaying(!state.playing));

    dom.btnStepBack.addEventListener('click', () => {
      setPlaying(false);
      const minT = state.playScope === 'phase' ? getActivePhase().min : 0;
      state.t = clamp(state.t - 0.015, minT, 1);
      if (state.playScope === 'full') state.lockedPhaseId = getPhaseForT(state.t).id;
      render();
    });

    dom.btnStepFwd.addEventListener('click', () => {
      setPlaying(false);
      const maxT = state.playScope === 'phase' ? getActivePhase().max - 0.002 : 1;
      state.t = clamp(state.t + 0.015, 0, maxT);
      if (state.playScope === 'full') state.lockedPhaseId = getPhaseForT(state.t).id;
      render();
    });

    dom.speedPills.forEach((btn) => {
      btn.addEventListener('click', () => setSpeed(parseFloat(btn.dataset.speed)));
    });

    // Clicking any Phase 1-6 button jumps to that phase (and stays inside it if "This Phase Only" is active!)
    dom.phaseMarks.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = parseInt(btn.dataset.phase, 10);
        const phase = PHASES.find((p) => p.id === pid);
        state.lockedPhaseId = pid;
        state.phaseHoldSec = 0;
        if (state.playScope === 'phase') {
          state.t = phase.min + 0.004;
          render();
          setPlaying(true);
        } else {
          setPlaying(false);
          state.t = pid === 5 ? 0.72 : (phase.min + phase.max) / 2;
          render();
        }
      });
    });

    dom.toggleKinetic.addEventListener('change', (e) => { state.showKinetic = e.target.checked; render(); });
    dom.toggleVectors.addEventListener('change', (e) => { state.showVectors = e.target.checked; render(); });
    dom.toggleBow.addEventListener('change', (e) => { state.showBow = e.target.checked; render(); });
    dom.toggleGhost.addEventListener('change', (e) => { state.showGhost = e.target.checked; render(); });

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying(!state.playing);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        const maxT = state.playScope === 'phase' ? getActivePhase().max - 0.002 : 1;
        state.t = clamp(state.t + 0.012, 0, maxT);
        if (state.playScope === 'full') state.lockedPhaseId = getPhaseForT(state.t).id;
        render();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        const minT = state.playScope === 'phase' ? getActivePhase().min : 0;
        state.t = clamp(state.t - 0.012, minT, 1);
        if (state.playScope === 'full') state.lockedPhaseId = getPhaseForT(state.t).id;
        render();
      }
    });

    window.addEventListener('scroll', () => {
      const h = document.documentElement;
      const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
      dom.readProgress.style.width = `${clamp(pct, 0, 100)}%`;
    }, { passive: true });
  }

  // Boot both visualizers
  initStaticGrid();
  bindEvents();
  renderCarAnalogy();
  render();
})();
