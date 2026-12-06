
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

const levels = [
  { target: 10, speed: 3, obstacles: 2, magnet: 115, name: "MAGNETIC MEADOW" },
  { target: 15, speed: 3.8, obstacles: 4, magnet: 105, name: "GOLDEN CAVE" },
  { target: 20, speed: 4.5, obstacles: 6, magnet: 95, name: "CRYSTAL FACTORY" }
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
let animationId = null;
let soundOn = true;
let magnetActive = false;
let magnetTimer = 0;
let invincibleTimer = 0;
let lastTime = 0;
let totalTime = 0;

const player = {
  x: 450,
  y: 260,
  radius: 19,
  speed: 4,
  dx: 0,
  dy: 0
};

const keys = {};
const touchDirections = new Set();

let audioContext = null;

function playSound(frequency = 500, duration = 0.08) {
  if (!soundOn) return;

  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(0.08, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

function updateHUD() {
  const target = levels[level].target;
  const percentage = Math.min(100, (collected / target) * 100);

  scoreDisplay.textContent = score;
  coinsDisplay.textContent = `${collected} / ${target}`;
  livesDisplay.textContent = lives;
  levelDisplay.textContent = level + 1;
  progressBar.style.width = percentage + "%";
  progressText.textContent = Math.floor(percentage) + "%";
}

function randomPosition(radius = 15) {
  return {
    x: 45 + Math.random() * (canvas.width - 90),
    y: 45 + Math.random() * (canvas.height - 90)
  };
}

function createCoins() {
  coins = [];

  const target = levels[level].target;

  for (let i = 0; i < target + 4; i++) {
    const pos = randomPosition();

    coins.push({
      x: pos.x,
      y: pos.y,
      radius: 10,
      rotation: Math.random() * Math.PI * 2,
      collected: false
    });
  }
}

function createObstacles() {
  obstacles = [];

  for (let i = 0; i < levels[level].obstacles; i++) {
    const pos = randomPosition(22);

    obstacles.push({
      x: pos.x,
      y: pos.y,
      radius: 21,
      dx: (Math.random() > 0.5 ? 1 : -1) * (1.2 + level * 0.4),
      dy: (Math.random() > 0.5 ? 1 : -1) * (1 + level * 0.3),
      phase: Math.random() * 6
    });
  }
}

function resetPlayer() {
  player.x = canvas.width / 2;
  player.y = canvas.height / 2;
  player.dx = 0;
  player.dy = 0;
  invincibleTimer = 0;
}

function startLevel() {
  collected = 0;
  lives = 3;
  magnetActive = false;
  magnetTimer = 0;
  paused = false;

  resetPlayer();
  createCoins();
  createObstacles();
  updateHUD();

  running = true;
  overlay.classList.add("hidden");
  lastTime = 0;

  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
  level = 0;
  score = 0;
  totalTime = 0;
  startLevel();
  playSound(600);
}

function showOverlay(emoji, title, message, buttonText, action) {
  running = false;
  cancelAnimationFrame(animationId);

  overlayEmoji.textContent = emoji;
  overlayTitle.textContent = title;
  overlayMessage.textContent = message;
  mainBtn.textContent = buttonText;
  mainBtn.onclick = action;

  overlay.classList.remove("hidden");
}

function nextLevel() {
  if (level < levels.length - 1) {
    level++;

    showOverlay(
      "🌟",
      `LEVEL ${level} COMPLETE!`,
      `Amazing! You collected all the coins. Get ready for ${levels[level].name}!`,
      "NEXT LEVEL ▶",
      startLevel
    );

    playSound(750, 0.2);
  } else {
    showOverlay(
      "🏆",
      "YOU ARE A CHAMPION!",
      `You completed all 3 levels! Final score: ${score}. Total coins collected: ${levels.reduce((sum, item) => sum + item.target, 0)}.`,
      "PLAY AGAIN ↻",
      startGame
    );

    playSound(900, 0.3);
  }
}

function loseGame() {
  showOverlay(
    "💔",
    "GAME OVER",
    `Don't give up! Your score was ${score}. Try again and collect more coins!`,
    "TRY AGAIN ↻",
    startGame
  );
}

function collectCoin(coin) {
  if (coin.collected) return;

  coin.collected = true;
  collected++;
  score += 10;

  playSound(650 + Math.random() * 250);

  createParticles(coin.x, coin.y, "#ffd54f", 9);
  updateHUD();

  if (collected >= levels[level].target) {
    setTimeout(() => {
      if (running) nextLevel();
    }, 350);
  }
}

function createParticles(x, y, color, amount = 6) {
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

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 900, 520);
  gradient.addColorStop(0, "#172e52");
  gradient.addColorStop(1, "#101a34");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#ffffff0b";
  ctx.lineWidth = 1;

  for (let x = 0; x <= canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y <= canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  for (let i = 0; i < 24; i++) {
    const x = (i * 127 + 35) % canvas.width;
    const y = (i * 83 + 25) % canvas.height;

    ctx.fillStyle = "#ffffff35";
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#ffffff18";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
}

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

function drawObstacles() {
  obstacles.forEach(obstacle => {
    ctx.save();

    ctx.shadowColor = "#ff5555";
    ctx.shadowBlur = 13;

    ctx.fillStyle = "#e74d69";
    ctx.beginPath();
    ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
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

function drawPlayer() {
  if (invincibleTimer > 0 && Math.floor(invincibleTimer / 7) % 2 === 0) {
    return;
  }

  ctx.save();

  if (magnetActive) {
    ctx.beginPath();
    ctx.arc(player.x, player.y, levels[level].magnet, 0, Math.PI * 2);
    ctx.fillStyle = "#67bfff12";
    ctx.fill();
    ctx.strokeStyle = "#65c7ff55";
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

function drawParticles() {
  particles.forEach(particle => {
    ctx.globalAlpha = particle.life;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
    ctx.fill();

    particle.x += particle.dx;
    particle.y += particle.dy;
    particle.life -= 0.025;
  });

  ctx.globalAlpha = 1;
  particles = particles.filter(particle => particle.life > 0);
}

function drawLevelLabel() {
  ctx.fillStyle = "#ffffffbb";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`LEVEL ${level + 1} • ${levels[level].name}`, 18, 25);
}

function draw() {
  drawBackground();
  drawLevelLabel();
  drawCoins();
  drawObstacles();
  drawParticles();
  drawPlayer();
}

function getDirection() {
  let dx = 0;
  let dy = 0;

  if (keys.ArrowLeft || keys.a || touchDirections.has("left")) dx--;
  if (keys.ArrowRight || keys.d || touchDirections.has("right")) dx++;
  if (keys.ArrowUp || keys.w || touchDirections.has("up")) dy--;
  if (keys.ArrowDown || keys.s || touchDirections.has("down")) dy++;

  if (dx && dy) {
    dx *= 0.7071;
    dy *= 0.7071;
  }

  return { dx, dy };
}

function updatePlayer(delta) {
  const direction = getDirection();
  const step = Math.min(delta / 16.67, 2);

  player.x += direction.dx * player.speed * step;
  player.y += direction.dy * player.speed * step;

  player.x = Math.max(player.radius + 5,
    Math.min(canvas.width - player.radius - 5, player.x));

  player.y = Math.max(player.radius + 5,
    Math.min(canvas.height - player.radius - 5, player.y));
}

function updateCoins() {
  const magnetRange = levels[level].magnet;

  coins.forEach(coin => {
    if (coin.collected) return;

    const dx = player.x - coin.x;
    const dy = player.y - coin.y;
    const distance = Math.hypot(dx, dy);

    if (magnetActive && distance < magnetRange) {
      coin.x += (dx / Math.max(distance, 1)) * 2.8;
      coin.y += (dy / Math.max(distance, 1)) * 2.8;
    }

    if (distance < player.radius + coin.radius + 4) {
      collectCoin(coin);
    }
  });
}

function updateObstacles(delta) {
  const step = Math.min(delta / 16.67, 2);

  obstacles.forEach(obstacle => {
    obstacle.x += obstacle.dx * step;
    obstacle.y += obstacle.dy * step;

    if (obstacle.x < obstacle.radius ||
        obstacle.x > canvas.width - obstacle.radius) {
      obstacle.dx *= -1;
    }

    if (obstacle.y < obstacle.radius ||
        obstacle.y > canvas.height - obstacle.radius) {
      obstacle.dy *= -1;
    }

    const distance = Math.hypot(
      player.x - obstacle.x,
      player.y - obstacle.y
    );

    if (distance < player.radius + obstacle.radius && invincibleTimer <= 0) {
      lives--;
      invincibleTimer = 1000;
      playSound(160, 0.2);

      createParticles(player.x, player.y, "#ff647e", 15);
      updateHUD();

      const angle = Math.atan2(
        player.y - obstacle.y,
        player.x - obstacle.x
      );

      player.x += Math.cos(angle) * 32;
      player.y += Math.sin(angle) * 32;

      if (lives <= 0) {
        loseGame();
      }
    }
  });
}

function update(delta) {
  totalTime += delta;

  if (invincibleTimer > 0) {
    invincibleTimer -= delta;
  }

  if (magnetActive) {
    magnetTimer -= delta;

    if (magnetTimer <= 0) {
      magnetActive = false;
    }
  }

  updatePlayer(delta);
  updateCoins();
  updateObstacles(delta);
}

function gameLoop(timestamp) {
  if (!running || paused) return;

  const delta = lastTime ? Math.min(timestamp - lastTime, 40) : 16.67;
  lastTime = timestamp;

  update(delta);
  draw();

  if (running && !paused) {
    animationId = requestAnimationFrame(gameLoop);
  }
}

function activateMagnet() {
  if (!running || paused || magnetActive) return;

  magnetActive = true;
  magnetTimer = 5000;

  playSound(850, 0.15);
}

function togglePause() {
  if (!running) return;

  paused = !paused;

  if (paused) {
    cancelAnimationFrame(animationId);

    overlayEmoji.textContent = "⏸️";
    overlayTitle.textContent = "GAME PAUSED";
    overlayMessage.textContent = "Take a break! Your adventure is waiting.";
    mainBtn.textContent = "RESUME ▶";
    mainBtn.onclick = togglePause;

    overlay.classList.remove("hidden");
  } else {
    overlay.classList.add("hidden");
    lastTime = 0;
    animationId = requestAnimationFrame(gameLoop);
  }
}

window.addEventListener("keydown", event => {
  const validKeys = [
    "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
    "w", "a", "s", "d", "W", "A", "S", "D", " "
  ];

  if (validKeys.includes(event.key)) {
    event.preventDefault();
  }

  keys[event.key] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key] = false;
});

document.querySelectorAll(".move-btn").forEach(button => {
  const direction = button.dataset.direction;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    touchDirections.add(direction);
    button.setPointerCapture(event.pointerId);
  });

  const release = () => touchDirections.delete(direction);

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

document.getElementById("magnetBtn").addEventListener("click", activateMagnet);
document.getElementById("pauseBtn").addEventListener("click", togglePause);

document.getElementById("soundBtn").addEventListener("click", () => {
  soundOn = !soundOn;
  document.getElementById("soundBtn").textContent = soundOn ? "🔊" : "🔇";
  if (soundOn) playSound(500);
});

mainBtn.addEventListener("click", startGame);

// Draw the game background before the player starts.
draw();
updateHUD();

export const WIDTH = 900;
export const HEIGHT = 520;

export const LEVELS = [
  { target: 10, obstacles: 2, speed: 1.5, magnet: 125, name: "MAGNETIC MEADOW" },
  { target: 15, obstacles: 4, speed: 2.2, magnet: 110, name: "GOLDEN CAVE" },
  { target: 20, obstacles: 6, speed: 3, magnet: 100, name: "CRYSTAL FACTORY" }
];

export const PLAYER_RADIUS = 19;
export const PLAYER_SPEED = 4;
export const MAGNET_DURATION = 5000;
export const INVINCIBLE_DURATION = 1000;

export const state = {
  level: 0,
  score: 0,
  coinsCollected: 0,
  lives: 3,
  running: false,
  paused: false,
  sound: true,
  magnetActive: false,
  magnetTime: 0,
  invincible: 0,
  coins: [],
  obstacles: [],
  particles: [],
  player: {
    x: 450,
    y: 260,
    radius: 19
  }
};

import { WIDTH, HEIGHT } from "./config.js";

export const canvas = document.getElementById("gameCanvas");
export const ctx = canvas.getContext("2d");

canvas.width = WIDTH;
canvas.height = HEIGHT;

export function randomPosition() {
  return {
    x: 40 + Math.random() * (WIDTH - 80),
    y: 40 + Math.random() * (HEIGHT - 80)
  };
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

import { state } from "./state.js";

let audio;

export function playSound(frequency = 500, duration = 0.1) {
  if (!state.sound) return;

  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();

    if (audio.state === "suspended") audio.resume();

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001, audio.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

export const keys = {};
export const touch = new Set();

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)) {
    event.preventDefault();
  }

  keys[key] = true;
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

export function getMovement() {
  let x = 0;
  let y = 0;

  if (keys.arrowleft || keys.a || touch.has("left")) x--;
  if (keys.arrowright || keys.d || touch.has("right")) x++;
  if (keys.arrowup || keys.w || touch.has("up")) y--;
  if (keys.arrowdown || keys.s || touch.has("down")) y++;

  if (x && y) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }

  return { x, y };
}

import { state } from "./state.js";
import { WIDTH, HEIGHT, PLAYER_SPEED, PLAYER_RADIUS } from "./config.js";
import { getMovement } from "./input.js";

export function resetPlayer() {
  state.player.x = WIDTH / 2;
  state.player.y = HEIGHT / 2;
  state.player.radius = PLAYER_RADIUS;
}

export function updatePlayer(delta) {
  const move = getMovement();
  const step = Math.min(delta / 16.67, 2);

  state.player.x += move.x * PLAYER_SPEED * step;
  state.player.y += move.y * PLAYER_SPEED * step;

  const r = state.player.radius;

  state.player.x = Math.max(r + 4, Math.min(WIDTH - r - 4, state.player.x));
  state.player.y = Math.max(r + 4, Math.min(HEIGHT - r - 4, state.player.y));
}

export function drawPlayer(ctx) {
  const p = state.player;

  if (state.invincible > 0 && Math.floor(state.invincible / 100) % 2 === 0) return;

  if (state.magnetActive) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 110, 0, Math.PI * 2);
    ctx.fillStyle = "#60caff12";
    ctx.fill();
    ctx.strokeStyle = "#70caff66";
    ctx.setLineDash([7, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.shadowColor = "#5ccaff";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#42a9ee";
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c3efff";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.font = "24px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🧲", p.x, p.y);
  ctx.restore();
}

import { state } from "./state.js";
import { randomPosition } from "./canvas.js";

export function createCoins(amount) {
  state.coins = [];

  for (let i = 0; i < amount + 4; i++) {
    const pos = randomPosition();
    state.coins.push({
      x: pos.x,
      y: pos.y,
      radius: 11,
      rotation: Math.random() * 6,
      collected: false
    });
  }
}

export function drawCoins(ctx) {
  state.coins.forEach(coin => {
    if (coin.collected) return;

    coin.rotation += 0.025;
    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.rotate(coin.rotation);
    ctx.shadowColor = "#ffd34e";
    ctx.shadowBlur = 13;
    ctx.fillStyle = "#ffc43d";
    ctx.beginPath();
    ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#fff2a5";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#9b6208";
    ctx.font = "bold 14px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 0, 1);
    ctx.restore();
  });
}

import { state } from "./state.js";
import { LEVELS, MAGNET_DURATION } from "./config.js";
import { distance } from "./canvas.js";
import { playSound } from "./audio.js";

export function activateMagnet() {
  if (!state.running || state.paused || state.magnetActive) return;

  state.magnetActive = true;
  state.magnetTime = MAGNET_DURATION;
  playSound(850, 0.15);
}

export function updateMagnet(delta) {
  if (!state.magnetActive) return;

  state.magnetTime -= delta;

  if (state.magnetTime <= 0) {
    state.magnetActive = false;
  }

  const range = LEVELS[state.level].magnet;
  const player = state.player;

  state.coins.forEach(coin => {
    if (coin.collected) return;

    const d = distance(player, coin);

    if (d < range && d > 0) {
      coin.x += ((player.x - coin.x) / d) * 2.7;
      coin.y += ((player.y - coin.y) / d) * 2.7;
    }
  });
}

import { state } from "./state.js";
import { LEVELS, WIDTH, HEIGHT } from "./config.js";
import { randomPosition } from "./canvas.js";

export function createObstacles() {
  state.obstacles = [];

  const settings = LEVELS[state.level];

  for (let i = 0; i < settings.obstacles; i++) {
    const pos = randomPosition();

    state.obstacles.push({
      x: pos.x,
      y: pos.y,
      radius: 21,
      dx: (Math.random() > 0.5 ? 1 : -1) * settings.speed,
      dy: (Math.random() > 0.5 ? 1 : -1) * settings.speed
    });
  }
}

export function updateObstacles(delta) {
  const step = Math.min(delta / 16.67, 2);

  state.obstacles.forEach(o => {
    o.x += o.dx * step;
    o.y += o.dy * step;

    if (o.x < o.radius || o.x > WIDTH - o.radius) o.dx *= -1;
    if (o.y < o.radius || o.y > HEIGHT - o.radius) o.dy *= -1;
  });
}

export function drawObstacles(ctx) {
  state.obstacles.forEach(o => {
    ctx.save();
    ctx.shadowColor = "#ff506e";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#e84f70";
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffb3c1";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", o.x, o.y);
    ctx.restore();
  });
}

import { state } from "./state.js";

export function createParticles(x, y, color = "#ffd34e", amount = 9) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;

    state.particles.push({
      x, y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      life: 1,
      color
    });
  }
}

export function updateParticles() {
  state.particles.forEach(p => {
    p.x += p.dx;
    p.y += p.dy;
    p.life -= 0.025;
  });

  state.particles = state.particles.filter(p => p.life > 0);
}

export function drawParticles(ctx) {
  state.particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.globalAlpha = 1;
}

import { state } from "./state.js";
import { LEVELS } from "./config.js";

const scoreEl = document.getElementById("score");
const coinsEl = document.getElementById("coins");
const livesEl = document.getElementById("lives");
const levelEl = document.getElementById("level");
const bar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");

export function updateHUD() {
  const target = LEVELS[state.level].target;
  const percent = Math.min(100, state.coinsCollected / target * 100);

  scoreEl.textContent = state.score;
  coinsEl.textContent = `${state.coinsCollected}/${target}`;
  livesEl.textContent = state.lives;
  levelEl.textContent = state.level + 1;

  bar.style.width = percent + "%";
  progressText.textContent = Math.floor(percent) + "%";
}


import { state } from "./state.js";
import { LEVELS } from "./config.js";
import { createCoins } from "./coins.js";
import { createObstacles } from "./obstacles.js";
import { resetPlayer } from "./player.js";
import { updateHUD } from "./hud.js";

export function prepareLevel() {
  state.coinsCollected = 0;
  state.lives = 3;
  state.magnetActive = false;
  state.magnetTime = 0;
  state.invincible = 0;
  state.particles = [];

  resetPlayer();
  createCoins(LEVELS[state.level].target);
  createObstacles();
  updateHUD();
}

export function getLevelName() {
  return LEVELS[state.level].name;
}

export function getTarget() {
  return LEVELS[state.level].target;
}

import { state } from "./state.js";
import { distance } from "./canvas.js";
import { playSound } from "./audio.js";
import { createParticles } from "./particles.js";
import { updateHUD } from "./hud.js";
import { getTarget } from "./levels.js";

export function checkCollisions(onLevelComplete, onGameOver) {
  const player = state.player;

  state.coins.forEach(coin => {
    if (coin.collected) return;

    if (distance(player, coin) < player.radius + coin.radius + 3) {
      coin.collected = true;
      state.coinsCollected++;
      state.score += 10;

      createParticles(coin.x, coin.y);
      playSound(700, 0.08);
      updateHUD();

      if (state.coinsCollected >= getTarget()) {
        onLevelComplete();
      }
    }
  });

  if (state.invincible > 0) return;

  for (const obstacle of state.obstacles) {
    if (distance(player, obstacle) < player.radius + obstacle.radius) {
      state.lives--;
      state.invincible = 1000;

      createParticles(player.x, player.y, "#ff657f", 14);
      playSound(160, 0.18);
      updateHUD();

      const dx = player.x - obstacle.x;
      const dy = player.y - obstacle.y;
      const d = Math.hypot(dx, dy) || 1;

      player.x += dx / d * 32;
      player.y += dy / d * 32;

      if (state.lives <= 0) onGameOver();
      break;
    }
  }
}

import { ctx } from "./canvas.js";
import { WIDTH, HEIGHT } from "./config.js";
import { state } from "./state.js";
import { drawPlayer } from "./player.js";
import { drawCoins } from "./coins.js";
import { drawObstacles } from "./obstacles.js";
import { drawParticles } from "./particles.js";
import { getLevelName } from "./levels.js";

export function renderGame() {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#19345a");
  gradient.addColorStop(1, "#101b35");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = "#ffffff0b";
  for (let x = 0; x < WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y < HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#ffffffbb";
  ctx.font = "bold 14px Arial";
  ctx.fillText(`LEVEL ${state.level + 1} • ${getLevelName()}`, 18, 25);

  drawCoins(ctx);
  drawObstacles(ctx);
  drawParticles(ctx);
  drawPlayer(ctx);
}

import { state } from "./state.js";
import { updatePlayer } from "./player.js";
import { updateObstacles } from "./obstacles.js";
import { updateMagnet } from "./magnet.js";
import { updateParticles } from "./particles.js";
import { renderGame } from "./renderer.js";
import { checkCollisions } from "./collision.js";

let frame = null;
let lastTime = 0;

function update(delta, callbacks) {
  updatePlayer(delta);
  updateObstacles(delta);
  updateMagnet(delta);

  if (state.invincible > 0) {
    state.invincible -= delta;
  }

  updateParticles();

  checkCollisions(
    callbacks.onLevelComplete,
    callbacks.onGameOver
  );
}

function animate(timestamp, callbacks) {
  if (!state.running || state.paused) return;

  const delta = lastTime
    ? Math.min(timestamp - lastTime, 40)
    : 16.67;

  lastTime = timestamp;

  update(delta, callbacks);
  renderGame();

  if (state.running && !state.paused) {
    frame = requestAnimationFrame(t => animate(t, callbacks));
  }
}

export function startLoop(callbacks) {
  cancelAnimationFrame(frame);
  lastTime = 0;
  frame = requestAnimationFrame(t => animate(t, callbacks));
}

export function stopLoop() {
  cancelAnimationFrame(frame);
}


import { touch } from "./input.js";
import { activateMagnet } from "./magnet.js";

document.querySelectorAll("[data-dir]").forEach(button => {
  const direction = button.dataset.dir;

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    touch.add(direction);
    button.setPointerCapture(event.pointerId);
  });

  const release = () => touch.delete(direction);

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});

document.getElementById("magnetBtn")
  .addEventListener("click", activateMagnet);

export function clearControls() {
  touch.clear();
}

import { state } from "./state.js";
import { prepareLevel } from "./levels.js";
import { updateHUD } from "./hud.js";
import { startLoop, stopLoop } from "./loop.js";
import { renderGame } from "./renderer.js";
import { playSound } from "./audio.js";
import { clearControls } from "./controls.js";

const overlay = document.getElementById("overlay");
const emoji = document.getElementById("overlayEmoji");
const title = document.getElementById("overlayTitle");
const message = document.getElementById("overlayMessage");
const mainBtn = document.getElementById("mainBtn");

function showScreen(icon, heading, description, button, action) {
  state.running = false;
  state.paused = false;
  stopLoop();
  clearControls();

  emoji.textContent = icon;
  title.textContent = heading;
  message.textContent = description;
  mainBtn.textContent = button;
  mainBtn.onclick = action;

  overlay.classList.remove("hidden");
}

function startLevel() {
  prepareLevel();
  state.running = true;
  state.paused = false;
  overlay.classList.add("hidden");
  startLoop(callbacks);
}

function startGame() {
  state.level = 0;
  state.score = 0;
  prepareLevel();
  startLevel();
  playSound(600);
}

function nextLevel() {
  if (state.level < 2) {
    state.level++;

    showScreen(
      "🌟",
      `LEVEL ${state.level} COMPLETE!`,
      "Fantastic! Get ready for the next magnetic challenge.",
      "NEXT LEVEL ▶",
      startLevel
    );

    playSound(800, 0.2);
  } else {
    showScreen(
      "🏆",
      "YOU ARE A CHAMPION!",
      `You completed all 3 levels! Your final score is ${state.score}.`,
      "PLAY AGAIN ↻",
      startGame
    );

    playSound(950, 0.3);
  }
}

function gameOver() {
  showScreen(
    "💔",
    "GAME OVER",
    `Your final score is ${state.score}. Try again!`,
    "RESTART ↻",
    startGame
  );
}

const callbacks = {
  onLevelComplete: nextLevel,
  onGameOver: gameOver
};

document.getElementById("pauseBtn").addEventListener("click", () => {
  if (!state.running) return;

  state.paused = !state.paused;

  if (state.paused) {
    stopLoop();
    showScreen(
      "⏸️",
      "GAME PAUSED",
      "Your adventure is waiting!",
      "RESUME ▶",
      () => {
        state.paused = false;
        state.running = true;
        overlay.classList.add("hidden");
        startLoop(callbacks);
      }
    );
  } else {
    overlay.classList.add("hidden");
    startLoop(callbacks);
  }
});

document.getElementById("soundBtn").addEventListener("click", event => {
  state.sound = !state.sound;
  event.currentTarget.textContent = state.sound ? "🔊" : "🔇";
  if (state.sound) playSound(500);
});

mainBtn.onclick = startGame;
updateHUD();
renderGame();
