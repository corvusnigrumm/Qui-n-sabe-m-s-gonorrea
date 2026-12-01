# Trivia Tóxica — Voz en Tiempo Real del Anfitrión (Gemini Live API)

Añade conversación de voz bidireccional y narración automática al personaje anfitrión de **Trivia Tóxica** utilizando el modelo `gemini-3.8-live` (Live API), manteniendo la estética neo-brutalista pirata y la jugabilidad táctil actual.

## Revisión y Decisiones Confirmadas

> [!IMPORTANT]
> Se aplicarán exactamente las preferencias confirmadas durante la fase de aclaración:

- **Modo de voz elegido**: Conversación en vivo bidireccional + narración automática (el anfitrión lee preguntas, celebra o humilla en voz alta al instante y escucha al jugador por micrófono para discutir en tiempo real).
- **Personalidad de voz**: **Kore** — intensa, filosa y dramática, calibrada como conductora implacable de show nocturno pirata en español.
- **Separación de controles**: Las respuestas `[A]`, `[B]`, `[C]` y `[D]` siguen seleccionándose únicamente mediante botones mecánicos o teclado; el micrófono se usa exclusivamente para charla, excusas y piques en vivo con el anfitrión.

---

## 1. Concepto y Experiencia Principal

- **Qué hace**: Conecta al anfitrión del monitor CRT a una sesión de audio en tiempo real con `gemini-3.8-live`. Cada vez que aparece una nueva pregunta, aciertas, fallas o termina la partida, el anfitrión la narra e improvisa burlas con voz real. Además, puedes activar tu micrófono para responderle, protestar o provocarlo y escuchará e interrumpirá en vivo.
- **Público y contexto**: Grupos en fiesta local (1 a 4 jugadores) o partidas en solitario que buscan que el personaje cobre vida con ritmo televisivo inmediato y cero latencia perceptible.
- **Valor clave**: Sincronía total entre la expresión SVG del monitor CRT, el globo de diálogo y la voz dramática en español sin perder el flujo rápido de `100dvh`.

---

## 2. Experiencia de Usuario y Diseño Visual

### Flujos de Usuario Clave

1. **Activación en Pantalla de Título o Partida**:
   - Al pulsar `¡EMPEZAR EL SHOW!` o activar el interruptor mecánico `VOZ EN VIVO`, el cliente abre la conexión de voz con el servidor y solicita permiso de micrófono solo cuando el usuario habilita el micrófono (permitiendo escuchar la narración automática incluso si el usuario prefiere mantener el micrófono silenciado).
2. **Narración Automática Sincronizada**:
   - **Nueva ronda**: El juego envía el contexto de la pregunta actual al canal en vivo; la conductora lee la pregunta con tono desafiante mientras el bocadillo muestra el texto y el ecualizador del CRT pulsa al ritmo del audio.
   - **Error / Tiempo agotado (Modo Furia)**: Al fallar, además de la sacudida de pantalla y el flash rojo `#FF2A2A`, el anfitrión grita su humillación personalizada en vivo con voz `Kore`.
   - **Acierto**: Reacciona con sarcasmo mordaz reconociendo el punto.
   - **Interrupción natural (Barge-in)**: Si el jugador habla por micrófono mientras el anfitrión habla, el modelo interrumpe su turno, vacía la cola de reproducción y responde al instante al comentario del jugador.
3. **Estados de Error y Fallback**:
   - Si no hay permiso de micrófono o falla la conexión de voz, aparece un aviso brutalista compacto dentro del bloque de control sin bloquear las preguntas ni las respuestas táctiles.

### Identidad Visual e Integración Neo-Brutalista

- **Estética y Paleta**: Se preserva al 100% la identidad de **Trivia Tóxica**: papel periódico `#F4F1EA` con trama halftone, negro tinta `#111111` (bordes de 3px–4px), amarillo alerta `#FFE600`, rojo alarma `#FF2A2A`, verde ácido `#00E676` y sombras duras sin difuminado (`6px 6px 0px #111111`).
- **Controles de Voz Táctiles**:
  - Botón mecánico **`VOZ [V]`** (conecta/desconecta la sesión en vivo) y **`MIC`** (activa/silencia la captura de voz del jugador) integrados junto al control de silencio y pausa en la barra superior, con objetivo táctil `>= 40px` y etiqueta de estado textual explícita (`EN LÍNEA`, `AL AIRE`, `MUDO`) — sin cápsulas redondeadas ni `backdrop-blur`.
- **Animación CRT y Lip-Sync**:
  - La boca SVG del personaje y un pequeño vúmetro de 5 barras sólidas dentro del monitor CRT reaccionan dinámicamente al nivel real de audio saliente (`AnalyserNode` / amplitud PCM) y muestran el estado de escucha cuando el jugador habla.

