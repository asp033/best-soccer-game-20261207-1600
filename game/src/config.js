// Juniper Cup — constants: pitch, teams, timings, colours.
// One clear job: every number the game shares lives here, so the pitch,
// the physics and the renderer can never disagree about it.
export const VIEW = { w: 1280, h: 720 };

export const PITCH = { x: 70, y: 84, w: 1140, h: 592 };
export const GOAL = { depth: 26, mouth: 150 };
export const MATCH_SECONDS = 120;

export const PLAYER_R = 13;
export const BALL_R = 7;
export const HUMAN_SPEED = 3.3;
export const SPRINT_SPEED = 4.4;
export const AI_SPEED = 3.15;
export const KEEPER_SPEED = 3.6;
export const KEEPER_DIVE_SPEED = 4.6;
export const SHOOT_SPEED = 13.5;
export const PASS_SPEED = 9.5;
export const BALL_FRICTION = 0.988;

export const TEAMS = {
  blue: {
    name: 'JUNIPER FC', short: 'JUN',
    color: '#2f7fe0', dark: '#174f9e', light: '#a9ccf7', trim: '#ffffff',
    attacks: 1, defends: -1,
  },
  red: {
    name: 'ROWAN ROVERS', short: 'ROW',
    color: '#e04a3a', dark: '#a92c20', light: '#f6b3a9', trim: '#ffffff',
    attacks: -1, defends: 1,
  },
};

// Formation spots, in pitch fractions (0..1 across, 0..1 down), for the
// team attacking to the right; mirrored for the team attacking left.
export const FORMATION = [
  { role: 'GK',  x: 0.045, y: 0.50 },
  { role: 'DEF', x: 0.26,  y: 0.22 },
  { role: 'DEF', x: 0.26,  y: 0.78 },
  { role: 'FWD', x: 0.52,  y: 0.30 },
  { role: 'FWD', x: 0.52,  y: 0.70 },
];

export const GRASS_A = '#2c8a44';
export const GRASS_B = '#27803d';
export const LINE = 'rgba(255,255,255,0.85)';
export const NET = 'rgba(255,255,255,0.55)';
