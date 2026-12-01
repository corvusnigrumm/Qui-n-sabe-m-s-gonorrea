export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type HostMood = 'neutral' | 'angry' | 'mocking';

export type CategoryId = 'all' | 'ciencia' | 'cultura' | 'internet' | 'historia';

export type RoundStatus = 'question' | 'correct' | 'wrong' | 'timeout';

export interface TriviaQuestion {
  id: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  roastOnWrong: string;
  praiseOnCorrect: string;
  roastsByOption?: Partial<Record<0 | 1 | 2 | 3, string>>;
  audioOnCorrect?: string;
  audioOnWrong?: string;
  audioByOption?: Partial<Record<0 | 1 | 2 | 3, string>>;
}

export interface Player {
  id: string;
  name: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  bestStreak: number;
}

export interface GameConfig {
  playerNames: string[];
  category: CategoryId;
  totalRounds: number;
  secondsPerRound: number;
  roomCode: string;
}

export interface GameState {
  phase: GamePhase;
  roomCode: string;
  category: CategoryId;
  questions: TriviaQuestion[];
  currentRoundIndex: number;
  totalRounds: number;
  secondsPerRound: number;
  timeRemaining: number;
  players: Player[];
  activePlayerIndex: number;
  roundStatus: RoundStatus;
  selectedOptionIndex: number | null;
  hostMood: HostMood;
  hostDialogue: string;
  hostRage: number;
  lastPointsDelta: number;
  furyFlashKey: number;
}
