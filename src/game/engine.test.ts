import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceRound,
  calculatePoints,
  createInitialGameState,
  getFilledTimerBlocks,
  getOverallVerdict,
  startGame,
  submitAnswer,
  tickTimer,
  triggerTimeout,
} from './engine';

test('startGame initializes playing state with exact round count and players', () => {
  const state = startGame(
    {
      playerNames: ['Ana', 'Beto'],
      category: 'ciencia',
      totalRounds: 4,
      secondsPerRound: 15,
    },
    42
  );

  assert.equal(state.phase, 'playing');
  assert.equal(state.totalRounds, 4);
  assert.equal(state.questions.length, 4);
  assert.equal(state.players.length, 2);
  assert.equal(state.players[0].name, 'ANA');
  assert.equal(state.players[1].name, 'BETO');
  assert.equal(state.hostMood, 'neutral');
  assert.equal(state.timeRemaining, 15);
});

test('submitAnswer awards points, increments streak, and sets mocking mood on correct answer', () => {
  const state = startGame({ totalRounds: 3, secondsPerRound: 15 }, 10);
  const q = state.questions[0];
  const next = submitAnswer(state, q.correctIndex);

  assert.equal(next.roundStatus, 'correct');
  assert.equal(next.hostMood, 'mocking');
  assert.equal(next.players[0].correctCount, 1);
  assert.equal(next.players[0].streak, 1);
  assert.equal(next.players[0].score, calculatePoints(15, 15, 1));
});

test('submitAnswer triggers fury mode, increments rage, and resets streak on wrong answer', () => {
  const state = startGame({ totalRounds: 3, secondsPerRound: 15 }, 10);
  const q = state.questions[0];
  const wrongIdx = (q.correctIndex + 1) % 4;
  const next = submitAnswer(state, wrongIdx);

  assert.equal(next.roundStatus, 'wrong');
  assert.equal(next.hostMood, 'angry');
  assert.equal(next.players[0].wrongCount, 1);
  assert.equal(next.players[0].streak, 0);
  assert.equal(next.furyFlashKey, 1);
  assert.ok(next.hostRage > state.hostRage);
});

test('tickTimer counts down and triggers timeout at zero', () => {
  let state = startGame({ totalRounds: 2, secondsPerRound: 2 }, 7);
  state = tickTimer(state);
  assert.equal(state.timeRemaining, 1);
  assert.equal(state.roundStatus, 'question');

  state = tickTimer(state);
  assert.equal(state.timeRemaining, 0);
  assert.equal(state.roundStatus, 'timeout');
  assert.equal(state.hostMood, 'angry');
  assert.equal(state.furyFlashKey, 1);
});

test('advanceRound rotates players and transitions to gameover after final round', () => {
  let state = startGame({ playerNames: ['P1', 'P2'], totalRounds: 2 }, 5);
  state = submitAnswer(state, state.questions[0].correctIndex);
  state = advanceRound(state);

  assert.equal(state.currentRoundIndex, 1);
  assert.equal(state.activePlayerIndex, 1);
  assert.equal(state.roundStatus, 'question');
  assert.equal(state.hostMood, 'neutral');

  state = triggerTimeout(state);
  state = advanceRound(state);
  assert.equal(state.phase, 'gameover');
});

test('getFilledTimerBlocks maps remaining seconds cleanly into 10 solid blocks', () => {
  assert.equal(getFilledTimerBlocks(15, 15, 10), 10);
  assert.equal(getFilledTimerBlocks(8, 15, 10), 6);
  assert.equal(getFilledTimerBlocks(1, 15, 10), 1);
  assert.equal(getFilledTimerBlocks(0, 15, 10), 0);
});

test('getOverallVerdict classifies low accuracy as angry defeat roast', () => {
  const init = createInitialGameState();
  const verdict = getOverallVerdict([
    { ...init.players[0], correctCount: 1, wrongCount: 7, score: 50 },
  ]);
  assert.equal(verdict.mood, 'angry');
  assert.equal(verdict.title, 'CEREBRO EN HUELGA TOTAL');
});
