// Balloon Pop Game - ROF.JS (Enhanced Version)

const balloonsContainer = document.getElementById('balloons-container');
const particlesContainer = document.getElementById('particles-container');
const scoreElement = document.getElementById('score');
const timerElement = document.getElementById('timer');
const levelElement = document.getElementById('level');
const livesElement = document.getElementById('lives');
const comboElement = document.getElementById('combo');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreElement = document.getElementById('final-score');
const highScoreElement = document.getElementById('high-score');
const scoreMessageElement = document.getElementById('score-message');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');

let score = 0;
let highScore = localStorage.getItem('balloonHighScore') || 0;
let timeLeft = 60;
let level = 1;
let lives = 3;
let combo = 0;
let gameRunning = false;
let balloons = [];
let powerUps = [];
let spawnInterval;
let gameInterval;

const balloonColors = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F8B500', '#FF6F61'
];

const balloonEmojis = ['🎈', '🎀', '⭐', '🌟', '💫'];
const powerUpTypes = [
  { type: 'freeze', emoji: '❄️', color: '#00BFFF' },
  { type: 'double', emoji: '2️⃣', color: '#FFD700' },
  { type: 'bomb', emoji: '💣', color: '#FF4500' }
];

function playSound(type) {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  switch(type) {
    case 'pop':
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.1);
      break;
    case 'combo':
      oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.05);
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.15);
      break;
    case 'powerUp':
      oscillator.frequency.setValueAtTime(300, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(900, audioContext.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.2);
      break;
  }
}

function createBalloon() {
  const balloon = document.createElement('div');
  balloon.className = 'balloon';
  
  const color = balloonColors[Math.floor(Math.random() * balloonColors.length)];
  const emoji = balloonEmojis[Math.floor(Math.random() * balloonEmojis.length)];
  const size = 50 + Math.random() * 30;
  const left = Math.random() * 90;
  const speed = 1 + Math.random() * 1.5 + (level * 0.2);
  
  balloon.style.cssText = `
    left: ${left}%;
    width: ${size}px;
    height: ${size * 1.2}px;
    --balloon-color: ${color};
  `;
  
  balloon.innerHTML = `
    <div class="balloon-body" style="background: ${color};">
      <div class="balloon-shine"></div>
      <div class="balloon-rider"></div>
    </div>
    <div class="balloon-string"></div>
    <div class="balloon-emoji">${emoji}</div>
  `;
  
  balloon.dataset.speed = speed;
  balloon.dataset.points = Math.floor(10 + size / 5);
  balloon.dataset.color = color;
  
  balloon.addEventListener('click', (e) => {
    e.stopPropagation();
    popBalloon(balloon);
  });
  
  balloonsContainer.appendChild(balloon);
  balloons.push(balloon);
  
  if (Math.random() < 0.1) {
    createPowerUp(left);
  }
}

function createPowerUp(left) {
  const powerUp = document.createElement('div');
  powerUp.className = 'power-up';
  
  const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
  
  powerUp.style.cssText = `
    left: ${left}%;
    --power-color: ${type.color};
  `;
  
  powerUp.innerHTML = `
    <div class="power-up-body" style="background: ${type.color};">
      <div class="power-up-emoji">${type.emoji}</div>
    </div>
    <div class="power-up-string"></div>
  `;
  
  powerUp.dataset.type = type.type;
  powerUp.dataset.speed = 1.5;
  
  powerUp.addEventListener('click', (e) => {
    e.stopPropagation();
    activatePowerUp(powerUp);
  });
  
  balloonsContainer.appendChild(powerUp);
  powerUps.push(powerUp);
}

function activatePowerUp(powerUp) {
  if (!gameRunning) return;
  
  const type = powerUp.dataset.type;
  playSound('powerUp');
  
  const rect = powerUp.getBoundingClientRect();
  createParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, powerUp.style.getPropertyValue('--power-color'));
  
  switch(type) {
    case 'freeze':
      timeLeft += 10;
      timerElement.textContent = timeLeft;
      showMessage('❄️ +10 שניות!');
      break;
    case 'double':
      score += 50;
      scoreElement.textContent = score;
      showMessage('2️⃣ +50 נקודות!');
      break;
    case 'bomb':
      balloons.forEach(b => {
        const rect = b.getBoundingClientRect();
        createParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, b.dataset.color);
        b.remove();
      });
      const count = balloons.length;
      score += count * 20;
      scoreElement.textContent = score;
      balloons = [];
      showMessage(`💣 +${count * 20} נקודות!`);
      break;
  }
  
  powerUp.remove();
  powerUps = powerUps.filter(p => p !== powerUp);
  checkLevelUp();
}

function showMessage(text) {
  const msg = document.createElement('div');
  msg.className = 'game-message';
  msg.textContent = text;
  msg.style.cssText = `
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 2rem;
    font-weight: bold;
    color: #fff;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    z-index: 100;
    animation: messagePop 1s ease-out forwards;
    pointer-events: none;
  `;
  
  document.getElementById('game-board').appendChild(msg);
  
  setTimeout(() => msg.remove(), 1000);
}

