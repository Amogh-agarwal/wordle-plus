// Wordle Plus - UI Rendering & Effects Module
import { gameState, saveSettings, startNewGame } from './state.js';

// DOM elements cache
let dom = {};

// Cache DOM elements helper
export const initDomCache = () => {
  dom = {
    themeToggle: document.getElementById('theme-toggle'),
    soundToggle: document.getElementById('sound-toggle'),
    statsBtn: document.getElementById('stats-btn'),
    infoBtn: document.getElementById('info-btn'),
    settingsBtn: document.getElementById('settings-btn'),
    
    // Modals
    statsModal: document.getElementById('stats-modal'),
    infoModal: document.getElementById('info-modal'),
    settingsModal: document.getElementById('settings-modal'),
    closeBtns: document.querySelectorAll('.modal-close'),
    
    // Controls
    modeTabs: document.querySelectorAll('.mode-tab'),
    lengthBtns: document.querySelectorAll('.length-btn'),
    
    // Game elements
    board: document.getElementById('board'),
    keyboard: document.getElementById('keyboard'),
    
    // Timer Panel (Time Attack)
    timerContainer: document.getElementById('timer-container'),
    timeRemainingText: document.getElementById('time-remaining'),
    timeAttackScoreText: document.getElementById('time-attack-score'),
    timerProgressFill: document.getElementById('timer-progress-fill'),
    
    // Stats page specifics
    statPlayed: document.getElementById('stat-played'),
    statWinPct: document.getElementById('stat-win-pct'),
    statStreak: document.getElementById('stat-streak'),
    statMaxStreak: document.getElementById('stat-max-streak'),
    guessDistContainer: document.getElementById('guess-dist-container'),
    restartBtn: document.getElementById('restart-btn'),
    
    // Toasts
    toastContainer: document.getElementById('toast-container'),
  };
};

// Web Audio API Sound Synthesizer
export const playSynthSound = (type) => {
  if (!gameState.soundEnabled) return;
  
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'type') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'delete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'flip') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.1);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'win') {
      // Play a quick cheerful major triad arpeggio (C4 -> E4 -> G4 -> C5)
      const notes = [261.63, 329.63, 392.00, 523.25];
      notes.forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now + idx * 0.08);
        g.gain.setValueAtTime(0.08, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.3);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.3);
      });
    } else if (type === 'lose') {
      // Play a sad descending glide
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(196, now); // G3
      osc.frequency.linearRampToValueAtTime(110, now + 0.45); // A2
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  } catch (e) {
    console.warn('Audio synthesis not supported or blocked by browser policy.', e);
  }
};

// Create and show Toast alerts
export const showToast = (message, duration = 2000) => {
  if (!dom.toastContainer) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  dom.toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('fade-out');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, duration);
};

// Evaluate Guess positions: correct, present, absent
export const evaluateGuess = (guess, solution) => {
  const len = solution.length;
  const result = Array(len).fill('absent');
  const solutionUsed = Array(len).fill(false);
  const guessUsed = Array(len).fill(false);
  
  // First pass: Match exact hits (correct)
  for (let i = 0; i < len; i++) {
    if (guess[i] === solution[i]) {
      result[i] = 'correct';
      solutionUsed[i] = true;
      guessUsed[i] = true;
    }
  }
  
  // Second pass: Match correct letters in wrong positions (present)
  for (let i = 0; i < len; i++) {
    if (guessUsed[i]) continue;
    for (let j = 0; j < len; j++) {
      if (!solutionUsed[j] && guess[i] === solution[j]) {
        result[i] = 'present';
        solutionUsed[j] = true;
        break;
      }
    }
  }
  
  return result;
};

