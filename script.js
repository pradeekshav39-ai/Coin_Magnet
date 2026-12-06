
"use strict";

// ======================================
// COIN MAGNET - COMPLETE GAME
// ======================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreDisplay = document.getElementById("score");
const coinsDisplay = document.getElementById("coins");
const livesDisplay = document.getElementById("lives");
const levelDisplay = document.getElementById("level");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");

const overlay = document.getElementById("overlay");
const overlayEmoji = document.getElementById("overlayEmoji");
const overlayTitle = document.getElementById("overlayTitle");
const overlayMessage = document.getElementById("overlayMessage");
const mainBtn = document.getElementById("mainBtn");

const soundBtn = document.getElementById("soundBtn");
const magnetBtn = document.getElementById("magnetBtn");
const pauseBtn = document.getElementById("pauseBtn");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const levels = [
  {
    target: 10,
    obstacles: 2,
    speed: 1.5,
    magnet: 125,
    name: "MAGNETIC MEADOW"
  },
  {
    target: 15,
    obstacles: 4,
    speed: 2.1,
    magnet: 110,
    name: "GOLDEN CAVE"
  },
  {
    target: 20,
    obstacles: 6,
    speed: 2.7,
    magnet: 100,
    name: "CRYSTAL FACTORY"
  }
];

let level = 0;
let score = 0;
let lives = 3;
let collected = 0;

let coins = [];
let obstacles = [];
let particles = [];

let running = false;
let paused = false;
let soundOn = true;
let magnetActive = false;

let magnetTimer = 0;
let invincibleTimer = 0;
let lastTime = 0;
let animationId = null;
let audioContext = null;

const player = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  radius: 19,
  speed: 4
};

const keys = {};
const touchDirections = new Set();

// ======================================
// AUDIO
// ======================================

function playSound(frequency = 500, duration = 0.1) {
  if (!soundOn) return;

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    audioContext ??= new AudioContextClass();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.07, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.log("Audio is unavailable.");
  }
}

// ======================================
// HUD
// ======================================

function updateHUD() {
  const target = levels[level].target;
  const percentage = Math.min(100, (collected / target) * 100);

  scoreDisplay.textContent = score;
  coinsDisplay.textContent = `${collected}/${target}`;
  livesDisplay.textContent = lives;
  levelDisplay.textContent = level + 1;

  progressBar.style.width = percentage + "%";
  progressText.textContent = Math.floor(percentage) + "%";
}

// ======================================
// RANDOM POSITIONS
// ======================================

function randomPosition(radius = 20) {
  return {
    x: radius + 25 + Math.random() * (WIDTH - radius * 2 - 50),
    y: radius + 35 + Math.random() * (HEIGHT - radius * 2 - 70)
  };
}

// ======================================
// LEVEL CREATION
// ======================================

function createCoins() {
  coins = [];

  for (let i = 0; i < levels[level].target + 5; i++) {
    const position = randomPosition(15);

    coins.push({
      x: position.x,
      y: position.y,
      radius: 10,
      rotation: Math.random() * Math.PI * 2,
      collected: false
    });
  }
}

function createObstacles() {
  obstacles = [];

  for (let i = 0; i < levels[level].obstacles; i++) {
    let position = randomPosition(25);

    // Keep the starting area clear
    let attempts = 0;

    while (
      Math.hypot(
        position.x - WIDTH / 2,
        position.y - HEIGHT / 2
      ) < 100 &&
      attempts < 30
    ) {
      position = randomPosition(25);
      attempts++;
    }

    obstacles.push({
      x: position.x,
      y: position.y,
      radius: 21,
      dx: (Math.random() > 0.5 ? 1 : -1) * levels[level].speed,
      dy: (Math.random() > 0.5 ? 1 : -1) * levels[level].speed
    });
  }
}

function resetPlayer() {
  player.x = WIDTH / 2;
  player.y = HEIGHT / 2;
}

// ======================================
// START AND STOP
// ======================================

