
"use strict";

// COIN MAGNET - FIXED BUTTON VERSION

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const $ = id => document.getElementById(id);

const scoreDisplay = $("score");
const coinsDisplay = $("coins");
const livesDisplay = $("lives");
const levelDisplay = $("level");
const progressBar = $("progressBar");
const progressText = $("progressText");

const overlay = $("overlay");
const overlayEmoji = $("overlayEmoji");
const overlayTitle = $("overlayTitle");
const overlayMessage = $("overlayMessage");
const mainBtn = $("mainBtn");
const pauseBtn = $("pauseBtn");
const magnetBtn = $("magnetBtn");
const soundBtn = $("soundBtn");

const W = canvas.width;
const H = canvas.height;

const levels = [
  { target: 10, obstacles: 2, speed: 1.4, range: 125, name: "MAGNETIC MEADOW" },
  { target: 15, obstacles: 4, speed: 1.8, range: 110, name: "GOLDEN CAVE" },
  { target: 20, obstacles: 6, speed: 2.2, range: 100, name: "CRYSTAL FACTORY" }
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

let animationId = null;
let lastTime = 0;
let audioContext = null;

let keys = {};
let touchDirections = new Set();

// Only one action is assigned to the main button at a time.
let mainButtonAction = startGame;

const player = {
  x: W / 2,
  y: H / 2,
  radius: 19,
  speed: 4
};

// AUDIO
function playSound(frequency = 500) {
  if (!soundOn) return;

  try {
    const AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioClass) return;

    audioContext ||= new AudioClass();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.06, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + 0.12
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.12);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

// HUD
function updateHUD() {
  const target = levels[level].target;
  const percent = Math.min(100, collected / target * 100);

  scoreDisplay.textContent = score;
  coinsDisplay.textContent = `${collected}/${target}`;
  livesDisplay.textContent = lives;
  levelDisplay.textContent = level + 1;

  progressBar.style.width = percent + "%";
  progressText.textContent = Math.floor(percent) + "%";
}

// RANDOM POSITION
function randomPosition(radius = 20) {
  return {
    x: radius + 25 + Math.random() * (W - radius * 2 - 50),
    y: radius + 35 + Math.random() * (H - radius * 2 - 70)
  };
}

// CREATE LEVEL
function createLevel() {
  coins = [];
  obstacles = [];
  particles = [];

  collected = 0;
  lives = 3;
  magnetActive = false;
  magnetTimer = 0;
  invincibleTimer = 0;

  player.x = W / 2;
  player.y = H / 2;

  for (let i = 0; i < levels[level].target + 5; i++) {
    const p = randomPosition(15);

    coins.push({
      x: p.x,
      y: p.y,
      radius: 10,
      collected: false,
      rotation: Math.random() * 6
    });
  }

  for (let i = 0; i < levels[level].obstacles; i++) {
    let p = randomPosition(25);

    let attempts = 0;
    while (
      Math.hypot(p.x - W / 2, p.y - H / 2) < 100 &&
      attempts < 30
    ) {
      p = randomPosition(25);
      attempts++;
    }

    obstacles.push({
      x: p.x,
      y: p.y,
      radius: 21,
      dx: (Math.random() > 0.5 ? 1 : -1) * levels[level].speed,
      dy: (Math.random() > 0.5 ? 1 : -1) * levels[level].speed
    });
  }

  touchDirections.clear();
  updateHUD();
}

// SCREEN
function showScreen(icon, heading, message, buttonText, action) {
  running = false;
  paused = false;

  cancelAnimationFrame(animationId);
  touchDirections.clear();

  overlayEmoji.textContent = icon;
  overlayTitle.textContent = heading;
  overlayMessage.textContent = message;
  mainBtn.textContent = buttonText;

  mainButtonAction = action;
  overlay.classList.remove("hidden");

  pauseBtn.textContent = "Ⅱ PAUSE";
}

// START GAME
function startGame() {
  level = 0;
  score = 0;
  startLevel();
  playSound(600);
}

// START LEVEL
function startLevel() {
  cancelAnimationFrame(animationId);

  createLevel();

  running = true;
  paused = false;

  overlay.classList.add("hidden");
  pauseBtn.textContent = "Ⅱ PAUSE";

  lastTime = 0;
  animationId = requestAnimationFrame(gameLoop);
}

// NEXT LEVEL
function nextLevel() {
  if (level < levels.length - 1) {
    level++;

    showScreen(
      "🌟",
      `LEVEL ${level} COMPLETE!`,
      `Get ready for ${levels[level].name}!`,
      "NEXT LEVEL ▶",
      startLevel
    );

    playSound(800);
  } else {
    showScreen(
      "🏆",
      "YOU ARE A CHAMPION!",
      `You completed all 3 levels! Final score: ${score}`,
      "PLAY AGAIN ↻",
      startGame
    );

    playSound(950);
  }
}

// GAME OVER
function gameOver() {
  showScreen(
    "💔",
    "GAME OVER",
    `Your final score is ${score}. Try again!`,
    "RESTART ↻",
    startGame
  );
}

// MAIN BUTTON: single event listener only
mainBtn.addEventListener("click", () => {
  mainButtonAction();
});

// PAUSE / RESUME
function resumeGame() {
  if (!paused) return;

  paused = false;
  running = true;

  overlay.classList.add("hidden");
  pauseBtn.textContent = "Ⅱ PAUSE";

  lastTime = 0;
  animationId = requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (!running && !paused) return;

  if (paused) {
    resumeGame();
    return;
  }

  paused = true;
  cancelAnimationFrame(animationId);
  touchDirections.clear();

  overlayEmoji.textContent = "⏸️";
  overlayTitle.textContent = "GAME PAUSED";
  overlayMessage.textContent = "Your adventure is waiting!";
  mainBtn.textContent = "RESUME ▶";

  mainButtonAction = resumeGame;

  overlay.classList.remove("hidden");
  pauseBtn.textContent = "▶ RESUME";
}

pauseBtn.addEventListener("click", togglePause);

// MAGNET
function activateMagnet() {
  if (!running || paused || magnetActive) return;

  magnetActive = true;
  magnetTimer = 5000;
  playSound(850);
}

magnetBtn.addEventListener("click", activateMagnet);

// SOUND
soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? "🔊" : "🔇";

  if (soundOn) playSound(500);
});