// Render Game Board
export const renderBoard = () => {
  const board = dom.board;
  const len = gameState.wordLength;
  const guesses = gameState.guesses;
  const currentGuess = gameState.currentGuess;
  
  board.innerHTML = '';
  // Set correct grid structure
  board.className = `board grid-${len}`;
  
  for (let i = 0; i < 6; i++) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('data-row-idx', i);
    
    const isCompletedRow = i < guesses.length;
    const isCurrentRow = i === guesses.length;
    const rowWord = isCompletedRow ? guesses[i] : (isCurrentRow ? currentGuess : '');
    
    // Evaluate if completed
    let evaluations = [];
    if (isCompletedRow) {
      evaluations = evaluateGuess(rowWord, gameState.solution);
    }
    
    for (let j = 0; j < len; j++) {
      const tileContainer = document.createElement('div');
      tileContainer.className = 'tile-container';
      
      const tile = document.createElement('div');
      tile.className = 'tile';
      
      const front = document.createElement('div');
      front.className = 'tile-face tile-front';
      
      const back = document.createElement('div');
      back.className = 'tile-face tile-back';
      
      const char = rowWord[j] || '';
      front.textContent = char;
      back.textContent = char;
      
      if (char) {
        tileContainer.classList.add('pop-in');
      }
      
      if (isCompletedRow) {
        tile.classList.add('flipped');
        back.classList.add(evaluations[j]);
      }
      
      tile.appendChild(front);
      tile.appendChild(back);
      tileContainer.appendChild(tile);
      row.appendChild(tileContainer);
    }
    
    // Add custom helper animation status
    if (isCompletedRow && gameState.status === 'won' && i === guesses.length - 1) {
      // Add win bounce after flip completes
      setTimeout(() => {
        row.classList.add('bounce');
      }, 700);
    }
    
    board.appendChild(row);
  }
};

// Update Virtual Keyboard Key Colors
export const updateKeyboardColors = () => {
  const keys = dom.keyboard.querySelectorAll('.key');
  const keyStates = {}; // Map of letter -> state ('correct' | 'present' | 'absent')
  
  // Calculate highest state for each letter used so far
  gameState.guesses.forEach(guess => {
    const evals = evaluateGuess(guess, gameState.solution);
    for (let i = 0; i < guess.length; i++) {
      const letter = guess[i];
      const state = evals[i];
      
      if (!keyStates[letter]) {
        keyStates[letter] = state;
      } else {
        // Upgrade hierarchy: absent < present < correct
        if (state === 'correct') {
          keyStates[letter] = 'correct';
        } else if (state === 'present' && keyStates[letter] !== 'correct') {
          keyStates[letter] = 'present';
        }
      }
    }
  });
  
  // Apply classes to keyboard keys
  keys.forEach(key => {
    const val = key.getAttribute('data-key');
    if (!val || val.length > 1) return; // skip Enter/Backspace
    
    // Reset colors
    key.classList.remove('correct', 'present', 'absent');
    
    const letterState = keyStates[val.toLowerCase()];
    if (letterState) {
      key.classList.add(letterState);
    }
  });
};

// Sync settings panel checkboxes with game state
export const syncSettingsUI = () => {
  dom.themeToggle.checked = gameState.theme === 'dark';
  dom.soundToggle.checked = gameState.soundEnabled;
};

// Setup Modals events
export const setupModals = () => {
  const openModal = (modal) => {
    modal.classList.add('active');
    if (modal === dom.statsModal) {
      renderStats();
    }
  };
  
  const closeModal = (modal) => {
    modal.classList.remove('active');
  };
  
  dom.statsBtn.addEventListener('click', () => openModal(dom.statsModal));
  dom.infoBtn.addEventListener('click', () => openModal(dom.infoModal));
  dom.settingsBtn.addEventListener('click', () => openModal(dom.settingsModal));
  
  dom.closeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal-overlay');
      closeModal(modal);
    });
  });
  
  // Close modal when clicking outside card
  window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      closeModal(e.target);
    }
  });
};

// Shake Row on invalid word
export const shakeCurrentRow = () => {
  const currentRowIdx = gameState.guesses.length;
  const row = dom.board.querySelector(`[data-row-idx="${currentRowIdx}"]`);
  if (row) {
    row.classList.add('shake');
    row.addEventListener('animationend', () => {
      row.classList.remove('shake');
    }, { once: true });
  }
};

