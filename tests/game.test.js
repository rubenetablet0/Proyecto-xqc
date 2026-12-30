const test = require('node:test');
const assert = require('node:assert/strict');
const {
  clamp,
  createPlayer,
  hitsCrumb,
  isOverHole,
  speedForDistance
} = require('../game.js');

test('el ratón empieza con tres vidas sobre la superficie', () => {
  const player = createPlayer();
  assert.equal(player.lives, 3);
  assert.equal(player.onGround, true);
  assert.equal(player.falling, false);
});

test('detecta cuando el ratón está sobre un agujero', () => {
  const player = createPlayer();
  player.x = 250;
  const holes = [{ x: 220, width: 80 }];
  assert.equal(isOverHole(player, holes), true);
  player.x = 400;
  assert.equal(isOverHole(player, holes), false);
});

test('detecta la recogida de virutas por cercanía', () => {
  const player = createPlayer();
  const crumb = { x: player.x + 20, y: player.y };
  assert.equal(hitsCrumb(player, crumb), true);
  crumb.x = player.x + 150;
  assert.equal(hitsCrumb(player, crumb), false);
});

test('la velocidad aumenta con la distancia y tiene un límite', () => {
  assert.equal(speedForDistance(0), 260);
  assert.equal(speedForDistance(1200), 295);
  assert.equal(speedForDistance(100000), 560);
});

test('el movimiento se mantiene dentro de los límites', () => {
  assert.equal(clamp(-10, 0, 100), 0);
  assert.equal(clamp(50, 0, 100), 50);
  assert.equal(clamp(110, 0, 100), 100);
});
