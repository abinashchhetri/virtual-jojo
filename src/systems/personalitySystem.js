// ─────────────────────────────────────────────
//  personalitySystem.js
//  Ambient personality events: yapping, annoyed,
//  staring, dramatic reactions, funny behaviors
// ─────────────────────────────────────────────

const PersonalitySystem = (() => {

  const clamp = (v, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

  // ── Yapping system ────────────────────────

  const YAPPING_SOUNDS = ['yapping', 'dumb', 'ok', 'question', 'excited'];
  const YAPPING_BUBBLES = [
    'bebo bebo!!', 'mrrp mrrp!', 'pika pika!',
    'BEBO', 'yap yap~', '...!!', 'listen!!',
    'nyaaaa', 'important!!', 'bebo?!',
  ];

  function startYapping() {
    if (PetState.isYapping || PetState.yappingCooldown > 0) return;
    if (PetState.sleeping || PetState.isAnnoyed) return;

    PetState.isYapping      = true;
    PetState.yappingTimer   = 180 + Math.floor(Math.random() * 240); // 3–7 seconds
    PetState.yappingBeat    = 0;
    PetState.yappingInterval = 28 + Math.floor(Math.random() * 20);
    PetState.yappingCounter = 0;
    PetState.emotion        = 'yapping';

    // Stop wandering while yapping
    PetState.targetX = PetState.x;
    PetState.targetY = PetState.y;
  }

  function tickYapping() {
    if (!PetState.isYapping) return;

    PetState.yappingTimer--;
    PetState.yappingBeat++;
    PetState.yappingCounter++;

    // Play a sound and bubble periodically
    if (PetState.yappingCounter >= PetState.yappingInterval) {
      PetState.yappingCounter = 0;
      const snd = YAPPING_SOUNDS[Math.floor(Math.random() * YAPPING_SOUNDS.length)];
      SoundSystem.speak(snd);
      SoundSystem.showBubble(YAPPING_BUBBLES[Math.floor(Math.random() * YAPPING_BUBBLES.length)]);
    }

    if (PetState.yappingTimer <= 0) {
      stopYapping();
    }
  }

  function stopYapping() {
    PetState.isYapping      = false;
    PetState.yappingTimer   = 0;
    PetState.yappingCooldown = 600 + Math.floor(Math.random() * 1200); // 10–30s cooldown
    EmotionSystem.updateEmotion();
  }

  // ── Annoyed system ────────────────────────

  const ANNOYED_BUBBLES = ['>_<', 'grr!', 'hmph!', '!!', 'stop!', 'bebo!>:(', '...!'];

  function triggerAnnoyed(reason) {
    if (PetState.isAnnoyed || PetState.annoyedCooldown > 0) return;
    if (PetState.sleeping) return;

    PetState.isAnnoyed    = true;
    PetState.annoyedTimer = 180 + Math.floor(Math.random() * 120); // 3–5s
    PetState.turningAway  = true;
    PetState.stompTimer   = 20;
    PetState.stompFrame   = 0;

    // Mood hit
    PetState.mood      = clamp(PetState.mood - 15);
    PetState.affection = clamp(PetState.affection - 8);

    SoundSystem.speak('irritated');
    SoundSystem.showBubble(ANNOYED_BUBBLES[Math.floor(Math.random() * ANNOYED_BUBBLES.length)]);

    if (PetState.isYapping) stopYapping();
  }

  function tickAnnoyed() {
    if (!PetState.isAnnoyed) return;

    PetState.annoyedTimer--;

    // Stomp animation frames
    if (PetState.stompTimer > 0) {
      PetState.stompTimer--;
      PetState.stompFrame = Math.floor((20 - PetState.stompTimer) / 5) % 2;
    }

    if (PetState.annoyedTimer <= 0) {
      PetState.isAnnoyed    = false;
      PetState.turningAway  = false;
      PetState.stompFrame   = 0;
      PetState.annoyedCooldown = 480 + Math.floor(Math.random() * 480); // 8–16s
      EmotionSystem.updateEmotion();
    }
  }

  // ── Drag / click annoy counters ───────────
  function recordDrag() {
    PetState.dragCount++;
    if (PetState.dragCount >= 4) {
      triggerAnnoyed('dragging');
      PetState.dragCount = 0;
    }
  }

  function recordClick() {
    PetState.clickCount++;
    PetState.clickCountTimer = 90; // reset window
    if (PetState.clickCount >= 6) {
      triggerAnnoyed('clicking');
      PetState.clickCount = 0;
    }
  }

  // ── Ambient personality events ─────────────
  const AMBIENT_EVENTS = [
    { weight: 30, fn: 'yap'      },
    { weight: 15, fn: 'stare'    },
    { weight: 12, fn: 'confused' },
    { weight: 10, fn: 'proud'    },
    { weight: 8,  fn: 'dramatic' },
    { weight: 8,  fn: 'inactivity' },
  ];

  function pickAmbientEvent() {
    const total = AMBIENT_EVENTS.reduce((a, e) => a + e.weight, 0);
    let r = Math.random() * total;
    for (const ev of AMBIENT_EVENTS) {
      r -= ev.weight;
      if (r <= 0) return ev.fn;
    }
    return 'yap';
  }

  function fireAmbientEvent(fn) {
    if (PetState.sleeping || PetState.isAnnoyed || PetState.isYapping) return;
    PetState.lastPersonality = fn;

    switch (fn) {
      case 'yap':
        startYapping();
        break;

      case 'stare':
        // Pet stops and "stares" at cursor
        PetState.isCurious    = true;
        PetState.curiousTimer = 150;
        PetState.wanderTimer  = 150;
        SoundSystem.showBubble(['*stare*', '...', 'hm?', 'o_o'][Math.floor(Math.random() * 4)]);
        break;

      case 'confused':
        PetState.isCurious    = true;
        PetState.curiousTimer = 100;
        SoundSystem.speak('question');
        SoundSystem.showBubble(['??', 'huh?', 'bebo?', '...?'][Math.floor(Math.random() * 4)]);
        break;

      case 'proud':
        PetState.emotion = 'excited';
        SoundSystem.speak('ok');
        SoundSystem.showBubble(['✦', 'bebo!', 'nyaa~', 'mrrp♡'][Math.floor(Math.random() * 4)]);
        setTimeout(() => EmotionSystem.updateEmotion(), 2000);
        break;

      case 'dramatic':
        PetState.isAmazed    = true;
        PetState.amazedTimer = 80;
        SoundSystem.speak('excited');
        SoundSystem.showBubble(['!!!', 'bebo?!', 'WHOA', '!!!'][Math.floor(Math.random() * 4)]);
        break;

      case 'inactivity':
        // Reacts if user has been idle (low mouse speed)
        if (PetState.mouseSpeed < 2) {
          SoundSystem.speak('yapping');
          SoundSystem.showBubble(['hellooo?', 'bebo?', 'u there?', '...hello'][Math.floor(Math.random() * 4)]);
        }
        break;
    }
  }

  function tickPersonality() {
    // Cooldowns
    if (PetState.yappingCooldown > 0)  PetState.yappingCooldown--;
    if (PetState.annoyedCooldown > 0)  PetState.annoyedCooldown--;
    if (PetState.clickCountTimer > 0) {
      PetState.clickCountTimer--;
      if (PetState.clickCountTimer === 0) PetState.clickCount = 0;
    }

    tickYapping();
    tickAnnoyed();

    // Schedule next ambient event
    if (PetState.personalityTimer > 0) {
      PetState.personalityTimer--;
    } else {
      const fn = pickAmbientEvent();
      fireAmbientEvent(fn);
      // Next event in 8–25 seconds
      PetState.personalityTimer = 480 + Math.floor(Math.random() * 1020);
    }
  }

  return { tickPersonality, startYapping, stopYapping, triggerAnnoyed, recordDrag, recordClick };
})();