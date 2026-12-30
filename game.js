import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import {
  canJump,
  getMoveDirection,
  isOutsidePlatform,
  nextHighScore,
  shouldCollect
} from './logic.js';

const PLATFORM_HALF = 21;
const MOUSE_RADIUS = 0.72;
const FIXED_STEP = 1 / 60;
const MOVE_FORCE = 34;
const MAX_HORIZONTAL_SPEED = 11;
const JUMP_SPEED = 8.5;

const holes = [
  { x: -8, z: -7, radius: 2.1 },
  { x: 7, z: -9, radius: 1.7 },
  { x: 10, z: 6, radius: 2.3 },
  { x: -9, z: 8, radius: 1.8 },
  { x: 0, z: 12, radius: 1.5 }
];

function createCheeseGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-PLATFORM_HALF, -PLATFORM_HALF);
  shape.lineTo(PLATFORM_HALF, -PLATFORM_HALF);
  shape.lineTo(PLATFORM_HALF, PLATFORM_HALF);
  shape.lineTo(-PLATFORM_HALF, PLATFORM_HALF);
  shape.closePath();

  for (const hole of holes) {
    const path = new THREE.Path();
    path.absarc(hole.x, hole.z, hole.radius, 0, Math.PI * 2, true);
    shape.holes.push(path);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 2,
    bevelEnabled: false,
    curveSegments: 24
  });
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function createMouseMesh() {
  const group = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xb8b0c4, roughness: 0.72 });
  const darkFur = new THREE.MeshStandardMaterial({ color: 0x7d7488, roughness: 0.8 });
  const pink = new THREE.MeshStandardMaterial({ color: 0xe8788f, roughness: 0.65 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const black = new THREE.MeshStandardMaterial({ color: 0x292238, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(MOUSE_RADIUS, 32, 24), fur);
  body.castShadow = true;
  group.add(body);

  for (const x of [-0.36, 0.36]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), fur);
    ear.position.set(x, 0.52, 0.08);
    ear.castShadow = true;
    group.add(ear);
    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), pink);
    innerEar.position.set(x, 0.54, -0.14);
    group.add(innerEar);
  }

  for (const x of [-0.23, 0.23]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), white);
    eye.position.set(x, 0.18, -0.61);
    group.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), black);
    pupil.position.set(x + 0.02, 0.18, -0.72);
    group.add(pupil);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), pink);
  nose.position.set(0, -0.08, -0.72);
  group.add(nose);

  for (const x of [-0.32, 0.32]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), darkFur);
    foot.position.set(x, -0.5, -0.24);
    group.add(foot);
  }

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.1, 0.58),
    new THREE.Vector3(0.25, -0.2, 0.98),
    new THREE.Vector3(0.68, 0.05, 1.28),
    new THREE.Vector3(0.92, 0.34, 1.02)
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.065, 8, false), pink);
  tail.castShadow = true;
  group.add(tail);

  const whiskerMaterial = new THREE.LineBasicMaterial({ color: 0x7d7488 });
  for (const side of [-1, 1]) {
    for (const y of [-0.04, 0.08]) {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(side * 0.08, y, -0.68),
        new THREE.Vector3(side * 0.48, y + 0.04, -0.82)
      ]);
      group.add(new THREE.Line(geometry, whiskerMaterial));
    }
  }

  return group;
}

