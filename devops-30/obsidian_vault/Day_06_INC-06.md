# INC-06 · В браузере ошибка CORS. А сертификат ещё жив?

[[00_Roadmap|Маршрут]] · [[Day_05_INC-05|Назад]] · [[Day_07_INC-07|Дальше]]

Неделя 1 · День 6 · P2 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
08:12 UTC · После смены DNS часть клиентов видит ошибку сертификата.
У остальных браузер блокирует ответ API. Мониторинг HTTP с другого узла показывает 200.
```

## Как это работает

Проверяй слои в порядке запроса. DNS возвращает адреса. Сверь A, AAAA, CNAME и TTL на проблемном резолвере. Старый IPv6 адрес может объяснить, почему не все клиенты видят один и тот же сертификат.

```text
browser -> DNS -> IP -> TLS: SNI + SAN + date
                                   |
                     OPTIONS ? -> GET -> CORS
```

На выбранном адресе сервер отвечает на TLS с учётом SNI. Проверь цепочку доверия, срок, имя в SAN и часы клиента. Истёкший сертификат и сертификат чужого имени требуют разных исправлений. Не отключай валидацию ради зелёной проверки.

После TLS браузер применяет CORS. Сверь точный Origin со схемой и портом, а при preflight проверь ещё метод и заголовки в OPTIONS. Для запросов с учётными данными звёздочка не заменяет конкретный Origin. curl показывает ответ без браузерной проверки.

## Команды для разбора

Для своего домена посмотри адрес и TTL у используемого резолвера.

```bash
dig +noall +answer "$host" A
```

Сверь IPv6 маршрут с IPv4.

```bash
dig +noall +answer "$host" AAAA
```

Проверь цепочку и имя на конкретном адресе.

```bash
openssl s_client -connect "$addr:443" -servername "$host" -verify_hostname "$host" -verify_return_error </dev/null
```

Даты действия и имена локального сертификата.

```bash
openssl x509 -in cert.pem -noout -dates -ext subjectAltName
```

Проверь TLS и HEAD без авторизации. Не публикуй служебные заголовки.

```bash
curl -vI "https://$host/"
```

Сравни с preflight браузера. Подставь точные заголовки для своего запроса.

```bash
curl -i -X OPTIONS -H "Origin: $origin" -H "Access-Control-Request-Method: GET" "https://$host/api/"
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны OpenSSL 3, python3, curl, свободный 18086. Учебный сертификат действует сутки и используется только через явный --cacert. DNS заменён локальным --resolve, доверенные корни ОС не меняются.

**Шаг 1.** Выпусти сертификат на api.test. Проверь имя и заметный заранее порог окончания в двое суток.

```bash
set -eu -o pipefail
cd "$(mktemp -d)"
pwd
umask 077
trap 'unlink key.pem 2>/dev/null || :' EXIT
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
  -subj /CN=api.test -addext 'subjectAltName=DNS:api.test' \
  -days 1 -keyout key.pem -out cert.pem
openssl x509 -in cert.pem -noout -dates -ext subjectAltName
if openssl x509 -in cert.pem -checkend 172800 -noout; then exit 1; fi
openssl verify -CAfile cert.pem -verify_hostname api.test cert.pem
```

**Шаг 2.** Подними HTTPS только на loopback. Ответ пока разрешает старый Origin.

```bash
echo https://old.test >origin
cat >api.py <<'PY'
import ssl
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
class API(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Length", "5")
        self.send_header("Access-Control-Allow-Origin", Path("origin").read_text().strip())
        self.end_headers()
        self.wfile.write(b"ready")
server = HTTPServer(("127.0.0.1",18086),API)
ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain("cert.pem","key.pem")
server.socket=ctx.wrap_socket(server.socket,server_side=True)
server.serve_forever()
PY
python3 api.py >api.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || :; unlink key.pem 2>/dev/null || :' EXIT
sleep 1
kill -0 "$pid"
```

**Шаг 3.** Сравни разрешённый Origin с запрошенным. Исправь только локальную политику.

```bash
probe() {
  curl --noproxy '*' --cacert cert.pem --resolve api.test:18086:127.0.0.1 \
    -fsS -H 'Origin: https://ui.test' -D headers -o body https://api.test:18086/
}
probe
grep -i '^Access-Control-Allow-Origin: https://old.test' headers
echo https://ui.test >origin
```

### Проверка

```bash
probe
test "$(cat body)" = ready
tr -d '\r' <headers | grep -iFx 'Access-Control-Allow-Origin: https://ui.test'
echo "PASS: TLS + Origin"
kill "$pid"
unlink key.pem
trap - EXIT
```

Ожидаемый результат: PASS: TLS + Origin. Сертификат подходит, заголовок совпал. Реальная DNS запись и браузерный preflight в опыте не проверялись.

## Профилактика

* Проверяй окончание сертификата на каждом обслуживающем адресе с правильным SNI.
* Сверяй разрешённые источники по списку и проверяй preflight при смене домена.

## 30 секунд на собеседовании

* Я иду от DNS к TLS, затем к HTTP. Если TLS прервался, до проверки CORS дело не дошло.
* Чтобы проверить конкретный адрес, сохраняю исходное имя через --resolve. Затем сравниваю Origin и разрешённые методы с запросом браузера.

## Поиск на YouTube и документация

**Слёрм**: Слёрм DNS TLS сертификаты HTTPS. [Документация](https://docs.openssl.org/3.5/man1/openssl-s_client/)

**Hussein Nasser**: Hussein Nasser CORS preflight HTTPS TLS handshake. [Документация](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

## Проверка памяти

> [!question]- Зачем SNI?
> Чтобы сервер выбрал сертификат для нужного имени при установлении TLS.

> [!question]- Что проверяет -checkend 172800?
> Будет ли сертификат действителен ещё более двух суток по сроку окончания.

> [!question]- Когда браузер может не показать ответ 200 скрипту?
> Когда ответ не удовлетворяет политике CORS запрашивающего источника.

> [!question]- Почему при миграции надо проверять AAAA?
> Часть клиентов пойдёт по IPv6 и может попасть на прежний сервер.

## Мой конспект

### Какие две причины могут дать неверный сертификат?

Ответ:

### Почему 200 не доказывает доступность ответа для JS?

Ответ:

### Что именно обошёл --resolve?

Ответ:
