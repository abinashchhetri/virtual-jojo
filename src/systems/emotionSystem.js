// ─────────────────────────────────────────────
//  emotionSystem.js — v3.0
// ─────────────────────────────────────────────

const EmotionSystem = (() => {

  const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

  let timeTickCounter  = 0;  // for 60s time update
  let weatherTickCount = 0;  // for 25min weather check
  let morningFired     = false;
  let lastHour         = -1;

  function tick() {
    // ── Time update every ~60s (60fps × 6 × 600 = 60s) ──
    timeTickCounter++;
    if (timeTickCounter >= 600) {
      timeTickCounter = 0;
      TimeSystem.update();

      // Morning wake behavior (once per morning period)
      if (PetState.timeOfDay === 'morning' && !morningFired) {
        morningFired = true;
        TimeSystem.morningWake();
      }
      if (PetState.timeOfDay !== 'morning') morningFired = false;
    }

    // ── Weather check every ~25 min ──────────
    weatherTickCount++;
    if (weatherTickCount >= 15000) { // 60fps × 6 × 15000 ≈ 25min
      weatherTickCount = 0;
      WeatherSystem.maybeFetch();
    }

    // ── Personality tick ─────────────────────
    PersonalitySystem.tickPersonality();

    // ── Stat decay ────────────────────────────
    const nightFactor    = PetState.isNight ? 1.7 : 1.0;
    const weatherSleepyBonus = PetState.weather.condition === 'rain'  ? 0.06
      : PetState.weather.condition === 'snow'  ? 0.04
      : PetState.weather.condition === 'storm' ? 0.08
      : 0;
    const weatherEnergyBonus = PetState.weather.condition === 'clear' ? 0.04 : 0;

    if (PetState.sleeping) {
      // sleeping block — also inside tick()
      PetState.sleepy  = clamp(PetState.sleepy - 0.3);
      PetState.energy  = clamp(PetState.energy + 0.15);
      PetState.hunger  = clamp(PetState.hunger + 0.005);
      if (PetState.sleepy <= 0 && PetState.energy >= 60) wakeUp();

    } else {
      PetState.energy    = clamp(PetState.energy    - 0.02 + weatherEnergyBonus);
      PetState.sleepy    = clamp(PetState.sleepy    + 0.015 * nightFactor + weatherSleepyBonus);
      PetState.hunger    = clamp(PetState.hunger    + 0.01);
      PetState.mood      = clamp(PetState.mood      - 0.01);
      PetState.affection = clamp(PetState.affection - 0.008);

      // Hunger penalty
      if (PetState.hunger > 80) {
        PetState.mood   = clamp(PetState.mood   - 0.10);
        PetState.energy = clamp(PetState.energy - 0.05);
      }

      // Late night: force sleepy faster
      if (PetState.timeOfDay === 'latenight') {
        PetState.sleepy = clamp(PetState.sleepy + 0.15);
      }

      if (PetState.sleepy >= 95) startSleep();
    }

    updateEmotion();
  }

  function startSleep() {
    if (PetState.sleeping) return;
    PetState.sleeping    = true;
    PetState.sleepCorner = null;
    PetState.emotion     = 'sleepy';
    SoundSystem.speak('sleep');
  }

  function wakeUp() {
    PetState.sleeping    = false;
    PetState.waking      = true;
    PetState.sleepCorner = null;
    PetState.emotion     = 'happy';
    SoundSystem.speak('wakeup');
    setTimeout(() => { PetState.waking = false; }, 2000);
  }

  function updateEmotion() {
    if (PetState.sleeping)                { PetState.emotion = 'sleepy';  return; }
    if (PetState.isAnnoyed)               { PetState.emotion = 'annoyed'; return; }
    if (PetState.isYapping)               { PetState.emotion = 'yapping'; return; }
    if (PetState.isAmazed || PetState.isSurprised) { PetState.emotion = 'amazed'; return; }
    if (PetState.isCurious)               { PetState.emotion = 'curious'; return; }
    if (PetState.sleepy > 72)             { PetState.emotion = 'sleepy';  return; }
    if (PetState.energy < 20 || PetState.hunger > 78) { PetState.emotion = 'tired'; return; }
    if (PetState.mood < 35)               { PetState.emotion = 'sad';     return; }
    if (PetState.isTyping)                { PetState.emotion = PetState.mood > 65 ? 'excited' : 'curious'; return; }
    if (PetState.mood > 85 && PetState.energy > 60) { PetState.emotion = 'excited'; return; }
    PetState.emotion = 'happy';
  }

  function applyAction(type) {
    switch (type) {
      case 'pet':
        PetState.mood      = clamp(PetState.mood      + 14);
        PetState.energy    = clamp(PetState.energy    +  4);
        PetState.affection = clamp(PetState.affection +  8);
        if (PetState.isAnnoyed) { PetState.isAnnoyed = false; PetState.annoyedTimer = 0; }
        if (PetState.isYapping) PersonalitySystem.stopYapping();
        break;
      case 'play':
        if (PetState.energy < 15) return false;
        PetState.mood      = clamp(PetState.mood      + 20);
        PetState.energy    = clamp(PetState.energy    - 16);
        PetState.sleepy    = clamp(PetState.sleepy    + 14);
        PetState.affection = clamp(PetState.affection +  6);
        break;
      case 'feed':
        PetState.hunger    = clamp(PetState.hunger    - 35);
        PetState.energy    = clamp(PetState.energy    + 12);
        PetState.mood      = clamp(PetState.mood      +  8);
        break;
      case 'sleep':
        if (PetState.sleeping) wakeUp(); else startSleep();
        return true;
      case 'click':
        PetState.mood      = clamp(PetState.mood      +  5);
        PetState.affection = clamp(PetState.affection +  3);
        PersonalitySystem.recordClick();
        break;
    }
    updateEmotion();
    return true;
  }

  return { tick, updateEmotion, applyAction, startSleep, wakeUp };
})();