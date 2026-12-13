# INC-10 · После пересоздания сервиса пропали данные

[[00_Roadmap|Маршрут]] · [[Day_09_INC-09|Назад]] · [[Day_11_INC-11|Дальше]]

Неделя 2 · День 10 · P1 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
11:03 UTC · После docker compose down -v база стартовала пустой.
Приложение обращается к localhost:8080 внутри своего контейнера. Вчера сервис был доступен как store.
```

## Как это работает

Сначала останови риск новых записей в пустую базу. Уточни имя проекта Compose, список томов и точки монтирования. Новый проект может создать пустой том рядом со старым. Это другой случай, чем удаление исходного тома.

```text
client -> DNS: store -> store:8080
                           |
                         /www
                           |
                 named volume reports
```

Именованный том живёт отдельно от контейнера. Обычный down оставляет его, а флаг -v может удалить тома проекта. У bind mount путь контролирует хост. Ни один тип монтирования не заменяет проверенную резервную копию.

На общей bridge сети клиенты находят сервис по его имени, а localhost указывает на сам клиентский контейнер. Используй внутренний порт. Файл .env отвечает за подстановку значений и не становится от этого хранилищем секретов.

## Команды для разбора

Проверь, с каким проектом и конфигурацией работаешь.

```bash
docker compose ls
```

Проверь имена сервисов без вывода секретных переменных.

```bash
docker compose -p "$name" config --services
```

Что поднялось в этом проекте?

```bash
docker compose -p "$name" ps -a
```

Отфильтруй тома только этого проекта.

```bash
docker volume ls --filter "label=com.docker.compose.project=$name"
```

Сопоставь тип, источник и каталог назначения. Пути не выкладывай публично.

```bash
docker inspect -f "{{json .Mounts}}" "$sid"
```

Проверь DNS и HTTP из соседнего контейнера.

```bash
docker compose -p "$name" exec -T client wget -qO- http://store:8080/report.txt
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Нужен Docker Compose v2. Два BusyBox в отдельной сети. Создаём и удаляем только свой временный проект со случайным именем. Удаление чужих томов не воспроизводим.

**Шаг 1.** Определи хранилище и клиента без опубликованных портов. Изолируй сеть от внешнего трафика.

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
name="dev30d10$(od -An -N6 -tx1 /dev/urandom | tr -d " ")"
cat >compose.yaml <<'EOF'
services:
  store:
    image: busybox:1.37
    command: ["httpd", "-f", "-p", "8080", "-h", "/www"]
    volumes: [reports:/www]
  client:
    image: busybox:1.37
    command: ["sleep", "1800"]
volumes:
  reports: {}
networks:
  default:
    internal: true
EOF
dc() { docker compose -p "$name" -f compose.yaml "$@"; }
dc config --quiet
dc up -d
trap 'dc down >/dev/null 2>&1 || :' EXIT
sid=$(dc ps -q store)
docker inspect -f '{{json .Mounts}}' "$sid"
```

**Шаг 2.** Запиши маркер в том. Прочитай из другого сервиса по DNS имени store.

```bash
dc exec -T store sh -ec 'echo ready >/www/report.txt'
read_back() { dc exec -T client wget -qO- http://store:8080/report.txt; }
read_back
```

**Шаг 3.** Пересоздай контейнеры, не удаляя том. Какие идентификаторы сменились?

```bash
dc down
docker volume ls --filter "label=com.docker.compose.project=$name"
dc up -d
test "$(dc ps -q store)" != "$sid"
sleep 2
```

### Проверка

```bash
test "$(read_back)" = ready
echo 'PASS: new container, same report'
dc down
trap - EXIT
docker volume rm "$name"_reports
```

Ожидаемый результат: Старый файл прочитан через store из нового контейнера. После PASS удалён только созданный учебный том reports. Восстановление удалённой базы здесь не имитируется.

## Профилактика

* Разделяй доступ к данным и обычные выкладки. Запрещай удаление томов в штатной процедуре релиза.
* Проверь восстановление в изолированной базе. Храни только несекретные образцы окружения в репозитории.

## 30 секунд на собеседовании

* Сначала исключаю смену имени проекта или ошибку монтирования. Пока причина не ясна, защищаю пустую базу от новых записей.
* Если исходного тома нет, ищу снапшот и проверенную копию. Сетевой доступ проверяю из контейнера клиента по имени сервиса.

## Поиск на YouTube и документация

**Слёрм**: Слёрм Docker Compose тома сети сервисы. [Документация](https://docs.docker.com/compose/how-tos/networking/)

**freeCodeCamp.org**: freeCodeCamp.org Learn Docker Compose communicating between containers. [Документация](https://docs.docker.com/engine/storage/volumes/)

## Проверка памяти

> [!question]- Куда ведёт localhost внутри обычного контейнера?
> В сетевое пространство этого контейнера, а не соседнего сервиса.

> [!question]- Чем опасен флаг -v у compose down?
> Он удаляет в том числе именованные тома, объявленные в проекте, если они не внешние.

> [!question]- Что означает bind mount?
> Сопоставление пути хоста с путём в контейнере.

> [!question]- Что проверить перед восстановлением из копии?
> Имя проекта, реальный том, путь монтирования и наличие новых данных, которые нельзя затереть.

## Мой конспект

### Чем отличается пустой новый том от утраченного?

Ответ:

### Какой адрес нужен клиенту для store?

Ответ:

### Почему успешное пересоздание не проверяет резервную копию?

Ответ:
