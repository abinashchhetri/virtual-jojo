// ─────────────────────────────────────────────
//  behaviorSystem.js — v3.0
// ─────────────────────────────────────────────

const BehaviorSystem = (() => {

  let screenW = window.innerWidth;
  let screenH = window.innerHeight;
  const PET   = 96;
  const MARGIN = 52;
  const HIDE  = 72;
  const PEEK  = PET - HIDE;

  window.addEventListener('resize', () => { screenW = window.innerWidth; screenH = window.innerHeight; });

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function corners() {
    return [
      { x: -HIDE,           y: -HIDE           },
      { x: screenW - PEEK,  y: -HIDE           },
      { x: -HIDE,           y: screenH - PEEK  },
      { x: screenW - PEEK,  y: screenH - PEEK  },
    ];
  }

  function pickCorner() {
    const c = corners();
    return c[Math.floor(Math.random() * c.length)];
  }

  function pickWander() {
    PetState.targetX     = clamp(Math.random() * screenW, MARGIN, screenW - MARGIN - PET);
    PetState.targetY     = clamp(Math.random() * screenH, MARGIN, screenH - MARGIN - PET);
    PetState.wanderTimer = (80 + Math.random() * 120) * 60;
  }

  function applyPos() {
    const w = document.getElementById('pet-wrapper');
    if (w) { w.style.left = Math.round(PetState.x) + 'px'; w.style.top = Math.round(PetState.y) + 'px'; w.style.bottom = 'auto'; }
  }

  function moveToward(tx, ty, speed) {
    const dx = tx - PetState.x, dy = ty - PetState.y;
    const d  = Math.hypot(dx, dy);
    if (d < 1) return true;
    const s = Math.min(speed, d);
    PetState.x += (dx / d) * s;
    PetState.y += (dy / d) * s;
    return d < 2;
  }

  function updateLean() {
    if (PetState.sleeping || PetState.isAnnoyed) {
      PetState.leanX *= 0.9; PetState.leanY *= 0.9; return;
    }
    if (PetState.turningAway) {
      // Lean away from cursor when annoyed
      const dx = PetState.x + PET/2 - PetState.cursorX;
      const dy = PetState.y + PET/2 - PetState.cursorY;
      const d  = Math.hypot(dx, dy) || 1;
      PetState.leanX += ((dx / Math.min(d, 200)) - PetState.leanX) * 0.06;
      PetState.leanY += ((dy / Math.min(d, 200)) - PetState.leanY) * 0.06;
      return;
    }
    const dx = PetState.cursorX - (PetState.x + PET/2);
    const dy = PetState.cursorY - (PetState.y + PET/2);
    const d  = Math.hypot(dx, dy);
    if (d < 30) { PetState.leanX *= 0.92; PetState.leanY *= 0.92; return; }
    PetState.leanX += ((dx / Math.min(d, 200)) - PetState.leanX) * 0.04;
    PetState.leanY += ((dy / Math.min(d, 200)) - PetState.leanY) * 0.04;
  }

  function updateObservation() {
    if (PetState.sleeping) return;
    if (PetState.amazedTimer > 0)   { PetState.amazedTimer--;   if (!PetState.amazedTimer)   PetState.isAmazed = false;    }
    if (PetState.curiousTimer > 0)  { PetState.curiousTimer--;  if (!PetState.curiousTimer)  PetState.isCurious = false;   }
    if (PetState.surprisedTimer > 0){ PetState.surprisedTimer--; if (!PetState.surprisedTimer) PetState.isSurprised = false;}
    if (PetState.surpriseCooldown > 0) PetState.surpriseCooldown--;

    if (PetState.mouseSpeed > 18 && !PetState.isCurious && !PetState.isAmazed) {
      PetState.isCurious = true; PetState.curiousTimer = 90;
    }
    if (PetState.mouseSpeed > 38 && !PetState.isAmazed) {
      PetState.isAmazed = true; PetState.amazedTimer = 70;
      SoundSystem.speak('amazed');
    }
    if (PetState.isTyping && PetState.typingSpeed > 5 && PetState.surpriseCooldown === 0 && Math.random() < 0.002) {
      PetState.isSurprised = true; PetState.surprisedTimer = 50;
      PetState.surpriseCooldown = 900;
      SoundSystem.speak('surprised');
    }
  }

  function update() {
    if (PetState.dragging) { applyPos(); return; }

    updateLean();
    updateObservation();

    // ── SLEEP ─────────────────────────────────
    if (PetState.sleeping) {
      if (!PetState.sleepCorner) {
        PetState.sleepCorner = pickCorner();
        PetState.targetX = PetState.sleepCorner.x;
        PetState.targetY = PetState.sleepCorner.y;
      }
      moveToward(PetState.targetX, PetState.targetY, 1.1);
      applyPos(); return;
    }

    // ── YAPPING: stay put ────────────────────
    if (PetState.isYapping) { applyPos(); return; }

    // ── ANNOYED: walk away from cursor ────────
    if (PetState.isAnnoyed) {
      const ax = (PetState.x + PET/2) + (PetState.leanX * -80);
      const ay = (PetState.y + PET/2) + (PetState.leanY * -80);
      PetState.targetX = clamp(ax - PET/2, MARGIN, screenW - MARGIN - PET);
      PetState.targetY = clamp(ay - PET/2, MARGIN, screenH - MARGIN - PET);
      moveToward(PetState.targetX, PetState.targetY, 1.8);
      applyPos(); return;
    }

    // ── TYPING: stay still ────────────────────
    if (PetState.isTyping) { applyPos(); return; }

    // ── CURSOR FOLLOW ─────────────────────────
    if (PetState.followCursor && PetState.mood > 65 && PetState.affection > 40) {
      PetState.targetX = PetState.cursorX - PET/2;
      PetState.targetY = PetState.cursorY - PET/2;
    }

    // ── WANDER ───────────────────────────────
    if (PetState.wanderTimer > 0) {
      PetState.wanderTimer--;
    } else {
      Math.random() < 0.6 ? pickWander() : (PetState.wanderTimer = (3 + Math.random()*6)*60);
    }

    const speed = PetState.emotion === 'excited' ? 1.2
      : PetState.weather.condition === 'storm'   ? 0.6
      : PetState.weather.condition === 'rain'    ? 1.0
      : PetState.emotion === 'tired'             ? 0.3
      : PetState.emotion === 'sad'               ? 0.4
      : PetState.isNight                         ? 0.5
      : 1.5;

    moveToward(PetState.targetX, PetState.targetY, speed);
    PetState.x = clamp(PetState.x, MARGIN, screenW - MARGIN - PET);
    PetState.y = clamp(PetState.y, MARGIN, screenH - MARGIN - PET);
    applyPos();
  }

  function init() {
    screenW = window.innerWidth; screenH = window.innerHeight;
    PetState.x = screenW/2 - PET/2;
    PetState.y = screenH - 160;
    PetState.targetX = PetState.x;
    PetState.targetY = PetState.y;
    pickWander();
    applyPos();

    window.addEventListener('mousemove', (e) => {
      PetState.cursorX = e.clientX; PetState.cursorY = e.clientY;
      const dx = e.clientX - (PetState.x + PET/2);
      const dy = e.clientY - (PetState.y + PET/2);
      PetState.followCursor = Math.hypot(dx, dy) < 140;
    });

    if (window.petBridge) {
      window.petBridge.onGlobalMouseSpeed((d) => {
        PetState.cursorX = d.x; PetState.cursorY = d.y;
        PetState.mouseSpeed = d.speed;
        clearTimeout(PetState.mouseSpeedTimer);
        PetState.mouseSpeedTimer = setTimeout(() => { PetState.mouseSpeed = 0; }, 800);
      });
    }

    // Initial time + weather
    TimeSystem.update();
    WeatherSystem.maybeFetch();

    // Stagger personality timer so it doesn't fire immediately
    PetState.personalityTimer = 600 + Math.floor(Math.random() * 600);
  }

  return { init, update };
})();