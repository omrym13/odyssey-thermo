#!/bin/bash
# בונה את home/ : השיעור אחרי הכיתה, תיקייה קבועה לכל מפגש, בלי סנכרון. מריצים אחרי build.sh
set -e
cd "$(dirname "$0")"; rm -rf home; mkdir -p home
npx esbuild src/main-home.js --bundle --format=esm --splitting --minify --target=safari15,chrome100 --outdir=home --entry-names=[name] --chunk-names=c/[name]-[hash] --log-level=warning --external:*.woff2
cp -r web/fonts web/app.css web/3d home/
V=$(cat home/main-home.js home/app.css | sha1sum | cut -c1-8)
cat > home/index.html <<P
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>סיכום מפגש 6: אדיאבטי הפיך והתפשטות חופשית</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<link rel="stylesheet" href="app.css?v=$V">
<style>html,body{height:100%}</style>
</head>
<body>
<div id="phone" style="min-height:100%"></div>
<script type="module" src="main-home.js?v=$V"></script>
</body>
</html>
P
du -sh home; ls home home/c 2>/dev/null
