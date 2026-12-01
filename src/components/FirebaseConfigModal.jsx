import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Flame, Check, AlertTriangle, Database, Info } from 'lucide-react';
import { isFirebaseConfigured, initFirebase, getStoredFirebaseConfig } from '../firebase/config';

export default function FirebaseConfigModal({ isOpen, onClose, onConfigSaved }) {
  const currentStored = getStoredFirebaseConfig();
  const [apiKey, setApiKey] = useState(currentStored.apiKey || '');
  const [authDomain, setAuthDomain] = useState(currentStored.authDomain || '');
  const [projectId, setProjectId] = useState(currentStored.projectId || '');
  const [storageBucket, setStorageBucket] = useState(currentStored.storageBucket || '');
  const [messagingSenderId, setMessagingSenderId] = useState(currentStored.messagingSenderId || '');
  const [appId, setAppId] = useState(currentStored.appId || '');

  const [jsonInput, setJsonInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const isOnline = isFirebaseConfigured();

  if (!isOpen) return null;

  const handleJsonPaste = (e) => {
    const val = e.target.value;
    setJsonInput(val);
    try {
      // Try to parse firebaseConfig = { ... }
      const match = val.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        if (parsed.apiKey) setApiKey(parsed.apiKey);
        if (parsed.authDomain) setAuthDomain(parsed.authDomain);
        if (parsed.projectId) setProjectId(parsed.projectId);
        if (parsed.storageBucket) setStorageBucket(parsed.storageBucket);
        if (parsed.messagingSenderId) setMessagingSenderId(parsed.messagingSenderId);
        if (parsed.appId) setAppId(parsed.appId);
        setStatusMsg("¡Configuración extraída del JSON!");
      }
    } catch (err) {
      // Ignored if not full json yet
    }
  };

  const handleSave = () => {
    const newConfig = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim(),
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim()
    };

    localStorage.setItem('trivia_toxica_firebase', JSON.stringify(newConfig));
    const res = initFirebase(newConfig);

    if (res.success) {
      setStatusMsg("✅ ¡Conectado a Firebase Firestore con éxito!");
      if (onConfigSaved) onConfigSaved();
      setTimeout(onClose, 1500);
    } else {
      setStatusMsg(`❌ Error: ${res.error}`);
    }
  };

  const handleClear = () => {
    localStorage.removeItem('trivia_toxica_firebase');
    setApiKey('');
    setAuthDomain('');
    setProjectId('');
    setStatusMsg("Credenciales borradas. Usando sincronización local multi-pestaña.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bg-[#141528] border-2 border-white/20 rounded-3xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2 mb-3 pb-3 border-b border-white/10">
          <Database className="w-5 h-5 text-amber-400" />
          <h2 className="text-lg font-black text-white">Configuración Firebase Firestore</h2>
        </div>

        {/* Status banner */}
        <div className={`p-3 rounded-2xl mb-4 text-xs font-bold flex items-center gap-2 border ${
          isOnline
            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
            : 'bg-purple-950/60 border-purple-500/40 text-purple-300'
        }`}>
          {isOnline ? (
            <>
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Conectado a Firebase Firestore en la nube ({projectId || 'Configurado'})</span>
            </>
          ) : (
            <>
              <Info className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Modo Sincronización Local Activo (funciona entre pestañas/navegadores sin servidor)</span>
            </>
          )}
        </div>

        <p className="text-xs text-white/60 mb-3">
          Puedes pegar el objeto de configuración que te da la consola de Firebase o completar los campos:
        </p>

        {/* Quick JSON paste */}
        <div className="mb-4">
          <label className="block text-[11px] font-bold uppercase text-white/70 mb-1">
            Pegar objeto JSON de Firebase Console:
          </label>
          <textarea
            rows={2}
            value={jsonInput}
            onChange={handleJsonPaste}
            placeholder='const firebaseConfig = { apiKey: "...", projectId: "..." };'
            className="w-full bg-[#0a0a14] border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold text-white/70 mb-1">apiKey</label>
            <input
              type="text"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-[#0a0a14] border border-white/15 rounded-xl px-3 py-2 text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-white/70 mb-1">projectId</label>
            <input
              type="text"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              placeholder="tu-proyecto"
              className="w-full bg-[#0a0a14] border border-white/15 rounded-xl px-3 py-2 text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-white/70 mb-1">authDomain</label>
            <input
              type="text"
              value={authDomain}
              onChange={(e) => setAuthDomain(e.target.value)}
              placeholder="tu-proyecto.firebaseapp.com"
              className="w-full bg-[#0a0a14] border border-white/15 rounded-xl px-3 py-2 text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-white/70 mb-1">appId</label>
            <input
              type="text"
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              placeholder="1:123456789:web:..."
              className="w-full bg-[#0a0a14] border border-white/15 rounded-xl px-3 py-2 text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        {statusMsg && (
          <p className="text-xs font-bold mt-3 text-center text-amber-300">
            {statusMsg}
          </p>
        )}

        <div className="flex gap-2 mt-5">
          <button
            onClick={handleSave}
            className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider shadow-lg transition-all"
          >
            Guardar y Conectar
          </button>
          <button
            onClick={handleClear}
            className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-red-400 text-xs font-bold transition-all"
          >
            Limpiar
          </button>
        </div>
      </motion.div>
    </div>
  );
}