function startLevel() {
  collected = 0;
  lives = 3;

  magnetActive = false;
  magnetTimer = 0;
  invincibleTimer = 0;

  particles = [];
  touchDirections.clear();

  resetPlayer();
  createCoins();
  createObstacles();
  updateHUD();

  running = true;
  paused = false;

  overlay.classList.add("hidden");
  pauseBtn.textContent = "Ⅱ PAUSE";

  lastTime = 0;

  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
  level = 0;
  score = 0;
  startLevel();
  playSound(600);
}

function showOverlay(icon, heading, description, buttonText, action) {
  running = false;
  paused = false;

  cancelAnimationFrame(animationId);
  touchDirections.clear();

  overlayEmoji.textContent = icon;
  overlayTitle.textContent = heading;
  overlayMessage.textContent = description;
  mainBtn.textContent = buttonText;
  mainBtn.onclick = action;

  pauseBtn.textContent = "Ⅱ PAUSE";
  overlay.classList.remove("hidden");
}

// ======================================
// LEVEL PROGRESSION
// ======================================

function nextLevel() {
  if (level < levels.length - 1) {
    level++;

    showOverlay(
      "🌟",
      `LEVEL ${level} COMPLETE!`,
      `Amazing! Get ready for ${levels[level].name}!`,
      "NEXT LEVEL ▶",
      startLevel
    );

    playSound(750, 0.2);
  } else {
    const totalCoins = levels.reduce(
      (sum, item) => sum + item.target,
      0
    );

    showOverlay(
      "🏆",
      "YOU ARE A CHAMPION!",
      `You completed all 3 levels! Final score: ${score}. Total coins: ${totalCoins}.`,
      "PLAY AGAIN ↻",
      startGame
    );

    playSound(950, 0.3);
  }
}

function gameOver() {
  showOverlay(
    "💔",
    "GAME OVER",
    `Your final score is ${score}. Try again and collect more coins!`,
    "TRY AGAIN ↻",
    startGame
  );
}

// ======================================
// PARTICLES
// ======================================

function createParticles(x, y, color = "#ffd54f", amount = 9) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;

    particles.push({
      x,
      y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      life: 1,
      color
    });
  }
}

function updateParticles() {
  particles.forEach(particle => {
    particle.x += particle.dx;
    particle.y += particle.dy;
    particle.life -= 0.025;
  });

  particles = particles.filter(particle => particle.life > 0);
}

// ======================================
// COIN COLLECTION
// ======================================

function collectCoin(coin) {
  if (coin.collected) return;

  coin.collected = true;
  collected++;
  score += 10;

  createParticles(coin.x, coin.y);
  playSound(650 + Math.random() * 250);

  updateHUD();

  if (collected >= levels[level].target) {
    running = false;

    setTimeout(() => {
      if (!paused) nextLevel();
    }, 350);
  }
}

// ======================================
// MOVEMENT INPUT
// ======================================

function getDirection() {
  let dx = 0;
  let dy = 0;

  if (keys.ArrowLeft || keys.a || keys.A ||
      touchDirections.has("left")) dx--;

  if (keys.ArrowRight || keys.d || keys.D ||
      touchDirections.has("right")) dx++;

  if (keys.ArrowUp || keys.w || keys.W ||
      touchDirections.has("up")) dy--;

  if (keys.ArrowDown || keys.s || keys.S ||
      touchDirections.has("down")) dy++;

  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  return { dx, dy };
}

function updatePlayer(delta) {
  const direction = getDirection();
  const step = Math.min(delta / 16.67, 2);

  player.x += direction.dx * player.speed * step;
  player.y += direction.dy * player.speed * step;

  player.x = Math.max(
    player.radius + 5,
    Math.min(WIDTH - player.radius - 5, player.x)
  );

  player.y = Math.max(
    player.radius + 5,
    Math.min(HEIGHT - player.radius - 5, player.y)
  );
}

// ======================================
// MAGNET
// ======================================

function activateMagnet() {
  if (!running || paused || magnetActive) return;

  magnetActive = true;
  magnetTimer = 5000;

  playSound(850, 0.15);
}

