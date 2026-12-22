export class Particles {
  constructor() {
    this.items = [];
  }

  burst(x, y, color, count = 10) {
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 160;
      this.items.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .35 + Math.random() * .5, maxLife: .85, size: 2 + Math.random() * 4, color });
    }
  }

  update(dt) {
    for (let index = this.items.length - 1; index >= 0; index--) {
      const item = this.items[index];
      item.life -= dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vx *= Math.max(0, 1 - dt * 1.4);
      if (item.life <= 0) this.items.splice(index, 1);
    }
  }

  draw(ctx) {
    this.items.forEach(item => {
      ctx.globalAlpha = Math.min(1, item.life / item.maxLife);
      ctx.fillStyle = item.color;
      ctx.beginPath(); ctx.arc(item.x, item.y, item.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  clear() {
    this.items.length = 0;
  }
}
