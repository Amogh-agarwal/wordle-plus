// Wordle Plus - Main Application Orchestrator
import { gameState, initializeStorage, startNewGame, addGuess, updateStats } from './state.js';
import { isValidWord } from './words.js';
import { 
  initDomCache, 
  renderBoard, 
  updateKeyboardColors, 
  setupModals, 
  setupControlsListeners, 
  syncSettingsUI, 
  showToast, 
  shakeCurrentRow, 
  animateRowEvaluation, 
  triggerConfetti, 
  renderStats, 
  playSynthSound,
  setTimerPanelVisible,
  updateTimerUI
} from './ui.js';

// Animation state lock
let isAnimating = false;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  // Load settings & statistics
  initializeStorage();
  
  // Cache DOM
  initDomCache();
  
  // Sync toggle controls
  syncSettingsUI();
  
  // Bind modals events
  setupModals();
  
  // Register listeners for control buttons
  setupControlsListeners(handleModeChange, handleLengthChange, handleRestart);
  
  // Bind keyboard inputs (physical & virtual)
  setupKeyboardInput();
  
  // Load initial game state
  handleRestart();
});

// Launch game with current state parameters
function initGameSession() {
  isAnimating = false;
  
  // Start state model
  startNewGame(gameState.mode, gameState.wordLength);
  
  // Configure UI panels
  if (gameState.mode === 'time-attack') {
    setTimerPanelVisible(true);
    updateTimerUI(gameState.timeAttack.score, gameState.timeAttack.timeRemaining, gameState.timeAttack.timeLimit);
  } else {
    setTimerPanelVisible(false);
  }
  
  // Draw board and sync keyboard
  renderBoard();
  updateKeyboardColors();
}

// Restart button trigger
function handleRestart() {
  // Stop existing timer if active
  if (gameState.timeAttack.timerId) {
    clearInterval(gameState.timeAttack.timerId);
    gameState.timeAttack.timerId = null;
  }
  
  if (gameState.mode === 'time-attack') {
    // Reset Time Attack session variables
    gameState.timeAttack.score = 0;
    gameState.timeAttack.timeRemaining = 180;
    gameState.timeAttack.timeLimit = 180;
    startTimeAttackTimer();
  }
  
  initGameSession();
}

// Mode Selection Handler
function handleModeChange(newMode) {
  if (newMode === gameState.mode) return;
  
  gameState.mode = newMode;
  handleRestart();
}

