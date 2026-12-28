// GARDENBLOOM — particles.js
// The juice: water droplets, harvest sparkles, floating "+12" texts and
// drifting rain. All drawn by the renderer, updated once per frame.

export class Particles {
  constructor() {
    this.list = [];
    this.rain = [];
  }

  burstWater(x, y) {
    for (let i = 0; i < 14; i++) {
      this.list.push({
        kind: 'drop', x: x + (Math.random() - 0.5) * 40, y: y - 10,
        vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 90,
        life: 0.55 + Math.random() * 0.25, age: 0, size: 2 + Math.random() * 2.5,
      });
    }
  }

  burstHarvest(x, y, color = '#ffd23f') {
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 110;
      this.list.push({
        kind: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
        life: 0.7 + Math.random() * 0.4, age: 0, size: 2 + Math.random() * 3, color,
      });
    }
  }

  burstLeaves(x, y) {
    for (let i = 0; i < 8; i++) {
      this.list.push({
        kind: 'leaf', x: x + (Math.random() - 0.5) * 30, y,
        vx: (Math.random() - 0.5) * 50, vy: -30 - Math.random() * 50,
        life: 0.8, age: 0, size: 3 + Math.random() * 3,
      });
    }
  }

  floatText(x, y, text, color = '#fff8d6') {
    this.list.push({ kind: 'text', x, y, vx: 0, vy: -46, life: 1.1, age: 0, text, color });
  }

  startRain(count = 90) {
    this.rain = [];
    for (let i = 0; i < count; i++) {
      this.rain.push({ x: Math.random() * 1280, y: Math.random() * 720, speed: 420 + Math.random() * 220 });
    }
  }

  stopRain() {
    this.rain = [];
  }

  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark' || p.kind === 'leaf') p.vy += 160 * dt;
      if (p.kind === 'drop') p.vy += 320 * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
    for (const drop of this.rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.18 * dt;
      if (drop.y > 730) { drop.y = -10; drop.x = Math.random() * 1400; }
    }
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.age / p.life;
      if (p.kind === 'drop') {
        ctx.fillStyle = `rgba(80,160,255,${0.85 * t})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = t;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t + 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'leaf') {
        ctx.fillStyle = `rgba(90,180,80,${t})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.age * 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, t * 1.6);
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(60,40,10,0.8)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1;
      }
    }
    if (this.rain.length) {
      ctx.strokeStyle = 'rgba(140,190,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const drop of this.rain) {
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 6, drop.y + 16);
      }
      ctx.stroke();
    }
  }
}
