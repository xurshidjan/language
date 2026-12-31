#!/bin/bash
# Публикует последний коммит рабочей ветки как тестовую копию: папка test/ в main, адрес <сайт>/test/. Само приложение в main не меняется.
#   tools/publish_test.sh        обновить тест
#   tools/publish_test.sh main   перенос: обычная версия и тест одной отправкой. Только после слов пользователя «в main» и git merge origin/main
# Озвучка у теста общая с обычной версией, второй копии на сайте нет: у GitHub Pages предел 1 ГБ, а вся озвучка занимает 470 МБ.
# В test/audio/ лежит только то, чего у учеников ещё нет: новые записи из audio_unchecked/ и принятые после последнего переноса.
# Их список в test/audio/list.json, по нему приложение знает, где взять запись (soundFile в js/app.js).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
stop(){ echo "$1"; exit 1; }
[ -z "$(git status --porcelain)" ] || stop "Сначала сохраните изменения в коммит"
[[ "$(git show HEAD:tools/voices_checked.json)" == *"\"audio\": \"$(git rev-parse HEAD:audio)\""* ]] || stop "Проверенные записи в audio/ изменились, отмена. Смотрите python3 tools/voices.py check"
fresh=$(git rev-parse -q --verify HEAD:audio_unchecked || true)
git fetch -q origin main
base=origin/main name="Тестовая копия"
if [ "${1:-}" = main ]; then
  git merge-base --is-ancestor origin/main HEAD || stop "Сначала git merge origin/main"
  [ -z "$fresh" ] || stop "В audio_unchecked/ есть записи, которые пользователь ещё не принял"
  base=HEAD name="Обычная версия и тестовая копия"
elif [ $# -gt 0 ]; then stop "Непонятно: $1"; fi
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
# какой должна быть озвучка в тесте: проверенная, поверх неё новая
git read-tree HEAD:audio
[ -z "$fresh" ] || git ls-tree -r -z "$fresh" | grep -z '\.mp3$' | sed -z 's|^\([0-9]*\) blob \([0-9a-f]*\)\t|\1 \2\t|' | git update-index -z --index-info
sounds=$(git write-tree)
git read-tree "$base"
git rm -rfq --cached --sparse --ignore-unmatch test  # только во временном индексе
for d in js css img data; do git read-tree --prefix=test/$d/ "HEAD:$d"; done
python3 - "$(git rev-parse "$base:audio")" "$sounds" <<'P'
import json, subprocess, sys
def git(*args, text=''):
    return subprocess.run(['git', *args], input=text.encode(), stdout=subprocess.PIPE, check=True).stdout.decode()
raw = git('diff-tree', '-r', '-z', '--no-renames', '--diff-filter=AMT', *sys.argv[1:]).split('\0')[:-1]
new = {path: info.split()[3] for info, path in zip(raw[::2], raw[1::2])}
new['list.json'] = git('hash-object', '-w', '--stdin', text=json.dumps(sorted(p[:-4] for p in new), ensure_ascii=False)).strip()
git('update-index', '-z', '--index-info', text=''.join(f'100644 {blob}\ttest/audio/{path}\0' for path, blob in new.items()))
print('Записей, которые слышны только в тесте:', len(new) - 1)
P
# ?v= по номеру коммита, чтобы браузер не показывал старую копию
page=$(git show HEAD:index.html | sed "s/?v=[0-9.]*\"/?v=$(git rev-parse --short HEAD)\"/" | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$page,test/index.html"
commit=$(git commit-tree "$(git write-tree)" -p "$base" -m "$name: $(git log -1 --no-merges --format=%s)")
# защита: вне папки test/ ничего не должно измениться
[ -z "$(git -c core.quotePath=false diff --name-only "$base" "$commit" | grep -v '^test/')" ] || stop "Изменения вне test/, отмена"
git push -q origin "$commit:main"
echo "Опубликовано: $commit"