// Word Length Selection Handler
function handleLengthChange(newLength) {
  if (newLength === gameState.wordLength) return;
  
  // Length changes not allowed in active Time Attack to prevent logic conflicts
  if (gameState.mode === 'time-attack') {
    showToast('Word length fixed during Time Attack!');
    // Re-active old length button in UI
    const btns = document.querySelectorAll('.length-btn');
    btns.forEach(btn => {
      const btnLen = parseInt(btn.getAttribute('data-length'));
      if (btnLen === gameState.wordLength) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
    return;
  }
  
  gameState.wordLength = newLength;
  handleRestart();
}

// Start Time Attack Countdown Timer
function startTimeAttackTimer() {
  gameState.timeAttack.timerId = setInterval(() => {
    gameState.timeAttack.timeRemaining -= 1;
    
    // Update Timer bar and clock
    updateTimerUI(
      gameState.timeAttack.score, 
      gameState.timeAttack.timeRemaining, 
      gameState.timeAttack.timeLimit
    );
    
    if (gameState.timeAttack.timeRemaining <= 0) {
      // Time's up!
      clearInterval(gameState.timeAttack.timerId);
      gameState.timeAttack.timerId = null;
      
      gameState.status = 'lost';
      playSynthSound('lose');
      showToast(`Time's Up! Game Over 🏁`);
      
      // Update global time attack statistics
      updateStats(false);
      
      // Open stats modal
      setTimeout(() => {
        const statsModal = document.getElementById('stats-modal');
        statsModal.classList.add('active');
        renderStats();
      }, 1000);
    }
  }, 1000);
}

// Input key handler (shared between physical and virtual keyboards)
function handleKeyPress(key) {
  if (gameState.status !== 'playing' || isAnimating) return;
  
  key = key.toLowerCase();
  
  if (key === 'enter') {
    submitGuess();
  } else if (key === 'backspace' || key === 'back') {
    if (gameState.currentGuess.length > 0) {
      gameState.currentGuess = gameState.currentGuess.slice(0, -1);
      playSynthSound('delete');
      renderBoard();
    }
  } else if (/^[a-z]$/.test(key)) {
    if (gameState.currentGuess.length < gameState.wordLength) {
      gameState.currentGuess += key;
      playSynthSound('type');
      renderBoard();
    }
  }
}

// Setup Keyboard inputs
function setupKeyboardInput() {
  // Physical Keyboard keys listener
  window.addEventListener('keydown', (e) => {
    // Ignore keydown if user is editing something inside a modal or meta key held
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    
    const key = e.key;
    if (key === 'Enter' || key === 'Backspace' || /^[a-zA-Z]$/.test(key)) {
      e.preventDefault();
      handleKeyPress(key);
    }
  });
  
  // Virtual Keyboard buttons click listener
  const keyboard = document.getElementById('keyboard');
  keyboard.addEventListener('click', (e) => {
    const keyBtn = e.target.closest('.key');
    if (!keyBtn) return;
    
    const keyValue = keyBtn.getAttribute('data-key');
    if (keyValue) {
      handleKeyPress(keyValue);
    }
  });
}

// Evaluate and validate typed guess
function submitGuess() {
  const guess = gameState.currentGuess.trim().toLowerCase();
  const len = gameState.wordLength;
  
  // 1. Length check
  if (guess.length !== len) {
    showToast('Too short');
    shakeCurrentRow();
    playSynthSound('delete');
    return;
  }
  
  // 2. Dictionary existence check
  if (!isValidWord(guess)) {
    showToast('Not in word list');
    shakeCurrentRow();
    playSynthSound('delete');
    return;
  }
  
  // Lock inputs
  isAnimating = true;
  const currentRowIdx = gameState.guesses.length;
  
  // Evaluate and animate row cards
  animateRowEvaluation(currentRowIdx, guess, () => {
    // Check results on animation completion
    const outcome = addGuess(guess);
    
    if (outcome === 'win') {
      gameState.status = 'won';
      playSynthSound('win');
      triggerConfetti();
      
      const praises = ['Genius', 'Magnificent', 'Splendid', 'Impressive', 'Great', 'Phew'];
      const attemptIdx = gameState.guesses.length - 1;
      const praise = praises[Math.min(attemptIdx, praises.length - 1)];
      showToast(praise + '! 🎉');
      
      if (gameState.mode === 'time-attack') {
        // Arcade mode: solve word, score increases, reward extra time, spin up next word
        gameState.timeAttack.score += 1;
        gameState.timeAttack.timeRemaining = Math.min(
          gameState.timeAttack.timeRemaining + gameState.timeAttack.bonusSeconds,
          gameState.timeAttack.timeLimit
        );
        showToast(`+${gameState.timeAttack.bonusSeconds}s Time Bonus! ⚡`, 1500);
        
        // Launch next word after short delay
        setTimeout(() => {
          gameState.guesses = [];
          gameState.currentGuess = '';
          gameState.status = 'playing';
          gameState.solution = getRandomWord(gameState.wordLength);
          isAnimating = false;
          renderBoard();
          updateKeyboardColors();
        }, 1200);
      } else {
        // Daily or Unlimited final win
        isAnimating = false;
        setTimeout(() => {
          const statsModal = document.getElementById('stats-modal');
          statsModal.classList.add('active');
          renderStats();
        }, 1200);
      }
    } else if (outcome === 'lose') {
      gameState.status = 'lost';
      playSynthSound('lose');
      showToast(gameState.solution.toUpperCase(), 3000);
      
      if (gameState.mode === 'time-attack') {
        // Time Attack game ends on failing a single word
        if (gameState.timeAttack.timerId) {
          clearInterval(gameState.timeAttack.timerId);
          gameState.timeAttack.timerId = null;
        }
        updateStats(false);
        isAnimating = false;
        setTimeout(() => {
          const statsModal = document.getElementById('stats-modal');
          statsModal.classList.add('active');
          renderStats();
        }, 2000);
      } else {
        isAnimating = false;
        setTimeout(() => {
          const statsModal = document.getElementById('stats-modal');
          statsModal.classList.add('active');
          renderStats();
        }, 2000);
      }
    } else {
      // Continue game
      isAnimating = false;
    }
  });
}
