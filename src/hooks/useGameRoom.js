import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  onSnapshot 
} from 'firebase/firestore';
import { db, isConfigured } from '../firebase/firebase';

// Generador de código aleatorio de sala de 4 letras legibles
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function generateRoomCode() {
  let res = '';
  for (let i = 0; i < 4; i++) {
    res += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
  }
  return res;
}

// Obtener o inicializar ID único persistente por sesión
function getSessionPlayerId() {
  let pid = sessionStorage.getItem('trivia_player_id');
  if (!pid) {
    pid = 'user_' + Math.random().toString(36).substring(2, 9);
    sessionStorage.setItem('trivia_player_id', pid);
  }
  return pid;
}

// Fallback multi-pestaña usando BroadcastChannel para pruebas locales sin Firebase
class LocalSyncFallback {
  constructor() {
    this.channels = new Map();
  }

  getChannel(code) {
    if (!this.channels.has(code)) {
      this.channels.set(code, new BroadcastChannel(`trivia_room_${code}`));
    }
    return this.channels.get(code);
  }

  read(code) {
    const raw = localStorage.getItem(`room_${code}`);
    return raw ? JSON.parse(raw) : null;
  }

  write(code, data) {
    localStorage.setItem(`room_${code}`, JSON.stringify(data));
    this.getChannel(code).postMessage({ type: 'SYNC', data });
  }

  updateAtomic(code, patch) {
    const current = this.read(code) || {};
    // Soportar dot-notation como players.user_123.currentAnswer
    const updated = { ...current };
    Object.entries(patch).forEach(([key, val]) => {
      const parts = key.split('.');
      if (parts.length === 1) {
        updated[parts[0]] = val;
      } else if (parts.length === 3 && parts[0] === 'players') {
        if (!updated.players) updated.players = {};
        if (!updated.players[parts[1]]) updated.players[parts[1]] = {};
        updated.players[parts[1]] = {
          ...updated.players[parts[1]],
          [parts[2]]: val
        };
      }
    });
    this.write(code, updated);
    return updated;
  }

  subscribe(code, onUpdate) {
    const channel = this.getChannel(code);
    const handler = (e) => {
      if (e.data?.type === 'SYNC') {
        onUpdate(e.data.data);
      }
    };
    channel.addEventListener('message', handler);
    const current = this.read(code);
    if (current) onUpdate(current);
    return () => channel.removeEventListener('message', handler);
  }
}

const localSync = new LocalSyncFallback();

