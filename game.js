import { GameEngine } from './src/engine.js';

const canvas = document.getElementById('game-canvas');
const scoreEl = document.getElementById('score');
const playerHpEl = document.getElementById('player-hp');
const bossNameEl = document.getElementById('boss-name');
const bossPhaseEl = document.getElementById('boss-phase');
const bossHpFillEl = document.getElementById('boss-hp-fill');

const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlaySubtitleEl = document.getElementById('overlay-subtitle');
const overlayStatsEl = document.getElementById('overlay-stats');
const startBtn = document.getElementById('start-btn');

let lastState = null;
let lastMaxHp = 0;

function renderHpPips(hp, maxHp) {
  if (maxHp !== lastMaxHp) {
    lastMaxHp = maxHp;
    playerHpEl.innerHTML = '';
    for (let i = 0; i < maxHp; i++) {
      const pip = document.createElement('span');
      pip.className = 'hp-pip';
      playerHpEl.appendChild(pip);
    }
  }
  const pips = playerHpEl.children;
  for (let i = 0; i < pips.length; i++) {
    pips[i].classList.toggle('empty', i >= hp);
  }
}

function updateOverlay(state, score) {
  if (state === lastState) return;
  lastState = state;

  if (state === 'playing') {
    overlayEl.classList.add('hidden');
    return;
  }

  overlayEl.classList.remove('hidden');

  if (state === 'menu') {
    overlayTitleEl.textContent = 'BOSS PATTERN';
    overlaySubtitleEl.textContent = 'Dodge the bullet patterns and break the core.';
    overlayStatsEl.classList.add('hidden');
    startBtn.textContent = 'START GAME';
  } else if (state === 'paused') {
    overlayTitleEl.textContent = 'PAUSED';
    overlaySubtitleEl.textContent = 'Press P or click below to resume.';
    overlayStatsEl.textContent = `Score: ${score}`;
    overlayStatsEl.classList.remove('hidden');
    startBtn.textContent = 'RESUME';
  } else if (state === 'victory') {
    overlayTitleEl.textContent = 'BOSS DEFEATED';
    overlaySubtitleEl.textContent = 'All patterns cleared.';
    overlayStatsEl.textContent = `Final Score: ${score}`;
    overlayStatsEl.classList.remove('hidden');
    startBtn.textContent = 'PLAY AGAIN';
  } else if (state === 'gameover') {
    overlayTitleEl.textContent = 'GAME OVER';
    overlaySubtitleEl.textContent = 'Hit by a pattern. Try again!';
    overlayStatsEl.textContent = `Score: ${score}`;
    overlayStatsEl.classList.remove('hidden');
    startBtn.textContent = 'RETRY';
  }
}

const engine = new GameEngine(canvas, {
  onUpdate(snapshot) {
    scoreEl.textContent = snapshot.score.toLocaleString();
    bossNameEl.textContent = snapshot.bossName;
    bossPhaseEl.textContent = `PHASE ${snapshot.bossPhase}`;
    const hpPct = (snapshot.bossHp / snapshot.bossMaxHp) * 100;
    bossHpFillEl.style.width = `${Math.max(0, Math.min(100, hpPct))}%`;
    renderHpPips(snapshot.playerHp, snapshot.playerMaxHp);
    updateOverlay(snapshot.state, snapshot.score);
  },
});

startBtn.addEventListener('click', () => {
  if (engine.state === 'paused') {
    engine.togglePause();
  } else {
    engine.start();
  }
});

engine.startLoop();
