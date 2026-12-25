# השיעור החי

שלושה מסכים מסונכרנים: `index.html` (טלפון), `screen.html` (מקרן), `teach.html` (שליטה). `demo.html` מציג את שלושתם בדף אחד, בלי רשת.

- התוכן כולו ב-`src/content.js`, ההערות למסך השליטה ב-`src/notes.js`.
- בנייה: `npm install`, ואז `./build.sh`. מצפה לסצנות התלת-ממד ב-`../three/site` (העתק ב-`three/site`, ובנוסף `three-bundle.js` מ-`../3d/`).
- סנכרון: Firebase Realtime Database, פרויקט odyssey-live. כללי הגישה ב-`database.rules.json`.
