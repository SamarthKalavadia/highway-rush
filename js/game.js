import { Player, CAR_DEFINITIONS, drawCar } from "./player.js";
import { Traffic } from "./traffic.js";
import { Scoring } from "./scoring.js";
import { resolveCollisions } from "./collision.js";
import { Particles } from "./particles.js";

export class Game {
  constructor(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.options = options;
    this.data = options.data;
    this.graphicsQuality = this.data.settings.graphics;
    this.player = new Player(this.data.selectedCar);
    this.traffic = new Traffic();
    this.scoring = new Scoring(this.data.settings.difficulty);
    this.particles = new Particles();
    this.state = "menu";
    this.input = { left: false, right: false, accelerate: false, brake: false };
    this.touchPointers = new Map();
    this.width = 0;
    this.height = 0;
    this.road = {
      left: 0, right: 0, width: 0, height: 0, laneWidth: 0,
      laneCenter(lane) { return this.left + this.laneWidth * (lane + .5); }
    };
    this.lastTime = 0;
    this.uiTimer = 0;
    this.audioTimer = 0;
    this.previewTime = 0;
    this.menuTraffic = [];
    this.frame = this.frame.bind(this);
    this.resize = this.resize.bind(this);
    this.keyDown = this.keyDown.bind(this);
    this.keyUp = this.keyUp.bind(this);
    this.pointerRelease = this.pointerRelease.bind(this);
    window.addEventListener("resize", this.resize);
    window.addEventListener("keydown", this.keyDown);
    window.addEventListener("keyup", this.keyUp);
    window.addEventListener("pointerup", this.pointerRelease);
    window.addEventListener("pointercancel", this.pointerRelease);
    window.addEventListener("blur", () => this.clearInput());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.state === "playing") this.pause();
    });
    this.bindTouchControls();
    this.resize();
    this.animationId = requestAnimationFrame(this.frame);
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, this.graphicsQuality === "low" ? 1.15 : 1.8);
    this.width = this.canvas.clientWidth || window.innerWidth;
    this.height = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const roadWidth = Math.min(this.width * (this.width < 600 ? .78 : .58), 620);
    this.road.width = roadWidth;
    this.road.left = (this.width - roadWidth) / 2;
    this.road.right = this.road.left + roadWidth;
    this.road.height = this.height;
    this.road.laneWidth = roadWidth / 4;
    if (this.state === "playing") this.player.x = Math.max(this.road.left + 28, Math.min(this.road.right - 28, this.player.x));
  }

  start() {
    this.state = "playing";
    this.scoring = new Scoring(this.data.settings.difficulty);
    this.player = new Player(this.data.selectedCar);
    this.player.x = this.road.laneCenter(1);
    this.player.y = this.height * .76;
    const selected = CAR_DEFINITIONS.find(car => car.id === this.data.selectedCar) || CAR_DEFINITIONS[0];
    this.player.maxSpeed = 190 + selected.speed * .72;
    this.traffic.reset();
    this.particles.clear();
    this.clearInput();
    this.options.onStart();
    this.options.audio.start();
    this.options.audio.setRunning(true, this.player.speed);
    this.audioTimer = .1;
    this.options.onHud(this.snapshot());
  }

  pause() {
    if (this.state !== "playing") return;
    this.state = "paused";
    this.clearInput();
    this.options.audio.setRunning(false);
    this.options.onPause();
  }

  resume() {
    if (this.state !== "paused") return;
    this.state = "playing";
    this.lastTime = performance.now();
    this.options.audio.setRunning(true, this.player.speed);
    this.audioTimer = .1;
    this.options.onResume();
  }

  returnToMenu() {
    this.state = "menu";
    this.clearInput();
    this.options.audio.setRunning(false);
    this.options.onMenu();
  }

  setSettings(settings) {
    this.data.settings = settings;
    this.scoring.difficulty = settings.difficulty;
    if (this.graphicsQuality !== settings.graphics) {
      this.graphicsQuality = settings.graphics;
      this.resize();
    }
    this.options.audio.refresh();
  }

  clearInput() {
    Object.keys(this.input).forEach(key => { this.input[key] = false; });
    this.touchPointers.clear();
  }

  keyDown(event) {
    const key = event.key.toLowerCase();
    const controlKeys = ["arrowleft", "arrowright", "arrowup", "arrowdown", " "];
    if (controlKeys.includes(key) && this.state === "playing") event.preventDefault();
    if ((key === " " || key === "escape") && !event.repeat) {
      if (this.state === "playing") this.pause();
      else if (this.state === "paused") this.resume();
      return;
    }
    if (this.state !== "playing") return;
    if (key === "arrowleft" || key === "a") this.input.left = true;
    if (key === "arrowright" || key === "d") this.input.right = true;
    if (key === "arrowup" || key === "w") this.input.accelerate = true;
    if (key === "arrowdown" || key === "s") this.input.brake = true;
  }

  keyUp(event) {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") this.input.left = false;
    if (key === "arrowright" || key === "d") this.input.right = false;
    if (key === "arrowup" || key === "w") this.input.accelerate = false;
    if (key === "arrowdown" || key === "s") this.input.brake = false;
  }

  bindTouchControls() {
    document.querySelectorAll("[data-control]").forEach(button => {
      const key = button.dataset.control;
      const press = event => {
        event.preventDefault();
        if (this.state === "playing") {
          this.input[key] = true;
          this.touchPointers.set(event.pointerId, key);
        }
      };
      const release = event => {
        if (event) event.preventDefault();
        this.releaseTouch(event);
      };
      button.addEventListener("pointerdown", press);
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
    });
  }

  releaseTouch(event) {
    if (!event || !this.touchPointers.has(event.pointerId)) return;
    const key = this.touchPointers.get(event.pointerId);
    this.touchPointers.delete(event.pointerId);
    this.input[key] = false;
  }

  pointerRelease(event) {
    this.releaseTouch(event);
  }

  frame(now) {
    const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, .05) : 0;
    this.lastTime = now;
    if (this.state === "playing") this.update(dt);
    else if (this.state === "menu") this.previewTime += dt;
    else if (this.state === "gameover") this.particles.update(dt);
    this.draw();
    this.animationId = requestAnimationFrame(this.frame);
  }

  update(dt) {
    this.player.update(dt, this.input, this.road, this.height);
    this.traffic.update(dt, this, this.road);
    this.scoring.update(dt, this.player.speed);
    this.particles.update(dt);
    this.options.audio.setRunning(true, this.player.speed);

    if (resolveCollisions(this.player, this.traffic, this.scoring, this.options.audio, this.particles)) {
      this.state = "gameover";
      this.clearInput();
      this.options.audio.setRunning(false);
      this.options.audio.play("crash");
      this.options.audio.play("gameover");
      this.particles.burst(this.player.x, this.player.y, "#ff493f", 32);
      this.options.onGameOver(this.snapshot());
      return;
    }

    this.uiTimer -= dt;
    if (this.uiTimer <= 0) {
      this.options.onHud(this.snapshot());
      this.uiTimer = .09;
    }
  }

  snapshot() {
    return {
      score: this.scoring.score,
      distance: this.scoring.distance,
      coins: this.scoring.coins,
      overtakes: this.scoring.overtakes,
      speed: Math.round(this.player.speed),
      best: this.data.bestScore,
      multiplier: this.scoring.multiplier,
      powerups: { ...this.player.powerups }
    };
  }

  get difficultyFactor() {
    return this.scoring.difficultyFactor;
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    const distance = this.state === "playing" ? this.scoring.distance : this.previewTime * .05;
    this.drawRoad(ctx, distance);
    if (this.state === "playing" || this.state === "paused" || this.state === "gameover") {
      this.traffic.draw(ctx, this);
      this.particles.draw(ctx);
      if (this.state !== "gameover") this.drawPlayer(ctx);
    } else {
      this.drawMenuTraffic(ctx);
      this.drawMenuCar(ctx);
    }
  }

  drawRoad(ctx, distance) {
    const { left, right, width, height } = this.road;
    const phase = Math.floor(distance / 1.2) % 3;
    const grass = ["#173326", "#343020", "#172b34"][phase];
    const asphalt = ["#30343a", "#373634", "#292f37"][phase];
    ctx.fillStyle = grass;
    ctx.fillRect(0, 0, this.width, height);
    const ambient = ctx.createLinearGradient(0, 0, this.width, height);
    ambient.addColorStop(0, "rgba(80,125,94,.08)");
    ambient.addColorStop(.5, "rgba(0,0,0,0)");
    ambient.addColorStop(1, "rgba(0,0,0,.22)");
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, this.width, height);
    ctx.fillStyle = "rgba(0,0,0,.26)";
    ctx.fillRect(left - 20, 0, width + 40, height);
    ctx.fillStyle = asphalt;
    ctx.fillRect(left, 0, width, height);
    const offset = (this.traffic.roadOffset || this.previewTime * 115) % 66;
    for (let y = -66 + offset; y < height + 66; y += 66) {
      ctx.fillStyle = "#e9e3ce";
      ctx.fillRect(left - 5, y, 5, 33);
      ctx.fillRect(right, y, 5, 33);
      ctx.fillStyle = "rgba(240,239,222,.76)";
      for (let lane = 1; lane < 4; lane++) {
        ctx.fillRect(left + width * lane / 4 - 1, y + 8, 2, 27);
      }
    }
    ctx.fillStyle = "rgba(255,255,255,.025)";
    for (let line = 0; line < 5; line++) {
      const x = left + width * (line + 1) / 6;
      ctx.fillRect(x, 0, 1, height);
    }
    this.drawRoadside(ctx, offset);
    const glow = ctx.createLinearGradient(left - 15, 0, right + 15, 0);
    glow.addColorStop(0, "rgba(255,255,255,.08)");
    glow.addColorStop(.05, "rgba(255,255,255,0)");
    glow.addColorStop(.95, "rgba(255,255,255,0)");
    glow.addColorStop(1, "rgba(255,255,255,.08)");
    ctx.fillStyle = glow;
    ctx.fillRect(left - 15, 0, width + 30, height);
  }

  drawRoadside(ctx, offset) {
    const step = 116;
    const seedOffset = this.traffic.roadOffset || this.previewTime * 115;
    for (let y = -step + (seedOffset % step); y < this.height + step; y += step) {
      const index = Math.floor((y + seedOffset) / step);
      [-1, 1].forEach(side => {
        const base = side < 0 ? this.road.left : this.road.right;
        const x = base + side * (27 + Math.abs(Math.sin(index * 17 + side)) * 55);
        const type = Math.abs(index + side * 3) % 4;
        if (type === 0 || type === 1) {
          ctx.fillStyle = "rgba(0,0,0,.18)";
          ctx.beginPath(); ctx.ellipse(x + 4, y + 18, 19, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = type === 0 ? "#42684b" : "#355c46";
          ctx.beginPath(); ctx.arc(x, y, 13 + Math.abs(index % 3) * 2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(189,210,149,.17)";
          ctx.beginPath(); ctx.arc(x - 4, y - 5, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#594d39";
          ctx.fillRect(x - 2, y + 9, 5, 14);
        } else {
          ctx.fillStyle = "#b9a17b";
          ctx.fillRect(x - 5, y - 10, 10, 21);
          ctx.fillStyle = "#f4d899";
          ctx.fillRect(x - 3, y - 7, 6, 8);
        }
      });
    }
  }

  drawPlayer(ctx) {
    const car = CAR_DEFINITIONS.find(item => item.id === this.player.carId) || CAR_DEFINITIONS[0];
    if (this.player.powerups.boost > 0) {
      const gradient = ctx.createLinearGradient(this.player.x, this.player.y + 25, this.player.x, this.player.y + 75);
      gradient.addColorStop(0, "rgba(255,153,49,.55)");
      gradient.addColorStop(1, "rgba(255,58,50,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath(); ctx.moveTo(this.player.x - 10, this.player.y + 27); ctx.lineTo(this.player.x + 10, this.player.y + 27); ctx.lineTo(this.player.x, this.player.y + 78); ctx.fill();
    }
    if (this.player.powerups.shield > 0 || this.player.invulnerable > 0) {
      ctx.strokeStyle = `rgba(94,221,255,${.55 + Math.sin(performance.now() / 100) * .2})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = "#59ddff";
      ctx.shadowBlur = 17;
      ctx.beginPath(); ctx.ellipse(this.player.x, this.player.y, 31, 48, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    drawCar(ctx, this.player.x, this.player.y, this.player.width, this.player.height, { color: car.color, accent: car.accent, type: car.type });
  }

  drawMenuTraffic(ctx) {
    const speed = this.previewTime * 115;
    const previews = [
      { lane: 0, shift: 0, color: "#3d819b", type: "sports" },
      { lane: 3, shift: 100, color: "#d0a04c", type: "muscle" },
      { lane: 1, shift: 245, color: "#a7adb7", type: "car" }
    ];
    previews.forEach(item => {
      const y = ((speed + item.shift) % (this.height + 180)) - 90;
      drawCar(ctx, this.road.left + this.road.laneWidth * (item.lane + .5), y, 35, 62, { color: item.color, accent: "#fff", type: item.type });
    });
  }

  drawMenuCar(ctx) {
    const x = this.road.left + this.road.width * .63;
    const y = this.height * .78;
    const car = CAR_DEFINITIONS[0];
    ctx.save();
    ctx.globalAlpha = .72;
    drawCar(ctx, x, y, 43, 76, { color: car.color, accent: car.accent, type: car.type });
    ctx.restore();
  }

  destroy() {
    cancelAnimationFrame(this.animationId);
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("keydown", this.keyDown);
    window.removeEventListener("keyup", this.keyUp);
    window.removeEventListener("pointerup", this.pointerRelease);
    window.removeEventListener("pointercancel", this.pointerRelease);
  }
}