function init() {
  const container = document.getElementById('game');
  const ui = {
    score: document.getElementById('score'),
    lives: document.getElementById('lives'),
    highScore: document.getElementById('highScore'),
    pauseButton: document.getElementById('pauseButton'),
    startOverlay: document.getElementById('startOverlay'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    gameOverOverlay: document.getElementById('gameOverOverlay'),
    startButton: document.getElementById('startButton'),
    resumeButton: document.getElementById('resumeButton'),
    restartButton: document.getElementById('restartButton'),
    finalScore: document.getElementById('finalScore'),
    newRecord: document.getElementById('newRecord')
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x292238);
  scene.fog = new THREE.Fog(0x292238, 32, 72);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 180);
  camera.position.set(0, 8, 12);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xfff3d0, 0x392b4a, 2.2));
  const sunlight = new THREE.DirectionalLight(0xffe0a3, 3);
  sunlight.position.set(10, 18, 8);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);
  sunlight.shadow.camera.left = -30;
  sunlight.shadow.camera.right = 30;
  sunlight.shadow.camera.top = 30;
  sunlight.shadow.camera.bottom = -30;
  scene.add(sunlight);

  const cheeseGeometry = createCheeseGeometry();
  const cheeseMaterial = new THREE.MeshStandardMaterial({
    color: 0xffc94d,
    roughness: 0.72,
    metalness: 0.04
  });
  const cheeseMesh = new THREE.Mesh(cheeseGeometry, cheeseMaterial);
  cheeseMesh.castShadow = true;
  cheeseMesh.receiveShadow = true;
  scene.add(cheeseMesh);

  const holeMaterial = new THREE.MeshStandardMaterial({ color: 0x2a1b17, roughness: 1 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: 0xd9942f, roughness: 0.8 });
  for (const hole of holes) {
    const bottom = new THREE.Mesh(
      new THREE.CylinderGeometry(hole.radius * 0.9, hole.radius * 0.9, 0.12, 32),
      holeMaterial
    );
    bottom.position.set(hole.x, -1.85, hole.z);
    scene.add(bottom);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(hole.radius, 0.07, 8, 32), rimMaterial);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hole.x, 0.04, hole.z);
    scene.add(rim);
  }

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x241d31, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -6;
  floor.receiveShadow = true;
  scene.add(floor);

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;

  const cheesePhysicsMaterial = new CANNON.Material('cheese');
  const mousePhysicsMaterial = new CANNON.Material('mouse');
  world.addContactMaterial(new CANNON.ContactMaterial(cheesePhysicsMaterial, mousePhysicsMaterial, {
    friction: 0.48,
    restitution: 0.04
  }));
  world.defaultContactMaterial.friction = 0.38;
  world.defaultContactMaterial.restitution = 0.08;

  const positionArray = cheeseGeometry.attributes.position.array;
  const indexArray = cheeseGeometry.index
    ? Array.from(cheeseGeometry.index.array)
    : Array.from({ length: cheeseGeometry.attributes.position.count }, (_, index) => index);
  const cheeseBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Trimesh(positionArray, indexArray),
    material: cheesePhysicsMaterial
  });
  world.addBody(cheeseBody);

  const mouseBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Sphere(MOUSE_RADIUS),
    material: mousePhysicsMaterial,
    linearDamping: 0.16,
    angularDamping: 0.12
  });
  const mouseMesh = createMouseMesh();
  scene.add(mouseMesh);
  world.addBody(mouseBody);

  const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
  const cubeMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe08a,
    roughness: 0.55,
    metalness: 0.08,
    flatShading: true
  });
  const items = [];
  const keys = { forward: false, back: false, left: false, right: false };

  let state = 'ready';
  let score = 0;
  let lives = 3;
  let highScore = loadHighScore();
  let previousTime = 0;
  let accumulator = 0;

  function loadHighScore() {
    try {
      return Number.parseInt(localStorage.getItem('proyecto-xqc-3d-high-score') || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore() {
    try {
      localStorage.setItem('proyecto-xqc-3d-high-score', String(highScore));
    } catch {
      return;
    }
  }

  function updateHud() {
    ui.score.textContent = String(score);
    ui.lives.textContent = String(lives);
    ui.highScore.textContent = String(nextHighScore(score, highScore));
  }

  function resetMouse() {
    mouseBody.position.set(0, MOUSE_RADIUS + 0.25, 0);
    mouseBody.velocity.set(0, 0, 0);
    mouseBody.angularVelocity.set(0, 0, 0);
    mouseBody.force.set(0, 0, 0);
    mouseBody.torque.set(0, 0, 0);
    mouseBody.quaternion.set(0, 0, 0, 1);
    mouseBody.wakeUp();
  }

  function removeItem(item) {
    world.removeBody(item.body);
    scene.remove(item.mesh);
  }

  function spawnItem() {
    let x = 0;
    let z = 0;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      x = (Math.random() - 0.5) * (PLATFORM_HALF * 2 - 6);
      z = (Math.random() - 0.5) * (PLATFORM_HALF * 2 - 6);
      const insideHole = holes.some((hole) => Math.hypot(x - hole.x, z - hole.z) < hole.radius + 1.2);
      if (!insideHole) {
        break;
      }
    }

    const size = 0.55 + Math.random() * 0.35;
    const mesh = new THREE.Mesh(cubeGeometry, cubeMaterial);
    mesh.scale.setScalar(size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const body = new CANNON.Body({
      mass: 1,
      shape: new CANNON.Box(new CANNON.Vec3(size / 2, size / 2, size / 2)),
      material: cheesePhysicsMaterial,
      linearDamping: 0.2,
      angularDamping: 0.2
    });
    body.position.set(x, 2 + Math.random() * 4, z);
    body.quaternion.setFromEuler(Math.random(), Math.random(), Math.random());

    scene.add(mesh);
    world.addBody(body);
    items.push({ mesh, body, size });
  }

  function clearItems() {
    for (const item of items) {
      removeItem(item);
    }
    items.length = 0;
  }

  function resetGame() {
    score = 0;
    lives = 3;
    accumulator = 0;
    keys.forward = false;
    keys.back = false;
    keys.left = false;
    keys.right = false;
    resetMouse();
    clearItems();
    for (let index = 0; index < 14; index += 1) {
      spawnItem();
    }
    updateHud();
  }

  function startGame() {
    resetGame();
    state = 'playing';
    ui.startOverlay.classList.add('hidden');
    ui.pauseOverlay.classList.add('hidden');
    ui.gameOverOverlay.classList.add('hidden');
    ui.pauseButton.disabled = false;
  }

  function endGame() {
    state = 'gameover';
    const isRecord = score > highScore;
    if (isRecord) {
      highScore = score;
      saveHighScore();
    }
    ui.finalScore.textContent = String(score);
    ui.newRecord.classList.toggle('hidden', !isRecord);
    ui.gameOverOverlay.classList.remove('hidden');
    ui.pauseButton.disabled = true;
    updateHud();
  }

  function loseLife() {
    lives -= 1;
    updateHud();
    if (lives <= 0) {
      lives = 0;
      updateHud();
      endGame();
      return;
    }
    resetMouse();
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      keys.forward = false;
      keys.back = false;
      keys.left = false;
      keys.right = false;
      ui.pauseOverlay.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      ui.pauseOverlay.classList.add('hidden');
    }
  }

  function jump() {
    if (state !== 'playing') {
      return;
    }
    if (canJump(mouseBody.position, mouseBody.velocity.y, MOUSE_RADIUS)) {
      mouseBody.velocity.y = JUMP_SPEED;
      mouseBody.wakeUp();
    }
  }

  function limitMouseSpeed() {
    const horizontalSpeed = Math.hypot(mouseBody.velocity.x, mouseBody.velocity.z);
    if (horizontalSpeed > MAX_HORIZONTAL_SPEED) {
      const scale = MAX_HORIZONTAL_SPEED / horizontalSpeed;
      mouseBody.velocity.x *= scale;
      mouseBody.velocity.z *= scale;
    }
  }

  function collectItems() {
    for (let index = items.length - 1; index >= 0; index -= 1) {
      const item = items[index];
      const collected = shouldCollect(
        mouseBody.position,
        item.body.position,
        MOUSE_RADIUS + item.size
      );
      if (collected || item.body.position.y < -6) {
        if (collected) {
          score += 10;
          updateHud();
        }
        removeItem(item);
        items.splice(index, 1);
        spawnItem();
      }
    }
  }

  function updatePhysics() {
    const direction = getMoveDirection(keys);
    if (direction.x !== 0 || direction.z !== 0) {
      mouseBody.wakeUp();
      mouseBody.applyForce(new CANNON.Vec3(
        direction.x * MOVE_FORCE,
        0,
        direction.z * MOVE_FORCE
      ));
    }

    world.step(FIXED_STEP);
    limitMouseSpeed();

    if (isOutsidePlatform(mouseBody.position, PLATFORM_HALF)) {
      loseLife();
      return;
    }
    collectItems();
  }

  function updateVisuals(dt) {
    mouseMesh.position.copy(mouseBody.position);
    mouseMesh.quaternion.copy(mouseBody.quaternion);

    for (const item of items) {
      item.mesh.position.copy(item.body.position);
      item.mesh.quaternion.copy(item.body.quaternion);
    }

    const target = new THREE.Vector3(
      mouseBody.position.x,
      mouseBody.position.y + 0.5,
      mouseBody.position.z
    );
    const desiredCamera = new THREE.Vector3(target.x, target.y + 6.5, target.z + 10);
    camera.position.lerp(desiredCamera, 1 - Math.pow(0.002, dt));
    camera.lookAt(target);
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function frame(time) {
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;

    if (state === 'playing') {
      accumulator += dt;
      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < 4 && state === 'playing') {
        updatePhysics();
        accumulator -= FIXED_STEP;
        steps += 1;
      }
      if (steps === 4) {
        accumulator = 0;
      }
    }

    updateVisuals(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  ui.startButton.addEventListener('click', startGame);
  ui.restartButton.addEventListener('click', startGame);
  ui.resumeButton.addEventListener('click', togglePause);
  ui.pauseButton.addEventListener('click', togglePause);

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'arrowup' || key === 'w') {
      keys.forward = true;
      event.preventDefault();
    }
    if (key === 'arrowdown' || key === 's') {
      keys.back = true;
      event.preventDefault();
    }
    if (key === 'arrowleft' || key === 'a') {
      keys.left = true;
      event.preventDefault();
    }
    if (key === 'arrowright' || key === 'd') {
      keys.right = true;
      event.preventDefault();
    }
    if (key === ' ' && !event.repeat) {
      event.preventDefault();
      if (state === 'ready' || state === 'gameover') {
        startGame();
      } else {
        jump();
      }
    }
    if (key === 'enter' && !event.repeat && (state === 'ready' || state === 'gameover')) {
      event.preventDefault();
      startGame();
    }
    if ((key === 'p' || key === 'escape') && !event.repeat) {
      event.preventDefault();
      togglePause();
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'arrowup' || key === 'w') {
      keys.forward = false;
    }
    if (key === 'arrowdown' || key === 's') {
      keys.back = false;
    }
    if (key === 'arrowleft' || key === 'a') {
      keys.left = false;
    }
    if (key === 'arrowright' || key === 'd') {
      keys.right = false;
    }
  });

  window.addEventListener('blur', () => {
    keys.forward = false;
    keys.back = false;
    keys.left = false;
    keys.right = false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') {
      togglePause();
    }
  });

  for (const button of document.querySelectorAll('[data-control]')) {
    const control = button.dataset.control;
    const release = () => {
      if (control !== 'jump') {
        keys[control] = false;
      }
      button.classList.remove('active');
    };

    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      button.classList.add('active');
      if (control === 'jump') {
        if (state === 'ready' || state === 'gameover') {
          startGame();
        } else {
          jump();
        }
      } else {
        keys[control] = true;
      }
    });
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  window.addEventListener('resize', resize);
  resize();
  resetGame();
  updateVisuals(0);
  requestAnimationFrame(frame);
}

init();