function updateMagnet(delta) {
  if (!magnetActive) return;

  magnetTimer -= delta;

  if (magnetTimer <= 0) {
    magnetActive = false;
    return;
  }

  const range = levels[level].magnet;

  coins.forEach(coin => {
    if (coin.collected) return;

    const dx = player.x - coin.x;
    const dy = player.y - coin.y;
    const distance = Math.hypot(dx, dy);

    if (distance < range && distance > 1) {
      coin.x += (dx / distance) * 2.8;
      coin.y += (dy / distance) * 2.8;
    }
  });
}

// ======================================
// COLLISIONS
// ======================================

function updateCoins() {
  coins.forEach(coin => {
    if (coin.collected) return;

    const distance = Math.hypot(
      player.x - coin.x,
      player.y - coin.y
    );

    if (distance < player.radius + coin.radius + 3) {
      collectCoin(coin);
    }
  });
}

function updateObstacles(delta) {
  const step = Math.min(delta / 16.67, 2);

  obstacles.forEach(obstacle => {
    obstacle.x += obstacle.dx * step;
    obstacle.y += obstacle.dy * step;

    if (
      obstacle.x < obstacle.radius ||
      obstacle.x > WIDTH - obstacle.radius
    ) {
      obstacle.dx *= -1;
    }

    if (
      obstacle.y < obstacle.radius ||
      obstacle.y > HEIGHT - obstacle.radius
    ) {
      obstacle.dy *= -1;
    }

    const distance = Math.hypot(
      player.x - obstacle.x,
      player.y - obstacle.y
    );

    if (
      distance < player.radius + obstacle.radius &&
      invincibleTimer <= 0
    ) {
      lives--;
      invincibleTimer = 1100;

      createParticles(player.x, player.y, "#ff647e", 14);
      playSound(160, 0.2);
      updateHUD();

      const angle = Math.atan2(
        player.y - obstacle.y,
        player.x - obstacle.x
      );

      player.x += Math.cos(angle) * 35;
      player.y += Math.sin(angle) * 35;

      if (lives <= 0) {
        gameOver();
      }
    }
  });
}

// ======================================
// DRAW BACKGROUND
// ======================================

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);

  gradient.addColorStop(0, "#19345a");
  gradient.addColorStop(1, "#101a34");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = "#ffffff0b";
  ctx.lineWidth = 1;

  for (let x = 0; x <= WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y <= HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  for (let i = 0; i < 25; i++) {
    const x = (i * 127 + 35) % WIDTH;
    const y = (i * 83 + 25) % HEIGHT;

    ctx.fillStyle = "#ffffff35";
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#ffffff25";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, WIDTH - 6, HEIGHT - 6);
}

// ======================================
// DRAW COINS
// ======================================

function drawCoins() {
  coins.forEach(coin => {
    if (coin.collected) return;

    coin.rotation += 0.035;

    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.rotate(coin.rotation);

    ctx.shadowColor = "#ffc83d";
    ctx.shadowBlur = 15;

    ctx.fillStyle = "#ffc43d";
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff1a4";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#a76a0b";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 0, 1);

    ctx.restore();
  });
}

// ======================================
// DRAW OBSTACLES
// ======================================

function drawObstacles() {
  obstacles.forEach(obstacle => {
    ctx.save();

    ctx.shadowColor = "#ff5555";
    ctx.shadowBlur = 13;

    ctx.fillStyle = "#e74d69";
    ctx.beginPath();
    ctx.arc(
      obstacle.x,
      obstacle.y,
      obstacle.radius,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff9ca9";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", obstacle.x, obstacle.y);

    ctx.restore();
  });
}

// ======================================
// DRAW PLAYER
// ======================================

