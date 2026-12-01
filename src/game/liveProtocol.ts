export type GameVoiceEvent =
  | {
      kind: 'welcome';
      playerNames: string[];
    }
  | {
      kind: 'question';
      round: number;
      totalRounds: number;
      playerName: string;
      category: string;
      prompt: string;
    }
  | {
      kind: 'correct';
      playerName: string;
      points: number;
      streak: number;
      basePraise: string;
    }
  | {
      kind: 'wrong';
      playerName: string;
      correctAnswer: string;
      baseRoast: string;
    }
  | {
      kind: 'timeout';
      playerName: string;
      correctAnswer: string;
      baseRoast: string;
    }
  | {
      kind: 'gameover';
      winnerName: string;
      score: number;
      verdictTitle: string;
      baseRoast: string;
    };

export type ClientLiveMessage =
  | { type: 'audio'; audio: string }
  | { type: 'event'; event: GameVoiceEvent };

const MAX_AUDIO_CHUNK_BYTES = 131072; // 128 KB max base64 frame
const MAX_TEXT_FIELD_LEN = 400;

function cleanText(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_TEXT_FIELD_LEN);
}

function cleanNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function parseClientLiveMessage(raw: string): ClientLiveMessage | null {
  if (!raw || raw.length > MAX_AUDIO_CHUNK_BYTES + 2048) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') return null;
  const msg = parsed as Record<string, unknown>;

  if (msg.type === 'audio') {
    if (
      typeof msg.audio !== 'string' ||
      msg.audio.length === 0 ||
      msg.audio.length > MAX_AUDIO_CHUNK_BYTES
    ) {
      return null;
    }
    return { type: 'audio', audio: msg.audio };
  }

  if (msg.type === 'event' && msg.event && typeof msg.event === 'object') {
    const ev = msg.event as Record<string, unknown>;
    switch (ev.kind) {
      case 'welcome': {
        const names = Array.isArray(ev.playerNames)
          ? ev.playerNames
              .slice(0, 4)
              .map((n) => cleanText(n, 'CONCURSANTE'))
              .filter(Boolean)
          : ['CONCURSANTE'];
        return {
          type: 'event',
          event: { kind: 'welcome', playerNames: names },
        };
      }
      case 'question': {
        const prompt = cleanText(ev.prompt);
        if (!prompt) return null;
        return {
          type: 'event',
          event: {
            kind: 'question',
            round: cleanNumber(ev.round, 1),
            totalRounds: cleanNumber(ev.totalRounds, 8),
            playerName: cleanText(ev.playerName, 'CONCURSANTE'),
            category: cleanText(ev.category, 'TRIVIA'),
            prompt,
          },
        };
      }
      case 'correct': {
        return {
          type: 'event',
          event: {
            kind: 'correct',
            playerName: cleanText(ev.playerName, 'CONCURSANTE'),
            points: cleanNumber(ev.points, 100),
            streak: cleanNumber(ev.streak, 1),
            basePraise: cleanText(ev.basePraise),
          },
        };
      }
      case 'wrong': {
        return {
          type: 'event',
          event: {
            kind: 'wrong',
            playerName: cleanText(ev.playerName, 'CONCURSANTE'),
            correctAnswer: cleanText(ev.correctAnswer),
            baseRoast: cleanText(ev.baseRoast),
          },
        };
      }
      case 'timeout': {
        return {
          type: 'event',
          event: {
            kind: 'timeout',
            playerName: cleanText(ev.playerName, 'CONCURSANTE'),
            correctAnswer: cleanText(ev.correctAnswer),
            baseRoast: cleanText(ev.baseRoast),
          },
        };
      }
      case 'gameover': {
        return {
          type: 'event',
          event: {
            kind: 'gameover',
            winnerName: cleanText(ev.winnerName, 'CONCURSANTE'),
            score: cleanNumber(ev.score, 0),
            verdictTitle: cleanText(ev.verdictTitle),
            baseRoast: cleanText(ev.baseRoast),
          },
        };
      }
      default:
        return null;
    }
  }

  return null;
}

export function buildLivePromptForEvent(event: GameVoiceEvent): string {
  switch (event.kind) {
    case 'welcome': {
      const list = event.playerNames.join(', ');
      return `[EVENTO: INICIO DEL SHOW] Concursantes en sala: ${list}. Da una bienvenida cortante, intensa y burlona en 1 o 2 frases cortas antes de la primera pregunta.`;
    }
    case 'question': {
      return `[EVENTO: NUEVA PREGUNTA RONDA ${event.round}/${event.totalRounds}] Turno de ${event.playerName}. Categoría: ${event.category}. Lee en voz alta la pregunta con tensión dramática sin revelar la respuesta: "${event.prompt}"`;
    }
    case 'correct': {
      return `[EVENTO: ACIERTO] ${event.playerName} acertó (+${event.points} pts, racha ${event.streak}). Reacciona con sarcasmo mordaz en 1 frase corta inspirada en: "${event.basePraise}"`;
    }
    case 'wrong': {
      return `[EVENTO: ERROR FATAL] ${event.playerName} falló. La correcta era "${event.correctAnswer}". Humíllalo con furia teatral en 1 o 2 frases cortas usando este espíritu: "${event.baseRoast}"`;
    }
    case 'timeout': {
      return `[EVENTO: TIEMPO AGOTADO] A ${event.playerName} se le acabó el tiempo. La correcta era "${event.correctAnswer}". Búrlate de su lentitud en 1 o 2 frases cortas: "${event.baseRoast}"`;
    }
    case 'gameover': {
      return `[EVENTO: FIN DEL SHOW] Ganador/a: ${event.winnerName} con ${event.score} puntos. Veredicto: ${event.verdictTitle}. Cierra el programa en 2 frases cortas con este veredicto: "${event.baseRoast}"`;
    }
  }
}
