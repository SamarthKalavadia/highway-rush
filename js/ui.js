export function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => screen.classList.toggle("active", screen.id === id));
}

export function updateHud(snapshot) {
  document.getElementById("hud-score").textContent = String(snapshot.score).padStart(6, "0");
  document.getElementById("hud-distance").textContent = snapshot.distance.toFixed(1);
  document.getElementById("hud-coins").textContent = snapshot.coins;
  document.getElementById("hud-speed").textContent = String(snapshot.speed).padStart(3, "0");
  document.getElementById("hud-best").textContent = String(snapshot.best).padStart(6, "0");
  document.getElementById("speed-meter-fill").style.width = `${Math.min(100, snapshot.speed / 290 * 100)}%`;
  const labels = { shield: "SHIELD", magnet: "COIN MAGNET", boost: "SPEED BOOST" };
  const indicators = document.getElementById("powerup-indicators");
  indicators.replaceChildren();
  Object.entries(snapshot.powerups).forEach(([name, time]) => {
    if (time <= 0) return;
    const node = document.createElement("div");
    node.className = "power-indicator";
    node.innerHTML = `${labels[name]} <span>${Math.ceil(time)}s</span>`;
    indicators.append(node);
  });
}

export function updateMenuRecord(data) {
  document.getElementById("menu-best").textContent = String(data.bestScore).padStart(6, "0");
  document.getElementById("garage-coins").textContent = data.credits.toLocaleString();
}

export function renderScores(records) {
  const list = document.getElementById("score-list");
  list.replaceChildren();
  if (!records.length) {
    const empty = document.createElement("p");
    empty.className = "modal-intro";
    empty.textContent = "No runs logged yet. Your first record is waiting out there.";
    list.append(empty);
    return;
  }
  records.forEach((record, index) => {
    const row = document.createElement("div");
    row.className = "score-entry";
    const rank = document.createElement("span");
    rank.textContent = String(index + 1).padStart(2, "0");
    const score = document.createElement("b");
    score.textContent = `${record.score.toLocaleString()} PTS`;
    const details = document.createElement("small");
    details.textContent = `${record.distance.toFixed(1)} KM · ${record.date}`;
    row.append(rank, score, details);
    list.append(row);
  });
}

export function loadSettings(data, onChange) {
  const fields = {
    volume: document.getElementById("volume-setting"),
    sfx: document.getElementById("sfx-setting"),
    music: document.getElementById("music-setting"),
    difficulty: document.getElementById("difficulty-setting"),
    graphics: document.getElementById("graphics-setting")
  };
  fields.volume.value = data.settings.volume;
  fields.sfx.checked = data.settings.sfx;
  fields.music.checked = data.settings.music;
  fields.difficulty.value = data.settings.difficulty;
  fields.graphics.value = data.settings.graphics;
  Object.entries(fields).forEach(([key, field]) => {
    const eventName = field.type === "range" ? "input" : "change";
    field.addEventListener(eventName, () => {
      data.settings[key] = field.type === "checkbox" ? field.checked : field.type === "range" ? Number(field.value) : field.value;
      onChange(data.settings);
    });
  });
}
