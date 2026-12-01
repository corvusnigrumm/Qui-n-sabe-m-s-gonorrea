import React, { useState, useEffect } from 'react';
import { useGameRoom } from './hooks/useGameRoom';
import { QUESTIONS_BANK, normalizeQuestion } from './data/questions';
import HomeScreen from './components/HomeScreen';
import Lobby from './components/Lobby';
import QuestionScreen from './components/QuestionScreen';
import RoastRevealScreen from './components/RoastRevealScreen';
import ScoreboardScreen from './components/ScoreboardScreen';
import FinishedScreen from './components/FinishedScreen';
import AudioSettingsModal from './components/AudioSettingsModal';
import FirebaseConfigModal from './components/FirebaseConfigModal';

export default function App() {
  const {
    room,
    roomCode,
    playerId,
    isHost,
    myPlayer,
    error,
    createRoom,
    joinRoom,
    startGame,
    submitAnswer,
    advanceToRoast,
    advanceToScoreboard,
    nextQuestion,
    restartGame,
    leaveRoom
  } = useGameRoom();

  // Modales de configuración
  const [isAudioModalOpen, setIsAudioModalOpen] = useState(false);
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState(false);

  // Parsear código de sala por query param (?room=ABCD)
  const [initialRoomCode, setInitialRoomCode] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('room');
    if (codeParam) {
      setInitialRoomCode(codeParam.trim().toUpperCase());
    }
  }, []);

  // Manejador de salida
  const handleLeaveRoom = () => {
    leaveRoom();
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  // Pregunta activa y total
  const currentQIndex = room?.currentQuestionIndex || 0;
  const rawQuestion = QUESTIONS_BANK[currentQIndex % QUESTIONS_BANK.length];
  const currentQuestion = normalizeQuestion(rawQuestion);
  const totalQuestions = QUESTIONS_BANK.length;

  return (
    <div className="min-h-screen flex flex-col justify-between p-2 md:p-6 bg-[radial-gradient(circle_at_50%_10%,_#1c143d_0%,_#0a0b14_60%,_#050508_100%)] text-white">
      
      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-center w-full">
        {!room ? (
          <HomeScreen
            initialRoomCode={initialRoomCode}
            onCreateRoom={createRoom}
            onJoinRoom={joinRoom}
            onOpenAudioSettings={() => setIsAudioModalOpen(true)}
            onOpenFirebaseSettings={() => setIsFirebaseModalOpen(true)}
          />
        ) : room.status === 'LOBBY' ? (
          <Lobby
            room={room}
            userId={playerId}
            isHost={isHost}
            onStartGame={startGame}
            onOpenAudioSettings={() => setIsAudioModalOpen(true)}
            onOpenFirebaseSettings={() => setIsFirebaseModalOpen(true)}
          />
        ) : room.status === 'QUESTION' ? (
          <QuestionScreen
            question={currentQuestion}
            questionIndex={currentQIndex}
            totalQuestions={totalQuestions}
            room={room}
            userId={playerId}
            isHost={isHost}
            onAnswer={submitAnswer}
            onTimeUp={advanceToRoast}
          />
        ) : room.status === 'ROAST_REVEAL' ? (
          <RoastRevealScreen
            question={currentQuestion}
            room={room}
            userId={playerId}
            isHost={isHost}
            onProceedToScoreboard={() => advanceToScoreboard(currentQuestion.correctIndex)}
          />
        ) : room.status === 'SCOREBOARD' ? (
          <ScoreboardScreen
            room={room}
            userId={playerId}
            isHost={isHost}
            currentQuestionIndex={currentQIndex}
            totalQuestions={totalQuestions}
            onNextQuestion={() => nextQuestion(totalQuestions)}
          />
        ) : room.status === 'FINISHED' ? (
          <FinishedScreen
            room={room}
            userId={playerId}
            isHost={isHost}
            onPlayAgain={restartGame}
          />
        ) : null}
      </main>

      {/* Footer con opción de salir de la sala */}
      {room && (
        <footer className="w-full flex justify-between items-center text-xs text-white/40 pt-4 px-4 border-t border-white/5 mt-4">
          <span>Sala activa: <strong className="text-toxic-neon font-mono text-sm">{room.roomCode}</strong></span>
          <button
            onClick={handleLeaveRoom}
            className="text-white/60 hover:text-red-400 font-bold underline transition-colors"
          >
            Abandonar Sala
          </button>
        </footer>
      )}

      {/* Modales */}
      <AudioSettingsModal
        isOpen={isAudioModalOpen}
        onClose={() => setIsAudioModalOpen(false)}
      />

      <FirebaseConfigModal
        isOpen={isFirebaseModalOpen}
        onClose={() => setIsFirebaseModalOpen(false)}
      />

    </div>
  );
}
