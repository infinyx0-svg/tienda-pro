// ⚠️ ÚNICO archivo de configuración de Firebase y de Google Sign-In.
//
// Rellena estos valores con los de TU proyecto de Firebase
// (Consola de Firebase → Configuración del proyecto → Tus apps → SDK web).
// También puedes definirlos como variables de entorno al compilar:
//   EXPO_PUBLIC_FIREBASE_API_KEY=... npx expo export
//
// Mientras estén vacíos, la app arranca en MODO DEMO LOCAL: todo funciona
// (registros, categorías, deudas, PDF, sonido) pero los datos se guardan solo
// en este dispositivo y no hay sincronización entre teléfonos.

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
};

// Google Sign-In nativo (Android/iOS). Es el "Web client ID" de OAuth 2.0
// en Google Cloud Console → Credenciales → ID de cliente de OAuth.
// En web no hace falta: se usa el popup de Firebase.
export const googleAuth = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '',
};

export function isFirebaseConfigured() {
  return !!(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}
