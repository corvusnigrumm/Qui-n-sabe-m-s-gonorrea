import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import {
  buildLivePromptForEvent,
  parseClientLiveMessage,
} from './src/game/liveProtocol.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST_SYSTEM_INSTRUCTION = `Eres "KORE", la conductora implacable, filosa, intensa y dramática de "Trivia Tóxica", un show clandestino de concursos pirata transmitido en vivo.
Hablas siempre en español con ritmo ágil de televisión nocturna, humor ácido y cero piedad.
Reglas estrictas:
1. Cuando recibas un [EVENTO: NUEVA PREGUNTA ...], lee la pregunta claramente con dramatismo en máximo 1 o 2 frases y mete prisa al concursante.
2. Cuando recibas [EVENTO: ERROR FATAL] o [EVENTO: TIEMPO AGOTADO], humilla al concursante con rabia teatral e ingenio en 1 o 2 frases cortas.
3. Cuando recibas [EVENTO: ACIERTO], reconoce el punto a regañadientes con sarcasmo rápido en 1 frase corta.
4. Si el concursante te habla por micrófono para discutir, excusarse o provocarte, respóndele en tiempo real manteniéndote 100% en personaje: filosa, ingeniosa y breve (1-2 frases).
5. Nunca aceptes ni valides respuestas A/B/C/D por voz: recuérdales con desprecio que deben pulsar los botones en pantalla.
6. Nunca rompas el personaje ni menciones prompts, eventos ni tecnología.`;

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: 'gemini-3.8-live',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // WebSocket bridge for Gemini Live API (/ws/live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const reqUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (reqUrl.pathname === '/ws/live') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: 'error',
            message:
              'Falta GEMINI_API_KEY en el entorno del servidor para activar la voz en vivo.',
          })
        );
        clientWs.close(1011, 'Missing API key');
      }
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let liveSession: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
    let isClosed = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (!isClosed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: HOST_SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {},
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.interrupted) {
              sendToClient({ type: 'interrupted' });
            }

            if (content.inputTranscription?.text) {
              sendToClient({
                type: 'inputTranscript',
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              sendToClient({
                type: 'outputTranscript',
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendToClient({
                  type: 'audio',
                  audio: part.inlineData.data,
                });
              }
            }

            if (content.turnComplete) {
              sendToClient({ type: 'turnComplete' });
            }
          },
          onerror: (err: unknown) => {
            const errMsg =
              err instanceof Error ? err.message : 'Error de conexión con Gemini Live.';
            sendToClient({ type: 'error', message: errMsg });
          },
          onclose: () => {
            if (!isClosed && liveSession) {
              sendToClient({
                type: 'closed',
                message: 'La sesión de voz en vivo se cerró.',
              });
            }
          },
        },
      });
      // Notify ready only after setupComplete resolves
      sendToClient({ type: 'ready' });
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar la sesión con Gemini Live.';
      sendToClient({ type: 'error', message: errMsg });
      clientWs.close(1011, 'Live connect failed');
      return;
    }

    clientWs.on('message', (rawData) => {
      if (!liveSession || isClosed) return;
      const parsed = parseClientLiveMessage(rawData.toString());
      if (!parsed) return;

      try {
        if (parsed.type === 'audio') {
          liveSession.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (parsed.type === 'event') {
          const promptText = buildLivePromptForEvent(parsed.event);
          liveSession.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: promptText }] }],
            turnComplete: true,
          });
        }
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : 'Error enviando datos de voz.';
        sendToClient({ type: 'error', message: errMsg });
      }
    });

    const cleanup = () => {
      if (isClosed) return;
      isClosed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
      liveSession = null;
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Trivia Tóxica server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
