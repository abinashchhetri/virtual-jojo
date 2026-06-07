// ─────────────────────────────────────────────
//  renderer.js — v3.2
//  Fix: canvas 96×128 so moon/sun above head
//  isn't clipped. Pet center moved to (48,80).
//  Clothing made more visually distinct.
// ─────────────────────────────────────────────

(() => {
  const canvas = document.getElementById('petCanvas');
  const ctx    = canvas.getContext('2d');

  // Pet body center — pushed down to leave 36px of headroom above
  const PET_CX = 48;
  const PET_CY = 80;

  const CFG = {
    happy:   { body: '#b07de0', eye: '#6040a0', cheek: '#f8a8c8' },
    excited: { body: '#d06868', eye: '#a03040', cheek: '#ff9898' },
    sad:     { body: '#7888b8', eye: '#4050a0', cheek: '#b0c0e0' },
    sleepy:  { body: '#88a8cc', eye: '#506080', cheek: '#a0b8d0' },
    tired:   { body: '#9898b4', eye: '#5858a0', cheek: '#c0b8d0' },
    amazed:  { body: '#c070d0', eye: '#7030a0', cheek: '#ffb0e0' },
    curious: { body: '#70a8c0', eye: '#305878', cheek: '#a8d0e0' },
    annoyed: { body: '#c08040', eye: '#804020', cheek: '#f0a060' },
    yapping: { body: '#9060c8', eye: '#502080', cheek: '#e098d8' },
  };

  function tintColor(hex, amount) {
    if (!amount) return hex;
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    const t = Math.round(amount * 255);
    const cl = v => Math.min(255, Math.max(0, v));
    return `rgb(${cl(r+t)},${cl(g+t)},${cl(b+t)})`;
  }

  function getEffectiveCFG(base) {
    const tint = (PetState.colorTint || 0) + WeatherSystem.getWeatherTint();
    return {
      body:  tintColor(base.body,  tint * 0.7),
      eye:   tintColor(base.eye,   tint * 0.3),
      cheek: tintColor(base.cheek, tint * 0.5),
    };
  }

  // ── Spring tail physics ───────────────────
  const TAIL_STIFFNESS = 0.12;
  const TAIL_DAMPING   = 0.72;

  function updateTail() {
    const em = PetState.emotion;
    const t  = PetState.tick;
    let waveAmp = 0, waveFreq = 0, baseTarget = 0;

    if      (em === 'happy')                       { waveAmp = 0.65; waveFreq = 0.10; }
    else if (em === 'excited' || em === 'yapping') { waveAmp = 1.1;  waveFreq = 0.22; }
    else if (em === 'sleepy'  || em === 'tired')   { waveAmp = 0.2;  waveFreq = 0.03; }
    else if (em === 'sad')    { waveAmp = 0.15; waveFreq = 0.04; baseTarget = 0.4; }
    else if (em === 'annoyed'){ waveAmp = 1.2;  waveFreq = 0.28; }
    else if (em === 'curious' || em === 'amazed')  { waveAmp = 0.5;  waveFreq = 0.08; baseTarget = -0.2; }
    else                      { waveAmp = 0.45; waveFreq = 0.09; }

    PetState.tailTarget = baseTarget + Math.sin(t * waveFreq) * waveAmp;
    const force = (PetState.tailTarget - PetState.tailAngle) * TAIL_STIFFNESS;
    PetState.tailVelocity = PetState.tailVelocity * TAIL_DAMPING + force;
    PetState.tailAngle   += PetState.tailVelocity;
  }

  // ─────────────────────────────────────────
  // TIME ACCESSORY
  // Drawn in pet-center space (0,0 = body center).
  // Headroom above: ~36px (PET_CY=80, so y=-80 is top of canvas).
  // Safe zone for overhead items: y from -36 to -28 (above ears at ~-26).
  // ─────────────────────────────────────────
  function drawTimeAccessory(t, cfg) {
    const tod = PetState.timeOfDay; // morning|afternoon|evening|night|latenight

    if (tod === 'night' || tod === 'latenight') {

      // ── Night gown — full robe, very obvious ──
      // Drawn FIRST so body renders on top
      ctx.save();

      // Wide gown skirt (below and around body)
      ctx.beginPath();
      ctx.moveTo(-32, 12);
      ctx.bezierCurveTo(-44, 28, -48, 52, -36, 62);
      ctx.lineTo(36, 62);
      ctx.bezierCurveTo(48, 52, 44, 28, 32, 12);
      ctx.closePath();
      ctx.fillStyle = '#1a2560';
      ctx.fill();
      ctx.strokeStyle = '#6070c8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Gown top (collar area, sits around body)
      ctx.beginPath();
      ctx.moveTo(-28, -8);
      ctx.bezierCurveTo(-36, 0, -36, 16, -32, 24);
      ctx.lineTo(32, 24);
      ctx.bezierCurveTo(36, 16, 36, 0, 28, -8);
      ctx.closePath();
      ctx.fillStyle = '#1e2d72';
      ctx.fill();

      // Gown collar V-neck
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(0, 0);
      ctx.lineTo(10, -10);
      ctx.strokeStyle = '#8898e8';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Gold trim on hem
      ctx.beginPath();
      ctx.moveTo(-36, 62);
      ctx.lineTo(36, 62);
      ctx.strokeStyle = '#f8d060';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Star pattern on gown
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c8d8ff';
      ctx.globalAlpha = 0.85;
      ctx.fillText('★', -14, 36);
      ctx.fillText('✦', 10, 48);
      ctx.fillText('·', -4,  54);
      ctx.fillText('✦', 18,  30);
      ctx.globalAlpha = 1;

      ctx.restore();

      // ── Crescent moon above head ──
      // PET_CY=80, ears top at ~y=-26 from center, so moon at y=-36 is safe.
      ctx.save();
      // Soft glow behind moon
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(0, -34, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#f8e080';
      ctx.fill();
      ctx.globalAlpha = 1;

      // Moon crescent (full circle minus bite)
      ctx.beginPath();
      ctx.arc(0, -34, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#f8e080';
      ctx.fill();

      // Bite circle — same color as the window background approximation
      // Use a clip trick instead so it works on any background
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(7, -37, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.fill();
      ctx.restore();

      // Moon shine dot
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(-3, -38, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'white';
      ctx.fill();
      ctx.globalAlpha = 1;

      // Tiny stars beside moon
      ctx.font = '7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe080';
      ctx.globalAlpha = 0.8;
      ctx.fillText('✦', 18, -38);
      ctx.fillText('·', -20, -30);
      ctx.globalAlpha = 1;

      ctx.restore();

    } else if (tod === 'morning') {

      // ── Morning outfit: bright yellow sun scarf / bib ──
      ctx.save();

      // Scarf/bib around neck area
      ctx.beginPath();
      ctx.moveTo(-22, -14);
      ctx.bezierCurveTo(-28, -4, -26, 10, -20, 16);
      ctx.lineTo(20, 16);
      ctx.bezierCurveTo(26, 10, 28, -4, 22, -14);
      ctx.closePath();
      ctx.fillStyle = '#fbbf24';
      ctx.globalAlpha = 0.82;
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Little sun icon on scarf
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('☀', 0, 6);

      ctx.restore();

      // ── Animated sunrise sun above head ──
      ctx.save();
      const pulse = 1 + Math.sin(t * 0.05) * 0.06;

      // Outer glow
      ctx.globalAlpha = 0.15;
      ctx.beginPath();
      ctx.arc(0, -34, 20 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.globalAlpha = 1;

      // Rays
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + t * 0.012;
        const r1 = 13 * pulse, r2 = 19 * pulse;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * r1, -34 + Math.sin(angle) * r1);
        ctx.lineTo(Math.cos(angle) * r2, -34 + Math.sin(angle) * r2);
        ctx.stroke();
      }

      // Sun disc
      ctx.beginPath();
      ctx.arc(0, -34, 10 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

    } else if (tod === 'evening') {

      // ── Evening outfit: soft purple wrap/shawl ──
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-30, -8);
      ctx.bezierCurveTo(-38, 4, -34, 18, -24, 22);
      ctx.lineTo(24, 22);
      ctx.bezierCurveTo(34, 18, 38, 4, 30, -8);
      ctx.closePath();
      ctx.fillStyle = '#7c3aed';
      ctx.globalAlpha = 0.65;
      ctx.fill();
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();

      // ── Dusk half-moon above head ──
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(0, -34, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#f8c050';
      ctx.fill();
      // Bite for crescent
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(6, -37, 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.fill();
      ctx.restore();
      // Small stars
      ctx.globalAlpha = 0.7;
      ctx.font = '7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde090';
      ctx.fillText('✦', 18, -40);
      ctx.fillText('·', -18, -36);
      ctx.globalAlpha = 1;
      ctx.restore();

    } else if (tod === 'afternoon') {

      // ── Afternoon: no outfit change, just a small cheerful sun ──
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(0, -34, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.globalAlpha = 0.1;
      ctx.beginPath();
      ctx.arc(0, -34, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  // ─────────────────────────────────────────
  // WEATHER OVERLAY
  // Drawn above the pet, in pet-center space.
  // Cloud base sits at y = -28 (just above ears).
  // ─────────────────────────────────────────
  function drawWeatherOverlay(t) {
    const w = PetState.weather.condition;
    if (w === 'clear') return;

    // All weather icons are drawn on top of time accessories
    // but below the pet body (body is drawn after this call).

    if (w === 'rain') {
      ctx.save();
      // Cloud
      ctx.fillStyle = '#7a9ec0';
      ctx.globalAlpha = 0.88;
      ctx.beginPath(); ctx.ellipse(0,   -28, 19, 9,  0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-11, -32, 12, 8,  0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(11,  -32, 12, 8,  0, 0, Math.PI * 2); ctx.fill();
      // Raindrops (fall loop)
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = '#4a80c0';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      const drop = (t * 0.35) % 16;
      [[-12, 0], [0, 4], [12, 0]].forEach(([dx, phase]) => {
        const y = -18 + ((drop + phase) % 16);
        ctx.beginPath();
        ctx.moveTo(dx, y - 5);
        ctx.lineTo(dx - 1.5, y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.restore();

    } else if (w === 'cloudy') {
      ctx.save();
      // Sun peeking behind
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(16, -38, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#fde047';
      ctx.fill();
      // Cloud over it
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#b8bdd0';
      ctx.beginPath(); ctx.ellipse(-2,  -28, 20, 9,  0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-13, -32, 13, 9,  0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(9,   -32, 13, 9,  0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();

    } else if (w === 'snow') {
      ctx.save();
      // Snow cap on head (sits just above ears at y ~ -26 from center)
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = 'white';
      // Cap brim
      ctx.beginPath();
      ctx.ellipse(0, -26, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cap mound
      ctx.beginPath();
      ctx.ellipse(0, -31, 13, 8, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c8e0f8';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Snowflakes above
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = '#90c8f0';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      const sf = (t * 0.12) % 28;
      [[-16, 0], [4, 10], [17, 5]].forEach(([dx, phase]) => {
        const y = -50 + ((sf + phase) % 28);
        ctx.fillText('❄', dx, y);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

    } else if (w === 'storm') {
      ctx.save();
      // Dark cloud
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = '#5a6070';
      ctx.beginPath(); ctx.ellipse(0,   -28, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-12, -33, 13, 9,  0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12,  -33, 13, 9,  0, 0, Math.PI * 2); ctx.fill();
      // Lightning bolt (flashes)
      if (Math.sin(t * 0.18) > 0.65) {
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#faef40';
        ctx.beginPath();
        ctx.moveTo(3, -18); ctx.lineTo(-4, -8); ctx.lineTo(0, -8);
        ctx.lineTo(-5, 2);  ctx.lineTo(7, -10); ctx.lineTo(2, -10);
        ctx.closePath();
        ctx.fill();
      }
      // Rain
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = '#3860a0';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      const d2 = (t * 0.45) % 16;
      [[-13, 0], [-1, 4], [11, 0]].forEach(([dx, phase]) => {
        const y = -18 + ((d2 + phase) % 16);
        ctx.beginPath();
        ctx.moveTo(dx, y - 5);
        ctx.lineTo(dx - 2, y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  // ── Draw pet ──────────────────────────────
  function drawPet() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const em  = PetState.emotion;
    const raw = CFG[em] || CFG.happy;
    const cfg = getEffectiveCFG(raw);
    const t   = PetState.tick;
    const typ = PetState.isTyping;
    const slp = PetState.sleeping;
    const ann = PetState.isAnnoyed;
    const yap = PetState.isYapping;

    let bounceY = slp  ? Math.sin(t * 0.04) * 2
      : ann            ? Math.sin(t * 0.30) * 1.5
      : yap            ? Math.abs(Math.sin(t * 0.20)) * 6
      : typ            ? Math.sin(t * 0.18) * 1.5
      : em === 'excited'? Math.sin(t * 0.26) * 6
      : em === 'amazed' ? Math.sin(t * 0.22) * 4
      : Math.sin(t * 0.07) * 2.5;

    if (PetState.stompFrame === 1) bounceY += 5;

    const leanOffX = PetState.leanX * 5;
    const leanOffY = PetState.leanY * 3;

    const sY = (em === 'excited' || em === 'amazed' || yap)
      ? 1 + Math.abs(Math.sin(t * 0.26)) * 0.10 : 1;
    const sX = (em === 'excited' || em === 'amazed' || yap)
      ? 1 - Math.abs(Math.sin(t * 0.26)) * 0.05 : 1;

    // Translate to pet center (lower than before to give headroom)
    ctx.save();
    ctx.translate(PET_CX + leanOffX, PET_CY + bounceY + leanOffY);
    ctx.scale(sX, sY);

    const bY = (em === 'sad') ? 3 : 0;

    // ── 1. Time clothing (drawn first, body goes on top) ──
    drawTimeAccessory(t, cfg);

    // ── 2. Weather overlay above head ────────
    drawWeatherOverlay(t);

    // ── 3. Glow ring ─────────────────────────
    if (em === 'amazed' || em === 'curious' || yap) {
      const gc = yap ? 'rgba(160,100,220,0.35)' : em === 'amazed' ? 'rgba(220,150,255,0.35)' : 'rgba(100,180,220,0.3)';
      const glow = ctx.createRadialGradient(0, 0, 16, 0, 0, 40);
      glow.addColorStop(0, 'transparent');
      glow.addColorStop(0.65, 'transparent');
      glow.addColorStop(1, gc);
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 38, 0, 0, Math.PI * 2);
      ctx.fillStyle = glow; ctx.fill();
    }

    // ── 4. Body ───────────────────────────────
    ctx.save(); ctx.translate(0, bY);
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = cfg.body; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();

    // Rain dot pattern on body
    if (PetState.weather.condition === 'rain') {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = '#a0c8ff';
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          if (Math.hypot(i * 9, j * 10) < 26) {
            ctx.beginPath(); ctx.arc(i * 9, j * 10, 1, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // ── 5. Ears ───────────────────────────────
    const earH = em === 'sad' ? 10 : em === 'amazed' ? 17 : ann ? 8 : 15;
    const earTilt = ann      ? 0.5
      : typ                  ? -0.12
      : em === 'excited'     ? -0.20
      : em === 'amazed'      ? -0.28
      : em === 'curious'     ? -0.10
      : em === 'sad'         ?  0.35
      : yap                  ? -0.22
      : 0;

    const earTwitchBonus = (Math.sin(t * 0.008) > 0.98) ? 0.15 : 0;

    [[-15, -26], [15, -26]].forEach(([ex, ey], i) => {
      ctx.save();
      ctx.translate(ex, ey + bY);
      ctx.rotate((earTilt + earTwitchBonus) * (i === 0 ? -1 : 1));
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-7, -earH); ctx.lineTo(7, -earH); ctx.closePath();
      ctx.fillStyle = cfg.body; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, -(earH-5)); ctx.lineTo(4, -(earH-5)); ctx.closePath();
      ctx.fillStyle = '#f8d0e8'; ctx.fill();
      ctx.restore();
    });

    // ── 6. Eyes ───────────────────────────────
    const eyeBaseR = em === 'amazed' ? 10 : em === 'excited' ? 9 : ann ? 6 : 7;
    const eyeOffY  = em === 'sad' ? 2 + bY : bY;

    if (PetState.blinking || slp || em === 'sleepy') {
      ctx.strokeStyle = cfg.eye; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      [[-11, eyeOffY], [11, eyeOffY]].forEach(([ex, ey]) => {
        ctx.beginPath(); ctx.moveTo(ex-5, ey); ctx.lineTo(ex+5, ey); ctx.stroke();
      });
      if (slp || em === 'sleepy') {
        ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = cfg.eye; ctx.textAlign = 'center';
        const zb = Math.sin(t * 0.06) * 2;
        ctx.fillText('z', 18, -16 + zb); ctx.fillText('Z', 27, -26 + zb);
      }
    } else if (ann) {
      ctx.strokeStyle = cfg.eye; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      [[-11, eyeOffY], [11, eyeOffY]].forEach(([ex, ey], i) => {
        ctx.save(); ctx.translate(ex, ey);
        ctx.rotate(i === 0 ? 0.3 : -0.3);
        ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(5, 2); ctx.stroke();
        ctx.restore();
      });
      ctx.beginPath(); ctx.arc(18, -8, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#80c8f0'; ctx.fill();
    } else {
      const eyeRY     = typ ? eyeBaseR * 0.62 : eyeBaseR;
      const eyeActualR = yap ? eyeBaseR + 1 : eyeBaseR;

      [[-11, eyeOffY], [11, eyeOffY]].forEach(([ex, ey]) => {
        ctx.beginPath(); ctx.ellipse(ex, ey, eyeActualR, eyeRY, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'white'; ctx.fill();

        const pupR = em === 'amazed' ? eyeBaseR-1 : eyeBaseR-2;
        ctx.beginPath(); ctx.ellipse(ex+1, ey+1, pupR, Math.max(eyeRY-2,2), 0, 0, Math.PI*2);
        ctx.fillStyle = cfg.eye; ctx.fill();

        ctx.beginPath(); ctx.ellipse(ex+3, ey-2.5, 2.5, 2.5, 0, 0, Math.PI*2);
        ctx.fillStyle = 'white'; ctx.fill();

        if (em === 'amazed') {
          const angle = (t * 0.05) % (Math.PI * 2);
          for (let s = 0; s < 4; s++) {
            const a  = angle + s * Math.PI / 2;
            const sx = ex + Math.cos(a) * (eyeBaseR + 4);
            const sy = ey + Math.sin(a) * (eyeBaseR + 4);
            ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI*2);
            ctx.fillStyle = '#f8e040'; ctx.fill();
          }
        }
        if (em === 'excited' || yap) {
          ctx.font = '9px sans-serif'; ctx.fillStyle = '#f8e040'; ctx.textAlign = 'center';
          ctx.fillText('✦', ex, ey - eyeActualR - 2);
        }
        if (em === 'curious') {
          ctx.strokeStyle = cfg.eye; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ex-5, ey-eyeBaseR-2); ctx.lineTo(ex+5, ey-eyeBaseR-5); ctx.stroke();
        }
        if (typ && Math.sin(t * 0.1) > 0.75) {
          ctx.beginPath(); ctx.arc(ex+9, ey-7, 2, 0, Math.PI*2);
          ctx.fillStyle = '#80c8f0'; ctx.fill();
        }
      });
    }

    // ── 7. Cheeks ─────────────────────────────
    const cheekA = em === 'sad' ? 0.28 : em === 'amazed' || yap ? 0.7 : ann ? 0.15 : 0.5;
    ctx.globalAlpha = cheekA;
    [[-19, 7+bY], [19, 7+bY]].forEach(([cx, cy]) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, 7, 4.5, 0, 0, Math.PI*2);
      ctx.fillStyle = cfg.cheek; ctx.fill();
    });
    ctx.globalAlpha = 1;

    // ── 8. Mouth ──────────────────────────────
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = 'white';
    const mY = 14 + bY;

    if (ann) {
      ctx.beginPath(); ctx.moveTo(-6, mY); ctx.lineTo(6, mY); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,140,80,0.7)'; ctx.lineWidth = 1.5;
      [[-20,-18],[20,-18]].forEach(([mx,my]) => {
        ctx.beginPath(); ctx.moveTo(mx-3, my-4); ctx.lineTo(mx+3, my+4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mx+3, my-4); ctx.lineTo(mx-3, my+4); ctx.stroke();
      });
      ctx.strokeStyle = 'white'; ctx.lineWidth = 2.2;
    } else if (yap) {
      const mouthOpen = Math.sin(t * 0.20) > 0;
      if (mouthOpen) { ctx.beginPath(); ctx.arc(0, mY+1, 5, 0, Math.PI*2); ctx.stroke(); }
      else           { ctx.beginPath(); ctx.arc(0, mY, 6, 0.1, Math.PI-0.1); ctx.stroke(); }
    } else if (em === 'sad') {
      ctx.beginPath(); ctx.arc(0, mY, 5, Math.PI, 0, true); ctx.stroke();
    } else if (em === 'amazed') {
      ctx.beginPath(); ctx.arc(0, mY+1, 5, 0, Math.PI*2); ctx.stroke();
    } else if (typ) {
      ctx.beginPath(); ctx.moveTo(-4, mY); ctx.lineTo(4, mY); ctx.stroke();
    } else if (em === 'excited' || em === 'curious') {
      ctx.beginPath(); ctx.arc(0, mY, 7, 0.1, Math.PI-0.1); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, mY, 5, 0, Math.PI); ctx.stroke();
    }

    // ── 9. Tail (spring physics) ──────────────
    ctx.save();
    ctx.translate(24, 8+bY);
    ctx.rotate(PetState.tailAngle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(12, -10, 10, -22);
    ctx.strokeStyle = cfg.body;
    ctx.lineWidth   = 5.5;
    ctx.lineCap     = 'round';
    ctx.stroke();
    ctx.beginPath(); ctx.arc(10, -22, 3, 0, Math.PI*2);
    ctx.fillStyle = cfg.body; ctx.fill();
    ctx.restore();

    // ── 10. Paws ─────────────────────────────
    drawPaws(cfg, bY);

    ctx.restore();
  }

  function drawPaws(cfg, bY) {
    const typ = PetState.isTyping;
    const tf  = PetState.typingFrame;
    const ann = PetState.isAnnoyed;
    const sf  = PetState.stompFrame;

    [{ x: -22, side: 'left' }, { x: 22, side: 'right' }].forEach(({ x, side }) => {
      let py  = 18 + bY;
      let scY = 1;

      if (typ) {
        const down = (side === 'left' && tf === 0) || (side === 'right' && tf === 1);
        py  = down ? 23 + bY : 13 + bY;
        scY = down ? 1.12 : 0.82;
      } else if (ann && sf === 1) {
        py  = 24 + bY;
        scY = 1.15;
      }

      ctx.save();
      ctx.translate(x, py);
      ctx.scale(1, scY);
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI*2);
      ctx.fillStyle = cfg.body; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 2.8, 0, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();

      if (typ) {
        const down = (side === 'left' && tf === 0) || (side === 'right' && tf === 1);
        if (down) {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
          [-3,0,3].forEach(ox => { ctx.beginPath(); ctx.moveTo(ox,-6); ctx.lineTo(ox,-11); ctx.stroke(); });
        }
      }
      if (ann && sf === 1) {
        ctx.strokeStyle = 'rgba(255,160,80,0.5)'; ctx.lineWidth = 1.2;
        [-4,0,4].forEach(ox => { ctx.beginPath(); ctx.moveTo(ox,6); ctx.lineTo(ox+(ox<0?-3:ox>0?3:0),12); ctx.stroke(); });
      }
      ctx.restore();
    });
  }

  // ── Blink ─────────────────────────────────
  function updateBlink() {
    if (PetState.isTyping || PetState.sleeping || PetState.isAnnoyed) { PetState.blinking = false; return; }
    if (PetState.blinkTimer > 0) {
      if (--PetState.blinkTimer === 0) PetState.blinking = false;
    } else if (Math.random() < 0.013) {
      PetState.blinking   = true;
      PetState.blinkTimer = 7;
    }
  }

  function updateGlow() {
    const w = document.getElementById('pet');
    if (!w) return;
    const g = PetState.isAnnoyed ? 'annoyed'
      : PetState.isYapping       ? 'yapping'
      : PetState.isTyping        ? 'excited'
      : PetState.isAmazed        ? 'amazed'
      : PetState.emotion;
    w.className = `pet-container glow-${g}`;
  }

  let bTimer = 0;
  function broadcast() {
    if (++bTimer >= 30) {
      bTimer = 0;
      if (window.petBridge) window.petBridge.sendStateUpdate(PetState.snapshot());
    }
  }

  function maybeIdleSound() {
    if (PetState.isTyping || PetState.sleeping || PetState.isYapping || PetState.isAnnoyed) return;
    if (PetState.tick - PetState.lastIdleTick > 280 + Math.random() * 420 && Math.random() < 0.004) {
      SoundSystem.speakIdle();
      PetState.lastIdleTick = PetState.tick;
    }
  }

  function loop() {
    PetState.tick++;
    if (PetState.tick % 60 === 0) EmotionSystem.tick();
    if (PetState._tickTyping) PetState._tickTyping();
    updateTail();
    BehaviorSystem.update();
    updateBlink();
    updateGlow();
    drawPet();
    broadcast();
    maybeIdleSound();
    requestAnimationFrame(loop);
  }

  function init() {
    BehaviorSystem.init();
    InteractionSystem.init();
    loop();
    setTimeout(() => SoundSystem.speak('pet'), 900);
  }

  document.readyState === 'loading'
    ? document.addEventListener('DOMContentLoaded', init)
    : init();
})();