/* The lesson after class: the student leads, nothing is sent and nothing is synchronised. One permanent folder for each meeting. */
import {BEATS, PARTS} from './content.js';
import {Phone} from './store.js';
import {PhoneView} from './phone.js';
const SELF = ['jt0', 'jt', 'q8', 'adi3', 'd8']; // not taught in class on 28.12
BEATS.forEach(b => { if (SELF.includes(b.id)) b.home = true; });
PARTS[4] = 'חלק ד׳: ג׳ול-תומסון. לקריאה עצמית, חומר למבחן';
const p = new Phone(), v = new PhoneView(document.querySelector('#phone'), p); p.hear({mode: 'home', b: 0, k: 0, run: 0});
const go = () => { const i = BEATS.findIndex(b => b.id === location.hash.slice(1)); if (i >= 0) v.open(i); }; addEventListener('hashchange', go); go(); self.__P = p; self.__V = v;