export function useGameRoom() {
  const [playerId] = useState(() => getSessionPlayerId());
  const [roomCode, setRoomCode] = useState(() => {
    return sessionStorage.getItem('trivia_active_room') || '';
  });
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Subscripción en tiempo real a la sala
  useEffect(() => {
    if (!roomCode) {
      setRoom(null);
      return;
    }

    sessionStorage.setItem('trivia_active_room', roomCode);
    let unsubscribe = () => {};

    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', roomCode);
        unsubscribe = onSnapshot(roomRef, (snapshot) => {
          if (snapshot.exists()) {
            setRoom(snapshot.data());
            setError('');
          } else {
            // Intentar recuperar del fallback si Firestore no lo tiene
            const fallbackData = localSync.read(roomCode);
            if (fallbackData) {
              setRoom(fallbackData);
            } else {
              setError(`La sala ${roomCode} no existe o fue cerrada.`);
              setRoom(null);
            }
          }
        }, (err) => {
          console.warn("[Firebase] Error en snapshot, usando sincronización local:", err);
          unsubscribe = localSync.subscribe(roomCode, setRoom);
        });
      } catch (err) {
        console.warn("[Firebase] Fallo al suscribir, usando localSync:", err);
        unsubscribe = localSync.subscribe(roomCode, setRoom);
      }
    } else {
      unsubscribe = localSync.subscribe(roomCode, setRoom);
    }

    return () => {
      unsubscribe();
    };
  }, [roomCode]);

  // 1. Crear Sala
  const createRoom = useCallback(async (hostName) => {
    setIsLoading(true);
    setError('');
    const code = generateRoomCode();
    const cleanName = hostName.trim() || 'El Host';

    const initialData = {
      roomCode: code,
      hostId: playerId,
      status: 'LOBBY', // LOBBY | QUESTION | ROAST_REVEAL | SCOREBOARD | FINISHED
      currentQuestionIndex: 0,
      questionStartTime: Date.now(),
      players: {
        [playerId]: {
          name: cleanName,
          score: 0,
          currentAnswer: null,
          isHost: true,
          timeRemainingSeconds: null
        }
      },
      createdAt: Date.now()
    };

    try {
      if (isConfigured()) {
        const roomRef = doc(db, 'rooms', code);
        await setDoc(roomRef, initialData);
      } else {
        localSync.write(code, initialData);
      }
      setRoomCode(code);
      setRoom(initialData);
      return { roomCode: code, playerId };
    } catch (err) {
      console.error("Error creando sala:", err);
      localSync.write(code, initialData);
      setRoomCode(code);
      setRoom(initialData);
      return { roomCode: code, playerId };
    } finally {
      setIsLoading(false);
    }
  }, [playerId]);

  // 2. Unirse a Sala
  const joinRoom = useCallback(async (codeToJoin, playerName) => {
    setIsLoading(true);
    setError('');
    const formatted = codeToJoin.trim().toUpperCase();
    const cleanName = playerName.trim() || 'Jugador';

    let roomData = null;

    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formatted);
        const snap = await getDoc(roomRef);
        if (snap.exists()) {
          roomData = snap.data();
        }
      } catch (e) {
        console.warn("Fallo lectura Firestore, intentando local:", e);
        roomData = localSync.read(formatted);
      }
    } else {
      roomData = localSync.read(formatted);
    }

    if (!roomData) {
      setIsLoading(false);
      throw new Error(`La sala "${formatted}" no existe. Verifica el código.`);
    }

    if (roomData.status !== 'LOBBY') {
      setIsLoading(false);
      throw new Error('¡La partida ya empezó! No se aceptan más jugadores.');
    }

    const currentPlayers = roomData.players || {};
    if (Object.keys(currentPlayers).length >= 10 && !currentPlayers[playerId]) {
      setIsLoading(false);
      throw new Error('La sala ya tiene el límite máximo de 10 jugadores.');
    }

    // Actualización atómica del jugador que ingresa usando dot-notation
    const playerUpdate = {
      [`players.${playerId}`]: {
        name: cleanName,
        score: currentPlayers[playerId]?.score || 0,
        currentAnswer: null,
        isHost: roomData.hostId === playerId,
        timeRemainingSeconds: null
      }
    };

    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formatted);
        await updateDoc(roomRef, playerUpdate);
      } catch (e) {
        localSync.updateAtomic(formatted, playerUpdate);
      }
    } else {
      localSync.updateAtomic(formatted, playerUpdate);
    }

    setRoomCode(formatted);
    setIsLoading(false);
    return { roomCode: formatted, playerId };
  }, [playerId]);

  // 3. Iniciar Partida (Host)
  const startGame = useCallback(async () => {
    if (!roomCode || !room) return;

    // Resetear respuestas de todos los jugadores de forma limpia
    const resetPlayers = { ...room.players };
    Object.keys(resetPlayers).forEach(pId => {
      resetPlayers[pId] = {
        ...resetPlayers[pId],
        currentAnswer: null,
        timeRemainingSeconds: null
      };
    });

    const patch = {
      status: 'QUESTION',
      currentQuestionIndex: 0,
      questionStartTime: Date.now(),
      players: resetPlayers
    };

    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', roomCode);
        await updateDoc(roomRef, patch);
      } catch (e) {
        localSync.write(roomCode, { ...room, ...patch });
      }
    } else {
      localSync.write(roomCode, { ...room, ...patch });
    }
  }, [roomCode, room]);

  // 4. Enviar Respuesta Atómicamente (Evita condición de carrera con dot-notation)
  const submitAnswer = useCallback(async (answerIndex, timeLeft = 0) => {
    if (!roomCode || !room || room.status !== 'QUESTION') return;
    if (room.players?.[playerId]?.currentAnswer !== null && room.players?.[playerId]?.currentAnswer !== undefined) {
      return; // Ya respondió
    }

    // ACTUALIZACIÓN ATÓMICA CON DOT-NOTATION:
    // Nunca sobrescribe el objeto 'players' entero, solo el path específico del jugador
    const atomicPatch = {
      [`players.${playerId}.currentAnswer`]: answerIndex,
      [`players.${playerId}.timeRemainingSeconds`]: timeLeft
    };

    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', roomCode);
        await updateDoc(roomRef, atomicPatch);
      } catch (err) {
        console.error("Error en updateDoc atómico:", err);
        localSync.updateAtomic(roomCode, atomicPatch);
      }
    } else {
      localSync.updateAtomic(roomCode, atomicPatch);
    }
  }, [roomCode, room, playerId]);

  // 5. Revelar Roast
  const advanceToRoast = useCallback(async () => {
    if (!roomCode) return;
    const patch = { status: 'ROAST_REVEAL' };
    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', roomCode);
        await updateDoc(roomRef, patch);
      } catch (e) {
        localSync.updateAtomic(roomCode, patch);
      }
    } else {
      localSync.updateAtomic(roomCode, patch);
    }
  }, [roomCode]);

  // 6. Avanzar al Scoreboard con cálculo de puntos
  const advanceToScoreboard = useCallback(async (correctIndex) => {
    if (!roomCode || !room) return;

    const updatedPlayers = { ...room.players };
    Object.keys(updatedPlayers).forEach(pId => {
      const p = updatedPlayers[pId];
      if (p.currentAnswer === correctIndex) {
        let pts = 100;
        const bonus = Math.round((p.timeRemainingSeconds || 0) * 3.33);
        pts += bonus;
        p.score = (p.score || 0) + pts;
        p.lastRoundPoints = pts;
      } else {
        p.lastRoundPoints = 0;
      }
    });

    const patch = {
      status: 'SCOREBOARD',
      players: updatedPlayers
    };

    if (isConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', roomCode);
        await updateDoc(roomRef, patch);
      } catch (e) {
        localSync.write(roomCode, { ...room, ...patch });
      }
    } else {
      localSync.write(roomCode, { ...room, ...patch });
    }
  }, [roomCode, room]);

  // 7. Siguiente Pregunta o Fin
  const nextQuestion = useCallback(async (totalQuestions) => {
    if (!roomCode || !room) return;
    const nextIdx = (room.currentQuestionIndex || 0) + 1;

    if (nextIdx >= totalQuestions) {
      const patch = { status: 'FINISHED' };
      if (isConfigured()) {
        try {
          await updateDoc(doc(db, 'rooms', roomCode), patch);
        } catch (e) {
          localSync.updateAtomic(roomCode, patch);
        }
      } else {
        localSync.updateAtomic(roomCode, patch);
      }
      return;
    }

    // Reset de respuestas para la nueva pregunta
    const resetPlayers = { ...room.players };
    Object.keys(resetPlayers).forEach(pId => {
      resetPlayers[pId] = {
        ...resetPlayers[pId],
        currentAnswer: null,
        timeRemainingSeconds: null
      };
    });

    const patch = {
      status: 'QUESTION',
      currentQuestionIndex: nextIdx,
      questionStartTime: Date.now(),
      players: resetPlayers
    };

    if (isConfigured()) {
      try {
        await updateDoc(doc(db, 'rooms', roomCode), patch);
      } catch (e) {
        localSync.write(roomCode, { ...room, ...patch });
      }
    } else {
      localSync.write(roomCode, { ...room, ...patch });
    }
  }, [roomCode, room]);

  // 8. Reiniciar partida (Rematch)
  const restartGame = useCallback(async () => {
    if (!roomCode || !room) return;
    const resetPlayers = { ...room.players };
    Object.keys(resetPlayers).forEach(pId => {
      resetPlayers[pId] = {
        ...resetPlayers[pId],
        currentAnswer: null,
        score: 0,
        lastRoundPoints: 0
      };
    });

    const patch = {
      status: 'LOBBY',
      currentQuestionIndex: 0,
      players: resetPlayers
    };

    if (isConfigured()) {
      try {
        await updateDoc(doc(db, 'rooms', roomCode), patch);
      } catch (e) {
        localSync.write(roomCode, { ...room, ...patch });
      }
    } else {
      localSync.write(roomCode, { ...room, ...patch });
    }
  }, [roomCode, room]);

  // 9. Abandonar Sala
  const leaveRoom = useCallback(() => {
    sessionStorage.removeItem('trivia_active_room');
    setRoomCode('');
    setRoom(null);
  }, []);

  const isHost = room ? (room.hostId === playerId || room.players?.[playerId]?.isHost === true) : false;
  const myPlayer = room?.players?.[playerId] || null;
  const playersList = Object.entries(room?.players || {});

  return {
    room,
    roomCode,
    playerId,
    isHost,
    myPlayer,
    playersList,
    isLoading,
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
  };
}
