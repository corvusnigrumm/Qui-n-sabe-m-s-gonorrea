import { NEUTRAL_TAUNTS, QUESTION_BANK, TIMEOUT_ROASTS } from './questions';
import type {
  CategoryId,
  GameConfig,
  GameState,
  Player,
  TriviaQuestion,
} from './types';

export const DEFAULT_ROUNDS = 8;
export const DEFAULT_SECONDS_PER_ROUND = 15;
export const TIMER_BLOCK_COUNT = 10;

export function generateRoomCode(seed = Date.now()): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.abs(seed) % letters.length];
  const b = letters[Math.abs(seed * 7 + 3) % letters.length];
  const num = 100 + (Math.abs(seed * 13) % 899);
  return `${a}${b}-${num}`;
}

export function shuffleQuestions(
  pool: TriviaQuestion[],
  seed?: number
): TriviaQuestion[] {
  const copy = [...pool];
  let rng = seed ?? Math.floor(Math.random() * 100000);
  for (let i = copy.length - 1; i > 0; i--) {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    const j = rng % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function selectQuestions(
  category: CategoryId,
  count: number,
  seed?: number
): TriviaQuestion[] {
  const filtered =
    category === 'all'
      ? QUESTION_BANK
      : QUESTION_BANK.filter((q) => q.category === category);
  const pool = filtered.length >= count ? filtered : QUESTION_BANK;
  const shuffled = shuffleQuestions(pool, seed);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function createPlayers(names: string[]): Player[] {
  const sanitized = names
    .map((n, idx) => n.trim() || `CONCURSANTE ${idx + 1}`)
    .slice(0, 4);
  if (sanitized.length === 0) {
    sanitized.push('CONCURSANTE 1');
  }
  return sanitized.map((name, idx) => ({
    id: `p-${idx + 1}`,
    name: name.toUpperCase(),
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    bestStreak: 0,
  }));
}

export function createInitialGameState(
  config: Partial<GameConfig> = {},
  seed?: number
): GameState {
  const category = config.category ?? 'all';
  const totalRounds = config.totalRounds ?? DEFAULT_ROUNDS;
  const secondsPerRound = config.secondsPerRound ?? DEFAULT_SECONDS_PER_ROUND;
  const players = createPlayers(config.playerNames ?? ['VÍCTIMA 1']);
  const questions = selectQuestions(category, totalRounds, seed);

  return {
    phase: 'title',
    roomCode: config.roomCode ?? generateRoomCode(seed),
    category,
    questions,
    currentRoundIndex: 0,
    totalRounds: questions.length,
    secondsPerRound,
    timeRemaining: secondsPerRound,
    players,
    activePlayerIndex: 0,
    roundStatus: 'question',
    selectedOptionIndex: null,
    hostMood: 'neutral',
    hostDialogue: NEUTRAL_TAUNTS[0],
    hostRage: 15,
    lastPointsDelta: 0,
    furyFlashKey: 0,
  };
}

export function startGame(
  config: Partial<GameConfig> = {},
  seed?: number
): GameState {
  const base = createInitialGameState(config, seed);
  return {
    ...base,
    phase: 'playing',
    hostMood: 'neutral',
    hostDialogue:
      base.players.length > 1
        ? `¡AL AIRE! TURNO DE ${base.players[0].name}. NO ME HAGAS PERDER EL TIEMPO.`
        : NEUTRAL_TAUNTS[0],
  };
}

export function calculatePoints(
  timeRemaining: number,
  secondsPerRound: number,
  newStreak: number
): number {
  const ratio = Math.max(0, Math.min(1, timeRemaining / Math.max(1, secondsPerRound)));
  const speedBonus = Math.round(ratio * 100);
  const streakBonus = Math.min(4, Math.max(0, newStreak - 1)) * 50;
  return 100 + speedBonus + streakBonus;
}

export function submitAnswer(state: GameState, optionIndex: number): GameState {
  if (state.phase !== 'playing' || state.roundStatus !== 'question') {
    return state;
  }
  const currentQuestion = state.questions[state.currentRoundIndex];
  if (!currentQuestion) return state;

  const isCorrect = optionIndex === currentQuestion.correctIndex;
  const activePlayer = state.players[state.activePlayerIndex];

  if (isCorrect) {
    const newStreak = activePlayer.streak + 1;
    const points = calculatePoints(
      state.timeRemaining,
      state.secondsPerRound,
      newStreak
    );
    const updatedPlayers = state.players.map((p, idx) =>
      idx === state.activePlayerIndex
        ? {
            ...p,
            score: p.score + points,
            correctCount: p.correctCount + 1,
            streak: newStreak,
            bestStreak: Math.max(p.bestStreak, newStreak),
          }
        : p
    );

    const praiseText = currentQuestion.praiseOnCorrect.replace(
      /\{player\}|\{name\}/gi,
      activePlayer.name
    );

    return {
      ...state,
      players: updatedPlayers,
      roundStatus: 'correct',
      selectedOptionIndex: optionIndex,
      hostMood: 'mocking',
      hostDialogue: praiseText,
      hostRage: Math.max(0, state.hostRage - 10),
      lastPointsDelta: points,
    };
  }

  const penalty = Math.min(activePlayer.score, 50);
  const updatedPlayers = state.players.map((p, idx) =>
    idx === state.activePlayerIndex
      ? {
          ...p,
          score: p.score - penalty,
          wrongCount: p.wrongCount + 1,
          streak: 0,
        }
      : p
  );

  const optionSpecificRoast =
    currentQuestion.roastsByOption?.[optionIndex as 0 | 1 | 2 | 3] ??
    currentQuestion.roastOnWrong;
  const roastText = optionSpecificRoast.replace(
    /\{player\}|\{name\}/gi,
    activePlayer.name
  );

  return {
    ...state,
    players: updatedPlayers,
    roundStatus: 'wrong',
    selectedOptionIndex: optionIndex,
    hostMood: 'angry',
    hostDialogue: roastText,
    hostRage: Math.min(100, state.hostRage + 25),
    lastPointsDelta: -penalty,
    furyFlashKey: state.furyFlashKey + 1,
  };
}

export function triggerTimeout(state: GameState): GameState {
  if (state.phase !== 'playing' || state.roundStatus !== 'question') {
    return state;
  }
  const activePlayer = state.players[state.activePlayerIndex];
  const penalty = Math.min(activePlayer.score, 50);
  const updatedPlayers = state.players.map((p, idx) =>
    idx === state.activePlayerIndex
      ? {
          ...p,
          score: p.score - penalty,
          wrongCount: p.wrongCount + 1,
          streak: 0,
        }
      : p
  );

  const roast =
    TIMEOUT_ROASTS[state.currentRoundIndex % TIMEOUT_ROASTS.length];

  return {
    ...state,
    timeRemaining: 0,
    players: updatedPlayers,
    roundStatus: 'timeout',
    selectedOptionIndex: null,
    hostMood: 'angry',
    hostDialogue: roast,
    hostRage: Math.min(100, state.hostRage + 30),
    lastPointsDelta: -penalty,
    furyFlashKey: state.furyFlashKey + 1,
  };
}

export function tickTimer(state: GameState): GameState {
  if (state.phase !== 'playing' || state.roundStatus !== 'question') {
    return state;
  }
  if (state.timeRemaining <= 1) {
    return triggerTimeout(state);
  }
  return {
    ...state,
    timeRemaining: state.timeRemaining - 1,
  };
}

export function advanceRound(state: GameState): GameState {
  if (state.phase !== 'playing' || state.roundStatus === 'question') {
    return state;
  }

  const nextRoundIndex = state.currentRoundIndex + 1;
  if (nextRoundIndex >= state.questions.length) {
    return {
      ...state,
      phase: 'gameover',
      hostMood: getOverallVerdict(state.players).mood,
      hostDialogue: getOverallVerdict(state.players).roast,
    };
  }

  const nextPlayerIndex = (state.activePlayerIndex + 1) % state.players.length;
  const nextPlayer = state.players[nextPlayerIndex];
  const taunt =
    state.players.length > 1
      ? `SIGUIENTE VÍCTIMA: ${nextPlayer.name}. NO ME DECEPCIONES COMO EL ANTERIOR.`
      : NEUTRAL_TAUNTS[nextRoundIndex % NEUTRAL_TAUNTS.length];

  return {
    ...state,
    currentRoundIndex: nextRoundIndex,
    activePlayerIndex: nextPlayerIndex,
    timeRemaining: state.secondsPerRound,
    roundStatus: 'question',
    selectedOptionIndex: null,
    hostMood: 'neutral',
    hostDialogue: taunt,
    lastPointsDelta: 0,
  };
}

export function getFilledTimerBlocks(
  timeRemaining: number,
  secondsPerRound: number,
  totalBlocks = TIMER_BLOCK_COUNT
): number {
  if (timeRemaining <= 0 || secondsPerRound <= 0) return 0;
  return Math.max(
    1,
    Math.min(
      totalBlocks,
      Math.ceil((timeRemaining / secondsPerRound) * totalBlocks)
    )
  );
}

export function getOverallVerdict(players: Player[]): {
  title: string;
  roast: string;
  mood: 'angry' | 'mocking';
} {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const top = sorted[0];
  const totalAnswered = top.correctCount + top.wrongCount;
  const accuracy = totalAnswered > 0 ? top.correctCount / totalAnswered : 0;

  if (accuracy >= 0.8) {
    return {
      title: 'SOBREVIVIENTE DE CHIRIPA',
      roast:
        'INCREÍBLE... HASTA UN RELOJ PARADO DA LA HORA DOS VECES. LÁRGATE DE MI SET CON TU TROFEO DE PLÁSTICO.',
      mood: 'mocking',
    };
  }
  if (accuracy >= 0.5) {
    return {
      title: 'MEDIOCRIDAD TELEVISADA',
      roast:
        'NI PARA HUMILLARTE DEL TODO SIRVES. MEDIO BIEN, MEDIO PATÉTICO. EL RATING PIRATA TE AGRADECE EL BOCHORNO.',
      mood: 'mocking',
    };
  }
  return {
    title: 'CEREBRO EN HUELGA TOTAL',
    roast:
      '¡APAGUEN LAS CÁMARAS! ACABAMOS DE PRESENCIAR UN CRIMEN CONTRA LA CULTURA GENERAL. ¡FUERA DE MI ESTUDIO!',
    mood: 'angry',
  };
}
