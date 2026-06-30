// Wordle Plus - State Management Module
import { getRandomWord } from './words.js';

// Central Game State object
export const gameState = {
  // Configs
  mode: 'classic', // 'classic', 'time-attack'
  wordLength: 5,     // 4, 5, 6
  soundEnabled: true,
  theme: 'dark',
  
  // Game Play State
  solution: '',
  guesses: [],
  currentGuess: '',
  status: 'playing', // 'playing', 'won', 'lost'
  
  // Time Attack details
  timeAttack: {
    score: 0,
    timeRemaining: 180,
    timeLimit: 180,
    timerId: null,
    bonusSeconds: 15, // time awarded per correct word
  },
  
  // Statistics
  stats: {
    classic: {},  // keyed by length
    timeAttack: {
      highScore: 0,
      totalGames: 0,
      totalWordsSolved: 0
    }
  }
};

// LocalStorage Keys
const KEYS = {
  SETTINGS: 'wordle_plus_settings',
  STATS: 'wordle_plus_stats'
};

// Initialize statistics template
function createStatsTemplate() {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    guesses: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, fail: 0 }
  };
}

// Load settings and stats from LocalStorage
export const initializeStorage = () => {
  // Settings
  const savedSettings = localStorage.getItem(KEYS.SETTINGS);
  if (savedSettings) {
    try {
      const parsed = JSON.parse(savedSettings);
      gameState.soundEnabled = parsed.soundEnabled ?? true;
      gameState.theme = parsed.theme ?? 'dark';
    } catch (e) {
      console.error('Failed to parse settings', e);
    }
  }
  
  // Apply initial theme
  document.documentElement.setAttribute('data-theme', gameState.theme);

  // Stats
  const savedStats = localStorage.getItem(KEYS.STATS);
  if (savedStats) {
    try {
      gameState.stats = JSON.parse(savedStats);
    } catch (e) {
      console.error('Failed to parse stats', e);
    }
  }
  
  // Ensure statistics structures exist for current lengths
  if (!gameState.stats.classic) {
    gameState.stats.classic = {};
  }
  
  [4, 5, 6].forEach(len => {
    if (!gameState.stats.classic[len]) {
      gameState.stats.classic[len] = createStatsTemplate();
    }
  });
  
  if (!gameState.stats.timeAttack) {
    gameState.stats.timeAttack = { highScore: 0, totalGames: 0, totalWordsSolved: 0 };
  }
};

// Save Settings
export const saveSettings = () => {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify({
    soundEnabled: gameState.soundEnabled,
    theme: gameState.theme
  }));
};

// Save Stats
export const saveStats = () => {
  localStorage.setItem(KEYS.STATS, JSON.stringify(gameState.stats));
};

// Start a New Game
export const startNewGame = (mode = gameState.mode, length = gameState.wordLength) => {
  gameState.mode = mode;
  gameState.wordLength = length;
  gameState.guesses = [];
  gameState.currentGuess = '';
  gameState.status = 'playing';
  
  if (mode === 'classic' || mode === 'time-attack') {
    gameState.solution = getRandomWord(length);
  }
  
  console.log(`[Game Started] Mode: ${mode}, Len: ${length}, Solution: ${gameState.solution}`);
};

// Update Statistics on Game Over
export const updateStats = (isWin) => {
  const len = gameState.wordLength;
  const mode = gameState.mode;
  
  if (mode === 'classic') {
    const statsObj = gameState.stats.classic[len];
    statsObj.gamesPlayed += 1;
    
    if (isWin) {
      statsObj.gamesWon += 1;
      statsObj.currentStreak += 1;
      statsObj.maxStreak = Math.max(statsObj.currentStreak, statsObj.maxStreak);
      
      const numGuesses = gameState.guesses.length;
      statsObj.guesses[numGuesses] = (statsObj.guesses[numGuesses] || 0) + 1;
    } else {
      statsObj.currentStreak = 0;
      statsObj.guesses.fail += 1;
    }
    
    saveStats();
  } else if (mode === 'time-attack') {
    // Called when the entire Time Attack session ends
    gameState.stats.timeAttack.totalGames += 1;
    gameState.stats.timeAttack.totalWordsSolved += gameState.timeAttack.score;
    
    if (gameState.timeAttack.score > gameState.stats.timeAttack.highScore) {
      gameState.stats.timeAttack.highScore = gameState.timeAttack.score;
    }
    saveStats();
  }
};

// Submit Guess
export const addGuess = (guess) => {
  if (gameState.status !== 'playing') return false;
  
  guess = guess.toLowerCase();
  gameState.guesses.push(guess);
  gameState.currentGuess = '';
  
  if (guess === gameState.solution.toLowerCase()) {
    gameState.status = 'won';
    if (gameState.mode !== 'time-attack') {
      updateStats(true);
    }
    return 'win';
  } else if (gameState.guesses.length >= 6) {
    gameState.status = 'lost';
    if (gameState.mode !== 'time-attack') {
      updateStats(false);
    }
    return 'lose';
  }
  
  return 'continue';
};
