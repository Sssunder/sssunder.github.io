# INC-13 · Redis исчерпал память, нагрузка ушла в базу

[[00_Roadmap|Маршрут]] · [[Day_12_INC-12|Назад]] · [[Day_14_INC-14|Дальше]]

Неделя 2 · День 13 · P1 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
12:00 UTC · Redis: OOM command not allowed. Промахи кэша выросли в 4 раза.
В полдень у всей подборки закончился TTL. PostgreSQL теперь отвечает за 1,8 секунды вместо 60 мс.
```

## Как это работает

При достижении maxmemory политика noeviction отклоняет операции, требующие дополнительной памяти. Сам процесс ещё может отвечать. Сравни used_memory, RSS, значение лимита и ошибки. Оставляй запас для фрагментации, буферов и операций сохранения.

```text
clients -> cache hit -> response
              |
             miss -> one refresh -> database
              |
          TTL + jitter
```

Eviction вытесняет записи при нехватке памяти. Expiration удаляет записи по времени жизни. Политика allkeys-lru подходит для восстанавливаемого кэша, но может уничтожить важную сессию, если смешать разные назначения.

Разброс TTL смягчает синхронное истечение многих ключей. Для одного горячего ключа дополнительно объединяй параллельные обновления в один запрос и ограничивай конкуренцию при обращении в базу.

## Команды для разбора

Сравни used_memory, used_memory_rss и maxmemory.

```bash
redis-cli INFO memory
```

Смотри приращения keyspace_hits, keyspace_misses, evicted_keys и expired_keys.

```bash
redis-cli INFO stats
```

Проверь число ошибок OOM за интересующий интервал.

```bash
redis-cli INFO errorstats
```

Текущая политика, если разрешено администратором.

```bash
redis-cli CONFIG GET maxmemory-policy
```

Оставшееся время жизни в секундах.

```bash
redis-cli TTL card:1
```

Оценка памяти для конкретного известного ключа.

```bash
redis-cli MEMORY USAGE card:1
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Один временный redis:7-alpine без внешней сети. Не нагружаем память до отказа. Моделируем разнос срока жизни шести учебных карточек.

**Шаг 1.** Запусти отдельный кэш с лимитом 32 МиБ. Посмотри параметры до записи.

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
name="dev30d13$(od -An -N6 -tx1 /dev/urandom | tr -d " ")"
cid=$(docker run --name "$name" --rm -d --network none redis:7-alpine \
  redis-server --maxmemory 32mb --maxmemory-policy allkeys-lru --save "" --appendonly no)
trap 'docker stop -t 3 "$cid" >/dev/null 2>&1 || :' EXIT
cache() { docker exec "$cid" redis-cli --raw "$@"; }
for i in {1..20}; do
  if [ "$(cache PING)" = PONG ]; then break; fi
  sleep 1
done
cache INFO memory | grep -E '^used_memory:|^maxmemory'
cache CONFIG GET maxmemory-policy
```

**Шаг 2.** Задай всем карточкам одинаковый срок и сравни TTL. Что произойдёт при одновременном всплеске чтений?

```bash
for i in {1..6}; do cache SET "card:$i" demo EX 600; done
for i in {1..6}; do cache TTL "card:$i"; done
```

**Шаг 3.** Разнеси сроки детерминированно для повторяемости опыта. В сервисе выбирай случайный разброс с учётом допустимой свежести.

```bash
for i in {1..6}; do cache EXPIRE "card:$i" "$((480+i*20))"; done
for i in {1..6}; do cache TTL "card:$i"; done >ttls
cat ttls
cache INFO stats | grep -E '^(evicted_keys|expired_keys):'
```

### Проверка

```bash
test "$(cache DBSIZE)" = 6
test "$(cache CONFIG GET maxmemory-policy | tail -n 1)" = allkeys-lru
awk 'NR>1 && $1<=prev {bad=1} {prev=$1} END{exit (bad || NR!=6 || prev<=0)}' ttls
echo 'PASS: 6 keys, 6 TTLs'
docker stop -t 3 "$cid"
trap - EXIT
```

Ожидаемый результат: Шесть ключей, оставшиеся TTL возрастают примерно от 500 до 600 секунд. Вытеснение не провоцировали. Это проверка разнесения времени, не доказательство снижения нагрузки в проде.

## Профилактика

* Раздели кэш и критичное состояние. Задай лимиты с запасом и подходящую политику для каждого назначения.
* Распредели TTL, объединяй одновременные промахи по ключу и следи за нагрузкой на базу.

## 30 секунд на собеседовании

* Сначала отличаю отказ записи от падения процесса. Смотрю лимит, политику, промахи и прирост вытеснений.
* Для массового истечения ключей распределю TTL. Для горячего ключа нужен один запрос на обновление вместо сотни одинаковых.

## Поиск на YouTube и документация

**Слёрм**: Слёрм Redis кэш память TTL. [Документация](https://redis.io/docs/latest/develop/reference/eviction/)

**DragonflyDB**: DragonflyDB Redis Eviction Policies in 80 Seconds. [Документация](https://redis.io/docs/latest/commands/info/)

## Проверка памяти

> [!question]- Что означает TTL со значением минус один?
> Ключ существует, но срока истечения нет. Минус два означает отсутствие ключа.

> [!question]- Чем отличаются expired_keys и evicted_keys?
> Первая метрика считает истечение срока, вторая считает вытеснение при нехватке памяти.

> [!question]- Почему maxmemory ниже лимита контейнера?
> RSS включает дополнительные расходы. Нужен резерв на служебные операции и фрагментацию.

> [!question]- Решит ли разброс TTL проблему одного горячего ключа?
> Не полностью. Для него ограничь одновременные обновления и используй общий результат.

## Мой конспект

### Почему PING может работать при отказе SET?

Ответ:

### Какие записи нельзя вытеснять как кэш?

Ответ:

### Как проверить эффект разнесения TTL на базе?

Ответ:
