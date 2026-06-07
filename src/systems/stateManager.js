// ─────────────────────────────────────────────
//  stateManager.js — v3.0
// ─────────────────────────────────────────────

const PetState = {

  // ── Core stats (0–100) ────────────────────
  energy:    80,
  mood:      80,
  sleepy:    20,
  hunger:    20,
  affection: 50,

  // ── Emotion ───────────────────────────────
  // happy|excited|sad|sleepy|tired|amazed|curious|annoyed|yapping
  emotion: 'happy',

  // ── Position ──────────────────────────────
  x: 200, y: 200,
  targetX: 200, targetY: 200,

  // ── Animation ─────────────────────────────
  tick:       0,
  blinkTimer: 0,
  blinking:   false,

  // ── Tail ──────────────────────────────────
  tailAngle:    0,      // current rendered angle (radians)
  tailVelocity: 0,      // spring velocity
  tailTarget:   0,      // target angle from emotion
  tailPhase:    0,      // wave phase accumulator

  // ── Sleep ─────────────────────────────────
  sleeping:    false,
  sleepCorner: null,
  waking:      false,

  // ── Wandering ─────────────────────────────
  dragging:     false,
  wanderTimer:  0,
  followCursor: false,
  cursorX:      0,
  cursorY:      0,

  // ── Typing ────────────────────────────────
  isTyping:    false,
  typingTimer: 0,
  typingFrame: 0,
  typingSpeed: 0,
  keyCount:    0,

  // ── Observation ───────────────────────────
  mouseSpeed:       0,
  mouseSpeedTimer:  null,
  isAmazed:         false,
  amazedTimer:      0,
  isCurious:        false,
  curiousTimer:     0,
  leanX:            0,
  leanY:            0,

  // ── Surprise ──────────────────────────────
  isSurprised:      false,
  surprisedTimer:   0,
  surpriseCooldown: 0,

  // ── Annoyed system ────────────────────────
  isAnnoyed:        false,
  annoyedTimer:     0,
  annoyedCooldown:  0,
  dragCount:        0,      // rapid drag counter
  clickCount:       0,      // rapid click counter
  clickCountTimer:  0,
  stompFrame:       0,
  stompTimer:       0,
  turningAway:      false,

  // ── Yapping system ────────────────────────
  isYapping:        false,
  yappingTimer:     0,
  yappingCooldown:  0,
  yappingBeat:      0,      // bounce beat phase
  yappingInterval:  0,      // frames between yap sounds
  yappingCounter:   0,

  // ── Personality ambient ───────────────────
  personalityTimer:  0,     // frames until next ambient event
  lastPersonality:   '',    // last triggered personality

  // ── Weather ───────────────────────────────
  weather: {
    condition: 'clear',     // clear|rain|snow|storm|cloudy
    temp:      20,          // celsius
    cached:    null,
    lastFetch: 0,
  },

  // ── Time / day-night ──────────────────────
  timeOfDay: 'afternoon',   // morning|afternoon|evening|night|latenight
  isNight:   false,
  hour:      12,

  // ── Dynamic appearance ────────────────────
  // These modifiers are applied in renderer on top of base CFG
  colorTint:   0,           // 0 = none, positive = brighter, negative = dimmer
  glowBoost:   0,           // extra glow intensity

  // ── Sound bubble ──────────────────────────
  bubbleTimer:  0,
  lastIdleTick: 0,
};

PetState.snapshot = function () {
  return {
    energy:    this.energy,
    mood:      this.mood,
    sleepy:    this.sleepy,
    hunger:    this.hunger,
    affection: this.affection,
    emotion:   this.emotion,
    sleeping:  this.sleeping,
    isNight:   this.isNight,
    timeOfDay: this.timeOfDay,
    weather:   this.weather.condition,
    isAnnoyed: this.isAnnoyed,
    isYapping: this.isYapping,
  };
};