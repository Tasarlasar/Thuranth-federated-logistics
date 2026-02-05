import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Firebase configuration - Your actual project
const firebaseConfig = {
  apiKey: "AIzaSyCsOooGYpZ4phLWrkKJb5k86A5cl1j_DHs",
  authDomain: "thuranth-7fd40.firebaseapp.com",
  projectId: "thuranth-7fd40",
  storageBucket: "thuranth-7fd40.firebasestorage.app",
  messagingSenderId: "826227470246",
  appId: "1:826227470246:web:c28496dea91176e03d2967"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

// Development mode logging
if (import.meta.env.DEV) {
  console.log('🔥 Firebase initialized for Thuranth project');
  console.log('📧 Auth Domain:', firebaseConfig.authDomain);
  console.log('🆔 Project ID:', firebaseConfig.projectId);
}

export default app;