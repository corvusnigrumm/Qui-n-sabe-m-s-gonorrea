// Game Service: Manages rooms, players, scores and Firestore real-time synchronization
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  onSnapshot 
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';

// Fallback in-browser multi-tab sync using BroadcastChannel and localStorage
// Allows instant multiplayer testing even without an external Firebase setup
class LocalRealtimeFallback {
  constructor() {
    this.channels = new Map();
  }

  getChannel(roomCode) {
    if (!this.channels.has(roomCode)) {
      const channel = new BroadcastChannel(`trivia_toxica_${roomCode}`);
      this.channels.set(roomCode, channel);
    }
    return this.channels.get(roomCode);
  }

  getRoom(roomCode) {
    const raw = localStorage.getItem(`room_${roomCode}`);
    return raw ? JSON.parse(raw) : null;
  }

  saveRoom(roomCode, data) {
    localStorage.setItem(`room_${roomCode}`, JSON.stringify(data));
    const channel = this.getChannel(roomCode);
    channel.postMessage({ type: 'UPDATE', data });
  }

  subscribe(roomCode, callback) {
    const channel = this.getChannel(roomCode);
    const handler = (event) => {
      if (event.data?.type === 'UPDATE') {
        callback(event.data.data);
      }
    };
    channel.addEventListener('message', handler);

    // Initial broadcast
    const current = this.getRoom(roomCode);
    if (current) callback(current);

    return () => {
      channel.removeEventListener('message', handler);
    };
  }
}

const localFallback = new LocalRealtimeFallback();

// Generate a readable 4-letter room code (omitting confusing characters like 0, O, 1, I)
export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Generate unique user ID
export function getOrCreateUserId() {
  let userId = sessionStorage.getItem('trivia_toxica_user_id');
  if (!userId) {
    userId = 'user_' + Math.random().toString(36).substring(2, 9);
    sessionStorage.setItem('trivia_toxica_user_id', userId);
  }
  return userId;
}