// Trigger a single card flip (called in sequence)
export const flipCard = (rowIdx, colIdx, stateClass) => {
  const row = dom.board.querySelector(`[data-row-idx="${rowIdx}"]`);
  if (!row) return;
  const tileContainers = row.querySelectorAll('.tile-container');
  if (tileContainers[colIdx]) {
    const tile = tileContainers[colIdx].querySelector('.tile');
    const back = tile.querySelector('.tile-back');
    back.classList.add(stateClass);
    tile.classList.add('flipped');
    playSynthSound('flip');
  }
};

// Animate guess evaluation in a sequence
export const animateRowEvaluation = (rowIdx, guess, callback) => {
  const evals = evaluateGuess(guess, gameState.solution);
  let col = 0;
  
  const interval = setInterval(() => {
    flipCard(rowIdx, col, evals[col]);
    col++;
    if (col >= gameState.wordLength) {
      clearInterval(interval);
      setTimeout(() => {
        updateKeyboardColors();
        if (callback) callback();
      }, 350); // wait for last card flip animation to finish
    }
  }, 100);
};

// Pure CSS Confetti celebration particles
export const triggerConfetti = () => {
  const count = 75;
  const colors = ['#f2d74e', '#95c3de', '#e94a3f', '#58b19f', '#a29bfe', '#fd79a8'];
  
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.transform = `scale(${Math.random() * 0.8 + 0.4})`;
    piece.style.opacity = Math.random() * 0.8 + 0.2;
    document.body.appendChild(piece);
    
    // Animate via JS keyframes for absolute control
    const duration = Math.random() * 2000 + 1500;
    const rotation = Math.random() * 720 - 360;
    const finalLeft = parseFloat(piece.style.left) + (Math.random() * 30 - 15);
    
    piece.animate([
      { transform: `translateY(0) rotate(0deg) scale(${piece.style.transform.match(/\d+\.?\d*/)[0]})`, opacity: piece.style.opacity },
      { transform: `translateY(105vh) rotate(${rotation}deg) scale(0)`, opacity: 0 }
    ], {
      duration: duration,
      easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)',
      fill: 'forwards'
    });
    
    setTimeout(() => {
      piece.remove();
    }, duration);
  }
};

