// Base de datos de preguntas de Trivia Tóxica
// Carga directa del banco oficial questions.json generado por el Guionista Tóxico
import questionsData from './questions.json';

export const QUESTIONS_BANK = questionsData;

// Helper para normalizar preguntas en cualquier formato
export function normalizeQuestion(q) {
  if (!q) return null;

  if (Array.isArray(q.options) && typeof q.options[0] === 'object' && q.options[0] !== null) {
    const correctIndex = q.options.findIndex(opt => opt.isCorrect === true);
    return {
      ...q,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      options: q.options
    };
  }

  const correctIdx = q.correctIndex ?? 0;
  return {
    ...q,
    correctIndex: correctIdx,
    options: (q.options || []).map((opt, idx) => ({
      text: typeof opt === 'string' ? opt : opt.text,
      isCorrect: idx === correctIdx,
      roast: q.roasts?.[idx] || (idx === correctIdx ? q.correctQuip : "¡Qué respuesta tan absurda, {player}!")
    }))
  };
}

// Diálogos generales de Don Tóxico
export const HOST_DIALOGUES = {
  welcome: [
    "Bienvenidos a la humillación colectiva. Prepárense para quedar en ridículo frente a sus 'amigos'.",
    "Espero que hayan traído dignidad, porque van a salir de aquí sin nada de eso.",
    "Otro grupo de genios incomprendidos... o más bien, de burros con smartphone."
  ],
  gameStart: [
    "¡Comienza la masacre! A ver quién tiene menos de dos neuronas conectadas.",
    "El cronómetro no perdona y mi sarcasmo tampoco. ¡A jugar!",
    "15 segundos por pregunta. Suficiente para que demuestren su analfabetismo cultural."
  ],
  noOneFailed: [
    "¿Todos acertaron? Qué aburrido. Seguro se copiaron la respuesta.",
    "Milagro bíblico: nadie la cagó en esta ronda. Disfruten mientras dure.",
    "Sospechoso... muy sospechoso. ¿Alguien tiene abierto ChatGPT?"
  ],
  everyoneFailed: [
    "¡JAJAJAJA! ¡TODOS FALLARON! ¡Son una vergüenza para sus familias!",
    "¡Ni uno solo! ¡Son un desastre andante! Borren esta aplicación y vuelvan al jardín infantil.",
    "Récord mundial de ignorancia colectiva alcanzado en este mismo instante."
  ],
  finishedChampion: [
    "Bueno, ganó {winnerName}, pero viendo el nivel del resto, ganarle a ustedes es como ganarle una carrera a un caracol cojo.",
    "Tenemos un ganador: {winnerName}. No presumas mucho, competías contra plantas."
  ],
  finishedLoser: [
    "Y en el último y patético lugar... {loserName}. Por favor, desinstala el navegador y pide perdón por existir.",
    "El trofeo de caca del día es para {loserName}. Ni siquiera la suerte te pudo salvar."
  ]
};
