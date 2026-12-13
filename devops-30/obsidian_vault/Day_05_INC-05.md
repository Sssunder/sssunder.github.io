# INC-05 · Nginx: три разных сбоя за одним адресом

[[00_Roadmap|Маршрут]] · [[Day_04_INC-04|Назад]] · [[Day_06_INC-06|Дальше]]

Неделя 1 · День 5 · P1 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
17:30 UTC · После правки прокси GET /api/report.txt возвращает 404.
Ночью на этом маршруте уже видели 502 и 504. Прямой GET /report.txt сейчас даёт 200.
```

## Как это работает

Для простого prefix location /api/ правило proxy_pass с URI / заменяет совпавший префикс этим URI. Без URI исходный путь обычно сохраняется. Сначала запиши, какой путь ожидает backend.

```text
GET /api/report.txt -> :18082 /api/
  proxy_pass http://app;   -> /api/report.txt 404
  proxy_pass http://app/;  -> /report.txt     200
```

При 502 проверь соединение и формат ответа upstream. При 504 ищи, на каком этапе истекло ожидание. Увеличение таймаута не ускоряет зависший запрос. Сверь upstream_status, upstream_connect_time и upstream_response_time.

Синтаксически верная конфигурация может вести к неправильному ресурсу. Проверь nginx -t, прямой GET и тот же GET через прокси. Смотри, что получил backend. Лаба изолирует именно ошибку пути.

## Команды для разбора

Сверь конфигурацию и доступность нужных файлов перед применением.

```bash
nginx -t
```

Контрольный запрос в backend без прокси.

```bash
curl -sS -i http://127.0.0.1:18083/report.txt
```

Проверь клиентский маршрут.

```bash
curl -sS -i http://127.0.0.1:18082/api/report.txt
```

Слушает ли ожидаемый upstream порт?

```bash
ss -ltn 'sport = :18083'
```

Какой URI реально дошёл?

```bash
tail -n 10 backend.log
```

Различай сбой подключения и задержку чтения.

```bash
grep -E 'timed out|connect\(\) failed|upstream' error.log
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны Nginx, python3, curl, свободные 18082 и 18083. Только локальные процессы и конфиг, без sudo. Не меняй системный Nginx.

**Шаг 1.** Создай backend и проверь ожидаемый путь. Тот же запрос с /api/ пока даст 404.

```bash
set -eu -o pipefail
cd "$(mktemp -d)"
pwd
mkdir public
printf 'ready\n' > public/report.txt
python3 -u -m http.server 18083 --bind 127.0.0.1 --directory public >backend.log 2>&1 &
back=$!
trap 'kill "$back" 2>/dev/null || :' EXIT
sleep 1
kill -0 "$back"
curl -fsS http://127.0.0.1:18083/report.txt
```

**Шаг 2.** Проверь и запусти отдельный прокси без URI в proxy_pass. Найди /api/ в логе backend.

```bash
cat >nginx.conf <<'EOF'
pid nginx.pid;
error_log error.log notice;
events {}
http {
  access_log access.log;
  client_body_temp_path bodies;
  proxy_temp_path proxy_tmp;
  fastcgi_temp_path fcgi;
  uwsgi_temp_path uwsgi;
  scgi_temp_path scgi;
  upstream app { server 127.0.0.1:18083; }
  server {
    listen 127.0.0.1:18082;
    location /api/ { proxy_pass http://app; }
  }
}
EOF
ngx() { nginx -e stderr -p "$PWD/" -c nginx.conf "$@"; }
ngx -t
ngx
trap 'ngx -s quit 2>/dev/null || :; kill "$back" 2>/dev/null || :' EXIT
url=http://127.0.0.1:18082/api/report.txt
test "$(curl -sS -o /dev/null -w '%{http_code}' "$url")" = 404
grep 'GET /api/report.txt' backend.log
```

**Шаг 3.** Добавь URI / и перечитай только локальный конфиг после успешной проверки.

```bash
sed -i 's|http://app;|http://app/;|' nginx.conf
ngx -t && ngx -s reload
sleep 1
```

### Проверка

```bash
test "$(curl -sS -o response -w '%{http_code}' "$url")" = 200
cmp public/report.txt response
tail -n 1 backend.log | grep 'GET /report.txt'
echo "PASS: /api/report.txt -> /report.txt"
ngx -s quit
kill "$back"
trap - EXIT
```

Ожидаемый результат: После reload: 200, совпадение тела, в последней строке backend путь /report.txt. Временные процессы остановлены.

## Профилактика

* Добавь интеграционный тест, который проходит через прокси и проверяет URI на backend.
* Сохраняй статус и длительности upstream, чтобы отделять 502 от таймаутов.

## 30 секунд на собеседовании

* Запрашиваю один ресурс напрямую и через Nginx. Если backend получает лишний префикс, проверю URI в proxy_pass и границы location.
* Для 504 локализую этап ожидания. Для 502 начну с подключения к backend и его ответа. Старые сбои не объясняют сегодняшний 404.

## Поиск на YouTube и документация

**Слёрм**: Слёрм Nginx reverse proxy upstream таймауты. [Документация](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

**Hussein Nasser**: Hussein Nasser NginX Crash Course proxy_pass. [Документация](https://nginx.org/en/docs/beginners_guide.html)

## Проверка памяти

> [!question]- Уберёт ли proxy_pass http://app; префикс /api/?
> В простом prefix location без rewrite он обычно сохранит исходный URI.

> [!question]- Что заменит proxy_pass http://app/; в location /api/?
> Префикс /api/ заменяется на /.

> [!question]- Что означает 504 от прокси?
> Шлюз не дождался своевременного ответа upstream. Найди этап и длительность ожидания.

> [!question]- Почему прокси может дать 502?
> Например, соединение отклонено или upstream закрыл его до корректного ответа.

## Мой конспект

### Какой URI видел backend до и после?

Ответ:

### Чего nginx -t не проверяет?

Ответ:

### Как различить отказ подключения и таймаут чтения?

Ответ:
