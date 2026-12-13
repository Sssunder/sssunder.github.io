# INC-14 · Пятница. Битый релиз и минута на откат

[[00_Roadmap|Маршрут]] · [[Day_13_INC-13|Назад]] · [[Day_15_INC-15|Дальше]]

Неделя 2 · День 14 · P1 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
18:40 UTC · После версии B проверка отчёта вернула busy вместо ready.
Последняя проверенная сборка A сохранена. Цель смены: вернуть чтение за 60 секунд.
```

## Как это работает

Сначала останови продвижение версии B. Сверь время выкладки, затронутый маршрут и состояние данных. Откат приложения может быть небезопасен после несовместимой миграции: проверь старый код на новой схеме до переключения.

```text
PR -> test -> artifact A -> release -> smoke
                |                        |
                +---- rollback <------ B fails
                         |
                   smoke + revert B
```

В CI три отдельных действия: проверить контракт, собрать артефакт и сохранить его вместе с версией. Для CD нужен защищённый этап выдачи прав и повторная проверка пользовательской операции. Не выдавай секреты выкладки обычному тесту PR.

Redeploy переключает трафик на известный рабочий артефакт. git revert добавляет в историю обратное изменение исходников. Команда Git сама по себе не меняет прод. Минуту на возврат измеряй от решения до подтверждённого ответа, отдельно от правки ветки.

## Команды для разбора

Сопоставь версии и изменения.

```bash
git log --oneline -3
```

Изолируй правку целевого файла.

```bash
git diff HEAD~1 HEAD -- status.txt
```

Проверь отсутствие чужих изменений перед обратным коммитом.

```bash
git status --short
```

Локальный тест того же контракта, что в CI.

```bash
bash check.sh status.txt
```

Сверь отпечаток с ранее сохранённой контрольной суммой.

```bash
sha256sum A.txt
```

Обратный коммит только для проверенного обычного коммита в учебной ветке. Не переключает работающий сервис.

```bash
git revert --no-edit "$bad"
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны Git, Bash и coreutils. Локальный репозиторий без remote. Файл live.txt изображает опубликованную версию. GitHub Actions здесь не запускается. Не переноси этот пример в прод без проверки политик и версий actions.

**Шаг 1.** Создай контракт и workflow для PR. Сборка упаковывает один проверенный файл. Секреты и право записи не нужны.

```bash
set -eu -o pipefail
cd "$(mktemp -d)"
pwd
git init -q -b main
git config user.name Lab
git config user.email lab@example.invalid
git config commit.gpgsign false
mkdir -p .github/workflows
cat >check.sh <<'EOF'
set -eu
printf 'ready\n' | cmp - "$1"
EOF
cat >.github/workflows/check.yml <<'EOF'
name: report
on: [pull_request, workflow_dispatch]
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683
        with:
          persist-credentials: false
      - run: bash check.sh status.txt
      - run: tar -czf release.tgz status.txt
      - uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02
        with:
          name: report
          path: release.tgz
          if-no-files-found: error
EOF
printf 'ready\n' >status.txt
git add .github check.sh status.txt
git commit -qm 'Release A'
bash check.sh status.txt
git show HEAD:status.txt >A.txt
sha256sum A.txt >A.sha256
cp A.txt live.txt
```

**Шаг 2.** Для тренировки обойди проверку только на этом учебном файле. Сохрани SHA плохой версии. Убедись, что тест красный.

```bash
printf 'busy\n' >status.txt
git commit -qam 'Broken B'
bad=$(git rev-parse HEAD)
cp status.txt live.txt
git diff HEAD~1 HEAD -- status.txt
if bash check.sh live.txt; then exit 1; else echo 'FAIL expected: B'; fi
```

**Шаг 3.** Переключись на проверенный файл. Замерь время до успешного ответа. Затем исправь историю ветки отдельным коммитом.

```bash
start=$SECONDS
sha256sum -c A.sha256
cp A.txt next.txt
mv next.txt live.txt
bash check.sh live.txt
echo "local rollback: $((SECONDS-start)) seconds"
git revert --no-edit "$bad"
git log --oneline -3
```

### Проверка

```bash
bash check.sh live.txt
bash check.sh status.txt
test "$(git rev-list --count HEAD)" = 3
git diff --exit-code HEAD~2 HEAD -- status.txt
echo 'PASS: live + source ready, 3 commits'
```

Ожидаемый результат: Сбой B виден в тесте. Затем PASS для live и исходника. Три коммита сохранили историю. Время локальной замены не доказывает минуту на реальной инфраструктуре.

## Профилактика

* Требуй успешную проверку до слияния. Публикуй неизменяемые артефакты и сохраняй идентификатор последней рабочей версии.
* Тренируй возврат вместе с обратной совместимостью схемы, шагом остановки и проверкой реального пути.

## 30 секунд на собеседовании

* При сбое останавливаю продвижение и проверяю совместимость предыдущей версии. Возвращаю проверенный артефакт, измеряю восстановление по пользовательской операции.
* Отдельно возвращаю исходники через revert и PR. Не обещаю минуту, пока не измерю полный цикл переключения и проверки.

## Поиск на YouTube и документация

**Слёрм**: Слёрм CI CD релиз откат артефакты. [Документация](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)

**TechWorld with Nana**: TechWorld with Nana GitHub Actions Tutorial Basic Concepts CI CD Pipeline. [Документация](https://git-scm.com/docs/git-revert)

## Проверка памяти

> [!question]- Что делает git revert?
> Добавляет обратный коммит, не стирая историю исходного изменения.

> [!question]- Зачем хранить рабочий артефакт?
> Повторная сборка занимает время и может получить другие зависимости.

> [!question]- Почему одного зелёного CI мало?
> Реальная конфигурация и маршрут могут отличаться. После выкладки проверь критичное действие.

> [!question]- Как снизить риск при смене схемы?
> Сначала добавь совместимые изменения, переведи клиентов, проверь откат и лишь потом удаляй старые поля.

## Мой конспект

### Когда откат версии приложения опасен?

Ответ:

### Какой шаг восстановил live.txt, какой исправил историю?

Ответ:

### Что включить в честный замер времени возврата?

Ответ:
