#!/bin/bash
# Проверки в браузере. Запуск: tools/checks/run.sh [release|data|buttons|grammar|resume|phrases …], без слов запускает все.
# Временный сайт: /language/ обычная версия, /language/test/ тестовая. Снимки экранов кладёт в папку, её путь пишет в конце.
# Идут по очереди: вместе они перегружают машину и падают по времени.
cd "$(git rev-parse --show-toplevel)"
out=$(mktemp -d); site=$out/site/language; mkdir -p "$site/test"
for d in js css img data audio index.html; do ln -s "$PWD/$d" "$site/$d"; [ $d = audio ] || ln -s "$PWD/$d" "$site/test/$d"; done
(cd "$out/site"; exec python3 -m http.server 8124 >/dev/null 2>&1) & server=$!
trap 'kill $server' EXIT; sleep 1
[ $# -gt 0 ] || set -- data release buttons grammar resume phrases
bad=0
for t in "$@"; do
  echo "== $t"
  if [ "$t" = data ]; then python3 tools/checks/data.py; else timeout 100 node "tools/checks/$t.js" "$out" 2>&1 | tee "$out/$t.txt"; [ "${PIPESTATUS[0]}" = 0 ] && ! grep -q '^ERR' "$out/$t.txt"; fi || { echo "!! $t: есть ошибки"; bad=1; }
done
echo "снимки: $out"; exit $bad
