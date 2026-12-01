import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  advanceRound,
  createInitialGameState,
  getOverallVerdict,
  startGame,
  submitAnswer,
  tickTimer,
} from './game/engine';
import type { GameConfig, GameState } from './game/types';
import { soundFX } from './utils/sound';
import { LiveAudioClient, type VoiceStatus } from './utils/liveAudioClient';
import { localVoice } from './utils/localVoiceSynth';
import { TitleScreen } from './components/TitleScreen';
import { TopTickerBar } from './components/TopTickerBar';
import { HostCharacter } from './components/HostCharacter';
import { QuestionDeck } from './components/QuestionDeck';
import { GameOverModal, PauseModal } from './components/GameModals';

function getInitialAutoState(): {
  initialState: GameState;
  lastConfig: Partial<GameConfig>;
} {
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const autostart = params?.get('autostart') === '1';
  const defaultConfig: Partial<GameConfig> = {
    playerNames: ['VÍCTIMA 1'],
    category: 'all',
  };
  return {
    initialState: autostart
      ? startGame(defaultConfig)
      : createInitialGameState(defaultConfig),
    lastConfig: defaultConfig,
  };
}

export default function App() {
  const initRef = useRef<ReturnType<typeof getInitialAutoState> | null>(null);
  if (!initRef.current) {
    initRef.current = getInitialAutoState();
  }

  const [gameState, setGameState] = useState<GameState>(
    initRef.current.initialState
  );
  const [lastConfig, setLastConfig] = useState<Partial<GameConfig>>(
    initRef.current.lastConfig
  );
  const [muted, setMuted] = useState<boolean>(false);
  const [showRedFlash, setShowRedFlash] = useState<boolean>(false);

  // Live Voice (gemini-3.8-live / Kore) state
  const liveClientRef = useRef<LiveAudioClient | null>(null);
  if (!liveClientRef.current) {
    liveClientRef.current = new LiveAudioClient();
  }
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('disconnected');
  const [voiceWanted, setVoiceWanted] = useState<boolean>(true);
  const [micEnabled, setMicEnabled] = useState<boolean>(false);
  const [isHostSpeaking, setIsHostSpeaking] = useState<boolean>(false);
  const [voiceLevel, setVoiceLevel] = useState<number>(0);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [playerSpeech, setPlayerSpeech] = useState<string>('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const lastNarratedKeyRef = useRef<string>('');

  // Wire LiveAudioClient + LocalVoiceSynth callbacks once
  useEffect(() => {
    const client = liveClientRef.current!;
    client.setCallbacks({
      onStatusChange: (status) => {
        setVoiceStatus(status);
        if (status === 'ready') {
          setVoiceError(null);
          localVoice.stop();
        }
        if (status === 'disconnected' || status === 'error') {
          setMicEnabled(false);
          setIsHostSpeaking(false);
          setVoiceLevel(0);
        }
      },
      onSpeakingChange: (speaking) => {
        setIsHostSpeaking(speaking);
      },
      onOutputLevel: (level) => {
        setVoiceLevel(level);
      },
      onOutputTranscript: (text, isNewTurn) => {
        setLiveTranscript((prev) => (isNewTurn ? text : `${prev}${text}`));
      },
      onInputTranscript: (text) => {
        setPlayerSpeech(text);
      },
      onError: (message) => {
        const lower = message.toLowerCase();
        const hasKeyHint =
          lower.includes('api key') ||
          lower.includes('gemini_api_key') ||
          lower.includes('leaked') ||
          lower.includes('403') ||
          lower.includes('1008');
        const formatted = hasKeyHint
          ? `Gemini Live (${message}) — Configura GEMINI_API_KEY en Settings > Secrets. Voz local activa.`
          : message;
        setVoiceError(formatted);
      },
    });

    localVoice.setCallbacks({
      onSpeakingChange: (speaking) => {
        if (client.getStatus() !== 'ready') {
          setIsHostSpeaking(speaking);
        }
      },
      onLevel: (level) => {
        if (client.getStatus() !== 'ready') {
          setVoiceLevel(level);
        }
      },
    });

    return () => {
      localVoice.stop();
      client.disconnect();
    };
  }, []);

  // Auto-clear player speech caption after 5s
  useEffect(() => {
    if (!playerSpeech) return;
    const t = window.setTimeout(() => setPlayerSpeech(''), 5000);
    return () => window.clearTimeout(t);
  }, [playerSpeech]);

  // Sync body[data-state] for accessibility and state verification
  useEffect(() => {
    document.body.dataset.state = gameState.phase;
  }, [gameState.phase]);

  // Trigger transient red alarm flash when furyFlashKey increments
  useEffect(() => {
    if (gameState.furyFlashKey === 0) return;
    setShowRedFlash(true);
    const t = window.setTimeout(() => setShowRedFlash(false), 380);
    return () => window.clearTimeout(t);
  }, [gameState.furyFlashKey]);

  // Audio FX + Live API narration triggers on game state changes
  const prevOutcomeRef = useRef<string>('question');
  const prevPhaseRef = useRef<string>(gameState.phase);
  useEffect(() => {
    if (
      gameState.phase === 'playing' &&
      prevOutcomeRef.current === 'question' &&
      gameState.roundStatus !== 'question'
    ) {
      if (gameState.roundStatus === 'correct') {
        soundFX.playCorrect();
      } else {
        soundFX.playFuryBuzzer();
      }
    }
    if (gameState.phase === 'gameover' && prevPhaseRef.current !== 'gameover') {
      const verdict = getOverallVerdict(gameState.players);
      soundFX.playFanfare(verdict.mood === 'angry');
    }
    prevOutcomeRef.current = gameState.roundStatus;
    prevPhaseRef.current = gameState.phase;
  }, [gameState.phase, gameState.roundStatus, gameState.players]);

  const localVoiceActive =
    voiceWanted &&
    voiceStatus !== 'ready' &&
    voiceStatus !== 'connecting' &&
    localVoice.isSupported();

  // Send live voice cues (Gemini Live Kore when ready, else browser Web Speech fallback)
  useEffect(() => {
    const useGeminiLive = voiceStatus === 'ready';
    const useLocalFallback = localVoiceActive;
    if (!useGeminiLive && !useLocalFallback) return;

    const client = liveClientRef.current!;

    if (gameState.phase === 'playing') {
      const q = gameState.questions[gameState.currentRoundIndex];
      if (!q) return;
      const activePlayer = gameState.players[gameState.activePlayerIndex];
      const eventKey = `${gameState.roomCode}-${gameState.currentRoundIndex}-${gameState.roundStatus}`;
      if (lastNarratedKeyRef.current === eventKey) return;
      lastNarratedKeyRef.current = eventKey;
      setLiveTranscript('');

      if (useGeminiLive) {
        if (gameState.roundStatus === 'question') {
          client.sendGameEvent({
            kind: 'question',
            round: gameState.currentRoundIndex + 1,
            totalRounds: gameState.totalRounds,
            playerName: activePlayer?.name ?? 'CONCURSANTE',
            category: q.categoryLabel,
            prompt: q.prompt,
          });
        } else if (gameState.roundStatus === 'correct') {
          client.sendGameEvent({
            kind: 'correct',
            playerName: activePlayer?.name ?? 'CONCURSANTE',
            points: gameState.lastPointsDelta,
            streak: activePlayer?.streak ?? 1,
            basePraise: q.praiseOnCorrect,
          });
        } else if (gameState.roundStatus === 'wrong') {
          client.sendGameEvent({
            kind: 'wrong',
            playerName: activePlayer?.name ?? 'CONCURSANTE',
            correctAnswer: q.options[q.correctIndex],
            baseRoast: q.roastOnWrong,
          });
        } else if (gameState.roundStatus === 'timeout') {
          client.sendGameEvent({
            kind: 'timeout',
            playerName: activePlayer?.name ?? 'CONCURSANTE',
            correctAnswer: q.options[q.correctIndex],
            baseRoast: gameState.hostDialogue,
          });
        }
      } else if (useLocalFallback) {
        if (gameState.roundStatus === 'question') {
          localVoice.speak(
            `Ronda ${gameState.currentRoundIndex + 1}. ${q.categoryLabel}. ${q.prompt}`,
            'neutral'
          );
        } else if (gameState.roundStatus === 'correct') {
          localVoice.speak(gameState.hostDialogue, 'mocking', q.audioOnCorrect);
        } else if (gameState.roundStatus === 'wrong') {
          const optIdx = gameState.selectedOptionIndex as 0 | 1 | 2 | 3 | null;
          const customAudio =
            (optIdx !== null ? q.audioByOption?.[optIdx] : undefined) ??
            q.audioOnWrong;
          localVoice.speak(gameState.hostDialogue, 'angry', customAudio);
        } else if (gameState.roundStatus === 'timeout') {
          localVoice.speak(gameState.hostDialogue, 'angry');
        }
      }
    } else if (gameState.phase === 'gameover') {
      const eventKey = `${gameState.roomCode}-gameover`;
      if (lastNarratedKeyRef.current === eventKey) return;
      lastNarratedKeyRef.current = eventKey;
      setLiveTranscript('');

      const sorted = [...gameState.players].sort((a, b) => b.score - a.score);
      const top = sorted[0];
      const verdict = getOverallVerdict(gameState.players);

      if (useGeminiLive) {
        client.sendGameEvent({
          kind: 'gameover',
          winnerName: top?.name ?? 'CONCURSANTE',
          score: top?.score ?? 0,
          verdictTitle: verdict.title,
          baseRoast: verdict.roast,
        });
      } else if (useLocalFallback) {
        localVoice.speak(`${verdict.title}. ${verdict.roast}`, verdict.mood);
      }
    }
  }, [
    voiceStatus,
    localVoiceActive,
    gameState.phase,
    gameState.roomCode,
    gameState.currentRoundIndex,
    gameState.roundStatus,
    gameState.totalRounds,
    gameState.questions,
    gameState.players,
    gameState.activePlayerIndex,
    gameState.lastPointsDelta,
    gameState.hostDialogue,
  ]);

  // 1-second countdown interval during active question
  useEffect(() => {
    if (gameState.phase !== 'playing' || gameState.roundStatus !== 'question') {
      return;
    }
    const interval = window.setInterval(() => {
      setGameState((prev) => {
        if (prev.phase !== 'playing' || prev.roundStatus !== 'question') {
          return prev;
        }
        const next = tickTimer(prev);
        if (next.roundStatus === 'question' && next.timeRemaining <= 5) {
          soundFX.playTick(next.timeRemaining <= 3);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [gameState.phase, gameState.roundStatus]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      liveClientRef.current?.setMuted(next);
      localVoice.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleVoice = useCallback(() => {
    soundFX.playClick();
    localVoice.prime();
    const client = liveClientRef.current!;
    if (voiceWanted || voiceStatus === 'ready' || voiceStatus === 'connecting') {
      setVoiceWanted(false);
      client.disconnect();
      localVoice.stop();
      setLiveTranscript('');
      setVoiceError(null);
    } else {
      setVoiceWanted(true);
      lastNarratedKeyRef.current = '';
      setVoiceError(null);
      client.connect();
    }
  }, [voiceWanted, voiceStatus]);

  const handleRetryLive = useCallback(() => {
    soundFX.playClick();
    localVoice.prime();
    localVoice.stop();
    setVoiceWanted(true);
    lastNarratedKeyRef.current = '';
    setVoiceError(null);
    liveClientRef.current?.connect();
  }, []);

  const handleToggleMic = useCallback(async () => {
    soundFX.playClick();
    localVoice.prime();
    const client = liveClientRef.current!;
    if (micEnabled) {
      client.stopMicrophone();
      setMicEnabled(false);
    } else {
      setVoiceWanted(true);
      setVoiceError(null);
      const started = await client.startMicrophone();
      setMicEnabled(started);
    }
  }, [micEnabled]);

  const handleStart = useCallback(
    (config: Partial<GameConfig>, enableLiveVoice = true) => {
      soundFX.playClick();
      lastNarratedKeyRef.current = '';
      setLiveTranscript('');
      setVoiceError(null);
      setLastConfig(config);
      setGameState(startGame(config));
      if (enableLiveVoice) {
        localVoice.prime();
        setVoiceWanted(true);
        liveClientRef.current?.connect();
      } else {
        setVoiceWanted(false);
        localVoice.stop();
        liveClientRef.current?.disconnect();
      }
    },
    []
  );

  const handleSelectOption = useCallback((optionIndex: number) => {
    soundFX.playClick();
    setGameState((prev) => submitAnswer(prev, optionIndex));
  }, []);

  const handleNextRound = useCallback(() => {
    soundFX.playClick();
    localVoice.stop();
    setLiveTranscript('');
    setGameState((prev) => advanceRound(prev));
  }, []);

  const handlePause = useCallback(() => {
    soundFX.playClick();
    localVoice.stop();
    setGameState((prev) =>
      prev.phase === 'playing' ? { ...prev, phase: 'paused' } : prev
    );
  }, []);

  const handleResume = useCallback(() => {
    soundFX.playClick();
    setGameState((prev) =>
      prev.phase === 'paused' ? { ...prev, phase: 'playing' } : prev
    );
  }, []);

  const handleRestart = useCallback(() => {
    soundFX.playClick();
    localVoice.stop();
    lastNarratedKeyRef.current = '';
    setLiveTranscript('');
    setGameState(startGame(lastConfig));
  }, [lastConfig]);

  const handleExitToTitle = useCallback(() => {
    soundFX.playClick();
    localVoice.stop();
    setVoiceWanted(false);
    lastNarratedKeyRef.current = '';
    setLiveTranscript('');
    liveClientRef.current?.disconnect();
    setGameState(createInitialGameState(lastConfig));
  }, [lastConfig]);

  // Keyboard bindings across game states
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (!isTyping && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (!isTyping && e.key.toLowerCase() === 'v' && gameState.phase === 'playing') {
        e.preventDefault();
        handleToggleVoice();
        return;
      }

      if (gameState.phase === 'title') {
        if (!isTyping && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleStart(lastConfig, true);
        }
        return;
      }

      if (gameState.phase === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          handleResume();
        }
        return;
      }

      if (gameState.phase === 'playing') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          handlePause();
          return;
        }

        if (gameState.roundStatus === 'question') {
          const keyMap: Record<string, number> = {
            a: 0,
            '1': 0,
            b: 1,
            '2': 1,
            c: 2,
            '3': 2,
            d: 3,
            '4': 3,
          };
          const mapped = keyMap[e.key.toLowerCase()];
          if (mapped !== undefined) {
            e.preventDefault();
            handleSelectOption(mapped);
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextRound();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState.phase,
    gameState.roundStatus,
    lastConfig,
    handleStart,
    handleResume,
    handlePause,
    handleSelectOption,
    handleNextRound,
    handleToggleMute,
    handleToggleVoice,
  ]);

  if (gameState.phase === 'title') {
    return <TitleScreen onStart={handleStart} />;
  }

  const currentQuestion = gameState.questions[gameState.currentRoundIndex];
  const isFuryActive =
    gameState.roundStatus === 'wrong' || gameState.roundStatus === 'timeout';
  const isCorrectActive = gameState.roundStatus === 'correct';

  const bgPatternClass = isFuryActive
    ? 'bg-halftone-fury'
    : isCorrectActive
      ? 'bg-halftone-acid'
      : 'bg-halftone-newsprint';

  // Prefer live spoken transcript while Kore is speaking/replying via mic, else game dialogue
  const activeDialogue =
    liveTranscript.trim().length > 0 ? liveTranscript.trim() : gameState.hostDialogue;

  return (
    <div
      className={`relative w-full h-[100dvh] overflow-hidden transition-colors duration-200 ${bgPatternClass}`}
    >
      {/* Full-Screen Blood Red Alarm Flash Overlay on Fury */}
      <AnimatePresence>
        {showRedFlash && (
          <motion.div
            key={`flash-${gameState.furyFlashKey}`}
            aria-hidden="true"
            initial={{ opacity: 0.92 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-40 bg-[#FF2A2A]"
          />
        )}
      </AnimatePresence>

      {/* Main 3-Zone Mobile-First Console Shell (100dvh, zero vertical scroll) */}
      <motion.main
        key={`shake-${gameState.furyFlashKey}`}
        animate={
          gameState.furyFlashKey > 0 && isFuryActive
            ? {
                x: [0, -10, 10, -8, 8, -4, 4, 0],
                y: [0, 6, -6, 4, -4, 0],
                rotate: [0, -1, 1, -0.5, 0.5, 0],
              }
            : { x: 0, y: 0, rotate: 0 }
        }
        transition={{ duration: 0.42, ease: 'easeOut' }}
        className="w-full h-full max-w-4xl mx-auto px-3 py-2 sm:px-6 sm:py-5 flex flex-col justify-between gap-2 sm:gap-4"
      >
        {/* TOP ZONE (~20%): Ticker + Room/Round + Giant Timer & Voice/Mic Controls */}
        <TopTickerBar
          roomCode={gameState.roomCode}
          currentRound={gameState.currentRoundIndex + 1}
          totalRounds={gameState.totalRounds}
          timeRemaining={gameState.timeRemaining}
          secondsPerRound={gameState.secondsPerRound}
          players={gameState.players}
          activePlayerIndex={gameState.activePlayerIndex}
          muted={muted}
          voiceStatus={voiceStatus}
          localVoiceActive={localVoiceActive}
          micEnabled={micEnabled}
          onToggleMute={handleToggleMute}
          onToggleVoice={handleToggleVoice}
          onToggleMic={handleToggleMic}
          onPause={handlePause}
        />

        {/* Compact non-blocking voice error banner if mic/API fails */}
        {voiceError && (
          <div
            role="status"
            data-testid="voice-error-banner"
            className="w-full bg-[#111111] text-[#FFE600] border-[2px] border-[#111111] px-2 py-0.5 sm:px-2.5 sm:py-1 flex items-center justify-between gap-1.5 font-mono-tech text-[10px] sm:text-xs font-bold shrink-0"
          >
            <span className="truncate">{voiceError}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleRetryLive}
                className="bg-[#00E676] text-[#111111] px-1.5 py-0.5 font-extrabold cursor-pointer"
              >
                REINTENTAR
              </button>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="bg-[#FFE600] text-[#111111] px-1.5 py-0.5 font-extrabold cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* CENTER ZONE (~35%): Host Character CRT Stage + Reactive Speech Bubble */}
        <section
          aria-label="Anfitrión del show"
          className="flex-1 min-h-0 flex items-center justify-center py-1"
        >
          <HostCharacter
            mood={gameState.hostMood}
            dialogue={activeDialogue}
            roundStatus={gameState.roundStatus}
            hostRage={gameState.hostRage}
            lastPointsDelta={gameState.lastPointsDelta}
            isSpeaking={isHostSpeaking}
            voiceLevel={voiceLevel}
            micEnabled={micEnabled}
            voiceStatus={voiceStatus}
            localVoiceActive={localVoiceActive}
            playerSpeech={playerSpeech}
          />
        </section>

        {/* BOTTOM ZONE (~45%): Brutalist Question Card + 4 Mechanical Keys */}
        {currentQuestion && (
          <QuestionDeck
            question={currentQuestion}
            roundStatus={gameState.roundStatus}
            selectedOptionIndex={gameState.selectedOptionIndex}
            isLastRound={
              gameState.currentRoundIndex + 1 >= gameState.totalRounds
            }
            onSelectOption={handleSelectOption}
            onNextRound={handleNextRound}
          />
        )}
      </motion.main>

      {/* Modals */}
      {gameState.phase === 'paused' && (
        <PauseModal
          onResume={handleResume}
          onRestart={handleRestart}
          onExitToTitle={handleExitToTitle}
        />
      )}

      {gameState.phase === 'gameover' && (
        <GameOverModal
          players={gameState.players}
          onPlayAgain={handleRestart}
          onExitToTitle={handleExitToTitle}
        />
      )}
    </div>
  );
}
