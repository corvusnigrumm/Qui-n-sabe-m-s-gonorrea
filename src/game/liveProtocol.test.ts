import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLivePromptForEvent,
  parseClientLiveMessage,
} from './liveProtocol';

test('parseClientLiveMessage accepts valid audio frame and rejects empty/oversized audio', () => {
  const valid = parseClientLiveMessage(
    JSON.stringify({ type: 'audio', audio: 'AAAA' })
  );
  assert.deepEqual(valid, { type: 'audio', audio: 'AAAA' });

  assert.equal(
    parseClientLiveMessage(JSON.stringify({ type: 'audio', audio: '' })),
    null
  );
  assert.equal(
    parseClientLiveMessage(
      JSON.stringify({ type: 'audio', audio: 'A'.repeat(140000) })
    ),
    null
  );
});

test('parseClientLiveMessage validates game events and rejects invalid JSON or unknown kinds', () => {
  assert.equal(parseClientLiveMessage('not-json'), null);
  assert.equal(
    parseClientLiveMessage(
      JSON.stringify({ type: 'event', event: { kind: 'hack' } })
    ),
    null
  );

  const validEvent = parseClientLiveMessage(
    JSON.stringify({
      type: 'event',
      event: {
        kind: 'question',
        round: 2,
        totalRounds: 8,
        playerName: 'ANA',
        category: 'CIENCIA CRUEL',
        prompt: '¿Cuántos corazones tiene un pulpo?',
      },
    })
  );
  assert.equal(validEvent?.type, 'event');
  if (validEvent?.type === 'event' && validEvent.event.kind === 'question') {
    assert.equal(validEvent.event.round, 2);
    assert.equal(validEvent.event.playerName, 'ANA');
  }
});

test('buildLivePromptForEvent produces dramatic Spanish host cues without leaking answers on questions', () => {
  const qPrompt = buildLivePromptForEvent({
    kind: 'question',
    round: 1,
    totalRounds: 8,
    playerName: 'VÍCTIMA 1',
    category: 'HISTORIA BRUTAL',
    prompt: '¿Qué país regaló la Estatua de la Libertad?',
  });
  assert.ok(qPrompt.includes('RONDA 1/8'));
  assert.ok(qPrompt.includes('¿Qué país regaló la Estatua de la Libertad?'));

  const wrongPrompt = buildLivePromptForEvent({
    kind: 'wrong',
    playerName: 'VÍCTIMA 1',
    correctAnswer: 'Francia',
    baseRoast: '¡FRANCIA!',
  });
  assert.ok(wrongPrompt.includes('ERROR FATAL'));
  assert.ok(wrongPrompt.includes('Francia'));
});
