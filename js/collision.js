export function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.width + b.width) * 0.42 &&
    Math.abs(a.y - b.y) < (a.height + b.height) * 0.42;
}

export function resolveCollisions(player, traffic, scoring, audio, particles) {
  const car = { x: player.x, y: player.y, width: player.width * .76, height: player.height * .82 };
  for (let index = traffic.entities.length - 1; index >= 0; index--) {
    const item = traffic.entities[index];
    if (item.kind === "vehicle") {
      if (!overlaps(car, item)) continue;
      if (player.powerups.shield > 0 || player.invulnerable > 0) {
        player.powerups.shield = 0;
        player.invulnerable = 1.25;
        traffic.entities.splice(index, 1);
        particles.burst(item.x, item.y, "#61e6ff", 18);
        audio.play("shield");
      } else {
        return true;
      }
      continue;
    }
    const dx = item.x - player.x;
    const dy = item.y - player.y;
    if (Math.abs(dx) < player.width * .68 && Math.abs(dy) < player.height * .62) {
      if (item.kind === "coin") {
        scoring.collect(1);
        particles.burst(item.x, item.y, "#ffc847", 8);
        audio.play("coin");
      } else if (item.kind === "bonus") {
        scoring.collect(10);
        particles.burst(item.x, item.y, "#8dff8d", 14);
        audio.play("coin");
      } else {
        player.powerups[item.kind] = item.kind === "boost" ? 5 : 8;
        particles.burst(item.x, item.y, "#69dcff", 12);
        audio.play("power");
      }
      traffic.entities.splice(index, 1);
    }
  }
  return false;
}
