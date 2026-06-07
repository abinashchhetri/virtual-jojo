// ─────────────────────────────────────────────
//  soundSystem.js — v3.0
// ─────────────────────────────────────────────

const SoundSystem = (() => {

  const FILES = {
    dumb:         'dumb.ogg',
    excited:      'excited.ogg',
    hello:        'hello.ogg',
    irritated:    'irrited.ogg',
    morsecode:    'morsecode beep.ogg',
    ok:           'ok.ogg',
    question:     'question.ogg',
    retrospace:   'retrospace.ogg',
    sleep:        'sleep.ogg',
    taskcomplete: 'taskcomplete.ogg',
    yapping:      'yapping.ogg',
  };

  const SOUND_MAP = {
    pet:        'hello',
    play:       'excited',
    feed:       'taskcomplete',
    sleep:      'sleep',
    wakeup:     'retrospace',
    click:      'question',
    happy:      'ok',
    excited:    'excited',
    sad:        'dumb',
    sleepy:     'sleep',
    tired:      'dumb',
    curious:    'question',
    amazed:     'yapping',
    surprised:  'excited',
    annoyed:    'irritated',
    yapping:    'yapping',
    dumb:       'dumb',
    ok:         'ok',
    question:   'question',
    typing:     'morsecode',
    idle:       'yapping',
    irritated:  'irritated',
  };

  const BUBBLES = {
    pet:       ['mrrp~', 'purr♡', 'nyaa~', 'nyuu~'],
    play:      ['pika!', 'bebo!', 'yaaay', 'weeee!'],
    feed:      ['nom nom', 'munch!', 'yummy~', 'awaaa'],
    sleep:     ['zzz...', 'nap~', 'sleepy...', 'zzZz'],
    wakeup:    ['...!', 'mrrp!', 'bebo!', 'hi~!'],
    click:     ['bebo', 'mrrp', 'hi~', 'pikaaa', 'hm~'],
    idle:      ['bebo~', '...', 'mrrp', 'pikaaa', 'hi~', '*yawn*'],
    typing:    ['tap tap', 'clack!', 'bep bep', '...!', 'type~'],
    amazed:    ['bebo?!', 'whoa~', '!!!', 'o_o'],
    surprised: ['!!', 'bebo?!', '?!?', 'wah!'],
    curious:   ['hm~', '...?', 'bebo?', '*stare*'],
    annoyed:   ['>_<', 'grr!', 'hmph!', '!!', 'stop it!'],
    yapping:   ['bebo bebo!!', 'mrrp!', 'listen!!', 'important!'],
    happy:     ['bebo~', '♡', 'yay~', 'mrrp'],
    sad:       ['...', 'muu~', 'hmph', 'awaaa'],
    tired:     ['hnngh', '*yawn*', 'so tired', '...'],
    ok:        ['ok~', 'mhm!', 'yes!', '✓'],
    question:  ['hm?', 'eh?', 'bebo?', '??'],
    dumb:      ['...', 'huh?', 'wut', '?_?'],
    excited:   ['BEBO!', 'yaaay!', '!!', 'pika!'],
  };

  let bubbleTimer   = null;
  let lastSoundTime = 0;
  const COOLDOWN    = 800;

  function playAudio(key) {
    const now = Date.now();
    if (now - lastSoundTime < COOLDOWN) return;
    lastSoundTime = now;
    const file = FILES[key];
    if (!file) return;
    try {
      const a = new Audio(`assets/sounds/${file}`);
      a.volume = 0.46;
      a.play().catch(() => {});
    } catch (_) {}
  }

  function showBubble(text) {
    const el = document.getElementById('speech-bubble');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => el.classList.add('hidden'), 2500);
  }

  function speak(type) {
    const key  = SOUND_MAP[type] || 'ok';
    playAudio(key);
    const pool = BUBBLES[type] || BUBBLES.idle;
    showBubble(pool[Math.floor(Math.random() * pool.length)]);
  }

  function playOnly(key) {
    const now = Date.now();
    if (now - lastSoundTime < 500) return;
    lastSoundTime = now;
    const file = FILES[key];
    if (!file) return;
    try { const a = new Audio(`assets/sounds/${file}`); a.volume = 0.28; a.play().catch(() => {}); } catch (_) {}
  }

  function speakIdle() { speak('idle'); }

  return { speak, speakIdle, showBubble, playOnly };
})();