// Configuración centralizada de Firebase
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const getEnvConfig = () => ({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
});

export const getStoredConfig = () => {
  try {
    const saved = localStorage.getItem('trivia_toxica_firebase');
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn("Error leyendo config de Firebase de localStorage", e);
  }
  return getEnvConfig();
};

let app = null;
let db = null;

export const initFirebase = (customConfig = null) => {
  const config = customConfig || getStoredConfig();
  if (config && config.projectId && config.apiKey && config.apiKey.length > 5) {
    try {
      app = getApps().length === 0 ? initializeApp(config) : getApp();
      db = getFirestore(app);
      return { success: true, db, app };
    } catch (e) {
      console.error("Fallo inicializando Firebase:", e);
      return { success: false, error: e.message };
    }
  }
  return { success: false, error: "Credenciales de Firebase no configuradas." };
};

initFirebase();

export { app, db };
export const isConfigured = () => !!db;
