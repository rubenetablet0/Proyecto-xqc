export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function getMoveDirection(keys) {
  const x = Number(Boolean(keys.right)) - Number(Boolean(keys.left));
  const z = Number(Boolean(keys.back)) - Number(Boolean(keys.forward));
  const length = Math.hypot(x, z);
  if (length <= 1) {
    return { x, z };
  }
  return { x: x / length, z: z / length };
}

export function shouldCollect(mousePosition, itemPosition, radius = 1.25) {
  const dx = mousePosition.x - itemPosition.x;
  const dy = mousePosition.y - itemPosition.y;
  const dz = mousePosition.z - itemPosition.z;
  return dx * dx + dy * dy + dz * dz <= radius * radius;
}

export function isOutsidePlatform(position, halfSize = 21) {
  return Math.abs(position.x) > halfSize + 3
    || Math.abs(position.z) > halfSize + 3
    || position.y < -6;
}

export function nextHighScore(score, highScore) {
  return Math.max(score, highScore);
}

export function canJump(position, verticalVelocity, radius) {
  const nearSurface = position.y >= radius - 0.25 && position.y <= radius + 0.35;
  return nearSurface && Math.abs(verticalVelocity) < 2;
}
