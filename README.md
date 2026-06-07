md# 🐾 Emotional AI Desktop Pet — Project State Reference
**Version:** 2.0.0
**Last Updated:** 2025
**Status:** Active Development

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Folder Structure](#folder-structure)
4. [File Registry](#file-registry)
5. [System Architecture](#system-architecture)
6. [State Object Reference](#state-object-reference)
7. [Emotion System](#emotion-system)
8. [Behavior System](#behavior-system)
9. [Sound System](#sound-system)
10. [Interaction System](#interaction-system)
11. [Renderer & Sprite System](#renderer--sprite-system)
12. [Global Hook System](#global-hook-system)
13. [IPC Bridge Reference](#ipc-bridge-reference)
14. [Feature Status](#feature-status)
15. [Known Issues & TODOs](#known-issues--todos)
16. [Dependencies](#dependencies)
17. [Run Instructions](#run-instructions)

---

## Project Overview

An **Electron-based emotional desktop pet** that lives as a transparent always-on-top overlay on the user's screen.

The pet is:
- A **pixel-art anime-inspired** cat/blob/robot hybrid
- Drawn entirely on an HTML5 **Canvas** (no sprite PNGs required)
- Emotionally reactive to user activity across the **entire OS**
- Autonomous — it wanders, sleeps, follows the cursor, and reacts on its own
- **NOT a chatbot** — communicates only through movement, expressions, sounds, and behaviors

### Core Design Principles
- Emotional readability over realism
- Cuteness over complexity
- Lightweight — no heavy CPU loops
- Modular — each system is an isolated IIFE
- Click-through by default — only captures mouse events when hovering over the pet

---

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 28+ |
| Rendering | HTML5 Canvas 2D API |
| Frontend | Vanilla HTML / CSS / JS (no frameworks) |
| Global input hook | `uiohook-napi` 1.5.4 |
| Audio | Web Audio API (`new Audio()`) |
| IPC | Electron `contextBridge` + `ipcRenderer` |
| Fonts | Press Start 2P (pixel), Nunito (panel UI) |

---

## Folder Structure
emotional-pet/
├── main.js                         ← Electron main process
├── preload.js                      ← Secure IPC bridge
├── package.json
├── PROJECT_STATE.md                ← This file
│
└── src/
├── index.html                  ← Pet overlay window (transparent)
├── panel.html                  ← Stats & controls panel window
├── style.css                   ← Overlay visual styles
├── renderer.js                 ← Game loop + canvas sprite drawing
│
├── assets/
│   ├── sounds/                 ← All OGG audio files
│   │   ├── dumb.ogg
│   │   ├── excited.ogg
│   │   ├── hello.ogg
│   │   ├── irrited.ogg
│   │   ├── morsecode beep.ogg
│   │   ├── ok.ogg
│   │   ├── question.ogg
│   │   ├── retrospace.ogg
│   │   ├── sleep.ogg
│   │   ├── taskcomplete.ogg
│   │   └── yapping.ogg
│   └── sprites/                ← Reserved for future PNG sprite sheets
│
└── systems/
├── stateManager.js         ← Global PetState object
├── emotionSystem.js        ← Stat decay, emotion logic, actions
├── behaviorSystem.js       ← Movement AI, sleep corner, observation
├── interactionSystem.js    ← Click, drag, typing, IPC actions
└── soundSystem.js          ← Audio playback + speech bubbles

---

## File Registry

Every file, what it owns, and what to edit for each concern.

### `main.js`
**Owns:** Electron windows, global OS hooks, IPC routing, system tray

| Concern | Where in file |
|---|---|
| Pet window creation | `createPetWindow()` |
| Panel window creation | `createPanelWindow()` |
| Global keyboard hook | `setupGlobalHooks()` → `uIOhook.on('keydown')` |
| Global mouse speed hook | `setupGlobalHooks()` → `uIOhook.on('mousemove')` |
| IPC channel setup | `setupIPC()` |
| System tray | `createTray()` |
| Always-on-top level | `petWindow.setAlwaysOnTop(true, 'screen-saver')` |

---

### `preload.js`
**Owns:** `window.petBridge` — the only safe API surface for the renderer

| Method | Direction | Purpose |
|---|---|---|
| `setIgnoreMouse(bool)` | R→M | Enable/disable click-through |
| `sendStateUpdate(state)` | R→M | Push pet state to panel |
| `sendPetAction(action)` | R→M | Panel button presses → pet |
| `togglePanel()` | R→M | Show/hide panel window |
| `notifyMoved(pos)` | R→M | Pet drag position update |
| `onStateUpdate(cb)` | M→R | Receive state in panel |
| `onPetAction(cb)` | M→R | Receive button action in pet |
| `onGlobalKeydown(cb)` | M→R | Global keypress event |
| `onGlobalTypingStop(cb)` | M→R | Typing idle timeout |
| `onGlobalMouseSpeed(cb)` | M→R | Mouse speed + position |
| `onGlobalClick(cb)` | M→R | Global mouse click |

---

### `src/systems/stateManager.js`
**Owns:** `PetState` — single global state object, read/written by all systems

See full [State Object Reference](#state-object-reference) below.

---

### `src/systems/emotionSystem.js`
**Owns:** stat decay, emotion derivation, action effects, sleep/wake triggers

See [Emotion System](#emotion-system) below.

---

### `src/systems/behaviorSystem.js`
**Owns:** autonomous movement, wander AI, sleep corner, cursor following, lean, observation

See [Behavior System](#behavior-system) below.

---

### `src/systems/soundSystem.js`
**Owns:** audio playback, speech bubble text, sound→state mapping

See [Sound System](#sound-system) below.

---

### `src/systems/interactionSystem.js`
**Owns:** mouse events on pet (drag/click), typing detection, global hook listeners, particle spawning

See [Interaction System](#interaction-system) below.

---

### `src/renderer.js`
**Owns:** `requestAnimationFrame` game loop, canvas sprite drawing, blink, glow, IPC broadcast

See [Renderer & Sprite System](#renderer--sprite-system) below.

---

### `src/index.html`
**Owns:** DOM structure for overlay window

```html
#pet-wrapper        ← outermost positioned container (moved by behaviorSystem)
  #speech-bubble    ← creature text bubble (.bubble.hidden)
  #pet              ← canvas wrapper (.pet-container)
    #petCanvas      ← 96×96 canvas
    .pet-shadow     ← soft drop shadow div
#particles          ← particle effect layer (fixed, full screen)
```

Script load order (critical — must match):
1. `systems/stateManager.js`
2. `systems/emotionSystem.js`
3. `systems/soundSystem.js`
4. `systems/behaviorSystem.js`
5. `systems/interactionSystem.js`
6. `renderer.js`

---

### `src/panel.html`
**Owns:** Stats panel UI (separate BrowserWindow, dark themed)

Stats displayed:
- 💛 Energy
- 💜 Mood
- 💤 Sleepy
- 🍡 Hunger
- 💖 Affection

Buttons: pet / play / feed / sleep

Shows 🌙 night mode badge when `state.isNight === true`

---

### `src/style.css`
**Owns:** overlay window visual styles

Key classes:
#pet-wrapper          ← fixed position container
.bubble               ← speech bubble (pop-in animation)
.bubble.hidden        ← invisible state
.pet-container        ← canvas wrapper, pointer-events: auto
.glow-{emotion}       ← drop-shadow filter per emotion
#particles            ← fixed full-screen particle layer
.particle             ← individual floating emoji
.pet-shadow           ← shadow div under canvas

Glow colors per emotion:
| Class | Color |
|---|---|
| `.glow-happy` | purple `rgba(180,130,230,0.55)` |
| `.glow-excited` | red-orange `rgba(240,100,80,0.60)` |
| `.glow-sad` | blue `rgba(100,120,200,0.40)` |
| `.glow-sleepy` | soft blue `rgba(120,160,220,0.40)` |
| `.glow-tired` | muted `rgba(140,140,180,0.30)` |
| `.glow-amazed` | bright purple `rgba(220,140,255,0.75)` |
| `.glow-curious` | teal `rgba(100,200,220,0.55)` |

---

## System Architecture
main.js (Electron Main Process)
│
│  uiohook-napi (global OS hook)
│  └── keydown, mousemove, mouseclick events
│      └── IPC send → petWindow
│
├── petWindow  (src/index.html)
│   │
│   │  Script execution order:
│   ├── stateManager.js   → PetState (global)
│   ├── emotionSystem.js  → EmotionSystem (global IIFE)
│   ├── soundSystem.js    → SoundSystem (global IIFE)
│   ├── behaviorSystem.js → BehaviorSystem (global IIFE)
│   ├── interactionSystem.js → InteractionSystem (global IIFE)
│   └── renderer.js       → game loop, canvas draw
│       │
│       └── requestAnimationFrame loop (60fps target)
│           ├── every tick:   BehaviorSystem.update()
│           ├── every 6 ticks: EmotionSystem.tick()
│           ├── every 30 ticks: IPC broadcast → panelWindow
│           └── canvas: drawPet()
│
└── panelWindow  (src/panel.html)
├── Receives state-update IPC → updates stat bars
└── Button clicks → IPC send pet-action → petWindow

### Data flow for a button press (e.g. "feed")
panel.html button onclick
→ petBridge.sendPetAction('feed')
→ IPC send 'pet-action' to main.js
→ main.js forwards to petWindow
→ petWindow receives via petBridge.onPetAction()
→ InteractionSystem.handleAction('feed')
→ EmotionSystem.applyAction('feed')
→ mutates PetState
→ SoundSystem.speak('feed')
→ InteractionSystem.spawnParticles('feed')
→ petBridge.sendStateUpdate(PetState.snapshot())
→ panel.html updates bars

---

## State Object Reference

All fields on the global `PetState` object.

### Core Stats (0–100)

| Field | Default | Description |
|---|---|---|
| `energy` | 80 | Physical energy. Drains over time, restored by sleeping/feeding |
| `mood` | 80 | Emotional wellbeing. Drains slowly, boosted by interactions |
| `sleepy` | 20 | Tiredness level. Rises over time, especially at night. Auto-sleep at 95 |
| `hunger` | 20 | Hunger level. Rises over time. Penalizes mood + energy above 80 |
| `affection` | 50 | Bond with user. Rises on interaction, decays slowly when idle |

### Emotion
| Field | Default | Values |
|---|---|---|
| `emotion` | `'happy'` | `happy` \| `excited` \| `sad` \| `sleepy` \| `tired` \| `amazed` \| `curious` |

### Position
| Field | Default | Description |
|---|---|---|
| `x` | 200 | Current X position (px from left edge, applied to `#pet-wrapper`) |
| `y` | 200 | Current Y position (px from top edge) |
| `targetX` | 200 | Wander/follow destination X |
| `targetY` | 200 | Wander/follow destination Y |

### Animation
| Field | Default | Description |
|---|---|---|
| `tick` | 0 | Frame counter, increments every `requestAnimationFrame` |
| `blinkTimer` | 0 | Frames remaining in current blink. 0 = not blinking |
| `blinking` | false | True during blink frames |

### Sleep
| Field | Default | Description |
|---|---|---|
| `sleeping` | false | Whether pet is in sleep mode |
| `sleepCorner` | null | `{ x, y }` corner target position set when sleep starts |
| `waking` | false | True for 2s after waking up |

### Wandering
| Field | Default | Description |
|---|---|---|
| `dragging` | false | True while user is dragging the pet |
| `wanderTimer` | 0 | Frames until next wander target pick |
| `followCursor` | false | True when cursor is within 140px of pet center |
| `cursorX` | 0 | Latest cursor X (screen coords) |
| `cursorY` | 0 | Latest cursor Y |

### Typing
| Field | Default | Description |
|---|---|---|
| `isTyping` | false | True while user is actively typing |
| `typingTimer` | 0 | Frames countdown — resets on each keypress, stops typing at 0 |
| `typingFrame` | 0 | Alternates 0/1 every 5 ticks — drives paw tap left/right |
| `typingSpeed` | 0 | Estimated keys per second (measured over 3s windows) |
| `keyCount` | 0 | Total keys in current burst |

### Observation
| Field | Default | Description |
|---|---|---|
| `mouseSpeed` | 0 | Rolling average mouse speed in px/frame |
| `mouseSpeedTimer` | 0 | Timeout handle — resets mouseSpeed to 0 after 800ms |
| `isAmazed` | false | Pet is displaying amazed expression |
| `amazedTimer` | 0 | Frames remaining in amazed state |
| `isCurious` | false | Pet is displaying curious expression |
| `curiousTimer` | 0 | Frames remaining in curious state |
| `lookAngle` | 0 | Unused — reserved for future directional look |
| `leanX` | 0 | Normalized −1..1 horizontal lean toward cursor |
| `leanY` | 0 | Normalized −1..1 vertical lean toward cursor |

### Surprise
| Field | Default | Description |
|---|---|---|
| `isSurprised` | false | Pet is displaying surprised reaction |
| `surprisedTimer` | 0 | Frames remaining in surprise |
| `surpriseCooldown` | 0 | Frames until next surprise allowed (900 frames ≈ 15s) |

### Environment
| Field | Default | Description |
|---|---|---|
| `isNight` | false | True between 21:00–06:00 system time |
| `bubbleTimer` | 0 | Unused (managed by soundSystem timeout) |
| `lastIdleTick` | 0 | Tick count when last idle sound played |

### Internal method
| Method | Returns | Description |
|---|---|---|
| `PetState.snapshot()` | Object | Plain object of broadcastable state fields for IPC |

---

## Emotion System

**File:** `src/systems/emotionSystem.js`
**Global:** `EmotionSystem`

### Stat decay rates (per 6-frame tick)

| Stat | Awake rate | Night multiplier | Sleeping rate |
|---|---|---|---|
| Energy | −0.12 | ×1.0 | +0.9 |
| Sleepy | +0.08 | ×1.6 | −1.5 |
| Hunger | +0.06 | ×1.0 | +0.03 |
| Mood | −0.05 | ×1.0 | no change |
| Affection | −0.02 | ×1.0 | no change |

Hunger penalty when > 80: mood −0.1/tick, energy −0.05/tick

Auto-sleep triggers when `sleepy >= 95`.

### Emotion priority (highest to lowest)

sleeping                → 'sleepy'   (locked while sleeping)
isAmazed || isSurprised → 'amazed'
isCurious               → 'curious'
sleepy > 72             → 'sleepy'
energy < 20 || hunger > 78 → 'tired'
mood < 35               → 'sad'
isTyping                → 'excited' (mood > 65) or 'curious'
mood > 85 && energy > 60 → 'excited'
default                 → 'happy'


### Action effects

| Action | Requires | Effect |
|---|---|---|
| `pet` | — | mood +14, energy +4, affection +8 |
| `play` | energy ≥ 15 | mood +20, energy −16, sleepy +14, affection +6 |
| `feed` | — | hunger −35, energy +12, mood +8 |
| `sleep` | — | toggles sleep on/off |
| `click` | — | mood +5, affection +3 |

### Public API

```js
EmotionSystem.tick()              // Called every 6 frames by renderer
EmotionSystem.updateEmotion()     // Re-derives emotion from stats
EmotionSystem.applyAction(type)   // Returns false if action rejected
EmotionSystem.startSleep()        // Force sleep mode
EmotionSystem.wakeUp()            // Force wake
```

---

## Behavior System

**File:** `src/systems/behaviorSystem.js`
**Global:** `BehaviorSystem`

### Movement speeds (px/frame)

| State | Speed |
|---|---|
| excited | 2.4 |
| normal | 1.5 |
| night | 1.0 |
| sad | 0.75 |
| tired | 0.55 |
| sleeping → corner | 1.1 |
| typing | 0 (stationary) |

### Sleep corner system

When `PetState.sleeping` becomes true:
1. `sleepCorner` is null → `pickCorner()` chooses a random corner
2. Pet moves toward corner at 1.1 px/frame
3. Corner positions push the pet **72px off-screen** (only 24px visible)
4. Movement fully stops once in corner — no wandering, no cursor follow
5. Only dragging still works while sleeping
6. On wake: `sleepCorner = null`, new wander target picked, `wakeup` sound plays

Corner positions (computed from screen dimensions):
top-left:     { x: -72,           y: -72           }
top-right:    { x: screenW - 24,  y: -72           }
bottom-left:  { x: -72,           y: screenH - 24  }
bottom-right: { x: screenW - 24,  y: screenH - 24  }

### Lean system

Every frame (when awake):
- Calculates vector from pet center → cursor
- Softly interpolates `leanX` and `leanY` (lerp factor 0.04)
- Max lean distance: 200px → normalized to ±1
- Renderer applies: `translateX(leanX * 5px)`, `translateY(leanY * 3px)`

### Observation triggers

| Condition | Effect | Duration |
|---|---|---|
| `mouseSpeed > 18` | `isCurious = true` | 90 frames |
| `mouseSpeed > 38` | `isAmazed = true` + play `amazed` sound | 70 frames |
| Typing fast (`speed > 5`) + random 0.2% chance | `isSurprised = true` + play `surprised` sound | 50 frames, 15s cooldown |

### Cursor following

Active when: `followCursor && mood > 65 && affection > 40`
Triggered when cursor is within 140px of pet center.
While following: `targetX/Y` set to cursor position.

### Public API

```js
BehaviorSystem.init()     // Call once on startup
BehaviorSystem.update()   // Call every frame from renderer loop
```

---

## Sound System

**File:** `src/systems/soundSystem.js`
**Global:** `SoundSystem`

### Sound files → keys

| Key | File |
|---|---|
| `dumb` | `dumb.ogg` |
| `excited` | `excited.ogg` |
| `hello` | `hello.ogg` |
| `irrited` | `irrited.ogg` |
| `morsecode` | `morsecode beep.ogg` |
| `ok` | `ok.ogg` |
| `question` | `question.ogg` |
| `retrospace` | `retrospace.ogg` |
| `sleep` | `sleep.ogg` |
| `taskcomplete` | `taskcomplete.ogg` |
| `yapping` | `yapping.ogg` |

### State/action → sound mapping

| Trigger | Sound key |
|---|---|
| `pet` action | `hello` |
| `play` action | `excited` |
| `feed` action | `taskcomplete` |
| `sleep` action | `sleep` |
| `wakeup` | `retrospace` |
| `click` | `question` |
| `happy` state | `ok` |
| `excited` state | `excited` |
| `sad` state | `dumb` |
| `sleepy` state | `sleep` |
| `tired` state | `dumb` |
| `curious` state | `question` |
| `amazed` state | `yapping` |
| `surprised` | `excited` |
| `typing` tick | `morsecode` |
| `idle` random | `yapping` |
| `irritated` | `irrited` |

### Cooldowns
- Normal sounds: 900ms minimum between plays
- Typing tick sounds: 600ms minimum, via `playOnly()`

### Public API

```js
SoundSystem.speak(type)        // Play sound + show bubble for named type
SoundSystem.speakIdle()        // Play random idle sound + bubble
SoundSystem.showBubble(text)   // Show bubble with custom text
SoundSystem.playOnly(key)      // Play audio only, no bubble, lower volume (0.3)
```

---

## Interaction System

**File:** `src/systems/interactionSystem.js`
**Global:** `InteractionSystem`

### Mouse interaction on pet

| Event | Behavior |
|---|---|
| `mouseenter` | `setIgnoreMouse(false)` — enables mouse capture |
| `mouseleave` | `setIgnoreMouse(true)` — restores click-through |
| `mousedown` | Start drag tracking |
| `mousemove` (drag) | Move `#pet-wrapper`, update `PetState.x/y` |
| `mouseup` (no move) | Detected as click → `handleAction('click')` |
| `mouseup` (after move) | Detected as drag → notify main of new position |

### Typing detection

Two sources (both active simultaneously):
1. **Global hook** via `petBridge.onGlobalKeydown` — works across all apps
2. **Window keydown** fallback — works when Electron window is focused

Typing state machine:
keydown received
→ isTyping = true
→ typingTimer = 100 (frames)
→ keyCount++
→ soundCounter++ (play morsecode every 70 frames)
every frame (via PetState._tickTyping):
→ typingTimer--
→ typingFrame = floor(tick/5) % 2  (drives paw alternation)
→ if typingTimer === 0: isTyping = false, reset all
global typing-stop IPC (from main, 1500ms idle):
→ immediate stop

### Particle types

| Type | Emojis |
|---|---|
| `pet` | ♡ ✿ ✦ ~ |
| `play` | ⭐ ✨ 💫 ! |
| `feed` | 🍡 ✿ ♡ ~ |
| `sleep` | 💤 z ~ · |
| `click` | ✦ ♡ ~ ✿ |
| `amazed` | ✦ ⭐ ?! 👀 |
| `wakeup` | ☀ ✦ ! ~ |
| `typing` | · ~ … ✦ |

Particles: spawned near pet position, fly upward 80px over 1.2s, then removed from DOM.

### Public API

```js
InteractionSystem.init()                        // Call once on startup
InteractionSystem.spawnParticles(type, count)   // Spawn N particles of type
```

---

## Renderer & Sprite System

**File:** `src/renderer.js`
**Pattern:** Self-executing IIFE, drives `requestAnimationFrame` loop

### Game loop structure
requestAnimationFrame → loop()
tick++
if tick % 6 === 0:
EmotionSystem.tick()
PetState._tickTyping()         ← typing timer countdown
BehaviorSystem.update()        ← movement + observation
updateBlink()                  ← random blink logic
updateGlow()                   ← apply CSS class to #pet
drawPet()                      ← full canvas redraw
broadcast()                    ← IPC state update every 30 frames
maybeIdleSound()               ← random idle sounds

### Canvas coordinate system

Canvas is 96×96px. The pet's body center is at approximately `(48, 52)` in canvas space. All drawing is relative to that center point using `ctx.save()` / `ctx.translate()` / `ctx.restore()`.

### Emotion visual config

```js
const CFG = {
  happy:   { body: '#b07de0', eye: '#6040a0', cheek: '#f8a8c8' },
  excited: { body: '#d06868', eye: '#a03040', cheek: '#ff9898' },
  sad:     { body: '#7888b8', eye: '#4050a0', cheek: '#b0c0e0' },
  sleepy:  { body: '#88a8cc', eye: '#506080', cheek: '#a0b8d0' },
  tired:   { body: '#9898b4', eye: '#5858a0', cheek: '#c0b8d0' },
  amazed:  { body: '#c070d0', eye: '#7030a0', cheek: '#ffb0e0' },
  curious: { body: '#70a8c0', eye: '#305878', cheek: '#a8d0e0' },
};
```

### Animation behaviors per emotion

| Emotion | Bounce | Squish | Eyes | Ears | Mouth | Tail | Glow |
|---|---|---|---|---|---|---|---|
| happy | sin×3 | none | normal | normal | smile arc | slow wag | purple |
| excited | sin×6 fast | yes | sparkles | perked | big smile | fast wag | red-orange |
| sad | sin×3 + bodyY+3 | none | normal | drooped | frown | slow | blue |
| sleepy | sin×2 slow | none | lines + Z | normal | smile | very slow | soft blue |
| tired | sin×2 slow | none | normal | normal | smile | slow | muted |
| amazed | sin×4 | yes | big + sparkle ring | very perked | open O | fast wag | bright purple |
| curious | sin×3 | none | squint + brow | slight perk | big smile | slow | teal |
| typing | sin×1.5 | none | squint + sweat | perked | flat line | almost still | (excited glow) |

### Typing paw animation

`typingFrame` alternates 0 / 1 every 5 ticks:
- Frame 0: **left paw down** (py+23, scaleY 1.12) + strike lines, right paw up (py+13, scaleY 0.82)
- Frame 1: **right paw down**, left paw up
- Strike lines: 3 vertical white lines above the down paw

### Lean toward cursor

Applied in canvas translate:
```js
ctx.translate(48 + leanX * 5, 52 + bounceY + leanY * 3)
```
`leanX/Y` are smoothly interpolated in `behaviorSystem.update()`.

### Blink logic

- Random chance 1.3% per frame (only when not typing or sleeping)
- Blink lasts 7 frames
- During blink: eyes drawn as horizontal lines (same as sleepy eyes)

### Idle sounds

- Triggered when: not typing, not sleeping
- Interval: 280–700 frames (randomized)
- Probability gate: 0.4% per eligible frame
- Plays `SoundSystem.speakIdle()`

---

## Global Hook System

**Depends on:** `uiohook-napi` npm package

### Setup in `main.js`

```js
const uIOhook = require('uiohook-napi');
uIOhook.uIOhook.on('keydown', handler)
uIOhook.uIOhook.on('mousemove', handler)
uIOhook.uIOhook.on('mouseclick', handler)
uIOhook.uIOhook.start()
```

### What gets forwarded to renderer (via IPC)

| Hook event | IPC channel | Payload |
|---|---|---|
| `keydown` (non-modifier) | `global-keydown` | `{ keycode }` |
| Typing idle (1500ms timeout) | `global-typing-stop` | none |
| `mousemove` | `global-mouse-speed` | `{ speed, x, y }` |
| `mouseclick` | `global-click` | none |

### Modifier keycodes filtered out

`[29, 42, 54, 56, 57, 3613, 3640, 3675, 3676, 58]`
(Ctrl, Shift, Alt, Meta, CapsLock variants)

### Fallback behavior

If `uiohook-napi` is not installed:
- `main.js` catches the require error silently
- Typing detection falls back to Electron window `keydown` only
- Mouse speed observation disabled
- App still works normally for all other features

---

## IPC Bridge Reference

### Channels: Renderer → Main

| Channel | Payload | Handler |
|---|---|---|
| `set-ignore-mouse` | `bool` | `petWindow.setIgnoreMouseEvents()` |
| `state-update` | `PetState.snapshot()` | Forwarded to `panelWindow` |
| `pet-action` | `string` action name | Forwarded to `petWindow` |
| `toggle-panel` | none | Show/hide `panelWindow` |
| `pet-moved` | `{ x, y }` | Available for persistence |

### Channels: Main → Renderer

| Channel | Payload | Listener in |
|---|---|---|
| `state-update` | state snapshot | `panel.html` |
| `pet-action` | action string | `interactionSystem.js` |
| `global-keydown` | `{ keycode }` | `interactionSystem.js` |
| `global-typing-stop` | none | `interactionSystem.js` |
| `global-mouse-speed` | `{ speed, x, y }` | `behaviorSystem.js` |
| `global-click` | none | (available, unused) |

---

## Feature Status

| Feature | Status | Notes |
|---|---|---|
| Transparent overlay window | ✅ Done | `type: 'toolbar'`, transparent, always-on-top |
| Click-through desktop | ✅ Done | `setIgnoreMouseEvents` toggled on hover |
| Canvas sprite drawing | ✅ Done | All 7 emotions drawn in code |
| Autonomous wandering | ✅ Done | Speed varies by emotion |
| Cursor following | ✅ Done | Requires mood > 65 + affection > 40 |
| Emotion system | ✅ Done | 7 states, priority-based derivation |
| Stat decay | ✅ Done | energy, mood, sleepy, hunger, affection |
| Sleep corner system | ✅ Done | Random corner, partially off-screen |
| Global typing detection | ✅ Done | Via uiohook-napi |
| Typing paw animation | ✅ Done | Alternating left/right tap |
| Lean toward cursor | ✅ Done | Soft interpolated lean |
| Amazed reaction | ✅ Done | Fast mouse trigger |
| Curious reaction | ✅ Done | Medium mouse speed trigger |
| Surprise reaction | ✅ Done | Rare, 15s cooldown |
| Day/night awareness | ✅ Done | 21:00–06:00 faster sleepy drain |
| Affection system | ✅ Done | Influences cursor follow, decays slowly |
| Sound system (11 OGGs) | ✅ Done | Mapped to states + actions |
| Speech bubbles | ✅ Done | Pop-in animation, auto-hide |
| Particle effects | ✅ Done | Per-action emoji particles |
| Stats panel | ✅ Done | Separate draggable window |
| System tray | ✅ Done | Toggle panel, quit |
| Draggable pet | ✅ Done | Full screen, updates position |
| Sprite PNG support | ⏳ Reserved | `src/assets/sprites/` folder exists |
| Persistent state (save/load) | ⏳ TODO | Position + stats across restarts |
| Multiple pets | ⏳ TODO | Not designed yet |
| Pet customization UI | ⏳ TODO | Color / name selection |
| Settings window | ⏳ TODO | Volume, speed, behavior toggles |

---

## Known Issues & TODOs

### Known Issues

- **uiohook-napi on macOS** requires Accessibility permissions granted in System Settings → Privacy & Security → Accessibility. The app will not crash without it, but global typing won't work.
- **uiohook-napi on Linux** may require running as root or configuring `/dev/input` permissions.
- **Panel window** does not persist its position between sessions.
- **Sleep corner** picks a new random corner each time (does not remember last corner). This is intentional but can be changed.
- **Sound cooldown** is global — rapid interactions may feel silent. Reduce `COOLDOWN` in `soundSystem.js` if desired.

### TODOs (future iterations)
[ ] Save PetState to disk (electron-store or JSON file) on quit
[ ] Load saved state on startup
[ ] Settings panel: volume, speed multiplier, enable/disable sounds
[ ] More emotions: angry, playful, scared
[ ] Sprite sheet mode: swap canvas drawing for PNG frames
[ ] Multiple pet instances
[ ] Pet name customization
[ ] Seasonal events (holiday reactions)
[ ] Desktop wallpaper color sampling for adaptive pet colors
[ ] Touch/stylus support

---

## Dependencies

### Runtime
| Package | Version | Purpose |
|---|---|---|
| `electron` | ^28.0.0 | Desktop shell |
| `uiohook-napi` | ^1.5.4 | Global OS keyboard + mouse hooks |

### Fonts (Google Fonts CDN, loaded in panel.html)
| Font | Use |
|---|---|
| Press Start 2P | Pixel-art text, speech bubbles, panel labels |
| Nunito | Panel UI body text, stat labels |

### No build tools required
- No webpack, vite, or bundler
- No TypeScript
- No UI framework
- Plain script tags, IIFE modules

---

## Run Instructions

### First time setup
```bash
cd emotional-pet
npm install
```

### Start the app
```bash
npm start
```

### macOS — enable global typing detection
1. Run the app once
2. System Settings → Privacy & Security → Accessibility
3. Enable `Electron` or your app name
4. Restart the app

### Linux — enable global hook
```bash
sudo chmod a+r /dev/input/event*
# or add your user to the 'input' group
sudo usermod -a -G input $USER
```

### Windows
Works out of the box. No extra permissions needed.

### Verify sound files
All 11 files must be present in `src/assets/sounds/`:
dumb.ogg  excited.ogg  hello.ogg  irrited.ogg
morsecode beep.ogg  ok.ogg  question.ogg
retrospace.ogg  sleep.ogg  taskcomplete.ogg  yapping.ogg
Missing files are silently skipped — app still works.

---

## Quick Change Reference

> "What file do I edit to change X?"

| I want to change... | Edit this file | Edit this section |
|---|---|---|
| Pet body/eye/cheek colors | `renderer.js` | `const CFG = { ... }` |
| Emotion priority rules | `emotionSystem.js` | `updateEmotion()` |
| Stat decay speed | `emotionSystem.js` | `tick()` decay values |
| Action effects (pet/play/feed) | `emotionSystem.js` | `applyAction()` |
| Wander speed | `behaviorSystem.js` | speed constants in `update()` |
| Sleep corner hide depth | `behaviorSystem.js` | `const HIDE = 72` |
| Cursor follow sensitivity | `behaviorSystem.js` | `followCursor` distance `140` |
| Amazed trigger speed | `behaviorSystem.js` | `mouseSpeed > 38` threshold |
| Which sound plays for what | `soundSystem.js` | `SOUND_MAP` object |
| Speech bubble text | `soundSystem.js` | `BUBBLES` object |
| Sound volume | `soundSystem.js` | `a.volume = 0.48` |
| Typing paw speed | `renderer.js` | `Math.floor(tick / 5) % 2` |
| Typing stop delay | `interactionSystem.js` | `TYPING_TIMEOUT = 100` |
| Particle emojis | `interactionSystem.js` | `PARTICLE_SETS` object |
| Pet glow colors | `style.css` | `.glow-{emotion}` classes |
| Bubble hide duration | `soundSystem.js` | `setTimeout 2600` |
| Night hours | `emotionSystem.js` | `h >= 21 \|\| h < 6` |
| Night sleepy multiplier | `emotionSystem.js` | `nightFactor = 1.6` |
| Panel stats displayed | `panel.html` | stat-row divs |
| Window always-on-top level | `main.js` | `setAlwaysOnTop(true, 'screen-saver')` |

---