---

## 3. Decisiones Clave de Producto y Trade-offs

- **Conexión única de voz para narración y diálogo en vivo**:
  - *Enfoque elegido*: Usar una sesión persistente de `gemini-3.8-live` por partida mediante puente WebSocket servidor-cliente, inyectando los eventos de ronda (`nueva pregunta`, `acierto`, `error`, `veredicto`) como contexto del juego para que la voz responda en un solo hilo coherente.
  - *Por qué*: Mantiene memoria conversacional entre la narración del juego y las respuestas habladas del jugador, soporta interrupción en tiempo real y evita reiniciar audio entre rondas.
  - *Alternativa descartada*: Llamadas TTS independientes por cada frase; no permitirían conversar ni interrumpir al anfitrión en vivo.
- **Captura de audio desacoplada de la lectura automática**:
  - *Enfoque elegido*: Separar el interruptor de **Voz del Anfitrión (salida 24 kHz)** del botón de **Micrófono del Jugador (entrada 16 kHz)**.
  - *Por qué*: Permite disfrutar de la narración dramática de `Kore` de inmediato incluso en entornos sin micrófono o cuando el usuario deniega permisos, activando el micrófono a voluntad.

---

## 4. Arquitectura Técnica y Estrategia de Datos

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         NAVEGADOR (React + Web Audio)                   │
│                                                                         │
│  ┌───────────────┐   eventos de ronda   ┌────────────────────────────┐  │
│  │  Motor Trivia │ ───────────────────► │  Controlador Live Audio    │  │
│  │ (Estado/Reglas)│                     │  - Micrófono 16 kHz PCM    │  │
│  └───────────────┘                      │  - Cola Audio 24 kHz PCM   │  │
│         ▲                               │  - Nivel voz -> CRT SVG    │  │
│         │ actualiza transcripción       └─────────────┬──────────────┘  │
│         │ y estado de audio                           │ WebSocket       │
└─────────┼─────────────────────────────────────────────┼─────────────────┘
          │                                             │ (/ws/live)
          │                                             ▼
┌─────────┴───────────────────────────────────────────────────────────────┐
│                    SERVIDOR EXPRESS + WS + VITE                         │
│                                                                         │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │  Puente Seguro Live API                                           │  │
│  │  - Valida mensajes y sanitiza contexto de ronda                   │  │
│  │  - Conecta vía @google/genai -> ai.live.connect                   │  │
│  │  - Modelo: gemini-3.8-live | Voz: Kore | Audio PCM bidireccional  │  │
│  │  - Credencial GEMINI_API_KEY confinada en process.env             │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### Modelo de Estado y Flujo de Audio

- **Estado de Voz en Cliente**:
  - `voiceStatus`: `'disconnected' | 'connecting' | 'ready' | 'error'`
  - `micEnabled`: booleano independiente para transmisión PCM 16 kHz (`AudioWorklet` o nodo procesador `ScriptProcessor` limpio con buffer de entrada).
  - `isHostSpeaking` y `speakingAmplitude` (`0..1`): impulsados desde la cola de reproducción PCM de 24 kHz para animar la boca del SVG y las barras CRT sin re-renderizar innecesariamente el bucle de juego.
  - `liveTranscript`: texto en vivo recibido de `outputAudioTranscription` para sincronizar el globo de diálogo cuando el anfitrión improvisa respuestas al micrófono.
- **Sincronización de Eventos de Juego**:
  - En cada transición (`NEW_QUESTION`, `CORRECT`, `WRONG`, `TIMEOUT`, `GAME_OVER`), si la sesión está activa, se envía un mensaje estructurado compacto al servidor; el servidor lo traduce a un turno contextual claro para `gemini-3.8-live` pidiendo brevedad punzante acorde al estado de humor.
  - Si llega una señal `interrupted` desde Live API, el cliente detiene de inmediato las fuentes `AudioBufferSourceNode` programadas y reinicia `nextStartTime`.
- **Actualización de Entorno y Paquetes**:
  - Se requiere servidor Express unificado con `vite.middlewares` en desarrollo y puente WebSocket (`ws`), además de actualizar `@google/genai` a `>= 2.29.1` para soporte completo de `gemini-3.8-live`.
- **Salvaguardas de Seguridad Integradas**:
  - La clave `GEMINI_API_KEY` permanece estrictamente en el servidor (`process.env`) y nunca se expone ni se solicita en el navegador.
  - El puente WebSocket valida la estructura, el tipo de evento y el tamaño de cada mensaje entrante antes de reenviarlo a la sesión de Live API, y propaga errores claros al cliente si la conexión falla.
