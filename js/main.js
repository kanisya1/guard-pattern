import { Player, PLAYER_STATE } from './player.js';
import { Guard, GUARD_STATE } from './guard.js';
import { GameMap } from './map.js';
import { Renderer } from './renderer.js';
import { loadSave, saveGame, resetSave } from './storage.js';
import { sound } from './audio.js';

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

// Unified persistent save state (survives browser refresh)
let saveData = loadSave();
let totalCoins = saveData.coins;
const claimedRewards = new Set(saveData.claimedRewards);

function persistAll() {
  saveData.coins = totalCoins;
  saveData.claimedRewards = [...claimedRewards];
  saveData.completedLevels = [...completedLevels];
  saveData.unlockedLevel = unlockedLevel;
  saveData.daily = dailyState;
  saveData.shop = shopState;
  saveGame(saveData);
}

function awardCoinsOnce(rewardId, amount) {
  if (claimedRewards.has(rewardId)) return false;
  claimedRewards.add(rewardId);
  totalCoins += amount;
  persistAll();
  coinCountEl.textContent = totalCoins;
  return true;
}

coinCountEl.textContent = totalCoins;

// --- Daily Rewards & Character Shop ---
const DAILY_REWARDS = [
  { day: 1, coins: 50, label: '50 Coins' },
  { day: 2, coins: 75, label: '75 Coins' },
  { day: 3, coins: 100, label: '100 Coins' },
  { day: 4, coins: 125, label: '125 Coins' },
  { day: 5, coins: 150, label: '150 Coins' },
  { day: 6, coins: 200, label: '200 Coins' },
  { day: 7, coins: 500, bonusOutfit: 'royal', label: 'SPECIAL: 500 Coins + Royal Outfit!' },
];

const SHOP_ITEMS = [
  { id: 'default', type: 'outfit', name: 'Ranger Cloak', price: 0, color: '#0284c7' },
  { id: 'crimson', type: 'outfit', name: 'Crimson Cloak', price: 100, color: '#991b1b' },
  { id: 'emerald', type: 'outfit', name: 'Emerald Cloak', price: 150, color: '#065f46' },
  { id: 'royal', type: 'outfit', name: 'Royal Shadow', price: 300, color: '#581c87' },
  { id: 'none', type: 'hairstyle', name: 'Default Hood', price: 0, color: '#38bdf8' },
  { id: 'spiky', type: 'hairstyle', name: 'Spiky Hair', price: 80, color: '#0f172a' },
  { id: 'ponytail', type: 'hairstyle', name: 'Ponytail', price: 90, color: '#78350f' },
  { id: 'crown', type: 'hairstyle', name: 'Gold Crown', price: 220, color: '#facc15' },
  { id: 'none', type: 'accessory', name: 'No Accessory', price: 0, color: '#475569' },
  { id: 'mask', type: 'accessory', name: 'Stealth Mask', price: 70, color: '#0f172a' },
  { id: 'goggles', type: 'accessory', name: 'Night Goggles', price: 120, color: '#38bdf8' },
  { id: 'scarf', type: 'accessory', name: 'Golden Scarf', price: 140, color: '#facc15' },
];

const dailyState = saveData.daily;
const shopState = saveData.shop;
let unlockedLevel = saveData.unlockedLevel;
const completedLevels = new Set(saveData.completedLevels);

// Restore saved settings
const settingConesEl = document.getElementById('setting-cones');
const settingSfxEl = document.getElementById('setting-sfx');
const settingDifficultyEl = document.getElementById('setting-difficulty');
settingConesEl.checked = saveData.settings.showCones;
settingSfxEl.checked = saveData.settings.sfx;
settingDifficultyEl.value = saveData.settings.difficulty;
sound.enabled = saveData.settings.sfx;

[settingConesEl, settingSfxEl, settingDifficultyEl].forEach((el) => {
  el.addEventListener('change', () => {
    saveData.settings.showCones = settingConesEl.checked;
    saveData.settings.sfx = settingSfxEl.checked;
    saveData.settings.difficulty = settingDifficultyEl.value;
    sound.enabled = settingSfxEl.checked;
    persistAll();
  });
});

