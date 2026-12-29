import { Player, PLAYER_STATE } from './player.js';
import { Guard, GUARD_STATE } from './guard.js';
import { GameMap } from './map.js';
import { Renderer } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const menuOverlay = document.getElementById('menu-overlay');
const gameContainer = document.getElementById('game-container');
const panels = document.querySelectorAll('.menu-panel');

const objectiveStatusEl = document.getElementById('objective-status');
const alertStatusEl = document.getElementById('alert-status');
const alertMeterFillEl = document.getElementById('alert-meter-fill');
const decoyCountEl = document.getElementById('decoy-count');
const livesDisplayEl = document.getElementById('lives-display');
const coinCountEl = document.getElementById('coin-count');
const timerDisplayEl = document.getElementById('timer-display');

// Persistent coin balance & claimed reward IDs (prevents duplicate rewards)
let totalCoins = Number(localStorage.getItem('shadowProtocolCoins') || 0);
const claimedRewards = new Set(JSON.parse(localStorage.getItem('shadowProtocolClaimedRewards') || '[]'));

function awardCoinsOnce(rewardId, amount) {
  if (claimedRewards.has(rewardId)) return false;
  claimedRewards.add(rewardId);
  totalCoins += amount;
  localStorage.setItem('shadowProtocolCoins', String(totalCoins));
  localStorage.setItem('shadowProtocolClaimedRewards', JSON.stringify([...claimedRewards]));
  coinCountEl.textContent = totalCoins;
  return true;
}

