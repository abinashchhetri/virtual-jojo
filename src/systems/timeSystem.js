// ─────────────────────────────────────────────
//  timeSystem.js
//  Reads local system time, sets timeOfDay,
//  isNight, and applies time-based stat modifiers
// ─────────────────────────────────────────────

const TimeSystem = (() => {

  // Called every 60s from emotionSystem tick
  function update() {
    const h = new Date().getHours();
    PetState.hour = h;

    // Classify time of day
    if      (h >= 5  && h < 9)  PetState.timeOfDay = 'morning';
    else if (h >= 9  && h < 17) PetState.timeOfDay = 'afternoon';
    else if (h >= 17 && h < 21) PetState.timeOfDay = 'evening';
    else if (h >= 21 && h < 24) PetState.timeOfDay = 'night';
    else                         PetState.timeOfDay = 'latenight';

    PetState.isNight = (PetState.timeOfDay === 'night' || PetState.timeOfDay === 'latenight');

    // Appearance tint modifier
    if      (PetState.timeOfDay === 'afternoon') PetState.colorTint =  0.12;
    else if (PetState.timeOfDay === 'morning')   PetState.colorTint =  0.06;
    else if (PetState.timeOfDay === 'evening')   PetState.colorTint = -0.05;
    else if (PetState.timeOfDay === 'night')     PetState.colorTint = -0.12;
    else                                          PetState.colorTint = -0.20; // latenight darkest
  }

  // One-shot morning wake behavior (called from emotionSystem on first morning tick)
  function morningWake() {
    PetState.mood   = Math.min(100, PetState.mood   - 10);
    PetState.sleepy = Math.min(100, PetState.sleepy + 20);
    SoundSystem.speak('sleepy');
  }

  return { update, morningWake };
})();