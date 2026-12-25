import {initializeApp, getApps} from 'firebase/app';
import {getDatabase, ref, set, onValue} from 'firebase/database';
import {getAuth, onAuthStateChanged, signInWithPopup, GoogleAuthProvider} from 'firebase/auth';
const app = c => getApps()[0] || initializeApp(c);
export const db = c => getDatabase(app(c)), auth = c => getAuth(app(c)), signIn = a => signInWithPopup(a, new GoogleAuthProvider());
export {ref, set, onValue, onAuthStateChanged};
