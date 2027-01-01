#!/bin/bash
# Проверки в браузере. Запуск: tools/checks/run.sh [release|data|theme|nav|back|listen|buttons|cards|chinese|grammar|lessons|books|bookanswers|resume|phrases …], без слов запускает все.
# Временный сайт: /language/ обычная версия, /language/test/ тестовая. Снимки экранов кладёт в папку, её путь пишет в конце.
# Идут по три сразу (JOBS=2 по две): если запустить все вместе, они перегружают машину и падают по времени.
# Самые тяжёлые, grammar, lessons, books и bookanswers, стоят почти в конце.
cd "$(git rev-parse --show-toplevel)"
out=$(mktemp -d); site=$out/site/language; mkdir -p "$site/test"
for d in js css img data index.html; do ln -s "$PWD/$d" "$site/$d"; ln -s "$PWD/$d" "$site/test/$d"; done
ln -s "$PWD/audio" "$site/audio"; mkdir "$site/test/audio"; echo '[]' >"$site/test/audio/list.json"  # записи у теста общие с обычной версией
(cd "$out/site"; exec python3 -c "import http.server as h;h.ThreadingHTTPServer.request_queue_size=256;h.ThreadingHTTPServer(('',8124),h.SimpleHTTPRequestHandler).serve_forever()" >/dev/null 2>&1) & server=$!
trap 'kill $server' EXIT; sleep 1
[ $# -gt 0 ] || set -- data release theme nav back listen buttons cards chinese grammar lessons books bookanswers resume phrases
bad=0
one(){ local from=$SECONDS; if [ "$1" = data ]; then python3 tools/checks/data.py; else timeout 100 node "tools/checks/$1.js" "$out"; fi >"$out/$1.txt" 2>&1; local code=$?; echo $((SECONDS-from)) >"$out/$1.time"; echo $code >"$out/$1.code"; }
for t in "$@"; do
  while [ "$(jobs -rp | wc -l)" -gt "${JOBS:-3}" ]; do wait -n; done  # сервер и сами проверки
  one "$t" &
done
for t in "$@"; do while [ ! -s "$out/$t.code" ]; do sleep .2; done; done
for t in "$@"; do
  echo "== $t ($(cat "$out/$t.time") с)"; cat "$out/$t.txt"
  [ "$(cat "$out/$t.code")" = 0 ] && ! grep -q '^ERR' "$out/$t.txt" || { echo "!! $t: есть ошибки"; bad=1; }
done
echo "снимки: $out"; exit $bad
