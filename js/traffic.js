import { drawCar } from "./player.js";

const TRAFFIC_COLORS = ["#3584ad", "#e7e5df", "#d2443d", "#d6a64a", "#627b56", "#7959a5", "#b8c2ca"];
const POWERUPS = ["shield", "magnet", "boost", "bonus"];

export class Traffic {
  constructor() {
    this.entities = [];
    this.spawnTimer = 0;
    this.pickupTimer = 3;
    this.roadOffset = 0;
  }

  reset() {
    this.entities.length = 0;
    this.spawnTimer = 0.8;
    this.pickupTimer = 3;
    this.roadOffset = 0;
  }

  update(dt, game, road) {
    const difficulty = game.difficultyFactor;
    this.roadOffset = (this.roadOffset + game.player.speed * dt * 1.65) % 80;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTraffic(game, road);
      this.spawnTimer = Math.max(.58, 1.48 - difficulty * .48 + Math.random() * .28);
    }
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.spawnPickup(road, game);
      this.pickupTimer = 3.2 + Math.random() * 2.7;
    }

    for (let index = this.entities.length - 1; index >= 0; index--) {
      const item = this.entities[index];
      if (item.kind === "vehicle") {
        item.y += (game.player.speed - item.speed) * dt * 2.5;
        if (item.y > game.player.y + game.player.height * .6 && !item.counted) {
          item.counted = true;
          if (item.speed < game.player.speed + 4) game.scoring.overtake();
        }
      } else {
        item.y += game.player.speed * dt * 1.65;
        if (item.kind === "coin" && game.player.powerups.magnet > 0) {
          const dx = game.player.x - item.x;
          if (Math.abs(dx) < 170) item.x += dx * Math.min(1, dt * 3);
        }
      }
      if (item.y > road.height + 110 || item.y < -200) this.entities.splice(index, 1);
    }
  }

  spawnTraffic(game, road) {
    const laneCount = 4;
    const candidates = Array.from({ length: laneCount }, (_, lane) => lane)
      .sort(() => Math.random() - .5);
    let lane = candidates[0];
    for (const candidate of candidates) {
      const x = road.laneCenter(candidate);
      const blocked = this.entities.some(item => item.kind === "vehicle" && item.lane === candidate && item.y < 190 && Math.abs(item.x - x) < 55);
      if (!blocked) { lane = candidate; break; }
    }
    const types = ["car", "sports", "truck", "bus"];
    const type = types[Math.random() < .72 ? Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2)];
    const width = type === "truck" ? 48 : type === "bus" ? 51 : 38;
    const height = type === "truck" ? 95 : type === "bus" ? 108 : 67;
    this.entities.push({
      kind: "vehicle", lane, x: road.laneCenter(lane), y: -height - Math.random() * 80,
      width, height, speed: 58 + Math.random() * 67 + game.difficultyFactor * 9,
      color: TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)],
      type, counted: false
    });
  }

  spawnPickup(road, game) {
    const lane = Math.floor(Math.random() * 4);
    const x = road.laneCenter(lane);
    const tooClose = this.entities.some(item => item.lane === lane && item.y < 190);
    if (tooClose) return;
    const kind = Math.random() < .72 ? "coin" : POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
    this.entities.push({ kind, lane, x, y: -30, radius: kind === "coin" ? 11 : 15 });
  }

  draw(ctx, game) {
    this.entities.forEach(item => {
      if (item.kind === "vehicle") {
        if (item.type === "truck" || item.type === "bus") {
          drawTruck(ctx, item);
        } else {
          drawCar(ctx, item.x, item.y, item.width, item.height, { color: item.color, accent: "#fff1bf", type: item.type, shadow: true });
        }
        return;
      }
      const colors = { coin: "#ffc847", shield: "#59ddff", magnet: "#d875ff", boost: "#ff654c", bonus: "#8dff8d" };
      const color = colors[item.kind];
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = color;
      if (item.kind === "coin") {
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#9c6213"; ctx.font = "bold 12px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("◈", 0, 1);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111723"; ctx.font = "bold 11px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText({ shield: "S", magnet: "M", boost: "↟", bonus: "+" }[item.kind], 0, 0);
      }
      ctx.restore();
    });
  }
}

function drawTruck(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.fillRect(-item.width / 2 + 3, -item.height / 2 + 5, item.width, item.height);
  ctx.fillStyle = "#151a22";
  ctx.fillRect(-item.width / 2 - 3, -item.height * .33, 6, 21);
  ctx.fillRect(item.width / 2 - 3, -item.height * .33, 6, 21);
  ctx.fillRect(-item.width / 2 - 3, item.height * .27, 6, 21);
  ctx.fillRect(item.width / 2 - 3, item.height * .27, 6, 21);
  ctx.fillStyle = item.color;
  roundRect(ctx, -item.width / 2, -item.height / 2, item.width, item.height, 5);
  ctx.fill();
  ctx.fillStyle = item.type === "bus" ? "#182435" : "#c5ced1";
  if (item.type === "bus") {
    for (let y = -item.height * .35; y < item.height * .1; y += 17) {
      ctx.fillStyle = "#263b4e"; ctx.fillRect(-item.width * .37, y, item.width * .74, 11);
    }
  } else {
    ctx.fillRect(-item.width * .35, -item.height * .42, item.width * .7, item.height * .5);
  }
  ctx.fillStyle = "#ff4a42";
  ctx.fillRect(-item.width * .36, item.height * .39, item.width * .21, 4);
  ctx.fillRect(item.width * .15, item.height * .39, item.width * .21, 4);
  ctx.restore();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}
