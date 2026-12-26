cd /home/claude/live2; rm -rf /tmp/mock; cp -r web /tmp/mock; cp test/mockdb.js src/_mock.js
sed "s#'./fb-phone.js'#'./_mock.js'#;s#'./fb-teach.js'#'./_mock.js'#" src/net.js > src/_net.js
for r in phone teach screen; do sed "s#'./net.js'#'./_net.js'#" src/main-$r.js > src/_main-$r.js; npx esbuild src/_main-$r.js --bundle --format=esm --outfile=/tmp/mock/main-$r.js --log-level=error; done
rm src/_*.js
