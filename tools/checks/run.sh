#!/bin/bash
# Проверки в браузере. Запуск: tools/checks/run.sh [release|data|theme|buttons|cards|grammar|lessons|resume|phrases …], без слов запускает все.
# Временный сайт: /language/ обычная версия, /language/test/ тестовая. Снимки экранов кладёт в папку, её путь пишет в конце.
# Идут по две сразу: если запустить все вместе, они перегружают машину и падают по времени.
cd "$(git rev-parse --show-toplevel)"
out=$(mktemp -d); site=$out/site/language; mkdir -p "$site/test"
for d in js css img data audio index.html; do ln -s "$PWD/$d" "$site/$d"; [ $d = audio ] || ln -s "$PWD/$d" "$site/test/$d"; done
(cd "$out/site"; exec python3 -c "import http.server as h;h.ThreadingHTTPServer.request_queue_size=256;h.ThreadingHTTPServer(('',8124),h.SimpleHTTPRequestHandler).serve_forever()" >/dev/null 2>&1) & server=$!
trap 'kill $server' EXIT; sleep 1
[ $# -gt 0 ] || set -- data release theme buttons cards grammar lessons resume phrases
bad=0
one(){ if [ "$1" = data ]; then python3 tools/checks/data.py; else timeout 100 node "tools/checks/$1.js" "$out"; fi >"$out/$1.txt" 2>&1; echo $? >"$out/$1.code"; }
for t in "$@"; do
  while [ "$(jobs -rp | wc -l)" -gt 2 ]; do wait -n; done  # сервер и две проверки
  one "$t" &
done
for t in "$@"; do while [ ! -s "$out/$t.code" ]; do sleep .2; done; done
for t in "$@"; do
  echo "== $t"; cat "$out/$t.txt"
  [ "$(cat "$out/$t.code")" = 0 ] && ! grep -q '^ERR' "$out/$t.txt" || { echo "!! $t: есть ошибки"; bad=1; }
done
echo "снимки: $out"; exit $bad
