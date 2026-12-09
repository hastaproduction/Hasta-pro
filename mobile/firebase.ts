import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Même projet Firebase que l'espace client du site.
const firebaseConfig = {
  apiKey: 'AIzaSyAuciV82FMNcS8eaTmKoRhW6MaZhbuSeCQ',
  authDomain: 'hasta-production-fe12d.firebaseapp.com',
  projectId: 'hasta-production-fe12d',
  storageBucket: 'hasta-production-fe12d.firebasestorage.app',
  messagingSenderId: '157338257092',
  appId: '1:157338257092:web:ea5f605428fa74a5b1ab91',
};

const app = initializeApp(firebaseConfig);
let auth;
try {
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
} catch {
  auth = getAuth(app);
}
const db = getFirestore(app);

export { auth, db };