document.getElementById('btn-reset-save').addEventListener('click', () => {
  if (!confirm('Reset all saved coins, unlocked levels, rewards, and purchases?')) return;
  saveData = resetSave();
  totalCoins = 0;
  claimedRewards.clear();
  completedLevels.clear();
  unlockedLevel = 1;
  dailyState.claimed = 0;
  dailyState.lastDate = '';
  shopState.owned = [...saveData.shop.owned];
  shopState.equipped = { ...saveData.shop.equipped };
  coinCountEl.textContent = 0;
  updateLevelButtons();
});

function updateLevelButtons() {
  document.querySelectorAll('.level-btn').forEach((btn) => {
    const lvl = Number(btn.dataset.level);
    const baseText = btn.textContent.replace(/^🔒\s*/, '').replace(/\s*✓$/, '');
    const unlocked = lvl <= unlockedLevel;
    const done = completedLevels.has(lvl);
    btn.disabled = !unlocked;
    btn.textContent = `${unlocked ? '' : '🔒 '}${baseText}${done ? ' ✓' : ''}`;
  });
}

function renderDashboard() {
  const doneCount = completedLevels.size;
  document.getElementById('dash-progress').textContent = `${doneCount} / 5 Levels`;
  document.getElementById('dash-progress-bar').style.width = `${(doneCount / 5) * 100}%`;
  document.getElementById('dash-coins').textContent = totalCoins;
  document.getElementById('dash-unlocked').textContent = `${Math.min(5, unlockedLevel)} / 5`;
  document.getElementById('dash-daily').textContent = `${dailyState.claimed} / 7 Claimed`;

  const findName = (type, id) => (SHOP_ITEMS.find((i) => i.type === type && i.id === id) || { name: id }).name;
  document.getElementById('dash-gear').textContent = [
    findName('outfit', shopState.equipped.outfit),
    findName('hairstyle', shopState.equipped.hairstyle),
    findName('accessory', shopState.equipped.accessory),
  ].join(' · ');

  document.getElementById('dash-levels-list').textContent = [1, 2, 3, 4, 5]
    .map((l) => `L${l}: ${completedLevels.has(l) ? 'Completed' : l <= unlockedLevel ? 'Unlocked' : 'Locked'}`)
    .join(' | ');
}

updateLevelButtons();

function saveDaily() {
  persistAll();
}

function saveShop() {
  persistAll();
}

