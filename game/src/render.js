// Renderer: draws the whole scene on one canvas — sky, hills, ground
// and gap, every stick with its stress colour, balls and wheels with
// spin, particles, the toolbar, the mission panel and the HUD. Nothing
// here simulates; it only shows what physics already decided.
import { CONFIG, PALETTE, TOOLS } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  let shake = 0;

  function addParticles(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      particles.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 200, life: 0.6 + Math.random() * 0.5, color });
    }
  }

  function drawBackground(t) {
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    // Sun, clouds and distant hills — the scene looks built, not blank.
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(1120, 110, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[220, 110, 1], [520, 80, 0.7], [860, 140, 0.9]]) {
      const x = ((cx + t * 6) % 1400) - 60;
      ctx.beginPath();
      ctx.ellipse(x, cy, 70 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 40 * s, cy + 6, 50 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills sit behind the flat playfield, never under the parts.
    ctx.fillStyle = '#a8d3a0';
    ctx.beginPath(); ctx.moveTo(0, CONFIG.groundY); ctx.quadraticCurveTo(320, 640, 640, CONFIG.groundY); ctx.quadraticCurveTo(960, 660, 1280, CONFIG.groundY); ctx.lineTo(1280, CONFIG.groundY); ctx.closePath(); ctx.fill();
    // Ground, with the bridge gap cut out.
    ctx.fillStyle = PALETTE.ground;
    const gap = CONFIG.bridgeGap;
    ctx.fillRect(0, CONFIG.groundY, gap.x0, CONFIG.height - CONFIG.groundY);
    ctx.fillRect(gap.x1, CONFIG.groundY, CONFIG.width - gap.x1, CONFIG.height - CONFIG.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, CONFIG.groundY, gap.x0, 12);
    ctx.fillRect(gap.x1, CONFIG.groundY, CONFIG.width - gap.x1, 12);
    // Gold tower line and the flag at the far end.
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(80, CONFIG.towerLineY); ctx.lineTo(560, CONFIG.towerLineY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.gold; ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SKY TOWER LINE — build above this', 90, CONFIG.towerLineY - 8);
    ctx.fillStyle = '#5b4636'; ctx.fillRect(CONFIG.flagX - 2, 560, 4, 140);
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath(); ctx.moveTo(CONFIG.flagX, 560); ctx.lineTo(CONFIG.flagX + 44, 574); ctx.lineTo(CONFIG.flagX, 588); ctx.fill();
    ctx.fillStyle = '#333'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('FLAG', CONFIG.flagX - 12, 550);
    // Target shelf.
    const p = CONFIG.targetPlatform;
    ctx.fillStyle = PALETTE.woodDark; ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#333'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('TOPPLE THE RED BLOCKS', p.x - 240, p.y - 10);
  }

  function stickColor(s) {
    if (s.strain > s.breakAt * 0.7) return '#e02020';
    if (s.strain > CONFIG.warnStrain) return '#e8862a';
    return s.color;
  }

  function drawWorld(phys) {
    for (const s of phys.sticks) {
      ctx.strokeStyle = stickColor(s);
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
      if (s.type === 'spring') {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          const x = s.a.x + (s.b.x - s.a.x) * t;
          const y = s.a.y + (s.b.y - s.a.y) * t + (i % 2 ? -7 : 7);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    for (const b of phys.balls) {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + Math.cos(b.angle) * b.r, b.y + Math.sin(b.angle) * b.r); ctx.stroke();
      if (b.kind === 'wheel') {
        ctx.fillStyle = '#cfd6de';
        ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const p of phys.points) {
      if (p.pinned) {
        ctx.fillStyle = '#222';
        ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 300 * dt;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
  }

  function drawToolbar(state) {
    const y = CONFIG.height - 64;
    ctx.fillStyle = 'rgba(20,28,38,0.92)';
    ctx.fillRect(0, y, CONFIG.width, 64);
    TOOLS.forEach((t, i) => {
      const x = 12 + i * 122;
      const active = state.tool === t.id;
      ctx.fillStyle = active ? PALETTE.gold : '#33404f';
      ctx.fillRect(x, y + 8, 112, 48);
      ctx.fillStyle = active ? '#222' : '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`${t.key} ${t.name}`, x + 10, y + 28);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = active ? '#333' : '#bcd';
      ctx.fillText(t.hint, x + 10, y + 46);
    });
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`Budget ${state.budget}  •  Score ${state.score}  •  Parts ${state.parts}`, 12, y - 10);
  }

  function drawHud(state, missions) {
    ctx.fillStyle = 'rgba(20,28,38,0.88)';
    ctx.fillRect(0, 0, CONFIG.width, 54);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif';
    ctx.fillText('TOPPLEWORKS', 14, 34);
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Physics Sandbox — drag to build • grab joints • A/D drive • Space pause • W wind • R reset', 210, 34);
    // Mission panel, top right.
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(CONFIG.width - 330, 64, 316, 24 + missions.length * 24);
    ctx.fillStyle = '#222'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('MISSIONS — build, break, rebuild', CONFIG.width - 318, 82);
    missions.forEach((m, i) => {
      ctx.font = '13px sans-serif';
      ctx.fillStyle = m.done ? '#1d7a33' : '#333';
      ctx.fillText(`${m.done ? '★' : '○'} ${m.name}: ${m.goal}`, CONFIG.width - 318, 104 + i * 24);
    });
    if (state.message) {
      ctx.font = 'bold 16px sans-serif';
      const w = ctx.measureText(state.message).width + 28;
      ctx.fillStyle = 'rgba(20,28,38,0.9)';
      ctx.fillRect((CONFIG.width - w) / 2, 66, w, 34);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(state.message, (CONFIG.width - w) / 2 + 14, 89);
    }
    if (state.paused && !state.shot) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif';
      ctx.fillText('PAUSED — press Space', 380, 400);
    }
  }

  return {
    addParticles,
    shakeIt(v) { shake = Math.max(shake, v); },
    draw(state, phys, missions, t, dt, drag) {
      ctx.save();
      if (shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= 0.88;
      }
      drawBackground(t);
      drawWorld(phys);
      drawParticles(dt);
      if (drag) {
        ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(drag.x, drag.y); ctx.lineTo(drag.x2, drag.y2); ctx.stroke();
        ctx.setLineDash([]);
      }
      drawToolbar(state);
      drawHud(state, missions);
      ctx.restore();
    },
  };
}