function popBalloon(balloon) {
  if (!gameRunning) return;
  
  const rect = balloon.getBoundingClientRect();
  const points = parseInt(balloon.dataset.points);
  const color = balloon.dataset.color;
  
  combo++;
  const comboMultiplier = Math.min(combo, 5);
  const finalPoints = points * comboMultiplier;
  
  score += finalPoints;
  scoreElement.textContent = score;
  
  if (combo > 1) {
    comboElement.textContent = `x${combo}`;
    comboElement.style.display = 'block';
    playSound('combo');
  } else {
    playSound('pop');
  }
  
  createParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, color);
  
  balloon.remove();
  balloons = balloons.filter(b => b !== balloon);
  
  checkLevelUp();
}

function createParticles(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    const angle = (Math.PI * 2 / 12) * i;
    const velocity = 3 + Math.random() * 4;
    const vx = Math.cos(angle) * velocity;
    const vy = Math.sin(angle) * velocity;
    
    particle.style.cssText = `
      left: ${x}px;
      top: ${y}px;
      background: ${color};
    `;
    
    particle.dataset.vx = vx;
    particle.dataset.vy = vy;
    
    particlesContainer.appendChild(particle);
  }
}

function updateParticles() {
  const particles = particlesContainer.querySelectorAll('.particle');
  particles.forEach(particle => {
    let vx = parseFloat(particle.dataset.vx);
    let vy = parseFloat(particle.dataset.vy);
    vy += 0.2;
    
    const currentLeft = parseFloat(particle.style.left) + vx;
    const currentTop = parseFloat(particle.style.top) + vy;
    
    particle.style.left = currentLeft + 'px';
    particle.style.top = currentTop + 'px';
    particle.style.opacity = parseFloat(particle.style.opacity || 1) - 0.02;
    
    particle.dataset.vx = vx;
    particle.dataset.vy = vy;
    
    if (parseFloat(particle.style.opacity) <= 0) {
      particle.remove();
    }
  });
}

function updateBalloons() {
  const missedZone = document.getElementById('missed-zone');
  const missedRect = missedZone.getBoundingClientRect();
  
  balloons.forEach(balloon => {
    let top = parseFloat(balloon.style.top || -100);
    const speed = parseFloat(balloon.dataset.speed);
    
    top += speed;
    balloon.style.top = top + 'px';
    
    const balloonRect = balloon.getBoundingClientRect();
    
    if (balloonRect.top > missedRect.top) {
      lives--;
      livesElement.textContent = lives;
      combo = 0;
      comboElement.style.display = 'none';
      
      balloon.remove();
      balloons = balloons.filter(b => b !== balloon);
      
      if (lives <= 0) {
        endGame();
      }
    }
  });
  
  powerUps.forEach(powerUp => {
    let top = parseFloat(powerUp.style.top || -100);
    const speed = parseFloat(powerUp.dataset.speed);
    
    top += speed;
    powerUp.style.top = top + 'px';
    
    const powerUpRect = powerUp.getBoundingClientRect();
    
    if (powerUpRect.top > missedRect.top) {
      powerUp.remove();
      powerUps = powerUps.filter(p => p !== powerUp);
    }
  });
}

function checkLevelUp() {
  const newLevel = Math.floor(score / 200) + 1;
  if (newLevel > level) {
    level = newLevel;
    levelElement.textContent = level;
    
    if (timeLeft < 90) {
      timeLeft += 15;
      timerElement.textContent = timeLeft;
    }
    
    showMessage(`🔥 רמה ${level}!`);
  }
}

function startGame() {
  score = 0;
  timeLeft = 60;
  level = 1;
  lives = 3;
  combo = 0;
  balloons = [];
  powerUps = [];
  
  scoreElement.textContent = '0';
  timerElement.textContent = '60';
  levelElement.textContent = '1';
  livesElement.textContent = '3';
  comboElement.style.display = 'none';
  
  balloonsContainer.innerHTML = '';
  particlesContainer.innerHTML = '';
  
  startScreen.classList.add('hidden');
  gameOverScreen.classList.add('hidden');
  
  gameRunning = true;
  
  spawnInterval = setInterval(() => {
    if (gameRunning && balloons.length < 12) {
      createBalloon();
    }
  }, 1000 - (level * 50));
  
  gameInterval = setInterval(() => {
    updateBalloons();
    updateParticles();
  }, 16);
  
  const timerInterval = setInterval(() => {
    if (!gameRunning) {
      clearInterval(timerInterval);
      return;
    }
    
    timeLeft--;
    timerElement.textContent = timeLeft;
    
    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function endGame() {
  gameRunning = false;
  
  clearInterval(spawnInterval);
  clearInterval(gameInterval);
  
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('balloonHighScore', highScore);
  }
  
  finalScoreElement.textContent = score;
  highScoreElement.textContent = highScore;
  
  let message = '';
  if (score < 100) {
    message = 'יש לך עוד הרבה מה לשפר! 💪';
  } else if (score < 300) {
    message = 'טוב! אתה יכול יותר! 🎯';
  } else if (score < 500) {
    message = 'מעולה! עבודה טובה! 🌟';
  } else if (score < 800) {
    message = 'מדהים! כוכב! 🔥';
  } else {
    message = 'אלוף! מעולם! 👑';
  }
  
  scoreMessageElement.textContent = message;
  gameOverScreen.classList.remove('hidden');
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);