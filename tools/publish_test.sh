#!/bin/bash
# Публикует последний коммит рабочей ветки как тестовую копию: папка test/ в main, адрес <сайт>/test/.
# Само приложение в main не меняется. Прежняя озвучка не копируется, тестовая копия берёт её из audio/.
# Новые голоса audio/v2 копируются в test/audio/v2.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || { echo "Сначала сохраните изменения в коммит"; exit 1; }
git fetch -q origin main
export GIT_INDEX_FILE=$(mktemp -u)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree origin/main
git rm -rfq --cached --ignore-unmatch test  # только во временном индексе
for d in js css img data; do git read-tree --prefix=test/$d/ "HEAD:$d"; done
[ -d audio/v2 ] && git read-tree --prefix=test/audio/v2/ HEAD:audio/v2  # новые голоса, пока слушаем только в тесте
# ?v= по номеру коммита, чтобы браузер не показывал старую копию
page=$(git show HEAD:index.html | sed "s/?v=[0-9.]*\"/?v=$(git rev-parse --short HEAD)\"/" | git hash-object -w --stdin)
git update-index --add --cacheinfo "100644,$page,test/index.html"
commit=$(git commit-tree "$(git write-tree)" -p origin/main -m "Тестовая копия: $(git log -1 --format=%s)")
# защита: вне папки test/ ничего не должно измениться
[ -z "$(git -c core.quotePath=false diff --name-only origin/main "$commit" | grep -v '^test/')" ] || { echo "Изменения вне test/, отмена"; exit 1; }
git push -q origin "$commit:main"
echo "Опубликовано: $commit"