function renderDailyRewards() {
  const grid = document.getElementById('daily-grid');
  const status = document.getElementById('daily-status');
  const today = new Date().toISOString().slice(0, 10);
  const canClaimToday = dailyState.claimed < 7 && dailyState.lastDate !== today;

  status.textContent =
    dailyState.claimed >= 7
      ? 'All 7 daily rewards claimed!'
      : canClaimToday
      ? `Day ${dailyState.claimed + 1} reward ready to claim!`
      : 'Come back tomorrow for your next reward!';

  grid.innerHTML = '';
  DAILY_REWARDS.forEach((r) => {
    const isClaimed = r.day <= dailyState.claimed;
    const isNext = r.day === dailyState.claimed + 1 && canClaimToday;
    const card = document.createElement('div');
    card.className = `daily-card${r.day === 7 ? ' special' : ''}${isClaimed ? ' claimed' : ''}`;
    card.innerHTML = `<strong>Day ${r.day}</strong><span>${r.label}</span>`;
    const btn = document.createElement('button');
    btn.className = `hud-btn${isNext ? ' primary' : ''}`;
    btn.textContent = isClaimed ? 'Claimed' : isNext ? 'Claim' : 'Locked';
    btn.disabled = !isNext;
    if (isNext) {
      btn.addEventListener('click', () => {
        dailyState.claimed = r.day;
        dailyState.lastDate = today;
        awardCoinsOnce(`daily-day-${r.day}`, r.coins);
        if (r.bonusOutfit && !shopState.owned.includes(`outfit:${r.bonusOutfit}`)) {
          shopState.owned.push(`outfit:${r.bonusOutfit}`);
          saveShop();
        }
        saveDaily();
        renderDailyRewards();
      });
    }
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

function renderShop() {
  document.getElementById('shop-coins').textContent = totalCoins;
  const grid = document.getElementById('shop-grid');
  grid.innerHTML = '';

  SHOP_ITEMS.forEach((item) => {
    const key = `${item.type}:${item.id}`;
    const owned = shopState.owned.includes(key);
    const equipped = shopState.equipped[item.type] === item.id;

    const card = document.createElement('div');
    card.className = 'shop-item';
    card.innerHTML = `<div class="shop-swatch" style="background:${item.color}"></div>
      <strong>${item.name}</strong>
      <span style="color:#94a3b8;text-transform:capitalize">${item.type}</span>`;

    const btn = document.createElement('button');
    btn.className = 'hud-btn';
    if (equipped) {
      btn.textContent = 'Equipped';
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = 'Equip';
      btn.addEventListener('click', () => {
        shopState.equipped[item.type] = item.id;
        saveShop();
        renderShop();
      });
    } else {
      btn.textContent = `Buy (${item.price})`;
      btn.disabled = totalCoins < item.price;
      btn.addEventListener('click', () => {
        if (totalCoins < item.price) return;
        totalCoins -= item.price;
        coinCountEl.textContent = totalCoins;
        shopState.owned.push(key);
        shopState.equipped[item.type] = item.id;
        persistAll();
        renderShop();
      });
    }
    card.appendChild(btn);
    grid.appendChild(card);
  });
}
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
let particles = [];
let stepTimer = 0;
let wasInAlert = false;
const renderer = new Renderer(ctx);

function spawnBurst(x, y, color, count = 8) {
  if (particles.length > 60) return;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 35 + Math.random() * 65;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2.5 + Math.random() * 2,
      alpha: 0.9,
      color,
    });
  }
}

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
  particles = [];
  wasInAlert = false;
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
  updateGadgetHUD();
  updateLivesHUD();
  updateTimerHUD();

  menuOverlay.classList.add('hidden');
  gameContainer.classList.remove('hidden');
  isRunning = true;
  lastTime = performance.now();
}

function updateGadgetHUD() {
  document.getElementById('count-invis').textContent = player.gadgets.invis;
  document.getElementById('count-boost').textContent = player.gadgets.boost;
  document.getElementById('count-radar').textContent = player.gadgets.radar;
}

function useGadget(type) {
  if (!isRunning || player.gadgets[type] <= 0) return;
  player.gadgets[type] -= 1;
  if (type === 'invis') {
    player.invisTimer = 5.0;
    objectiveStatusEl.textContent = 'Invisibility Cloak active (5s)!';
  } else if (type === 'boost') {
    player.speedBoostTimer = 5.0;
    objectiveStatusEl.textContent = 'Speed Boost active (5s, silent sprint)!';
  } else if (type === 'radar') {
    player.radarTimer = 8.0;
    objectiveStatusEl.textContent = 'Guard Radar active (8s)!';
  }
  updateGadgetHUD();
}

