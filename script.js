document.addEventListener('DOMContentLoaded', () => {
  const startScreen = document.getElementById('start-screen');
  const gameScreen = document.getElementById('game-screen');
  const endScreen = document.getElementById('end-screen');
  const startButton = document.getElementById('start-button');
  const restartButton = document.getElementById('restart-button');
  const inhaleBtn = document.getElementById('inhale-btn');
  const exhaleBtn = document.getElementById('exhale-btn');
  const oxygenBar = document.getElementById('oxygen-bar');
  const breathIndicator = document.getElementById('breath-indicator');
  const player = document.getElementById('player');
  const gameArea = document.getElementById('game-area');

  let oxygen = 100;
  let distance = 0;
  let pauses = 0;
  let durations = [];
  let lastBreathTimestamp = null;
  let baseSpeed = 2;
  let gameInterval = null;
  let obstacleInterval = null;
  let paused = false;
  let endTimeout = null;

  function computeRegularity() {
    if (durations.length < 2) {
      return 1;
    }
    const mean = durations.reduce((a, b) => a + b, 0) / durations.length;
    const variance = durations.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / durations.length;
    const stdev = Math.sqrt(variance);
    const reg = Math.max(0, 1 - stdev / mean);
    return reg;
  }

  function updateOxygen(change) {
    oxygen += change;
    if (oxygen > 100) oxygen = 100;
    if (oxygen <= 0) {
      if (!paused) {
        pauses += 1;
      }
      oxygen = 0;
      paused = true;
    } else {
      if (paused) {
        paused = false;
      }
    }
    oxygenBar.style.width = oxygen + '%';
  }

  function inhale() {
    breathIndicator.style.transform = 'scale(1.3)';
    updateOxygen(15);
    recordBreath();
    setTimeout(() => {
      breathIndicator.style.transform = 'scale(1)';
    }, 500);
  }

  function exhale() {
    breathIndicator.style.transform = 'scale(0.7)';
    updateOxygen(15);
    recordBreath();
    setTimeout(() => {
      breathIndicator.style.transform = 'scale(1)';
    }, 500);
  }

  function recordBreath() {
    const now = performance.now();
    if (lastBreathTimestamp !== null) {
      const dt = now - lastBreathTimestamp;
      durations.push(dt);
      // limit durations array length
      if (durations.length > 20) {
        durations.shift();
      }
    }
    lastBreathTimestamp = now;
  }

  function spawnObstacle() {
    const obstacle = document.createElement('div');
    obstacle.classList.add('obstacle');
    // Start at right edge
    obstacle.style.left = gameArea.offsetWidth + 'px';
    obstacle.style.bottom = '10px';
    gameArea.appendChild(obstacle);
  }

  function moveObstacles(speed) {
    const obstacles = Array.from(document.querySelectorAll('.obstacle'));
    obstacles.forEach(ob => {
      const left = parseFloat(ob.style.left);
      ob.style.left = (left - speed * 4) + 'px';
      // collision detection
      const playerRect = player.getBoundingClientRect();
      const obRect = ob.getBoundingClientRect();
      if (
        playerRect.left < obRect.left + obRect.width &&
        playerRect.left + playerRect.width > obRect.left &&
        playerRect.top < obRect.top + obRect.height &&
        playerRect.height + playerRect.top > obRect.top
      ) {
        ob.remove();
        updateOxygen(-20);
      } else if (obRect.right < gameArea.getBoundingClientRect().left) {
        ob.remove();
      }
    });
  }

  function gameLoop() {
    // decrease oxygen gradually
    updateOxygen(-0.2);
    // compute regularity
    const reg = computeRegularity();
    const speedFactor = 1 + reg; // between 1 and 2
    const speed = baseSpeed * speedFactor;

    if (!paused) {
      distance += speed;
    }
    moveObstacles(speed);
    // If distance threshold reached, end game
    if (distance >= 2000) {
      endGame();
    }
  }

  function startGame() {
    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    // reset stats
    oxygen = 100;
    distance = 0;
    pauses = 0;
    durations = [];
    lastBreathTimestamp = null;
    paused = false;
    // clear existing obstacles
    document.querySelectorAll('.obstacle').forEach(o => o.remove());
    oxygenBar.style.width = '100%';
    // start loops
    clearInterval(gameInterval);
    clearInterval(obstacleInterval);
    if (endTimeout) {
      clearTimeout(endTimeout);
    }
    gameInterval = setInterval(gameLoop, 50);
    obstacleInterval = setInterval(spawnObstacle, 2000);
    // automatically end after 60 seconds to show stats
    endTimeout = setTimeout(() => {
      endGame();
    }, 60000);
  }

  function endGame() {
    clearInterval(gameInterval);
    clearInterval(obstacleInterval);
    if (endTimeout) {
      clearTimeout(endTimeout);
    }
    gameScreen.classList.add('hidden');
    endScreen.classList.remove('hidden');
    // compute regularity score percent
    const reg = computeRegularity();
    const regPercent = Math.round(reg * 100);
    document.getElementById('distance-stat').textContent = Math.round(distance) + ' px';
    document.getElementById('regularity-stat').textContent = regPercent + '%';
    document.getElementById('pauses-stat').textContent = pauses;
  }

  startButton.addEventListener('click', startGame);
  restartButton.addEventListener('click', startGame);
  inhaleBtn.addEventListener('click', inhale);
  exhaleBtn.addEventListener('click', exhale);

  document.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      inhale();
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      exhale();
    }
  });
});
