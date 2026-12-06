
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const canvas = $("gameCanvas");
  const ctx = canvas.getContext("2d");

  const overlay = $("overlay");
  const overlayEmoji = $("overlayEmoji");
  const overlayTitle = $("overlayTitle");
  const overlayMessage = $("overlayMessage");

  const mainBtn = $("mainBtn");
  const pauseBtn = $("pauseBtn");
  const magnetBtn = $("magnetBtn");
  const soundBtn = $("soundBtn");

  const scoreEl = $("score");
  const coinsEl = $("coins");
  const livesEl = $("lives");
  const levelEl = $("level");
  const progressBar = $("progressBar");
  const progressText = $("progressText");

  const W = canvas.width;
  const H = canvas.height;

  const levels = [
    { target: 10, obstacles: 2, speed: 1.2 },
    { target: 15, obstacles: 4, speed: 1.6 },
    { target: 20, obstacles: 6, speed: 2 }
  ];

  let level = 0;
  let score = 0;
  let collected = 0;
  let lives = 3;

  let running = false;
  let paused = false;
  let soundOn = true;
  let magnetOn = false;
  let magnetTime = 0;
  let invincible = 0;

  let coins = [];
  let obstacles = [];
  let keys = {};
  let directions = new Set();

  let animationFrame = 0;
  let lastTime = 0;
  let audio = null;
  let mainAction = startGame;

  const player = {
    x: W / 2,
    y: H / 2,
    radius: 19,
    speed: 4
  };

  // SOUND
  function playSound(freq = 500) {
    if (!soundOn) return;

    try {
      const AudioClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioClass) return;

      if (!audio) audio = new AudioClass();

      if (audio.state === "suspended") audio.resume();

      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.frequency.value = freq;
      gain.gain.value = 0.05;

      oscillator.start();
      oscillator.stop(audio.currentTime + 0.12);
    } catch (error) {
      console.log("Audio unavailable");
    }
  }

  // HUD
  function updateHUD() {
    const target = levels[level].target;
    const percent = Math.min(100, collected / target * 100);

    scoreEl.textContent = score;
    coinsEl.textContent = `${collected}/${target}`;
    livesEl.textContent = lives;
    levelEl.textContent = level + 1;

    progressBar.style.width = percent + "%";
    progressText.textContent = Math.floor(percent) + "%";
  }

  // RANDOM POSITION
  function randomPosition() {
    return {
      x: 35 + Math.random() * (W - 70),
      y: 45 + Math.random() * (H - 90)
    };
  }

  // CREATE LEVEL
  function createLevel() {
    coins = [];
    obstacles = [];
    collected = 0;
    lives = 3;

    magnetOn = false;
    magnetTime = 0;
    invincible = 0;

    magnetBtn.textContent = "🧲 MAGNET";

    player.x = W / 2;
    player.y = H / 2;

    for (let i = 0; i < levels[level].target + 5; i++) {
      const p = randomPosition();

      coins.push({
        x: p.x,
        y: p.y,
        radius: 10,
        collected: false
      });
    }

    for (let i = 0; i < levels[level].obstacles; i++) {
      const p = randomPosition();

      obstacles.push({
        x: p.x,
        y: p.y,
        radius: 21,
        dx: Math.random() > 0.5
          ? levels[level].speed
          : -levels[level].speed,
        dy: Math.random() > 0.5
          ? levels[level].speed
          : -levels[level].speed
      });
    }

    directions.clear();
    keys = {};
    updateHUD();
  }

  // SCREEN
  function showScreen(icon, title, message, buttonText, action) {
    running = false;
    paused = false;

    cancelAnimationFrame(animationFrame);
    directions.clear();

    overlayEmoji.textContent = icon;
    overlayTitle.textContent = title;
    overlayMessage.textContent = message;
    mainBtn.textContent = buttonText;

    mainAction = action;
    overlay.classList.remove("hidden");

    pauseBtn.textContent = "Ⅱ PAUSE";
  }

  // START
  function startGame() {
    level = 0;
    score = 0;
    startLevel();
    playSound(600);
  }

  function startLevel() {
    cancelAnimationFrame(animationFrame);

    createLevel();

    running = true;
    paused = false;

    overlay.classList.add("hidden");
    pauseBtn.textContent = "Ⅱ PAUSE";

    lastTime = 0;
    animationFrame = requestAnimationFrame(gameLoop);
  }

  // NEXT LEVEL
  function nextLevel() {
    if (!running) return;

    running = false;

    if (level < levels.length - 1) {
      level++;

      showScreen(
        "🌟",
        "LEVEL COMPLETE!",
        "Super! You collected all the required coins.",
        "NEXT LEVEL ▶",
        startLevel
      );
    } else {
      showScreen(
        "🏆",
        "YOU WON!",
        "All three levels completed! Score: " + score,
        "PLAY AGAIN ↻",
        startGame
      );
    }

    playSound(850);
  }

  // GAME OVER
  function gameOver() {
    showScreen(
      "💔",
      "GAME OVER",
      "Your score is " + score + ". Try again!",
      "RESTART ↻",
      startGame
    );
  }

  // MAIN BUTTON
  mainBtn.addEventListener("click", event => {
    event.preventDefault();
    if (typeof mainAction === "function") {
      mainAction();
    }
  });

  // PAUSE / RESUME
  function resumeGame() {
    if (!paused) return;

    paused = false;
    running = true;

    overlay.classList.add("hidden");
    pauseBtn.textContent = "Ⅱ PAUSE";

    lastTime = 0;
    animationFrame = requestAnimationFrame(gameLoop);
  }

  function pauseGame() {
    if (paused) {
      resumeGame();
      return;
    }

    if (!running) return;

    running = false;
    paused = true;

    cancelAnimationFrame(animationFrame);
    directions.clear();

    overlayEmoji.textContent = "⏸️";
    overlayTitle.textContent = "GAME PAUSED";
    overlayMessage.textContent = "Press resume to continue.";
    mainBtn.textContent = "RESUME ▶";

    mainAction = resumeGame;

    overlay.classList.remove("hidden");
    pauseBtn.textContent = "▶ RESUME";
  }

  pauseBtn.addEventListener("click", event => {
    event.preventDefault();
    pauseGame();
  });

  // MAGNET
  function activateMagnet() {
    if (!running || paused || magnetOn) return;

    magnetOn = true;
    magnetTime = 5000;

    magnetBtn.textContent = "🧲 ACTIVE!";
    playSound(850);
  }

  magnetBtn.addEventListener("click", event => {
    event.preventDefault();
    activateMagnet();
  });

  // SOUND
  soundBtn.addEventListener("click", event => {
    event.preventDefault();

    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? "🔊" : "🔇";

    if (soundOn) playSound(500);
  });

  // KEYBOARD
  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (
      key.startsWith("arrow") ||
      key === " "
    ) {
      event.preventDefault();
    }

    keys[key] = true;
  });

  window.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
  });

  // MOBILE TOUCH BUTTONS
  document.querySelectorAll("[data-dir]").forEach(button => {
    const direction = button.dataset.dir;

    button.addEventListener("pointerdown", event => {
      event.preventDefault();

      if (!running || paused) return;

      directions.add(direction);

      if (button.setPointerCapture) {
        button.setPointerCapture(event.pointerId);
      }
    });

    function release(event) {
      if (event) event.preventDefault();
      directions.delete(direction);
    }

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
    button.addEventListener("pointerleave", release);
  });

  // PLAYER MOVEMENT
  function movePlayer(step) {
    let dx = 0;
    let dy = 0;

    if (keys.arrowleft || keys.a || directions.has("left")) dx--;
    if (keys.arrowright || keys.d || directions.has("right")) dx++;
    if (keys.arrowup || keys.w || directions.has("up")) dy--;
    if (keys.arrowdown || keys.s || directions.has("down")) dy++;

    if (dx && dy) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }

    player.x += dx * player.speed * step;
    player.y += dy * player.speed * step;

    player.x = Math.max(20, Math.min(W - 20, player.x));
    player.y = Math.max(20, Math.min(H - 20, player.y));
  }

  // MAGNET EFFECT
  function updateMagnet(delta) {
    if (!magnetOn) return;

    magnetTime -= delta;

    if (magnetTime <= 0) {
      magnetOn = false;
      magnetBtn.textContent = "🧲 MAGNET";
      return;
    }

    coins.forEach(coin => {
      if (coin.collected) return;

      const dx = player.x - coin.x;
      const dy = player.y - coin.y;
      const distance = Math.hypot(dx, dy);

      if (distance < 150 && distance > 1) {
        coin.x += dx / distance * 3;
        coin.y += dy / distance * 3;
      }
    });
  }

  // COIN COLLECTION
  function updateCoins() {
    for (const coin of coins) {
      if (coin.collected) continue;

      const distance = Math.hypot(
        player.x - coin.x,
        player.y - coin.y
      );

      if (distance < player.radius + coin.radius) {
        coin.collected = true;
        collected++;
        score += 10;

        playSound(700);
        updateHUD();
      }
    }

    if (collected >= levels[level].target) {
      nextLevel();
    }
  }

  // OBSTACLES
  function updateObstacles(step, delta) {
    if (invincible > 0) invincible -= delta;

    for (const obstacle of obstacles) {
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
        invincible <= 0
      ) {
        lives--;
        invincible = 1200;

        updateHUD();
        playSound(150);

        if (lives <= 0) {
          gameOver();
          return;
        }
      }
    }
  }

  // UPDATE
  function update(delta) {
    const step = Math.min(delta / 16.67, 2);

    movePlayer(step);
    updateMagnet(delta);
    updateCoins();

    if (!running) return;

    updateObstacles(step, delta);
  }

  // BACKGROUND
  function drawBackground() {
    ctx.fillStyle = "#142342";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#ffffff12";
    ctx.lineWidth = 1;

    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    for (let y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  // DRAW COINS
  function drawCoins() {
    coins.forEach(coin => {
      if (coin.collected) return;

      ctx.beginPath();
      ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#ffc83d";
      ctx.fill();

      ctx.strokeStyle = "#fff3a0";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#8b5b0c";
      ctx.font = "bold 13px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", coin.x, coin.y);
    });
  }

  // DRAW OBSTACLES
  function drawObstacles() {
    obstacles.forEach(o => {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#e74d69";
      ctx.fill();

      ctx.strokeStyle = "#ffb1bd";
      ctx.lineWidth = 3;
      ctx.stroke();
    });
  }

  // DRAW PLAYER
  function drawPlayer() {
    if (magnetOn) {
      ctx.beginPath();
      ctx.arc(player.x, player.y, 150, 0, Math.PI * 2);
      ctx.strokeStyle = "#65c7ff88";
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(
      player.x,
      player.y,
      player.radius,
      0,
      Math.PI * 2
    );

    ctx.fillStyle = "#48a8ed";
    ctx.fill();

    ctx.strokeStyle = "#bceaff";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = "23px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🧲", player.x, player.y);
  }

  // DRAW
  function draw() {
    drawBackground();
    drawCoins();
    drawObstacles();
    drawPlayer();

    ctx.fillStyle = "white";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "left";
    ctx.fillText("LEVEL " + (level + 1), 15, 25);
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

    animationFrame = requestAnimationFrame(gameLoop);
  }

  // INITIAL DISPLAY
  updateHUD();
  draw();

  console.log("Coin Magnet ready!");
});
