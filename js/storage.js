const STORAGE_KEY = "highway-rush-data-v1";

const defaults = {
  bestScore: 0,
  credits: 0,
  selectedCar: "streetline",
  unlockedCars: ["streetline"],
  records: [],
  settings: { volume: 0.55, sfx: true, music: true, difficulty: "medium", graphics: "high", sound: true }
};
const CAR_IDS = new Set(["streetline", "vortex", "thunder", "apex", "nebula"]);
const DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const GRAPHICS = new Set(["high", "low"]);

function copyDefaults() {
  return JSON.parse(JSON.stringify(defaults));
}

export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return copyDefaults();
    const unlockedCars = Array.isArray(saved.unlockedCars)
      ? [...new Set(["streetline", ...saved.unlockedCars.filter(id => CAR_IDS.has(id))])]
      : ["streetline"];
    const selectedCar = CAR_IDS.has(saved.selectedCar) && unlockedCars.includes(saved.selectedCar) ? saved.selectedCar : "streetline";
    const records = Array.isArray(saved.records)
      ? saved.records.filter(record => record && Number.isFinite(Number(record.score)) &&
        Number.isFinite(Number(record.distance)) && typeof record.date === "string")
        .map(record => ({ score: Number(record.score), distance: Number(record.distance), date: record.date.slice(0, 40) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
      : [];
    const savedSettings = saved.settings && typeof saved.settings === "object" ? saved.settings : {};
    const volume = Number(savedSettings.volume);
    return {
      ...copyDefaults(),
      ...saved,
      bestScore: Number.isFinite(Number(saved.bestScore)) ? Math.max(0, Math.floor(Number(saved.bestScore))) : 0,
      credits: Number.isFinite(Number(saved.credits)) ? Math.max(0, Math.floor(Number(saved.credits))) : 0,
      selectedCar,
      unlockedCars,
      records,
      settings: {
        ...defaults.settings,
        ...savedSettings,
        volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : defaults.settings.volume,
        sfx: typeof savedSettings.sfx === "boolean" ? savedSettings.sfx : defaults.settings.sfx,
        music: typeof savedSettings.music === "boolean" ? savedSettings.music : defaults.settings.music,
        sound: typeof savedSettings.sound === "boolean" ? savedSettings.sound : defaults.settings.sound,
        difficulty: DIFFICULTIES.has(savedSettings.difficulty) ? savedSettings.difficulty : defaults.settings.difficulty,
        graphics: GRAPHICS.has(savedSettings.graphics) ? savedSettings.graphics : defaults.settings.graphics
      }
    };
  } catch (error) {
    console.warn("Highway Rush could not read saved game data.", error);
    return copyDefaults();
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn("Highway Rush could not save game data.", error);
    return false;
  }
}

export function resetData() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("Highway Rush could not reset saved game data.", error);
  }
  return copyDefaults();
}

export function addRecord(data, result) {
  const record = {
    score: Math.max(0, Math.floor(result.score)),
    distance: Number(result.distance.toFixed(1)),
    date: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })
  };
  data.records = [record, ...data.records].sort((a, b) => b.score - a.score).slice(0, 5);
  const isNewBest = record.score > data.bestScore;
  data.bestScore = Math.max(data.bestScore, record.score);
  data.credits += Math.max(0, Math.floor(result.coins));
  saveData(data);
  return isNewBest;
}
