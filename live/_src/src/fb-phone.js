import {initializeApp, getApps} from 'firebase/app';
import {getDatabase, ref, set, onValue, onDisconnect} from 'firebase/database';
export const db = c => getDatabase(getApps()[0] || initializeApp(c));
export {ref, set, onValue, onDisconnect};