function drawPlayer() {
  if (
    invincibleTimer > 0 &&
    Math.floor(invincibleTimer / 100) % 2 === 0
  ) {
    return;
  }

  ctx.save();

  if (magnetActive) {
    ctx.beginPath();
    ctx.arc(
      player.x,
      player.y,
      levels[level].magnet,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#67bfff12";
    ctx.fill();

    ctx.strokeStyle = "#65c7ff75";
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.shadowColor = "#67c9ff";
  ctx.shadowBlur = 18;

  ctx.fillStyle = "#48a8ed";
  ctx.beginPath();
  ctx.arc(
    player.x,
    player.y,
    player.radius,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#bceaff";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.font = "24px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🧲", player.x, player.y + 1);

  ctx.restore();
}

// ======================================
// DRAW PARTICLES
// ======================================

function drawParticles() {
  particles.forEach(particle => {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;

    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
}

// ======================================
// DRAW GAME
// ======================================

function drawLevelLabel() {
  ctx.fillStyle = "#ffffffbb";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "left";

  ctx.fillText(
    `LEVEL ${level + 1} • ${levels[level].name}`,
    18,
    25
  );
}

function draw() {
  drawBackground();
  drawLevelLabel();
  drawCoins();
  drawObstacles();
  drawParticles();
  drawPlayer();
}

// ======================================
// UPDATE GAME
// ======================================

function update(delta) {
  if (invincibleTimer > 0) {
    invincibleTimer -= delta;
  }

  updatePlayer(delta);
  updateMagnet(delta);
  updateCoins();

  if (!running) return;

  updateObstacles(delta);
  updateParticles();
}

// ======================================
// MAIN GAME LOOP
// ======================================

function gameLoop(timestamp) {
  if (!running || paused) return;

  const delta = lastTime
    ? Math.min(timestamp - lastTime, 40)
    : 16.67;

  lastTime = timestamp;

  update(delta);

  if (!running || paused) return;

  draw();

  animationId = requestAnimationFrame(gameLoop);
}

// ======================================
// PAUSE AND RESUME
// ======================================

function togglePause() {
  if (!running && !paused) return;

  if (!paused) {
    paused = true;
    cancelAnimationFrame(animationId);
    touchDirections.clear();

    overlayEmoji.textContent = "⏸️";
    overlayTitle.textContent = "GAME PAUSED";
    overlayMessage.textContent =
      "Take a break! Your adventure is waiting.";

    mainBtn.textContent = "RESUME ▶";
    mainBtn.onclick = resumeGame;

    overlay.classList.remove("hidden");
    pauseBtn.textContent = "▶ RESUME";
  } else {
    resumeGame();
  }
}

function resumeGame() {
  if (!paused) return;

  paused = false;
  running = true;

  overlay.classList.add("hidden");
  pauseBtn.textContent = "Ⅱ PAUSE";

  lastTime = 0;
  animationId = requestAnimationFrame(gameLoop);
}

// ======================================
// KEYBOARD CONTROLS
// ======================================

window.addEventListener("keydown", event => {
  const validKeys = [
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "w",
    "a",
    "s",
    "d",
    "W",
    "A",
    "S",
    "D"
  ];

  if (validKeys.includes(event.key)) {
    event.preventDefault();
  }

  keys[event.key] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key] = false;
});

window.addEventListener("blur", () => {
  Object.keys(keys).forEach(key => {
    keys[key] = false;
  });

  touchDirections.clear();
});

// ======================================
// MOBILE TOUCH CONTROLS
// ======================================

document.querySelectorAll("[data-dir]").forEach(button => {
  const direction = button.dataset.dir;

  const press = event => {
    event.preventDefault();

    if (!running || paused) return;

    touchDirections.add(direction);

    if (button.setPointerCapture) {
      button.setPointerCapture(event.pointerId);
    }
  };

  const release = event => {
    if (event) event.preventDefault();
    touchDirections.delete(direction);
  };

  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("contextmenu", event => {
    event.preventDefault();
  });
});

// ======================================
// BUTTON CONNECTIONS
// ======================================

mainBtn.addEventListener("click", () => {
  if (paused) {
    resumeGame();
  } else {
    const action = mainBtn.dataset.action;

    if (action === "resume") {
      resumeGame();
    } else {
      startGame();
    }
  }
});

magnetBtn.addEventListener("click", activateMagnet);

pauseBtn.addEventListener("click", togglePause);

soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? "🔊" : "🔇";

  if (soundOn) {
    playSound(500);
  }
});

// ======================================
// INITIAL SCREEN
// ======================================

mainBtn.dataset.action = "start";
mainBtn.textContent = "START GAME ▶";

updateHUD();
draw();