coinCountEl.textContent = totalCoins;
const statusOverlay = document.getElementById('status-overlay');
const statusTitleEl = document.getElementById('status-title');
const statusMessageEl = document.getElementById('status-message');
const btnStatusResume = document.getElementById('btn-status-resume');
const btnStatusNext = document.getElementById('btn-status-next');

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${mins}:${rem}`;
}

function updateTimerHUD() {
  timerDisplayEl.textContent = formatTime(timeRemaining);
  timerDisplayEl.classList.toggle('warning', timeRemaining <= 30 && timeRemaining > 15);
  timerDisplayEl.classList.toggle('danger', timeRemaining <= 15);
}

function showStatusOverlay(mode, message = '') {
  isPaused = mode === 'paused';
  isRunning = false;
  isEnded = mode === 'gameover' || mode === 'victory';

  statusTitleEl.textContent =
    mode === 'paused' ? 'PAUSED' : mode === 'victory' ? 'MISSION COMPLETE!' : 'GAME OVER';
  statusTitleEl.style.color =
    mode === 'victory' ? '#34d399' : mode === 'gameover' ? '#ef4444' : '#facc15';
  statusMessageEl.textContent = message;

  btnStatusResume.classList.toggle('hidden', mode !== 'paused');
  btnStatusNext.classList.toggle('hidden', mode !== 'victory' || currentLevel >= 5);
  statusOverlay.classList.remove('hidden');
}

function togglePause() {
  if (isEnded || !gameContainer || gameContainer.classList.contains('hidden')) return;
  if (isPaused) {
    isPaused = false;
    isRunning = true;
    statusOverlay.classList.add('hidden');
    lastTime = performance.now();
  } else if (isRunning) {
    showStatusOverlay('paused', `Level ${currentLevel}: ${map.levelName}`);
  }
}

function updateLivesHUD() {
  const full = '❤️'.repeat(Math.max(0, player.lives));
  const empty = '🖤'.repeat(Math.max(0, player.maxLives - player.lives));
  livesDisplayEl.textContent = full + empty;
}

let isRunning = false;
let isPaused = false;
let isEnded = false;
let timeRemaining = 90;
let currentLevel = 1;
let map = new GameMap();
let player = new Player(80, 520);
let guards = [];
let decoys = [];
const renderer = new Renderer(ctx);

function showPanel(panelId) {
  panels.forEach((p) => p.classList.add('hidden'));
  document.getElementById(panelId).classList.remove('hidden');
}

function startGame(level = 1) {
  currentLevel = level;
  map = new GameMap(level);
  player = new Player(map.spawn.x, map.spawn.y);
  guards = map.guardWaypoints.map((wp) => new Guard(wp));
  decoys = [];
  timeRemaining = map.timeLimit;
  isPaused = false;
  isEnded = false;
  statusOverlay.classList.add('hidden');

  objectiveStatusEl.textContent =
    level === 1
      ? 'Training: Move (WASD), Hide in Bush (C), Collect Relic!'
      : `${map.levelName}: Collect Forest Relic`;
  alertStatusEl.textContent = 'UNDETECTED';
  alertMeterFillEl.style.width = '0%';
  decoyCountEl.textContent = player.decoys;
  updateLivesHUD();
  updateTimerHUD();

  menuOverlay.classList.add('hidden');
  gameContainer.classList.remove('hidden');
  isRunning = true;
  lastTime = performance.now();
}

function throwDecoy() {
  if (!isRunning || player.decoys <= 0) return;
  player.decoys -= 1;
  decoyCountEl.textContent = player.decoys;
  const dist = 60;
  const dx = player.x + Math.cos(player.angle) * dist;
  const dy = player.y + Math.sin(player.angle) * dist;
  decoys.push({ x: dx, y: dy, radius: 10, maxRadius: 120, alpha: 0.9 });
  for (const guard of guards) {
    guard.hearStimulus(dx, dy, 170);
  }
}

function returnToMenu() {
  isRunning = false;
  isPaused = false;
  isEnded = false;
  statusOverlay.classList.add('hidden');
  gameContainer.classList.add('hidden');
  menuOverlay.classList.remove('hidden');
  showPanel('main-menu');
}

// Menu button bindings
document.getElementById('btn-play').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-levels').addEventListener('click', () => showPanel('levels-screen'));
document.getElementById('btn-instructions').addEventListener('click', () => showPanel('instructions-screen'));
document.getElementById('btn-settings').addEventListener('click', () => showPanel('settings-screen'));
document.getElementById('btn-credits').addEventListener('click', () => showPanel('credits-screen'));
document.getElementById('btn-menu-ingame').addEventListener('click', returnToMenu);
document.getElementById('btn-pause-ingame').addEventListener('click', togglePause);
document.getElementById('btn-restart-ingame').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-status-resume').addEventListener('click', togglePause);
document.getElementById('btn-status-next').addEventListener('click', () => startGame(Math.min(5, currentLevel + 1)));
document.getElementById('btn-status-restart').addEventListener('click', () => startGame(currentLevel));
document.getElementById('btn-status-menu').addEventListener('click', returnToMenu);

document.querySelectorAll('.back-btn').forEach((btn) => {
  btn.addEventListener('click', () => showPanel(btn.dataset.target));
});

document.querySelectorAll('.level-btn').forEach((btn) => {
  btn.addEventListener('click', () => startGame(Number(btn.dataset.level)));
});

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if ((e.code === 'Escape' || e.code === 'KeyP') && !gameContainer.classList.contains('hidden') && !isEnded) {
    togglePause();
  } else if (e.code === 'KeyE' && isRunning) {
    throwDecoy();
  } else if (e.code === 'KeyR' && !gameContainer.classList.contains('hidden')) {
    startGame(currentLevel);
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mobile Touch & Pointer Controls
document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
  const key = btn.dataset.key;
  const press = (e) => {
    e.preventDefault();
    keys[key] = true;
    btn.classList.add('active');
  };
  const release = (e) => {
    e.preventDefault();
    keys[key] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('touchstart', press, { passive: false });
  btn.addEventListener('touchend', release, { passive: false });
  btn.addEventListener('mousedown', press);
  btn.addEventListener('mouseup', release);
  btn.addEventListener('mouseleave', release);
});

document.getElementById('touch-decoy').addEventListener('click', throwDecoy);

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (isRunning) {
    // Countdown timer
    timeRemaining -= dt;
    updateTimerHUD();
    if (timeRemaining <= 0) {
      timeRemaining = 0;
      updateTimerHUD();
      showStatusOverlay('gameover', "Time's up! You ran out of time.");
      requestAnimationFrame(gameLoop);
      return;
    }

    player.update(dt, keys, map);

    const speedMult = Number(document.getElementById('setting-difficulty').value) || 1;
    let highestState = GUARD_STATE.PATROL;

    for (const guard of guards) {
      if (player.state === PLAYER_STATE.RUN) {
        guard.hearStimulus(player.x, player.y, 120);
      }
      guard.update(dt, player, map, speedMult);

      if (guard.state === GUARD_STATE.ALERT) {
        highestState = GUARD_STATE.ALERT;
        if (
          player.invulnerableTimer <= 0 &&
          Math.hypot(guard.x - player.x, guard.y - player.y) < guard.radius + player.radius
        ) {
          player.lives -= 1;
          updateLivesHUD();

          if (player.lives <= 0) {
            alertStatusEl.textContent = 'GAME OVER!';
            alertMeterFillEl.style.width = '100%';
            alertMeterFillEl.style.backgroundColor = '#ef4444';
            showStatusOverlay('gameover', 'You were caught by the forest guards.');
          } else {
            // Respawn player and reset guards to patrol
            player.respawn(map.spawn.x, map.spawn.y);
            guards = map.guardWaypoints.map((wp) => new Guard(wp));
            decoys = [];
            alertStatusEl.textContent = `HIT! ${player.lives} ${player.lives === 1 ? 'life' : 'lives'} left`;
            break;
          }
        }
      } else if (guard.state !== GUARD_STATE.PATROL && highestState !== GUARD_STATE.ALERT) {
        highestState = GUARD_STATE.SUSPICIOUS;
      }
    }

    if (isRunning) {
      const maxSuspicion = guards.reduce((max, g) => Math.max(max, g.suspicion), 0);
      alertMeterFillEl.style.width = `${Math.round(maxSuspicion)}%`;
      alertMeterFillEl.style.backgroundColor =
        highestState === GUARD_STATE.ALERT
          ? '#ef4444'
          : maxSuspicion > 25
          ? '#eab308'
          : '#22c55e';

      alertStatusEl.textContent =
        player.invulnerableTimer > 0
          ? `RESPAWNED (${player.lives} left)`
          : highestState === GUARD_STATE.ALERT
          ? 'ALERT!'
          : highestState === GUARD_STATE.SUSPICIOUS
          ? 'WARNING!'
          : player.isHiding
          ? 'HIDDEN'
          : 'UNDETECTED';
    }

    // Update decoy sound rings
    for (let i = decoys.length - 1; i >= 0; i--) {
      const d = decoys[i];
      d.radius += 140 * dt;
      d.alpha -= 0.9 * dt;
      if (d.alpha <= 0) decoys.splice(i, 1);
    }

    // Coin collection (awarded once per coin ID)
    for (const coin of map.coins) {
      if (!coin.collected && Math.hypot(player.x - coin.x, player.y - coin.y) < player.radius + coin.radius) {
        coin.collected = true;
        awardCoinsOnce(coin.id, coin.value);
      }
    }

    // Key & Locked Door interaction
    for (let i = 0; i < map.keys.length; i++) {
      const k = map.keys[i];
      if (!k.collected && Math.hypot(player.x - k.x, player.y - k.y) < player.radius + k.radius) {
        k.collected = true;
        map.doors.forEach((d) => (d.open = true));
        const earned = awardCoinsOnce(`L${currentLevel}-key-${i}`, 25);
        objectiveStatusEl.textContent = earned
          ? 'Outpost Key Found (+25 coins)! Doors Unlocked'
          : 'Outpost Key Found! Doors Unlocked';
      }
    }

    // Switch & Gate interaction (all switches must be activated)
    for (let i = 0; i < map.switches.length; i++) {
      const sw = map.switches[i];
      if (!sw.activated && Math.hypot(player.x - sw.x, player.y - sw.y) < player.radius + sw.radius) {
        sw.activated = true;
        awardCoinsOnce(`L${currentLevel}-switch-${i}`, 20);
        const allActivated = map.switches.every((s) => s.activated);
        if (allActivated) {
          map.gates.forEach((g) => (g.open = true));
          objectiveStatusEl.textContent = 'Vault Gate Opened! Collect Relic & Treasures';
        } else {
          const remaining = map.switches.filter((s) => !s.activated).length;
          objectiveStatusEl.textContent = `Switch Activated! (${remaining} more to open gate)`;
        }
      }
    }

    // Treasure Collectibles
    for (let i = 0; i < map.collectibles.length; i++) {
      const c = map.collectibles[i];
      if (!c.collected && Math.hypot(player.x - c.x, player.y - c.y) < player.radius + c.radius) {
        c.collected = true;
        const earned = awardCoinsOnce(`L${currentLevel}-treasure-${i}`, 40);
        const collectedCount = map.collectibles.filter((item) => item.collected).length;
        objectiveStatusEl.textContent = `Treasure Found (${collectedCount}/${map.collectibles.length})${earned ? ' +40 coins' : ''}`;
      }
    }

    // Objective collection
    if (
      !map.objective.collected &&
      Math.hypot(player.x - map.objective.x, player.y - map.objective.y) < player.radius + map.objective.radius
    ) {
      map.objective.collected = true;
      player.hasObjective = true;
      const earned = awardCoinsOnce(`L${currentLevel}-relic`, 50);
      const allTreasures = map.collectibles.every((c) => c.collected);
      objectiveStatusEl.textContent = allTreasures
        ? `Relic Collected${earned ? ' (+50 coins)' : ''}! Reach Extraction Portal`
        : 'Relic Collected! Find remaining Treasures';
    }

    // Extraction check (requires Relic + all Treasures)
    const allTreasures = map.collectibles.every((c) => c.collected);
    if (
      player.hasObjective &&
      allTreasures &&
      Math.hypot(player.x - map.extraction.x, player.y - map.extraction.y) < player.radius + map.extraction.radius
    ) {
      const earned = awardCoinsOnce(`L${currentLevel}-complete`, 100);
      objectiveStatusEl.textContent = 'MISSION COMPLETE!';
      showStatusOverlay(
        'victory',
        `Cleared ${map.levelName} (${formatTime(timeRemaining)} left). ${earned ? '+100 bonus coins!' : 'Level bonus already claimed.'}`
      );
    }

    renderer.render(map, player, guards, decoys);
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
