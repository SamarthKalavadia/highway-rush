const DIFFICULTY = {
  easy: { factor: .65, multiplier: .85 },
  medium: { factor: 1, multiplier: 1 },
  hard: { factor: 1.35, multiplier: 1.2 }
};

export class Scoring {
  constructor(difficulty = "medium") {
    this.difficulty = difficulty;
    this.reset();
  }

  reset() {
    this.time = 0;
    this.distance = 0;
    this.coins = 0;
    this.overtakes = 0;
    this.score = 0;
  }

  update(dt, speed) {
    this.time += dt;
    this.distance += speed * dt / 3600;
    const config = DIFFICULTY[this.difficulty] || DIFFICULTY.medium;
    const levelBonus = 1 + Math.min(1.6, this.time / 95);
    this.score = Math.floor((this.distance * 110 + this.time * 2 + this.overtakes * 35 + this.coins * 5) * config.multiplier * levelBonus);
  }

  collect(amount) {
    this.coins += amount;
  }

  overtake() {
    this.overtakes++;
  }

  get difficultyFactor() {
    const config = DIFFICULTY[this.difficulty] || DIFFICULTY.medium;
    return config.factor + Math.min(1.1, this.time / 120);
  }

  get multiplier() {
    const config = DIFFICULTY[this.difficulty] || DIFFICULTY.medium;
    return (config.multiplier * (1 + Math.min(1.6, this.time / 95))).toFixed(1);
  }
}
