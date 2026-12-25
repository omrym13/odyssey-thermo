import {Lesson, rehearse} from './store.js';
import {Teach, keys} from './teach.js';
import {connectTeacher} from './net.js';
import {curveT} from './curve.js';
const L = new Lesson(); let login = () => {}; new Teach(document.querySelector('#teach'), L, {url: new URL('./', location.href).href, screen: () => open('screen.html', 'screen', 'popup,width=1280,height=720'), login: () => login()}); keys(L); rehearse(L, curveT); connectTeacher(L).then(f => { login = f; }); self.__L = L;