// KEYBOARD
window.addEventListener("keydown", event => {
  if ([
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"
  ].includes(event.key)) {
    event.preventDefault();
  }

  keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  keys = {};
  touchDirections.clear();
});

// MOBILE DIRECTION BUTTONS
document.querySelectorAll("[data-dir]").forEach(button => {
  const direction = button.dataset.dir;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    if (!running || paused) return;

    touchDirections.add(direction);

    if (button.setPointerCapture) {
      button.setPointerCapture(event.pointerId);
    }
  });

  const release = event => {
    if (event) event.preventDefault();
    touchDirections.delete(direction);
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

// PARTICLES
function addParticles(x, y, color = "#ffd54f") {
  for (let i = 0; i < 9; i++) {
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
  particles.forEach(p => {
    p.x += p.dx;
    p.y += p.dy;
    p.life -= 0.025;
  });

  particles = particles.filter(p => p.life > 0);
}

// PLAYER MOVEMENT
function updatePlayer(step) {
  let dx = 0;
  let dy = 0;

  if (keys.arrowleft || keys.a || touchDirections.has("left")) dx--;
  if (keys.arrowright || keys.d || touchDirections.has("right")) dx++;
  if (keys.arrowup || keys.w || touchDirections.has("up")) dy--;
  if (keys.arrowdown || keys.s || touchDirections.has("down")) dy++;

  if (dx && dy) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  player.x += dx * player.speed * step;
  player.y += dy * player.speed * step;

  player.x = Math.max(24, Math.min(W - 24, player.x));
  player.y = Math.max(24, Math.min(H - 24, player.y));
}

// MAGNET EFFECT
function updateMagnet(delta) {
  if (!magnetActive) return;

  magnetTimer -= delta;

  if (magnetTimer <= 0) {
    magnetActive = false;
    return;
  }

  const range = levels[level].range;

  coins.forEach(coin => {
    if (coin.collected) return;

    const dx = player.x - coin.x;
    const dy = player.y - coin.y;
    const distance = Math.hypot(dx, dy);

    if (distance < range && distance > 1) {
      coin.x += dx / distance * 2.8;
      coin.y += dy / distance * 2.8;
    }
  });
}

// COLLECT COINS
function updateCoins() {
  coins.forEach(coin => {
    if (coin.collected) return;

    const distance = Math.hypot(
      player.x - coin.x,
      player.y - coin.y
    );

    if (distance < player.radius + coin.radius + 3) {
      coin.collected = true;
      collected++;
      score += 10;

      addParticles(coin.x, coin.y);
      playSound(700);
      updateHUD();
    }
  });

  if (collected >= levels[level].target) {
    nextLevel();
  }
}

// OBSTACLES
function updateObstacles(step) {
  obstacles.forEach(obstacle => {
    obstacle.x += obstacle.dx * step;
    obstacle.y += obstacle.dy * step;

    if (
      obstacle.x < obstacle.radius ||
      obstacle.x > W - obstacle.radius
    ) obstacle.dx *= -1;

    if (
      obstacle.y < obstacle.radius ||
      obstacle.y > H - obstacle.radius
    ) obstacle.dy *= -1;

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

      addParticles(player.x, player.y, "#ff647e");
      playSound(160);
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

// BACKGROUND
function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, W, H);
  gradient.addColorStop(0, "#19345a");
  gradient.addColorStop(1, "#101a34");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#ffffff0b";

  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "#ffffff25";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, W - 6, H - 6);
}

// DRAW COINS
function drawCoins() {
  coins.forEach(coin => {
    if (coin.collected) return;

    coin.rotation += 0.035;

    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.rotate(coin.rotation);

    ctx.shadowColor = "#ffc83d";
    ctx.shadowBlur = 14;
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

// DRAW OBSTACLES
function drawObstacles() {
  obstacles.forEach(o => {
    ctx.save();
    ctx.shadowColor = "#ff5555";
    ctx.shadowBlur = 13;
    ctx.fillStyle = "#e74d69";

    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ff9ca9";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "white";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", o.x, o.y);

    ctx.restore();
  });
}

// DRAW PLAYER
function drawPlayer() {
  if (
    invincibleTimer > 0 &&
    Math.floor(invincibleTimer / 100) % 2 === 0
  ) return;

  ctx.save();

  if (magnetActive) {
    ctx.beginPath();
    ctx.arc(
      player.x,
      player.y,
      levels[level].range,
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
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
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

// DRAW PARTICLES
function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;

    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
}

// DRAW ALL
function draw() {
  drawBackground();

  ctx.fillStyle = "#ffffffbb";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`LEVEL ${level + 1} • ${levels[level].name}`, 18, 25);

  drawCoins();
  drawObstacles();
  drawParticles();
  drawPlayer();
}

// UPDATE
function update(delta) {
  const step = Math.min(delta / 16.67, 2);

  if (invincibleTimer > 0) {
    invincibleTimer -= delta;
  }

  updatePlayer(step);
  updateMagnet(delta);
  updateCoins();

  if (!running) return;

  updateObstacles(step);
  updateParticles();
}

// GAME LOOP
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

// INITIAL SCREEN
mainBtn.textContent = "START GAME ▶";
mainButtonAction = startGame;

updateHUD();
draw();
