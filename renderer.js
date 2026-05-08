// ── Config ──────────────────────────────────────────────
const MODES = {
  pomodoro: { label: '專注時間', color: '#e74c3c' },
  short:    { label: '短休息',   color: '#2ecc71' },
  long:     { label: '長休息',   color: '#3498db' }
};

let config = {
  pomodoro: 25,
  short: 5,
  long: 15,
  longInterval: 4,
  soundEnabled: true
};

// ── State ────────────────────────────────────────────────
let currentMode = 'pomodoro';
let totalSeconds = config.pomodoro * 60;
let remainingSeconds = totalSeconds;
let isRunning = false;
let timerId = null;
let pomodorosToday = 0;
let focusMinutesToday = 0;
let streak = 0;
let pomodoroCount = 0;
const CIRCUMFERENCE = 2 * Math.PI * 88; // r=88

// ── DOM refs ─────────────────────────────────────────────
const timeDisplay    = document.getElementById('timeDisplay');
const sessionLabel   = document.getElementById('sessionLabel');
const btnStartPause  = document.getElementById('btnStartPause');
const btnReset       = document.getElementById('btnReset');
const btnSkip        = document.getElementById('btnSkip');
const ringProgress   = document.getElementById('ringProgress');
const statPomodoros  = document.getElementById('statPomodoros');
const statMinutes    = document.getElementById('statMinutes');
const statStreak     = document.getElementById('statStreak');
const settingsToggle = document.getElementById('settingsToggle');
const settingsPanel  = document.getElementById('settingsPanel');
const tabs           = document.querySelectorAll('.tab');

// Settings inputs
const setPomodoroMin  = document.getElementById('setPomodoroMin');
const setShortMin     = document.getElementById('setShortMin');
const setLongMin      = document.getElementById('setLongMin');
const setLongInterval = document.getElementById('setLongInterval');
const setSoundEnabled = document.getElementById('setSoundEnabled');
const btnApply        = document.getElementById('btnApply');

// ── Audio (Web Audio API beep) ───────────────────────────
function playBeep(freq = 880, duration = 0.15, times = 3) {
  if (!config.soundEnabled) return;
  try {
    const ctx = new AudioContext();
    const play = (delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.4, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration + 0.01);
    };
    for (let i = 0; i < times; i++) play(i * (duration + 0.08));
  } catch (_) {}
}

// ── Helpers ──────────────────────────────────────────────
function formatTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function setModeColor(color) {
  document.documentElement.style.setProperty('--mode-color', color);
}

function updateRing() {
  const ratio = remainingSeconds / totalSeconds;
  const offset = CIRCUMFERENCE * (1 - ratio);
  ringProgress.style.strokeDasharray = CIRCUMFERENCE;
  ringProgress.style.strokeDashoffset = offset;
}

function updateDisplay() {
  timeDisplay.textContent = formatTime(remainingSeconds);
  updateRing();
  const title = `${formatTime(remainingSeconds)} — ${MODES[currentMode].label}`;
  document.title = title;
  if (window.electronAPI) window.electronAPI.setTitle(title);
}

function updateStats() {
  statPomodoros.textContent = pomodorosToday;
  statMinutes.textContent   = focusMinutesToday;
  statStreak.textContent    = streak;
}

// ── Timer logic ──────────────────────────────────────────
function startTimer() {
  isRunning = true;
  btnStartPause.textContent = '暫停';
  timeDisplay.classList.add('running');

  timerId = setInterval(() => {
    remainingSeconds--;
    updateDisplay();

    if (remainingSeconds <= 0) {
      clearInterval(timerId);
      timerId = null;
      onTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  btnStartPause.textContent = '繼續';
  timeDisplay.classList.remove('running');
  clearInterval(timerId);
  timerId = null;
}

function resetTimer() {
  pauseTimer();
  btnStartPause.textContent = '開始';
  remainingSeconds = totalSeconds;
  updateDisplay();
}

function switchMode(mode) {
  pauseTimer();
  currentMode = mode;
  btnStartPause.textContent = '開始';

  const durations = { pomodoro: config.pomodoro, short: config.short, long: config.long };
  totalSeconds = durations[mode] * 60;
  remainingSeconds = totalSeconds;

  const { label, color } = MODES[mode];
  sessionLabel.textContent = label;
  setModeColor(color);

  tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
  updateDisplay();
}

function skipToNext() {
  if (currentMode === 'pomodoro') {
    pomodoroCount++;
    if (pomodoroCount % config.longInterval === 0) {
      switchMode('long');
    } else {
      switchMode('short');
    }
  } else {
    switchMode('pomodoro');
  }
}

function onTimerComplete() {
  timeDisplay.classList.remove('running');
  playBeep();

  if (currentMode === 'pomodoro') {
    pomodorosToday++;
    focusMinutesToday += config.pomodoro;
    streak++;
    pomodoroCount++;
    updateStats();

    const msg = pomodoroCount % config.longInterval === 0
      ? '時間到！該做個長休息了 ☕'
      : '時間到！稍微休息一下 😊';
    if (window.electronAPI) window.electronAPI.notify('🍅 番茄鐘', msg);

    if (pomodoroCount % config.longInterval === 0) {
      switchMode('long');
    } else {
      switchMode('short');
    }
  } else {
    if (window.electronAPI) window.electronAPI.notify('🍅 番茄鐘', '休息結束！繼續專注吧 💪');
    switchMode('pomodoro');
  }

  // Auto-start next session
  startTimer();
}

// ── Event listeners ──────────────────────────────────────
btnStartPause.addEventListener('click', () => {
  if (isRunning) pauseTimer();
  else startTimer();
});

btnReset.addEventListener('click', resetTimer);
btnSkip.addEventListener('click', skipToNext);

tabs.forEach(tab => {
  tab.addEventListener('click', () => switchMode(tab.dataset.mode));
});

document.getElementById('btnMinimize').addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.minimize();
});

document.getElementById('btnClose').addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.close();
});

settingsToggle.addEventListener('click', () => {
  settingsPanel.classList.toggle('open');
});

btnApply.addEventListener('click', () => {
  config.pomodoro  = Math.max(1, parseInt(setPomodoroMin.value) || 25);
  config.short     = Math.max(1, parseInt(setShortMin.value) || 5);
  config.long      = Math.max(1, parseInt(setLongMin.value) || 15);
  config.longInterval = Math.max(2, parseInt(setLongInterval.value) || 4);
  config.soundEnabled = setSoundEnabled.checked;

  // Re-sync input display
  setPomodoroMin.value  = config.pomodoro;
  setShortMin.value     = config.short;
  setLongMin.value      = config.long;
  setLongInterval.value = config.longInterval;

  switchMode(currentMode);
  settingsPanel.classList.remove('open');
});

// ── Init ─────────────────────────────────────────────────
ringProgress.style.strokeDasharray = CIRCUMFERENCE;
switchMode('pomodoro');
updateStats();
