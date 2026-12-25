import {Lesson, rehearse} from './store.js';
import {Stage} from './stage.js';
import {keys} from './teach.js';
import {connectTeacher} from './net.js';
const L = new Lesson(); new Stage(document.querySelector('#stage'), L, {url: new URL('./', location.href).href}); keys(L); connectTeacher(L); self.__L = L;
