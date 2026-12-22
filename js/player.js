export const CAR_DEFINITIONS = [
  { id: "streetline", name: "Streetline", className: "Starter class", color: "#e83b38", accent: "#ffb13b", price: 0, speed: 58, handling: 72, type: "sports", description: "A nimble everyday racer. The perfect first set of keys." },
  { id: "vortex", name: "Vortex GT", className: "Supercar", color: "#23b9c9", accent: "#d8fbff", price: 12, speed: 76, handling: 67, type: "super", description: "Mid-engine precision with the pace to leave the pack behind." },
  { id: "thunder", name: "Thunderbolt", className: "Muscle", color: "#d98428", accent: "#ffe0a2", price: 25, speed: 82, handling: 52, type: "muscle", description: "Big power, bold lines, and a sound that owns the highway." },
  { id: "apex", name: "Apex R", className: "Track spec", color: "#7752e8", accent: "#d9caff", price: 45, speed: 73, handling: 91, type: "race", description: "Lightweight aero and razor-sharp steering for clean overtakes." },
  { id: "nebula", name: "Nebula X", className: "Hypercar", color: "#e9e9ee", accent: "#ff3b35", price: 70, speed: 96, handling: 82, type: "hyper", description: "The ultimate road weapon. Built for the edge of control." }
];

export class Player {
  constructor(carId) {
    this.carId = carId;
    this.reset();
  }

  reset() {
    this.x = 0;
    this.speed = 115;
    this.maxSpeed = 250;
    this.width = 42;
    this.height = 76;
    this.y = 0;
    this.powerups = { shield: 0, magnet: 0, boost: 0 };
    this.invulnerable = 0;
  }

  update(dt, input, bounds, height) {
    this.y = height * 0.76;
    const car = CAR_DEFINITIONS.find(item => item.id === this.carId) || CAR_DEFINITIONS[0];
    const handling = 0.72 + car.handling / 170;
    if (input.brake) {
      this.speed = Math.max(45, this.speed - 150 * dt);
    } else if (input.accelerate) {
      this.speed = Math.min(this.maxSpeed, this.speed + 72 * dt);
    } else {
      const coastDelta = 115 - this.speed;
      this.speed += Math.sign(coastDelta) * Math.min(Math.abs(coastDelta), 28 * dt);
    }
    if (this.powerups.boost > 0) this.speed = Math.min(290, this.speed + 38 * dt);

    const steering = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.x += steering * (300 + this.speed * 0.52) * handling * dt;
    this.x = Math.max(bounds.left + this.width / 2 + 5, Math.min(bounds.right - this.width / 2 - 5, this.x));
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    Object.keys(this.powerups).forEach(key => {
      this.powerups[key] = Math.max(0, this.powerups[key] - dt);
    });
  }
}

export function drawCar(ctx, x, y, width, height, options = {}) {
  const color = options.color || "#e83b38";
  const accent = options.accent || "#fff";
  const type = options.type || "sports";
  const scale = width / 42;
  const w = width;
  const h = height;
  ctx.save();
  ctx.translate(x, y);
  if (options.shadow !== false) {
    ctx.fillStyle = "rgba(0,0,0,.38)";
    ctx.beginPath();
    ctx.ellipse(2, 5, w * .55, h * .49, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const bodyGradient = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  bodyGradient.addColorStop(0, shade(color, -32));
  bodyGradient.addColorStop(.22, color);
  bodyGradient.addColorStop(.78, color);
  bodyGradient.addColorStop(1, shade(color, -42));
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.moveTo(-w * .36, h * .48);
  ctx.quadraticCurveTo(-w * .49, h * .42, -w * .46, h * .24);
  ctx.lineTo(-w * .39, -h * .28);
  if (type === "muscle") {
    ctx.lineTo(-w * .31, -h * .43); ctx.lineTo(w * .31, -h * .43);
  } else {
    ctx.quadraticCurveTo(-w * .29, -h * .43, 0, -h * .47);
    ctx.quadraticCurveTo(w * .29, -h * .43, w * .39, -h * .28);
  }
  ctx.lineTo(w * .46, h * .24);
  ctx.quadraticCurveTo(w * .49, h * .42, w * .36, h * .48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#151d29";
  ctx.beginPath();
  ctx.moveTo(-w * .31, -h * .12);
  ctx.quadraticCurveTo(-w * .25, -h * .31, 0, -h * .33);
  ctx.quadraticCurveTo(w * .25, -h * .31, w * .31, -h * .12);
  ctx.lineTo(w * .27, h * .12);
  ctx.quadraticCurveTo(0, h * .19, -w * .27, h * .12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(100,190,224,.22)";
  ctx.fillRect(-w * .26, -h * .11, w * .52, h * .025);
  ctx.fillStyle = "#10151d";
  for (const side of [-1, 1]) {
    ctx.fillRect(side * w * .46 - (side < 0 ? 0 : w * .06), -h * .28, w * .1, h * .22);
    ctx.fillRect(side * w * .46 - (side < 0 ? 0 : w * .06), h * .19, w * .1, h * .22);
  }
  ctx.fillStyle = accent;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 7 * scale;
  ctx.fillRect(-w * .31, -h * .45, w * .19, h * .035);
  ctx.fillRect(w * .12, -h * .45, w * .19, h * .035);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff4040";
  ctx.fillRect(-w * .3, h * .4, w * .2, h * .035);
  ctx.fillRect(w * .1, h * .4, w * .2, h * .035);
  if (type === "race" || type === "hyper") {
    ctx.fillStyle = accent;
    ctx.fillRect(-w * .39, h * .27, w * .78, h * .035);
    ctx.fillRect(-w * .4, -h * .34, w * .8, h * .035);
  }
  if (type === "muscle") {
    ctx.fillStyle = "rgba(20,20,20,.75)";
    ctx.fillRect(-w * .04, -h * .41, w * .08, h * .78);
  }
  ctx.restore();
}

function shade(hex, amount) {
  const value = hex.replace("#", "");
  const number = parseInt(value, 16);
  const r = Math.max(0, Math.min(255, (number >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((number >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (number & 255) + amount));
  return `rgb(${r},${g},${b})`;
}