// Render Stats modal content
export const renderStats = () => {
  const mode = gameState.mode;
  const len = gameState.wordLength;
  
  dom.restartBtn.style.display = 'block';
  
  if (mode === 'classic') {
    const statsObj = gameState.stats.classic[len] || {
      gamesPlayed: 0, gamesWon: 0, currentStreak: 0, maxStreak: 0, guesses: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, fail: 0 }
    };
    
    dom.statPlayed.textContent = statsObj.gamesPlayed;
    dom.statWinPct.textContent = statsObj.gamesPlayed ? Math.round((statsObj.gamesWon / statsObj.gamesPlayed) * 100) : 0;
    dom.statStreak.textContent = statsObj.currentStreak;
    dom.statMaxStreak.textContent = statsObj.maxStreak;
    
    // Draw Guess Distribution
    dom.guessDistContainer.innerHTML = '';
    const distribution = statsObj.guesses;
    const maxGuessesCount = Math.max(...Object.values(distribution), 1);
    
    for (let i = 1; i <= 6; i++) {
      const count = distribution[i] || 0;
      const pct = statsObj.gamesWon ? (count / maxGuessesCount) * 100 : 0;
      
      const row = document.createElement('div');
      row.className = 'guess-bar-row';
      
      const num = document.createElement('div');
      num.className = 'guess-number';
      num.textContent = i;
      
      const barBg = document.createElement('div');
      barBg.className = 'guess-bar-bg';
      
      const barFill = document.createElement('div');
      barFill.className = 'guess-bar-fill';
      barFill.textContent = count;
      
      // Highlight current score row if game just won
      const currentAttempts = gameState.guesses.length;
      if (gameState.status === 'won' && currentAttempts === i) {
        barFill.classList.add('highlight');
      }
      
      barBg.appendChild(barFill);
      row.appendChild(num);
      row.appendChild(barBg);
      dom.guessDistContainer.appendChild(row);
      
      // Trigger smooth width growth after animation frame
      requestAnimationFrame(() => {
        setTimeout(() => {
          barFill.style.width = `${Math.max(pct, 7)}%`;
        }, 150 * i);
      });
    }
  } else if (mode === 'time-attack') {
    // Time Attack stats
    const hs = gameState.stats.timeAttack.highScore;
    const solved = gameState.timeAttack.score;
    const totalSolved = gameState.stats.timeAttack.totalWordsSolved;
    
    dom.statPlayed.textContent = gameState.stats.timeAttack.totalGames;
    dom.statWinPct.textContent = hs; // Display high score under win % position
    document.querySelector('#stats-modal .stat-item:nth-child(2) .stat-label').textContent = 'HIGH SCORE';
    
    dom.statStreak.textContent = solved;
    document.querySelector('#stats-modal .stat-item:nth-child(3) .stat-label').textContent = 'SOLVED';
    
    dom.statMaxStreak.textContent = totalSolved;
    document.querySelector('#stats-modal .stat-item:nth-child(4) .stat-label').textContent = 'TOTAL SOLVED';
    
    // Guess distribution is replaced with summary info
    dom.guessDistContainer.innerHTML = `
      <div style="text-align: center; padding: 20px; font-weight: 500; color: var(--text-secondary);">
        Time Attack sessions solved <span style="color: var(--accent); font-weight: 700;">${solved}</span> words during this attempt! 
        Your all-time record is <span style="color: var(--state-correct); font-weight: 700;">${hs}</span> solutions.
      </div>
    `;
  }
};

// Setup Listeners for Controls, Settings, Themes
export const setupControlsListeners = (onModeChange, onLengthChange, onRestart) => {
  // Theme Switching
  dom.themeToggle.addEventListener('change', (e) => {
    const theme = e.target.checked ? 'dark' : 'light';
    gameState.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    saveSettings();
  });
  
  // Sound Toggling
  dom.soundToggle.addEventListener('change', (e) => {
    gameState.soundEnabled = e.target.checked;
    saveSettings();
  });

  
  // Mode Change tabs
  dom.modeTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const mode = e.target.getAttribute('data-mode');
      dom.modeTabs.forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      
      // Update stats labels back to original in case changed by Time Attack
      document.querySelector('#stats-modal .stat-item:nth-child(2) .stat-label').textContent = 'WIN %';
      document.querySelector('#stats-modal .stat-item:nth-child(3) .stat-label').textContent = 'STREAK';
      document.querySelector('#stats-modal .stat-item:nth-child(4) .stat-label').textContent = 'MAX STREAK';
      
      onModeChange(mode);
    });
  });
  
  // Word Length selection
  dom.lengthBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const length = parseInt(e.target.getAttribute('data-length'));
      dom.lengthBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      
      onLengthChange(length);
    });
  });
  

  
  // Play Again / Restart Button
  dom.restartBtn.addEventListener('click', () => {
    const modal = document.querySelector('.modal-overlay.active');
    if (modal) modal.classList.remove('active');
    onRestart();
  });
};

// Show/Hide Time Attack panel
export const setTimerPanelVisible = (visible) => {
  dom.timerContainer.style.display = visible ? 'flex' : 'none';
};

// Update Timer attack numerical display & progress fill
export const updateTimerUI = (score, remaining, limit) => {
  dom.timeAttackScoreText.textContent = score;
  dom.timeRemainingText.textContent = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  
  const pct = (remaining / limit) * 100;
  dom.timerProgressFill.style.width = `${pct}%`;
  
  if (remaining < 30) {
    dom.timerProgressFill.style.backgroundColor = 'var(--timer-color)';
  } else {
    dom.timerProgressFill.style.backgroundColor = 'var(--accent)';
  }
};
