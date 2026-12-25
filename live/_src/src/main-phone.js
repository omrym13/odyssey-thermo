import {Phone} from './store.js';
import {PhoneView} from './phone.js';
import {connectPhone} from './net.js';
const p = new Phone(); new PhoneView(document.querySelector('#phone'), p); connectPhone(p); self.__P = p;
let lock; const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch (e) {} }; wake(); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