export const GameService = {
  // 1. Create a new room
  async createRoom(hostName) {
    const roomCode = generateRoomCode();
    const hostId = getOrCreateUserId();

    const initialRoomData = {
      roomCode,
      hostId,
      status: 'LOBBY', // LOBBY | QUESTION | ROAST_REVEAL | SCOREBOARD | FINISHED
      currentQuestionIndex: 0,
      questionStartTime: Date.now(),
      players: {
        [hostId]: {
          name: hostName.trim() || 'El Anfitrión',
          score: 0,
          currentAnswer: null,
          isHost: true,
          lastAnswerTime: null
        }
      },
      createdAt: Date.now()
    };

    if (isFirebaseConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', roomCode);
        await setDoc(roomRef, initialRoomData);
        console.log(`[Firebase] Room created: ${roomCode}`);
      } catch (err) {
        console.error("Firestore error, falling back to local sync:", err);
        localFallback.saveRoom(roomCode, initialRoomData);
      }
    } else {
      console.log(`[Local Sync] Room created: ${roomCode}`);
      localFallback.saveRoom(roomCode, initialRoomData);
    }

    return { roomCode, userId: hostId };
  },

  // 2. Join an existing room
  async joinRoom(roomCode, playerName) {
    const formattedCode = roomCode.trim().toUpperCase();
    const userId = getOrCreateUserId();

    let roomData = null;

    if (isFirebaseConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formattedCode);
        const snapshot = await getDoc(roomRef);
        if (snapshot.exists()) {
          roomData = snapshot.data();
        }
      } catch (e) {
        console.warn("Firestore fetch error, checking local fallback:", e);
        roomData = localFallback.getRoom(formattedCode);
      }
    } else {
      roomData = localFallback.getRoom(formattedCode);
    }

    if (!roomData) {
      throw new Error(`La sala "${formattedCode}" no existe. Revisa el código.`);
    }

    // Regla de Negocio: Nadie puede entrar si la partida ya está en estado PLAYING (o fuera de LOBBY)
    if (roomData.status !== 'LOBBY') {
      throw new Error('¡La partida ya está en curso! No se admiten más colados.');
    }

    // Check player count (2 to 10 players)
    const playerCount = Object.keys(roomData.players || {}).length;
    if (playerCount >= 10 && !roomData.players[userId]) {
      throw new Error('La sala ya alcanzó el límite máximo de 10 jugadores.');
    }

    // Update players map
    const updatedPlayers = {
      ...roomData.players,
      [userId]: {
        name: playerName.trim() || `Jugador ${playerCount + 1}`,
        score: roomData.players?.[userId]?.score || 0,
        currentAnswer: null,
        isHost: roomData.hostId === userId,
        lastAnswerTime: null
      }
    };

    if (isFirebaseConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formattedCode);
        await updateDoc(roomRef, { players: updatedPlayers });
      } catch (e) {
        localFallback.saveRoom(formattedCode, { ...roomData, players: updatedPlayers });
      }
    } else {
      localFallback.saveRoom(formattedCode, { ...roomData, players: updatedPlayers });
    }

    return { roomCode: formattedCode, userId };
  },

  // 3. Realtime Room Subscription
  subscribeRoom(roomCode, onUpdate, onError) {
    const formattedCode = roomCode.trim().toUpperCase();

    if (isFirebaseConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formattedCode);
        const unsubscribe = onSnapshot(roomRef, (snapshot) => {
          if (snapshot.exists()) {
            onUpdate(snapshot.data());
          } else {
            // Check fallback
            const fallbackData = localFallback.getRoom(formattedCode);
            if (fallbackData) onUpdate(fallbackData);
            else if (onError) onError(new Error("La sala fue eliminada o no existe."));
          }
        }, (err) => {
          console.error("Firestore snapshot error:", err);
          // Subscribe fallback in case of Firestore network drop
          localFallback.subscribe(formattedCode, onUpdate);
        });

        return unsubscribe;
      } catch (e) {
        console.error("Subscription setup error, using local fallback:", e);
        return localFallback.subscribe(formattedCode, onUpdate);
      }
    } else {
      return localFallback.subscribe(formattedCode, onUpdate);
    }
  },

  // 4. Host starts the game
  async startGame(roomCode) {
    const update = {
      status: 'QUESTION',
      currentQuestionIndex: 0,
      questionStartTime: Date.now()
    };

    await this.updateRoomFields(roomCode, (current) => {
      // Clear answers for all players
      const resetPlayers = { ...current.players };
      Object.keys(resetPlayers).forEach(id => {
        resetPlayers[id].currentAnswer = null;
        resetPlayers[id].lastAnswerTime = null;
      });
      return {
        ...update,
        players: resetPlayers
      };
    });
  },

  // 5. Submit an answer
  async submitAnswer(roomCode, userId, answerIndex, timeRemainingSeconds = 0) {
    await this.updateRoomFields(roomCode, (current) => {
      if (!current.players?.[userId]) return current;

      // Only allow submitting if in QUESTION state and hasn't answered yet
      if (current.status !== 'QUESTION') return current;
      if (current.players[userId].currentAnswer !== null) return current;

      const updatedPlayers = {
        ...current.players,
        [userId]: {
          ...current.players[userId],
          currentAnswer: answerIndex,
          lastAnswerTime: Date.now(),
          timeRemainingSeconds
        }
      };

      return { players: updatedPlayers };
    });
  },

  // 6. Transition to ROAST_REVEAL
  async revealRoast(roomCode) {
    await this.updateRoomFields(roomCode, () => ({
      status: 'ROAST_REVEAL'
    }));
  },

  // 7. Transition to SCOREBOARD with points applied
  async showScoreboard(roomCode, correctIndex) {
    await this.updateRoomFields(roomCode, (current) => {
      const updatedPlayers = { ...current.players };

      Object.keys(updatedPlayers).forEach(pId => {
        const player = updatedPlayers[pId];
        if (player.currentAnswer === correctIndex) {
          // Base score: 100 pts
          let points = 100;
          // Speed bonus: up to +50 points based on seconds remaining (0-15s)
          const bonus = Math.round((player.timeRemainingSeconds || 0) * 3.33);
          points += bonus;
          player.score = (player.score || 0) + points;
          player.lastRoundPoints = points;
        } else {
          player.lastRoundPoints = 0;
        }
      });

      return {
        status: 'SCOREBOARD',
        players: updatedPlayers
      };
    });
  },

  // 8. Move to Next Question or FINISHED
  async nextQuestion(roomCode, totalQuestions) {
    await this.updateRoomFields(roomCode, (current) => {
      const nextIdx = current.currentQuestionIndex + 1;

      if (nextIdx >= totalQuestions) {
        return {
          status: 'FINISHED'
        };
      }

      // Reset answers for new question
      const resetPlayers = { ...current.players };
      Object.keys(resetPlayers).forEach(id => {
        resetPlayers[id].currentAnswer = null;
        resetPlayers[id].lastAnswerTime = null;
        resetPlayers[id].timeRemainingSeconds = null;
      });

      return {
        status: 'QUESTION',
        currentQuestionIndex: nextIdx,
        questionStartTime: Date.now(),
        players: resetPlayers
      };
    });
  },

  // 9. Restart to Lobby
  async restartGame(roomCode) {
    await this.updateRoomFields(roomCode, (current) => {
      const resetPlayers = { ...current.players };
      Object.keys(resetPlayers).forEach(id => {
        resetPlayers[id].currentAnswer = null;
        resetPlayers[id].score = 0;
        resetPlayers[id].lastRoundPoints = 0;
      });

      return {
        status: 'LOBBY',
        currentQuestionIndex: 0,
        players: resetPlayers
      };
    });
  },

  // Helper to safely apply update to Firestore and local fallback
  async updateRoomFields(roomCode, updateFn) {
    const formattedCode = roomCode.trim().toUpperCase();

    let current = null;
    if (isFirebaseConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formattedCode);
        const snap = await getDoc(roomRef);
        if (snap.exists()) {
          current = snap.data();
        }
      } catch (e) {
        console.warn("Firestore read failed, checking fallback:", e);
      }
    }

    if (!current) {
      current = localFallback.getRoom(formattedCode);
    }

    if (!current) return;

    const changes = updateFn(current);
    const updatedFullData = { ...current, ...changes };

    if (isFirebaseConfigured()) {
      try {
        const roomRef = doc(db, 'rooms', formattedCode);
        await updateDoc(roomRef, changes);
      } catch (e) {
        console.warn("Firestore update error, updating fallback:", e);
        localFallback.saveRoom(formattedCode, updatedFullData);
      }
    } else {
      localFallback.saveRoom(formattedCode, updatedFullData);
    }
  }
};
