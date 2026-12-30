import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canJump,
  getMoveDirection,
  isOutsidePlatform,
  nextHighScore,
  shouldCollect
} from '../src/logic.js';

test('el movimiento diagonal se normaliza', () => {
  const direction = getMoveDirection({ forward: true, right: true });
  assert.ok(Math.abs(Math.hypot(direction.x, direction.z) - 1) < 0.0001);
});

test('la recogida detecta cercanía en 3D', () => {
  const mouse = { x: 0, y: 1, z: 0 };
  assert.equal(shouldCollect(mouse, { x: 0.5, y: 1, z: 0 }), true);
  assert.equal(shouldCollect(mouse, { x: 5, y: 1, z: 0 }), false);
});

test('el ratón cae si sale del queso o entra en un agujero', () => {
  assert.equal(isOutsidePlatform({ x: 0, y: -7, z: 0 }), true);
  assert.equal(isOutsidePlatform({ x: 30, y: 1, z: 0 }), true);
  assert.equal(isOutsidePlatform({ x: 0, y: 1, z: 0 }), false);
});

test('el salto solo funciona cerca de la superficie', () => {
  assert.equal(canJump({ y: 0.72 }, 0, 0.72), true);
  assert.equal(canJump({ y: 3 }, 0, 0.72), false);
  assert.equal(canJump({ y: 0.72 }, 5, 0.72), false);
});

test('el récord no baja nunca', () => {
  assert.equal(nextHighScore(30, 50), 50);
  assert.equal(nextHighScore(80, 50), 80);
});
