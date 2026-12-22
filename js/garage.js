import { CAR_DEFINITIONS, drawCar } from "./player.js";

export class Garage {
  constructor(data) {
    this.data = data;
    this.selectedId = data.selectedCar;
    this.elements = {
      preview: document.getElementById("car-preview"),
      list: document.getElementById("car-list"),
      name: document.getElementById("car-name"),
      className: document.getElementById("car-class"),
      description: document.getElementById("car-description"),
      price: document.getElementById("car-price"),
      speed: document.getElementById("speed-stat"),
      handling: document.getElementById("handling-stat"),
      select: document.getElementById("select-car"),
      coins: document.getElementById("garage-coins")
    };
    this.render();
  }

  render() {
    this.elements.coins.textContent = this.data.credits.toLocaleString();
    this.elements.list.replaceChildren();
    CAR_DEFINITIONS.forEach(car => {
      const unlocked = this.data.unlockedCars.includes(car.id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `car-choice${car.id === this.selectedId ? " active" : ""}${unlocked ? "" : " locked"}`;
      button.innerHTML = `<span class="car-swatch" style="background:${car.color}"></span><b>${car.name}</b><small>${unlocked ? car.id === this.data.selectedCar ? "SELECTED" : "OWNED" : `◈ ${car.price}`}</small>`;
      button.addEventListener("click", () => {
        this.selectedId = car.id;
        this.render();
      });
      this.elements.list.append(button);
    });

    const car = this.car;
    const unlocked = this.data.unlockedCars.includes(car.id);
    this.elements.name.textContent = car.name;
    this.elements.className.textContent = car.className;
    this.elements.description.textContent = car.description;
    this.elements.price.textContent = car.price === 0 ? "FREE" : unlocked ? "OWNED" : `◈ ${car.price}`;
    this.elements.speed.style.width = `${car.speed}%`;
    this.elements.handling.style.width = `${car.handling}%`;
    this.elements.select.textContent = unlocked
      ? car.id === this.data.selectedCar ? "CURRENTLY SELECTED" : "SELECT THIS CAR"
      : `UNLOCK FOR ◈ ${car.price}`;
    this.elements.select.disabled = !unlocked && this.data.credits < car.price;
    this.elements.select.classList.toggle("disabled", this.elements.select.disabled);
    this.drawPreview(car);
  }

  get car() {
    return CAR_DEFINITIONS.find(car => car.id === this.selectedId) || CAR_DEFINITIONS[0];
  }

  choose() {
    const car = this.car;
    if (!this.data.unlockedCars.includes(car.id)) {
      if (this.data.credits < car.price) return false;
      this.data.credits -= car.price;
      this.data.unlockedCars.push(car.id);
    }
    this.data.selectedCar = car.id;
    this.render();
    return true;
  }

  drawPreview(car) {
    const canvas = this.elements.preview;
    const ctx = canvas.getContext("2d");
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 420;
    const height = canvas.clientHeight || 170;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2 + 5);
    ctx.rotate(-.08);
    drawCar(ctx, 0, 0, Math.min(87, width * .22), Math.min(145, height * .88), { color: car.color, accent: car.accent, type: car.type });
    ctx.restore();
    const gradient = ctx.createRadialGradient(width / 2, height / 2, 5, width / 2, height / 2, width * .4);
    gradient.addColorStop(0, "rgba(255,255,255,.09)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
}
