# INC-08 · Образ на 1,4 ГБ. Сборка занимает семь минут

[[00_Roadmap|Маршрут]] · [[Day_07_INC-07|Назад]] · [[Day_09_INC-09|Дальше]]

Неделя 2 · День 8 · P2 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
12:20 UTC · Время сборки выросло с 80 секунд до 7 минут.
Образ витрины: 1,4 ГБ. Даже правка одного заголовка запускает установку зависимостей.
```

## Как это работает

Отдели передачу контекста от работы сборщика и загрузки слоёв в реестр. Один большой COPY перед установкой зависимостей делает мелкую правку приложения причиной промаха кэша.

```text
context -> .dockerignore -> build: python
                                  |
                            /out/index.html
                                  v
                     runtime: busybox, uid 10001
```

Сначала копируй манифесты и lock файл, потом ставь зависимости. Исходники перенеси ниже. Через .dockerignore исключай локальные данные ещё до передачи контекста. Удаление файла в позднем слое не стирает ранний слой.

В многостадийной сборке тяжёлые инструменты остаются в builder. В финальном образе нужны только runtime и результат. Проверь пользователя и читаемость артефакта. Сравнивай одинаковые платформы и отдельно измеряй холодный и тёплый кэш.

## Команды для разбора

В логе ищи передачу контекста и CACHED. Запускай только свой проверенный Dockerfile.

```bash
docker build --progress=plain -t "$name:demo" .
```

Локальный размер в байтах. Сжатая загрузка в реестр может отличаться.

```bash
docker image inspect "$name:demo" --format "{{.Size}}"
```

Размер и порядок слоёв. Не публикуй внутренние команды сборки.

```bash
docker history "$name:demo"
```

Пользователь образа по умолчанию.

```bash
docker image inspect "$name:demo" --format "{{.Config.User}}"
```

Убедись, что итоговый UID не нулевой.

```bash
docker run --rm --network none "$name:demo" id -u
```

Сколько места занимает кэш выбранного builder.

```bash
docker buildx du
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Нужен BuildKit. Собираем локальную витрину без публикации порта. 1,4 ГБ и 7 минут взяты из учебного алерта, точные размеры зависят от машины.

**Шаг 1.** Создай маленький контекст. В .env только учебная метка. Правило исключает и вложенные секреты.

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
name="dev30d8$(od -An -N6 -tx1 /dev/urandom | tr -d " ")"
printf 'ready\n' >title.txt
echo 'LAB=demo' >.env
printf '.env\n**/.env\n.git\n*.log\n' >.dockerignore
cat >Dockerfile <<'EOF'
FROM python:3.12-alpine AS build
WORKDIR /src
RUN mkdir /out
COPY . .
RUN test ! -f .env && python -c "from pathlib import Path; Path('/out/index.html').write_text(Path('title.txt').read_text().upper())"

FROM busybox:1.37
COPY --from=build /out/ /www/
USER 10001:10001
CMD ["httpd", "-f", "-p", "8080", "-h", "/www"]
EOF
```

**Шаг 2.** Собери образ и посмотри, попал ли Python в историю финальной стадии.

```bash
docker build --progress=plain -t "$name:demo" .
docker history "$name:demo"
docker image inspect "$name:demo" --format '{{.Size}} bytes, user={{.Config.User}}'
```

**Шаг 3.** Поменяй только заголовок. Сравни, какие шаги использовали кэш. Вторая сборка заменит только учебный тег.

```bash
echo 'ready v2' >title.txt
docker build --progress=plain -t "$name:demo" .
```

### Проверка

```bash
docker run --rm --network none "$name:demo" sh -ec '
  test "$(id -u)" = 10001
  test "$(cat /www/index.html)" = "READY V2"
  test ! -e /src/title.txt
  if command -v python; then exit 1; fi
  httpd -p 8080 -h /www
  test "$(wget -qO- http://127.0.0.1:8080/)" = "READY V2"
  echo "PASS: uid 10001, READY V2"
'
docker image rm "$name:demo"
```

Ожидаемый результат: PASS: uid 10001, READY V2. Учебный тег удалён. Базовые образы и кэш остаются. Не делай вывод о задержке продакшена по двум локальным запускам.

## Профилактика

* Разнеси установку зависимостей и частые изменения исходников по слоям.
* Проверь размер, отсутствие служебных файлов и запуск от отдельного UID в CI. Закрепи проверенные базовые образы по digest.

## 30 секунд на собеседовании

* Сначала замерю, где потеряли время. Сравню контекст, промахи кэша и выгрузку слоёв.
* Для статики оставлю сборщик вне runtime и проверю файл от фактического пользователя. Сокращение размера само по себе не доказывает исправность.

## Поиск на YouTube и документация

**Слёрм**: Слёрм Docker оптимизация образов сборка кэш. [Документация](https://docs.docker.com/build/building/multi-stage/)

**freeCodeCamp.org**: freeCodeCamp.org Learn Docker image layers caching Dockerignore. [Документация](https://docs.docker.com/build/cache/optimize/)

## Проверка памяти

> [!question]- Когда применяется .dockerignore?
> При подготовке контекста, до его использования инструкциями COPY.

> [!question]- Что переносит COPY --from?
> Выбранные файлы или каталоги из другой стадии либо образа.

> [!question]- Почему тёплая сборка не отражает чистый CI?
> Удалённый runner может начать без предыдущего кэша и локальных слоёв.

> [!question]- Как проверить UID фактически?
> Запусти id -u в учебном образе и сравни с политикой запуска.

## Мой конспект

### Что инвалидировалось при правке title.txt?

Ответ:

### Почему удалять .env в конце поздно?

Ответ:

### Как проверить runtime без публикации порта?

Ответ:
