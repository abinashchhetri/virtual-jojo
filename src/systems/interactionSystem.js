// ─────────────────────────────────────────────
//  interactionSystem.js — v3.0
// ─────────────────────────────────────────────

const InteractionSystem = (() => {

  const PARTICLES = {
    pet:      ['♡', '✿', '✦', '~'],
    play:     ['⭐', '✨', '💫', '!'],
    feed:     ['🍡', '✿', '♡', '~'],
    sleep:    ['💤', 'z', '~', '·'],
    click:    ['✦', '♡', '~', '✿'],
    amazed:   ['✦', '⭐', '?!', '👀'],
    wakeup:   ['☀', '✦', '!', '~'],
    typing:   ['·', '~', '…', '✦'],
    annoyed:  ['!', '>_<', '!!', '~'],
    yapping:  ['bebo', '!', '~', '✦'],
  };

  function spawnParticles(type, count = 4) {
    const layer  = document.getElementById('particles');
    if (!layer)  return;
    const emojis = PARTICLES[type] || PARTICLES.click;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className    = 'particle';
      el.textContent  = emojis[Math.floor(Math.random() * emojis.length)];
      el.style.left   = (PetState.x + 10 + Math.random() * 76) + 'px';
      el.style.top    = (PetState.y +  8 + Math.random() * 30) + 'px';
      el.style.animationDelay = (Math.random() * 0.25) + 's';
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1500);
    }
  }

  function handleAction(type) {
    const ok = EmotionSystem.applyAction(type);
    if (ok === false) { SoundSystem.speak('tired'); return; }
    SoundSystem.speak(type);
    spawnParticles(type);
    if (window.petBridge) window.petBridge.sendStateUpdate(PetState.snapshot());
  }

  function setupTypingListeners() {
    const TYPING_TIMEOUT  = 100;
    const SOUND_EVERY     = 70;
    let   soundCounter    = 0;
    let   keyCountWindow  = 0;
    let   keyWindowTimer  = null;

    function onKey() {
      PetState.isTyping    = true;
      PetState.typingTimer = TYPING_TIMEOUT;
      PetState.keyCount++;
      keyCountWindow++;
      clearTimeout(keyWindowTimer);
      keyWindowTimer = setTimeout(() => { PetState.typingSpeed = keyCountWindow / 3; keyCountWindow = 0; }, 3000);

      soundCounter++;
      if (soundCounter >= SOUND_EVERY) {
        soundCounter = 0;
        SoundSystem.playOnly('morsecode');
        SoundSystem.showBubble(['tap tap', 'clack!', 'bep bep', '...!', 'type~'][Math.floor(Math.random() * 5)]);
        spawnParticles('typing', 2);
      }
    }

    function onTypingStop() {
      PetState.isTyping    = false;
      PetState.typingTimer = 0;
      PetState.typingFrame = 0;
      PetState.keyCount    = 0;
      soundCounter         = 0;
    }

    if (window.petBridge) {
      window.petBridge.onGlobalKeydown(() => onKey());
      window.petBridge.onGlobalTypingStop(() => onTypingStop());
    }

    window.addEventListener('keydown', (e) => {
      if (['Shift','Control','Alt','Meta','CapsLock'].includes(e.key)) return;
      onKey();
    });

    PetState._tickTyping = () => {
      if (PetState.isTyping) {
        if (PetState.typingTimer > 0) {
          PetState.typingTimer--;
          PetState.typingFrame = Math.floor(PetState.tick / 5) % 2;
        } else {
          onTypingStop();
        }
      }
    };
  }

  function init() {
    const pet = document.getElementById('pet');
    if (!pet) return;

    let dragStartX = 0, dragStartY  = 0;
    let petStartX  = 0, petStartY   = 0;
    let isDragging = false, dragMoved = false;
    let dragMoveCount = 0;

    pet.addEventListener('mouseenter', () => { if (window.petBridge) window.petBridge.setIgnoreMouse(false); });
    pet.addEventListener('mouseleave', () => { if (!isDragging && window.petBridge) window.petBridge.setIgnoreMouse(true); });

    pet.addEventListener('mousedown', (e) => {
      e.preventDefault();
      isDragging = true; dragMoved = false; dragMoveCount = 0;
      PetState.dragging = true;
      dragStartX = e.screenX; dragStartY = e.screenY;
      petStartX  = PetState.x;  petStartY  = PetState.y;
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.screenX - dragStartX, dy = e.screenY - dragStartY;
      if (Math.hypot(dx, dy) > 4) { dragMoved = true; dragMoveCount++; }
      PetState.x = petStartX + dx; PetState.y = petStartY + dy;
      PetState.targetX = PetState.x; PetState.targetY = PetState.y;
      const w = document.getElementById('pet-wrapper');
      if (w) { w.style.left = PetState.x + 'px'; w.style.top = PetState.y + 'px'; w.style.bottom = 'auto'; }
    });

    document.addEventListener('mouseup', () => {
      if (!isDragging) return;
      isDragging = false; PetState.dragging = false;
      if (!dragMoved) {
        handleAction('click');
      } else {
        if (dragMoveCount > 8) PersonalitySystem.recordDrag();
        if (window.petBridge) window.petBridge.notifyMoved({ x: PetState.x, y: PetState.y });
      }
      if (window.petBridge) window.petBridge.setIgnoreMouse(true);
    });

    if (window.petBridge) {
      window.petBridge.onPetAction((action) => handleAction(action));
    }

    setupTypingListeners();
  }

  return { init, spawnParticles };
})();