# INC-09 · Контейнер running, отчёты не выдаёт

[[00_Roadmap|Маршрут]] · [[Day_08_INC-08|Назад]] · [[Day_10_INC-10|Дальше]]

Неделя 2 · День 9 · P1 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
09:14 UTC · Контейнер reports запущен 22 минуты. Health: unhealthy.
Из десяти проверок /ready ни одной успешной. Перезапусков нет.
```

## Как это работает

Статус running подтверждает жизнь главного процесса. Проверка готовности отвечает на другой вопрос: можно ли сейчас направлять сюда пользовательскую нагрузку? Не ограничивайся фактом открытия порта.

```text
PID 1: running -> HTTP :8080
                   +-> /ready 404 -> unhealthy
                   +-> /ready 200 -> healthy
```

Проверь историю Health, выходной код, OOMKilled и RestartCount. Повторяющийся выход процесса, ошибка готовности и падение при старте требуют разных действий. При CrashLoop в Kubernetes нужны события и логи предыдущего запуска.

Обычный Docker не перезапускает контейнер лишь по признаку unhealthy. Для живого процесса с недостающим файлом важно исправить сборку или конфигурацию. Ручная запись в стенде нужна, чтобы доказать гипотезу, а не для постоянного ремонта.

## Команды для разбора

Сравни рабочий статус и состояние healthcheck.

```bash
docker ps -a --filter "name=$name"
```

Вторая часть существует только при заданной проверке.

```bash
docker inspect -f "{{.State.Status}} {{.State.Health.Status}}" "$name"
```

Последние коды и диагностический вывод.

```bash
docker inspect -f "{{json .State.Health.Log}}" "$name"
```

Поищи запросы readiness и ошибки старта.

```bash
docker logs --tail 30 "$name"
```

Сравни рестарты, код и сигнал нехватки памяти.

```bash
docker inspect -f "{{.RestartCount}} {{.State.ExitCode}} {{.State.OOMKilled}}" "$name"
```

Проверь ответ в том же сетевом пространстве, если wget доступен.

```bash
docker exec "$name" wget -qO- http://127.0.0.1:8080/ready
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. BusyBox внутри контейнера слушает 8080, наружу порт не опубликован. Встроенный HEALTHCHECK задан параметрами запуска.

**Шаг 1.** Запусти сервер с пустым каталогом. Проверка требует точное тело ready.

```bash
set -eu -o pipefail
cd "$(mktemp -d)"
pwd
test -z "$(printenv DOCKER_HOST || :)" || { echo "DOCKER_HOST задан, остановка"; exit 1; }
docker context show
case "$(docker context inspect --format '{{.Endpoints.docker.Host}}')" in
  unix://*) : ;;
  *) echo "Нужен локальный сокет Docker в WSL"; exit 1 ;;
esac
name="dev30d9$(od -An -N6 -tx1 /dev/urandom | tr -d " ")"
cid=$(docker run -d --rm --network none --name "$name" \
  --health-cmd='test "$(wget -qO- http://127.0.0.1:8080/ready)" = ready' \
  --health-interval=2s --health-timeout=1s --health-retries=2 \
  busybox:1.37 sh -ec 'mkdir /www; exec httpd -f -p 8080 -h /www')
trap 'docker stop -t 2 "$cid" >/dev/null 2>&1 || :' EXIT
wait_health() {
  for i in {1..30}; do
    if [ "$(docker inspect -f '{{.State.Health.Status}}' "$cid")" = "$1" ]; then return 0; fi
    sleep 1
  done
  return 1
}
wait_health unhealthy
```

**Шаг 2.** Сопоставь статус и лог. Зафиксируй исходный ID и время запуска.

```bash
docker inspect -f '{{.State.Status}} {{.State.Health.Status}} {{.State.OOMKilled}}' "$cid"
docker inspect -f '{{json .State.Health.Log}}' "$cid"
docker logs --tail 10 "$cid"
started=$(docker inspect -f '{{.State.StartedAt}}' "$cid")
```

**Шаг 3.** Добавь только маркер в одноразовом контейнере. Дождись следующей успешной проверки.

```bash
docker exec "$cid" sh -ec 'echo ready >/www/ready'
wait_health healthy
```

### Проверка

```bash
test "$(docker inspect -f '{{.Id}}' "$name")" = "$cid"
test "$(docker inspect -f '{{.State.StartedAt}}' "$cid")" = "$started"
test "$(docker exec "$cid" wget -qO- http://127.0.0.1:8080/ready)" = ready
echo 'PASS: healthy, same ID and start time'
docker stop -t 2 "$cid"
trap - EXIT
```

Ожидаемый результат: PASS: healthy, same ID and start time. Восстановление без рестарта. Контейнер удаляется автоматически.

## Профилактика

* Тестируй отдельно жизнеспособность процесса и готовность принимать нагрузку.
* Собирай историю проверок и число рестартов. Встраивай нужные артефакты в релиз.

## 30 секунд на собеседовании

* При running проверяю ещё готовность и пользовательский путь. Для unhealthy начну с вывода самой проверки.
* Сравню состояние, время запуска и число рестартов. При OOMKilled проверю потребление и лимит, а если отсутствует файл, проверю образ.

## Поиск на YouTube и документация

**Слёрм**: Слёрм Docker run healthcheck диагностика контейнера. [Документация](https://docs.docker.com/reference/dockerfile/#healthcheck)

**TechWorld with Nana**: TechWorld with Nana Docker tutorial troubleshooting logs exec. [Документация](https://docs.docker.com/reference/cli/docker/inspect/)

## Проверка памяти

> [!question]- Что означает running?
> Главный процесс работает. Пользовательский маршрут может быть сломан.

> [!question]- Что даст отсутствие HEALTHCHECK?
> Поля Health может не быть. Это не означает успешную проверку.

> [!question]- Перезапустит ли обычный Docker процесс только за unhealthy?
> Нет. Сам по себе статус проверки не равен завершению процесса.

> [!question]- Как подтвердить отсутствие рестарта?
> Сверь ID контейнера и StartedAt до и после. Один контейнер может перезапуститься с тем же ID.

## Мой конспект

### Что измеряет тест в контейнере и чего не видит?

Ответ:

### Почему один ID ещё не доказывает отсутствие перезапуска?

Ответ:

### Как перенести ремонт в следующую сборку?

Ответ:
