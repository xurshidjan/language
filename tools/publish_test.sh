#!/bin/bash
# Публикует последний коммит рабочей ветки как тестовую копию: папка test/ в main, адрес <сайт>/test/.
# Само приложение в main не меняется. Озвучка тоже копируется, в test/audio/: сначала проверенная из audio/, поверх неё новая
# из audio_unchecked/. Так новые записи слышны только в тесте, а сами папки в ветке не смешиваются.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || { echo "Сначала сохраните изменения в коммит"; exit 1; }
[[ "$(git show HEAD:tools/voices_checked.json)" == *"\"audio\": \"$(git rev-parse HEAD:audio)\""* ]] || { echo "Проверенные записи в audio/ изменились, отмена. Смотрите python3 tools/voices.py check"; exit 1; }
git fetch -q origin main
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree origin/main
git rm -rfq --cached --ignore-unmatch test  # только во временном индексе
for d in js css img data audio; do git read-tree --prefix=test/$d/ "HEAD:$d"; done
if git rev-parse -q --verify HEAD:audio_unchecked >/dev/null; then
  git ls-tree -r -z HEAD:audio_unchecked | grep -z '\.mp3$' | sed -z 's|^\([0-9]*\) blob \([0-9a-f]*\)\t|\1 \2\ttest/audio/|' | git update-index -z --index-info
fi
# ?v= по номеру коммита, чтобы браузер не показывал старую копию
page=$(git show HEAD:index.html | sed "s/?v=[0-9.]*\"/?v=$(git rev-parse --short HEAD)\"/" | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$page,test/index.html"
commit=$(git commit-tree "$(git write-tree)" -p origin/main -m "Тестовая копия: $(git log -1 --format=%s)")
# защита: вне папки test/ ничего не должно измениться
[ -z "$(git -c core.quotePath=false diff --name-only origin/main "$commit" | grep -v '^test/')" ] || { echo "Изменения вне test/, отмена"; exit 1; }
git push -q origin "$commit:main"
echo "Опубликовано: $commit"
