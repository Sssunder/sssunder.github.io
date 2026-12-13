# INC-12 · PostgreSQL: копия есть. Можно ли вернуть заказы?

[[00_Roadmap|Маршрут]] · [[Day_11_INC-11|Назад]] · [[Day_13_INC-13|Дальше]]

Неделя 2 · День 12 · P1 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
14:28 UTC · Пул ждёт свободное подключение. В базе 96 из 100 слотов заняты.
Ночью pg_dump завершился успешно. Дата последнего восстановления неизвестна.
```

## Как это работает

Сначала раздели занятые запросами, свободные и зависшие в транзакции сессии. Посмотри возраст транзакций, ожидания и блокирующие PID. Умножь лимит пула на число реплик и оставь резерв для администрирования. Не завершай сессии без согласования.

```text
app replicas -> pools -> sessions -> PostgreSQL
                                       |
                        pg_dump -Fc -> archive
                                       |
                        pg_restore -> restore_test
```

Логический pg_dump снимает согласованный срез одной базы. Архив custom удобно проверять и выборочно восстанавливать через pg_restore. Он не включает роли всего кластера и не заменяет восстановление по журналу WAL на момент времени.

В отдельной пустой базе проверь таблицы, ключи, число строк, контрольную сумму и чтение от нужной роли. Сравнивай с тем же срезом данных. Замерь время восстановления и возраст копии относительно целей RTO и RPO.

## Команды для разбора

Раздели соединения по состояниям. Используй только разрешённую роль.

```bash
psql -X -d reports -c 'SELECT state,count(*) FROM pg_stat_activity GROUP BY state;'
```

Найди длительные транзакции и зависимости без вывода текста запросов.

```bash
psql -X -d reports -c 'SELECT pid,now()-xact_start AS age,wait_event_type,pg_blocking_pids(pid) FROM pg_stat_activity WHERE xact_start IS NOT NULL ORDER BY age DESC;'
```

Сравни верхний предел с суммарным размером пулов.

```bash
psql -X -d reports -c 'SHOW max_connections;'
```

Снимок одной базы в защищённый каталог. Учитывай нагрузку и размер.

```bash
pg_dump -Fc -d reports -f reports.dump
```

Проверь оглавление. Успешный список не равен восстановлению.

```bash
pg_restore -l reports.dump
```

Только для своей проверенной копии в отдельную пустую базу. Владельцы проверяются отдельно.

```bash
pg_restore --exit-on-error --no-owner -d restore_test reports.dump
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Только тестовый postgres:17-alpine без внешней сети. Случайный пароль создаётся внутри и не печатается. Данные и архив удаляются с контейнером. Не подставляй рабочие подключения.

**Шаг 1.** Подними пустой сервер и дождись готовности основного процесса после завершения инициализации.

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
name="dev30d12$(od -An -N6 -tx1 /dev/urandom | tr -d " ")"
cid=$(docker run --name "$name" --rm -d --network none postgres:17-alpine \
  sh -ec 'export POSTGRES_PASSWORD="$(head -c 24 /dev/urandom | base64)"; exec docker-entrypoint.sh postgres')
trap 'docker stop -t 5 "$cid" >/dev/null 2>&1 || :' EXIT
pg() { docker exec -u postgres "$cid" "$@"; }
for i in {1..60}; do
  if pg pg_isready -h 127.0.0.1 -q -U postgres; then break; fi
  sleep 1
done
pg pg_isready -h 127.0.0.1 -U postgres
```

**Шаг 2.** Заведи три заказа. Посмотри реальные состояния сессий без данных пользователей.

```bash
pg createdb reports
sql() { pg psql -X -v ON_ERROR_STOP=1 -At -d "$1" -c "$2"; }
sql reports 'CREATE TABLE orders(id int PRIMARY KEY, amount int NOT NULL); INSERT INTO orders VALUES (1,120),(2,240),(3,90);'
sql reports 'SELECT state,count(*) FROM pg_stat_activity GROUP BY state;'
check='SELECT count(*),sum(amount) FROM orders;'
sql reports "$check"
```

**Шаг 3.** Сними архив, проверь оглавление и восстанови в другую пустую базу.

```bash
pg pg_dump -Fc -d reports -f /tmp/reports.dump
pg pg_restore -l /tmp/reports.dump | grep 'TABLE DATA'
pg createdb restore_test
time pg pg_restore --exit-on-error --no-owner -d restore_test /tmp/reports.dump
```

### Проверка

```bash
test "$(sql reports "$check")" = '3|450'
test "$(sql restore_test "$check")" = '3|450'
test "$(sql restore_test 'SELECT amount FROM orders WHERE id=2;')" = 240
echo 'PASS: 3 orders, sum 450, id 2 = 240'
docker stop -t 5 "$cid"
trap - EXIT
```

Ожидаемый результат: Обе базы вернули 3|450. В восстановленной заказ 2 имеет сумму 240. Этот тест не моделирует перегрузку пула, права приложения и хранение внешних копий.

## Профилактика

* Регулярно восстанавливай копию в отдельный контур, проверяй доступ роли и измеряй RTO.
* Ограничь сумму пулов, наблюдай за временем ожидания и длительными открытыми транзакциями.

## 30 секунд на собеседовании

* При исчерпании пула сверяю активность, ожидания и возраст транзакций. Простое увеличение max_connections может усугубить нехватку ресурсов.
* Успешный dump не доказывает восстановимость. Нужен изолированный restore с контрольным чтением и замером времени.

## Поиск на YouTube и документация

**Postgres Professional**: Postgres Professional Резервное копирование и восстановление PostgreSQL. [Документация](https://www.postgresql.org/docs/current/app-pgdump.html)

**freeCodeCamp.org**: freeCodeCamp.org PostgreSQL database full course psql. [Документация](https://www.postgresql.org/docs/current/app-pgrestore.html)

## Проверка памяти

> [!question]- Чем опасно idle in transaction?
> Клиент ждёт, но транзакция остаётся открытой. Она может удерживать блокировки и мешать очистке старых версий строк.

> [!question]- Что даёт формат -Fc?
> Архив с оглавлением и управляемым восстановлением через pg_restore.

> [!question]- Почему недостаточно проверить количество строк?
> Количество может совпасть при неправильных значениях. Добавь проверку ожидаемой суммы и выборочное чтение.

> [!question]- Чем отличаются RPO и RTO?
> RPO задаёт допустимую потерю данных во времени, RTO задаёт срок восстановления сервиса.

## Мой конспект

### Чем idle отличается от idle in transaction?

Ответ:

### Какие данные кроме строк нужны после восстановления?

Ответ:

### Какие проверки добавишь к сумме и числу заказов?

Ответ:
