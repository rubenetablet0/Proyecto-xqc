(() => {
  'use strict';

  const WIDTH = 960;
  const HEIGHT = 540;
  const GROUND_Y = 410;
  const PLAYER_RADIUS = 28;
  const GRAVITY = 1900;
  const JUMP_SPEED = 760;
  const MOVE_SPEED = 300;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function createPlayer() {
    return {
      x: 170,
      y: GROUND_Y - PLAYER_RADIUS,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      rotation: 0,
      onGround: true,
      falling: false,
      lives: 3,
      invincible: 0
    };
  }

  function isOverHole(player, holes) {
    const margin = player.radius * 0.2;
    return holes.some((hole) => (
      player.x > hole.x - margin && player.x < hole.x + hole.width + margin
    ));
  }

  function hitsCrumb(player, crumb) {
    const dx = player.x - crumb.x;
    const dy = player.y - crumb.y;
    const radius = player.radius + 12;
    return dx * dx + dy * dy <= radius * radius;
  }

  function speedForDistance(distance) {
    return Math.min(560, 260 + Math.floor(distance / 1200) * 35);
  }

  function init() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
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

    const keys = { left: false, right: false };
    const clouds = [
      { x: 80, y: 100, scale: 1.1 },
      { x: 390, y: 70, scale: 0.8 },
      { x: 720, y: 150, scale: 1.3 },
      { x: 1040, y: 90, scale: 0.9 }
    ];

    let state = 'ready';
    let player = createPlayer();
    let holes = [];
    let crumbs = [];
    let particles = [];
    let score = 0;
    let distance = 0;
    let holeSpawn = 420;
    let crumbSpawn = 120;
    let highScore = loadHighScore();
    let previousTime = 0;

    function loadHighScore() {
      try {
        return Number.parseInt(localStorage.getItem('proyecto-xqc-high-score') || '0', 10) || 0;
      } catch {
        return 0;
      }
    }

    function saveHighScore() {
      try {
        localStorage.setItem('proyecto-xqc-high-score', String(highScore));
      } catch {
        return;
      }
    }

    function updateHud() {
      ui.score.textContent = String(score);
      ui.lives.textContent = String(player.lives);
      ui.highScore.textContent = String(Math.max(highScore, score));
    }

    function resetGame() {
      player = createPlayer();
      holes = [];
      crumbs = [];
      particles = [];
      score = 0;
      distance = 0;
      holeSpawn = 420;
      crumbSpawn = 120;
      keys.left = false;
      keys.right = false;
      updateHud();
    }

    function startGame() {
      resetGame();
      state = 'running';
      ui.startOverlay.classList.add('hidden');
      ui.pauseOverlay.classList.add('hidden');
      ui.gameOverOverlay.classList.add('hidden');
      ui.pauseButton.disabled = false;
      canvas.focus({ preventScroll: true });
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

    function togglePause() {
      if (state === 'running') {
        state = 'paused';
        keys.left = false;
        keys.right = false;
        ui.pauseOverlay.classList.remove('hidden');
      } else if (state === 'paused') {
        state = 'running';
        ui.pauseOverlay.classList.add('hidden');
        canvas.focus({ preventScroll: true });
      }
    }

    function jump() {
      if (state === 'running' && player.onGround && !player.falling) {
        player.vy = -JUMP_SPEED;
        player.onGround = false;
      }
    }

    function addParticles(x, y) {
      for (let index = 0; index < 8; index += 1) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 220,
          vy: -80 - Math.random() * 180,
          life: 0.7,
          size: 3 + Math.random() * 4
        });
      }
    }

    function loseLife() {
      const remainingLives = player.lives - 1;
      if (remainingLives <= 0) {
        player.lives = 0;
        updateHud();
        endGame();
        return;
      }
      player = createPlayer();
      player.lives = remainingLives;
      player.invincible = 2;
      player.y = GROUND_Y - PLAYER_RADIUS - 140;
      holes = holes.filter((hole) => hole.x > WIDTH * 0.55);
      updateHud();
    }

    function spawnHole() {
      holes.push({
        x: WIDTH + 40,
        width: 72 + Math.random() * 48
      });
      holeSpawn = Math.max(340, 480 + Math.random() * 200 - score * 0.08);
    }

    function spawnCrumb() {
      crumbs.push({
        x: WIDTH + 30,
        y: GROUND_Y - 42 - Math.random() * 150,
        phase: Math.random() * Math.PI * 2,
        collected: false
      });
      crumbSpawn = 130 + Math.random() * 130;
    }

    function updateParticles(dt) {
      for (const particle of particles) {
        particle.vy += GRAVITY * 0.45 * dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.life -= dt;
      }
      particles = particles.filter((particle) => particle.life > 0);
    }

    function update(dt) {
      const speed = speedForDistance(distance);
      distance += speed * dt;
      player.invincible = Math.max(0, player.invincible - dt);

      for (const hole of holes) {
        hole.x -= speed * dt;
      }
      holes = holes.filter((hole) => hole.x + hole.width > -80);

      for (const crumb of crumbs) {
        crumb.x -= speed * dt;
        crumb.phase += dt * 5;
      }

      holeSpawn -= speed * dt;
      if (holeSpawn <= 0) {
        spawnHole();
      }

      crumbSpawn -= speed * dt;
      if (crumbSpawn <= 0) {
        spawnCrumb();
      }

      const direction = Number(keys.right) - Number(keys.left);
      player.vx = direction * MOVE_SPEED;
      player.x = clamp(player.x + player.vx * dt, player.radius, WIDTH * 0.68);

      if (player.onGround) {
        const overHole = player.invincible <= 0 && isOverHole(player, holes);
        if (overHole) {
          player.onGround = false;
          player.falling = true;
          player.vy = 100;
        } else {
          player.y = GROUND_Y - player.radius;
          player.vy = 0;
        }
      }

      if (!player.onGround) {
        const previousBottom = player.y + player.radius;
        player.vy += GRAVITY * dt;
        player.y += player.vy * dt;
        const currentBottom = player.y + player.radius;

        if (!player.falling && player.vy >= 0 && previousBottom <= GROUND_Y && currentBottom >= GROUND_Y) {
          if (player.invincible <= 0 && isOverHole(player, holes)) {
            player.falling = true;
          } else {
            player.y = GROUND_Y - player.radius;
            player.vy = 0;
            player.onGround = true;
          }
        }
      }

      if (player.onGround) {
        player.rotation += (speed * dt) / player.radius;
      } else {
        player.rotation += (player.vx * dt) / player.radius;
      }

      if (player.falling && player.y > HEIGHT + 70) {
        loseLife();
        return;
      }

      for (const crumb of crumbs) {
        if (!crumb.collected && hitsCrumb(player, crumb)) {
          crumb.collected = true;
          score += 10;
          addParticles(crumb.x, crumb.y);
          updateHud();
        }
      }
      crumbs = crumbs.filter((crumb) => !crumb.collected && crumb.x > -40);
      updateParticles(dt);
    }

    function drawCloud(x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = 'rgba(255, 248, 231, 0.12)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 54, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(-28, -8, 28, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(12, -14, 36, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawBackground() {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#292238');
      sky.addColorStop(1, '#51405d');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, GROUND_Y);

      ctx.fillStyle = 'rgba(255, 209, 102, 0.8)';
      ctx.beginPath();
      ctx.arc(805, 105, 48, 0, Math.PI * 2);
      ctx.fill();

      for (const cloud of clouds) {
        const range = WIDTH + 240;
        const x = (((cloud.x - distance * 0.08) % range) + range) % range - 120;
        drawCloud(x, cloud.y, cloud.scale);
      }
    }

    function drawHole(hole) {
      const center = hole.x + hole.width / 2;
      ctx.fillStyle = '#6b431c';
      ctx.beginPath();
      ctx.moveTo(hole.x, GROUND_Y + 4);
      ctx.lineTo(hole.x + hole.width, GROUND_Y + 4);
      ctx.lineTo(center + hole.width * 0.28, GROUND_Y + 74);
      ctx.lineTo(center - hole.width * 0.28, GROUND_Y + 74);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2a1b17';
      ctx.beginPath();
      ctx.ellipse(center, GROUND_Y + 4, hole.width / 2, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#160f14';
      ctx.beginPath();
      ctx.ellipse(center, GROUND_Y + 7, hole.width * 0.34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function drawCheese() {
      const cheese = ctx.createLinearGradient(0, GROUND_Y, 0, HEIGHT);
      cheese.addColorStop(0, '#ffd166');
      cheese.addColorStop(1, '#d9942f');
      ctx.fillStyle = cheese;
      ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);
      ctx.fillStyle = '#ffe08a';
      ctx.fillRect(0, GROUND_Y, WIDTH, 10);

      for (const hole of holes) {
        drawHole(hole);
      }

      ctx.fillStyle = 'rgba(107, 67, 28, 0.18)';
      ctx.fillRect(0, HEIGHT - 34, WIDTH, 34);
    }

    function drawCrumb(crumb) {
      const y = crumb.y + Math.sin(crumb.phase) * 5;
      ctx.save();
      ctx.translate(crumb.x, y);
      ctx.rotate(Math.sin(crumb.phase) * 0.15);
      ctx.fillStyle = '#ffe08a';
      ctx.strokeStyle = '#b87519';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.rect(-11, -11, 22, 22);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(11, -2);
      ctx.moveTo(-2, -11);
      ctx.lineTo(-2, 11);
      ctx.stroke();
      ctx.restore();
    }

    function drawParticles() {
      for (const particle of particles) {
        ctx.globalAlpha = clamp(particle.life, 0, 1);
        ctx.fillStyle = '#ffe08a';
        ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
      }
      ctx.globalAlpha = 1;
    }

    function drawMouse() {
      if (player.invincible > 0 && Math.floor(player.invincible * 10) % 2 === 0) {
        return;
      }

      if (player.onGround) {
        ctx.fillStyle = 'rgba(23, 20, 33, 0.22)';
        ctx.beginPath();
        ctx.ellipse(player.x, GROUND_Y + 5, 32, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.rotation);

      ctx.strokeStyle = '#8f6674';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.bezierCurveTo(-42, 20, -42, -12, -54, -4);
      ctx.stroke();

      ctx.fillStyle = '#b8b0c4';
      ctx.strokeStyle = '#7d7488';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (const earX of [-15, 15]) {
        ctx.fillStyle = '#b8b0c4';
        ctx.beginPath();
        ctx.arc(earX, -20, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e8a0b4';
        ctx.beginPath();
        ctx.arc(earX, -20, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#ddd6e4';
      ctx.beginPath();
      ctx.ellipse(0, 8, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      for (const eyeX of [-9, 9]) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(eyeX, -4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#292238';
        ctx.beginPath();
        ctx.arc(eyeX + 1, -4, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#e8788f';
      ctx.beginPath();
      ctx.arc(0, 7, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#7d7488';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 8);
      ctx.lineTo(-25, 3);
      ctx.moveTo(-5, 11);
      ctx.lineTo(-24, 14);
      ctx.moveTo(5, 8);
      ctx.lineTo(25, 3);
      ctx.moveTo(5, 11);
      ctx.lineTo(24, 14);
      ctx.stroke();

      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      drawBackground();
      drawCheese();
      for (const crumb of crumbs) {
        drawCrumb(crumb);
      }
      drawParticles();
      drawMouse();
    }

    function frame(time) {
      const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.033) : 0;
      previousTime = time;
      if (state === 'running') {
        update(dt);
      }
      render();
      requestAnimationFrame(frame);
    }

    ui.startButton.addEventListener('click', startGame);
    ui.restartButton.addEventListener('click', startGame);
    ui.resumeButton.addEventListener('click', togglePause);
    ui.pauseButton.addEventListener('click', togglePause);

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') {
        keys.left = true;
        event.preventDefault();
      }
      if (key === 'arrowright' || key === 'd') {
        keys.right = true;
        event.preventDefault();
      }
      if ((key === ' ' || key === 'arrowup' || key === 'w') && !event.repeat) {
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
      if (key === 'arrowleft' || key === 'a') {
        keys.left = false;
      }
      if (key === 'arrowright' || key === 'd') {
        keys.right = false;
      }
    });

    window.addEventListener('blur', () => {
      keys.left = false;
      keys.right = false;
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state === 'running') {
        togglePause();
      }
    });

    for (const button of document.querySelectorAll('[data-control]')) {
      const control = button.dataset.control;
      const release = () => {
        if (control === 'left' || control === 'right') {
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

    resetGame();
    requestAnimationFrame(frame);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { clamp, createPlayer, hitsCrumb, isOverHole, speedForDistance };
  }

  if (typeof document !== 'undefined') {
    init();
  }
})();
