import { loadData, saveData, resetData, addRecord } from "./storage.js";
import { AudioEngine } from "./audio.js";
import { Garage } from "./garage.js";
import { Game } from "./game.js";
import { showScreen, updateHud, updateMenuRecord, renderScores, loadSettings } from "./ui.js";

const data = loadData();
const audio = new AudioEngine(() => data.settings);
const garage = new Garage(data);
const canvas = document.getElementById("game-canvas");

let game;

function updateSoundLabels() {
  const soundOn = data.settings.sound;
  document.querySelector("#sound-toggle span").textContent = soundOn ? "SOUND ON" : "SOUND OFF";
  document.getElementById("pause-sound").textContent = `SOUND: ${soundOn ? "ON" : "OFF"}`;
}

function applySettings(settings) {
  data.settings = settings;
  saveData(data);
  if (game) game.setSettings(settings);
  audio.refresh();
  updateSoundLabels();
}

function toggleSound() {
  data.settings.sound = !data.settings.sound;
  applySettings(data.settings);
}

game = new Game(canvas, {
  data,
  audio,
  onStart: () => showScreen("race-screen"),
  onPause: () => showScreen("pause-screen"),
  onResume: () => showScreen("race-screen"),
  onMenu: () => {
    showScreen("menu-screen");
    updateMenuRecord(data);
  },
  onHud: updateHud,
  onGameOver: result => {
    const isNewBest = addRecord(data, result);
    document.getElementById("final-score").textContent = result.score.toLocaleString();
    document.getElementById("final-distance").textContent = `${result.distance.toFixed(1)} KM`;
    document.getElementById("final-coins").textContent = result.coins.toLocaleString();
    document.getElementById("final-overtakes").textContent = result.overtakes.toLocaleString();
    document.getElementById("final-best").textContent = data.bestScore.toLocaleString();
    document.getElementById("new-record").hidden = !isNewBest;
    updateMenuRecord(data);
    renderScores(data.records);
    garage.data = data;
    garage.render();
    showScreen("gameover-screen");
  }
});

document.getElementById("play-button").addEventListener("click", () => game.start());
document.getElementById("pause-button").addEventListener("click", () => game.pause());
document.getElementById("resume-button").addEventListener("click", () => game.resume());
document.getElementById("restart-button").addEventListener("click", () => game.start());
document.getElementById("again-button").addEventListener("click", () => game.start());
document.getElementById("pause-menu-button").addEventListener("click", () => game.returnToMenu());
document.getElementById("gameover-menu-button").addEventListener("click", () => game.returnToMenu());

document.getElementById("garage-button").addEventListener("click", () => {
  garage.data = data;
  garage.selectedId = data.selectedCar;
  garage.render();
  showScreen("garage-screen");
});
document.getElementById("select-car").addEventListener("click", () => {
  if (!garage.choose()) return;
  saveData(data);
  updateMenuRecord(data);
  audio.play("power");
});
document.getElementById("how-button").addEventListener("click", () => showScreen("how-screen"));
document.getElementById("settings-button").addEventListener("click", () => showScreen("settings-screen"));
document.getElementById("scores-button").addEventListener("click", () => {
  renderScores(data.records);
  showScreen("scores-screen");
});

document.getElementById("sound-toggle").addEventListener("click", toggleSound);
document.getElementById("pause-sound").addEventListener("click", toggleSound);
document.getElementById("reset-data").addEventListener("click", () => {
  if (!window.confirm("Reset all scores, credits, unlocked cars, and settings? This cannot be undone.")) return;
  const freshData = resetData();
  Object.assign(data, freshData);
  applySettings(data.settings);
  garage.data = data;
  garage.selectedId = data.selectedCar;
  garage.render();
  updateMenuRecord(data);
  renderScores(data.records);
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showScreen(button.dataset.go));
});

loadSettings(data, applySettings);
updateMenuRecord(data);
updateSoundLabels();
renderScores(data.records);

document.addEventListener("click", event => {
  if (event.target.closest("button")) {
    audio.start();
    audio.play("click");
  }
});

window.addEventListener("beforeunload", () => {
  game.destroy();
  audio.dispose();
}, { once: true });