function throwDecoy() {
  if (!isRunning || player.decoys <= 0) return;
  player.decoys -= 1;
  decoyCountEl.textContent = player.decoys;
  const dist = 60;
  const dx = player.x + Math.cos(player.angle) * dist;
  const dy = player.y + Math.sin(player.angle) * dist;
  decoys.push({ x: dx, y: dy, radius: 10, maxRadius: 120, alpha: 0.9 });
  sound.playDecoy();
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
document.getElementById('btn-dashboard').addEventListener('click', () => {
  renderDashboard();
  showPanel('dashboard-screen');
});
document.getElementById('btn-levels').addEventListener('click', () => {
  updateLevelButtons();
  showPanel('levels-screen');
});
document.getElementById('dash-btn-daily').addEventListener('click', () => {
  renderDailyRewards();
  showPanel('daily-screen');
});
document.getElementById('dash-btn-shop').addEventListener('click', () => {
  renderShop();
  showPanel('shop-screen');
});
document.getElementById('dash-btn-levels').addEventListener('click', () => {
  updateLevelButtons();
  showPanel('levels-screen');
});
document.getElementById('btn-daily').addEventListener('click', () => {
  renderDailyRewards();
  showPanel('daily-screen');
});
document.getElementById('btn-shop').addEventListener('click', () => {
  renderShop();
  showPanel('shop-screen');
});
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
  } else if (e.code === 'Digit1' && isRunning) {
    useGadget('invis');
  } else if (e.code === 'Digit2' && isRunning) {
    useGadget('boost');
  } else if (e.code === 'Digit3' && isRunning) {
    useGadget('radar');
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
  btn.addEventListener('touchcancel', release, { passive: false });
  btn.addEventListener('mousedown', press);
  btn.addEventListener('mouseup', release);
  btn.addEventListener('mouseleave', release);
});

document.getElementById('touch-decoy').addEventListener('click', throwDecoy);
document.getElementById('btn-gadget-invis').addEventListener('click', () => useGadget('invis'));
document.getElementById('btn-gadget-boost').addEventListener('click', () => useGadget('boost'));
document.getElementById('btn-gadget-radar').addEventListener('click', () => useGadget('radar'));

let lastTime = performance.now();
// Render an initial frame immediately so canvas is never blank
renderer.render(map, player, map.guardWaypoints.map((wp) => new Guard(wp)), [], shopState.equipped, [], settingConesEl.checked);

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

    // Footstep sound & sprint dust particles
    if (player.state === PLAYER_STATE.WALK || player.state === PLAYER_STATE.RUN) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        const sprinting = player.state === PLAYER_STATE.RUN;
        sound.playStep(sprinting);
        stepTimer = sprinting ? 0.22 : 0.36;
        if (sprinting) spawnBurst(player.x, player.y, 'rgba(214, 198, 173, 0.7)', 3);
      }
    }

    const speedMult = Number(document.getElementById('setting-difficulty').value) || 1;
    let highestState = GUARD_STATE.PATROL;

    for (const guard of guards) {
      if (player.state === PLAYER_STATE.RUN && player.speedBoostTimer <= 0) {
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
          sound.playHit();
          spawnBurst(player.x, player.y, '#ef4444', 12);
          updateLivesHUD();

          if (player.lives <= 0) {
            sound.playGameOver();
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

    if (highestState === GUARD_STATE.ALERT && !wasInAlert) {
      sound.playAlert();
    }
    wasInAlert = highestState === GUARD_STATE.ALERT;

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
        sound.playCoin();
        spawnBurst(coin.x, coin.y, '#facc15', 8);
        awardCoinsOnce(coin.id, coin.value);
      }
    }

    // Key & Locked Door interaction
    for (let i = 0; i < map.keys.length; i++) {
      const k = map.keys[i];
      if (!k.collected && Math.hypot(player.x - k.x, player.y - k.y) < player.radius + k.radius) {
        k.collected = true;
        sound.playPickup();
        spawnBurst(k.x, k.y, '#facc15', 10);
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
      sound.playVictory();
      spawnBurst(player.x, player.y, '#34d399', 16);
      completedLevels.add(currentLevel);
      if (currentLevel >= unlockedLevel && currentLevel < 5) {
        unlockedLevel = currentLevel + 1;
      }
      persistAll();
      updateLevelButtons();
      objectiveStatusEl.textContent = 'MISSION COMPLETE!';
      showStatusOverlay(
        'victory',
        `Cleared ${map.levelName} (${formatTime(timeRemaining)} left). ${earned ? '+100 bonus coins!' : 'Level bonus already claimed.'}`
      );
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= 1.8 * dt;
      if (p.alpha <= 0) particles.splice(i, 1);
    }

    renderer.render(map, player, guards, decoys, shopState.equipped, particles, settingConesEl.checked);
  }

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
