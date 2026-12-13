window.DEVOPS_EXTRAS = {
  "cliRunbook": [
    {
      "id": 1,
      "cat": "Linux",
      "cmd": "uptime",
      "title": "Нагрузка за три окна",
      "prodCase": "Перед выводом о перегрузке сравни 1, 5 и 15 минут с числом доступных ядер. В Linux в load попадают и задачи в состоянии D."
    },
    {
      "id": 2,
      "cat": "Linux",
      "cmd": "nproc",
      "title": "Сколько ядер доступно процессу",
      "prodCase": "Для оценки нагрузки проверь доступность CPU. В контейнере отдельно сверь ограничения cgroup и версию утилиты."
    },
    {
      "id": 3,
      "cat": "Linux",
      "cmd": "ps -eo pid,ppid,user,stat,pcpu,rss,comm --sort=-pcpu | head -n 11",
      "title": "Кто тратит CPU",
      "prodCase": "Посмотри PID, родителя и состояние процесса. Значение CPU у ps усреднено за время жизни процесса. Для текущей нагрузки нужен второй замер."
    },
    {
      "id": 4,
      "cat": "Linux",
      "cmd": "LC_ALL=C top -b -n 2 -d 1 -o %CPU | awk '/^top -/{n++} n==2 && ++i<=16'",
      "title": "Второй срез CPU",
      "prodCase": "При скачке нагрузки смотри интервал между двумя снимками top из procps. Обычный интерактивный top тоже подойдёт."
    },
    {
      "id": 5,
      "cat": "Linux",
      "cmd": "free -h",
      "title": "Доступная память",
      "prodCase": "Смотри available и swap. Низкое free при большом файловом кэше само по себе не доказывает утечку."
    },
    {
      "id": 6,
      "cat": "Linux",
      "cmd": "vmstat 1 5",
      "title": "Очередь, swap и дисковый обмен",
      "prodCase": "После первой строки сводки ищи устойчивый рост r, b и si/so. Процент wa не указывает на конкретный диск."
    },
    {
      "id": 7,
      "cat": "Linux",
      "cmd": "df -h .",
      "title": "Остаток места на нужном разделе",
      "prodCase": "Запусти из каталога, где не проходит запись. Сверь точку монтирования и свободные байты, особенно внутри контейнера."
    },
    {
      "id": 8,
      "cat": "Linux",
      "cmd": "df -i .",
      "title": "Свободные inodes",
      "prodCase": "Запись падает при свободных гигабайтах. Проверь IFree, затем выясни, кто создаёт множество мелких файлов."
    },
    {
      "id": 9,
      "cat": "Linux",
      "cmd": "du -xhd1 . | sort -hr | head",
      "title": "Тяжёлые каталоги",
      "prodCase": "В проблемном каталоге GNU du не пересекает границы файловой системы. Большой обход создаёт нагрузку на диск."
    },
    {
      "id": 10,
      "cat": "Linux",
      "cmd": "lsof +L1",
      "title": "Удалённые открытые файлы",
      "prodCase": "После ротации df и du расходятся. Найди процесс, который держит файл без ссылок. Без нужных прав видна только часть процессов."
    },
    {
      "id": 11,
      "cat": "Linux",
      "cmd": "systemctl show reports.service -p ActiveState -p SubState -p MainPID -p NRestarts -p Result",
      "title": "Состояние службы",
      "prodCase": "На хосте с systemd проверь, меняется ли счётчик рестартов. reports.service обозначает учебный unit."
    },
    {
      "id": 12,
      "cat": "Linux",
      "cmd": "systemctl show reports.service -p User -p WorkingDirectory -p FragmentPath",
      "title": "Рабочий каталог службы",
      "prodCase": "Если путь к файлу относительный, сравни рабочий каталог и пользователя службы с ручным запуском."
    },
    {
      "id": 13,
      "cat": "Linux",
      "cmd": "journalctl -u reports.service --since '15 minutes ago' --no-pager -n 80",
      "title": "Журнал одной службы",
      "prodCase": "Сверь первое сообщение об ошибке с моментом перезапуска. Не публикуй исходные строки с данными клиентов."
    },
    {
      "id": 14,
      "cat": "Linux",
      "cmd": "journalctl -k -b --no-pager | grep -Ei 'out of memory|oom-kill|killed process'",
      "title": "Следы OOM в ядре",
      "prodCase": "Только текущая загрузка. Сравни время, PID и cgroup с инцидентом. Пустая выдача при ограниченных правах ничего не исключает."
    },
    {
      "id": 15,
      "cat": "Linux",
      "cmd": "readlink -f \"/proc/$$/cwd\"",
      "title": "Рабочая директория процесса",
      "prodCase": "Пример показывает текущую оболочку. Для своего сервиса подставь его PID вместо $$ и сравни каталог с ожидаемым."
    },
    {
      "id": 16,
      "cat": "Network",
      "cmd": "ss -lntp",
      "title": "Слушающие TCP порты",
      "prodCase": "Сверь адрес привязки и порт. Сокет на 127.0.0.1 не принимает прямые внешние подключения. PID зависит от прав."
    },
    {
      "id": 17,
      "cat": "Network",
      "cmd": "ss -s",
      "title": "Сводка сокетов",
      "prodCase": "Если соединений стало больше, сравни несколько снимков. Большое число TIME_WAIT само по себе не означает утечку."
    },
    {
      "id": 18,
      "cat": "Network",
      "cmd": "ip -br address",
      "title": "Интерфейсы и адреса",
      "prodCase": "Если приложение слушает не на том адресе, сопоставь интерфейс и пространство имён сети."
    },
    {
      "id": 19,
      "cat": "Network",
      "cmd": "ip route get 192.0.2.10",
      "title": "Выбор маршрута",
      "prodCase": "Учебный IP для документации. Ядро показывает маршрут и исходный адрес без отправки пакета. Доступность сервиса проверяй отдельно."
    },
    {
      "id": 20,
      "cat": "Network",
      "cmd": "getent ahosts localhost",
      "title": "Разрешение имени в системе",
      "prodCase": "Сверь ответ системного резолвера с DNS. На результат влияют порядок NSS и /etc/hosts."
    },
    {
      "id": 21,
      "cat": "Network",
      "cmd": "dig +noall +answer +comments example.org A",
      "title": "DNS ответ и TTL",
      "prodCase": "В примере для публичного домена посмотри статус и секцию Answer. Для внутренней зоны используй только разрешённый резолвер."
    },
    {
      "id": 22,
      "cat": "Network",
      "cmd": "dig +noall +answer +comments www.example.org CNAME",
      "title": "Проверка псевдонима",
      "prodCase": "Пустой ответ на CNAME допустим для прямой записи A или AAAA. Сначала проверь статус и тип ответа."
    },
    {
      "id": 23,
      "cat": "Network",
      "cmd": "curl -sS -i --max-time 5 http://127.0.0.1:18081/report.txt",
      "title": "Проверка пути через GET",
      "prodCase": "Для локального сервера сравни статус и тело. Код 200 может скрывать страницу ошибки."
    },
    {
      "id": 24,
      "cat": "Network",
      "cmd": "curl -sS --max-time 5 -o /dev/null -w 'http=%{http_code} connect=%{time_connect} ttfb=%{time_starttransfer} total=%{time_total}\\n' http://127.0.0.1:18081/report.txt",
      "title": "Время до первого байта",
      "prodCase": "Сравни установку TCP и ожидание первого байта на нескольких запросах. Метки отсчитываются от начала запроса."
    },
    {
      "id": 25,
      "cat": "Network",
      "cmd": "openssl s_client -connect 127.0.0.1:8443 -servername localhost -verify_hostname localhost -verify_return_error -brief </dev/null",
      "title": "TLS с проверкой имени",
      "prodCase": "Требуется свой локальный HTTPS сервер с SAN localhost и доверенной цепочкой. SNI выбирает виртуальный хост, проверка имени ловит чужой сертификат."
    },
    {
      "id": 26,
      "cat": "Network",
      "cmd": "curl -siS --max-time 5 -X OPTIONS -H 'Origin: http://localhost:3000' -H 'Access-Control-Request-Method: GET' http://127.0.0.1:8080/api/report",
      "title": "Проверка CORS preflight",
      "prodCase": "Сравни ответ локального API с origin и методом. curl показывает заголовки, а решение о доступе принимает браузер."
    },
    {
      "id": 27,
      "cat": "Nginx",
      "cmd": "nginx -t",
      "title": "Проверить конфигурацию",
      "prodCase": "До reload исправь синтаксис и доступ к файлам. Успех проверки не подтверждает доступность upstream."
    },
    {
      "id": 28,
      "cat": "Nginx",
      "cmd": "nginx -V 2>&1",
      "title": "Параметры сборки",
      "prodCase": "Когда директива неизвестна, сравни модули, версию и путь конфигурации с тем бинарным файлом, который запускает служба."
    },
    {
      "id": 29,
      "cat": "Nginx",
      "cmd": "systemctl is-active nginx",
      "title": "Статус прокси",
      "prodCase": "На хосте с systemd отличи остановку процесса от ошибки маршрута. Active ничего не говорит о конкретном URL."
    },
    {
      "id": 30,
      "cat": "Nginx",
      "cmd": "journalctl -u nginx --since '30 minutes ago' --no-pager -n 60",
      "title": "События reload",
      "prodCase": "При неудачном перечитывании конфигурации старые процессы могут продолжать отвечать. Проверь журнал по времени изменения."
    },
    {
      "id": 31,
      "cat": "Nginx",
      "cmd": "tail -n 50 /var/log/nginx/error.log",
      "title": "Причины 502 и 504",
      "prodCase": "В журнале различай отказ соединения и таймаут чтения. Реальный путь зависит от error_log."
    },
    {
      "id": 32,
      "cat": "Nginx",
      "cmd": "awk '$9 ~ /^5[0-9][0-9]$/ {n[$9]++} END {for(k in n) print k,n[k]}' /var/log/nginx/access.log",
      "title": "Сколько ответов 5xx",
      "prodCase": "Только стандартный combined и текущий файл. Важны окно и число запросов. Полное чтение тяжёлого журнала делай на копии."
    },
    {
      "id": 33,
      "cat": "Nginx",
      "cmd": "curl -sS -i --max-time 5 -H 'Host: lab.local' http://127.0.0.1:18082/api/report.txt",
      "title": "Проверка виртуального хоста",
      "prodCase": "Для учебного прокси сверь server_name и location. Случайный Host может попасть в default server."
    },
    {
      "id": 34,
      "cat": "Nginx",
      "cmd": "curl -sS -i --max-time 5 http://127.0.0.1:18083/report.txt",
      "title": "Прямой ответ upstream",
      "prodCase": "В своей лаборатории запроси тот путь, который ожидает backend. Сравни с запросом через прокси и записью в журнале приложения."
    },
    {
      "id": 35,
      "cat": "Docker",
      "cmd": "docker context show",
      "title": "Текущий Docker context",
      "prodCase": "До осмотра локального стенда исключи удалённую цель. Учти также переменные DOCKER_HOST и DOCKER_CONTEXT."
    },
    {
      "id": 36,
      "cat": "Docker",
      "cmd": "docker compose ps -a",
      "title": "Состояние проекта",
      "prodCase": "В каталоге Compose найди остановленные сервисы и опубликованные порты. Состояние running не проверяет HTTP."
    },
    {
      "id": 37,
      "cat": "Docker",
      "cmd": "docker compose config --services",
      "title": "Имена сервисов",
      "prodCase": "Уточни имя для внутреннего DNS без вывода развёрнутых переменных в терминал."
    },
    {
      "id": 38,
      "cat": "Docker",
      "cmd": "docker compose logs --since 10m --tail 60 --timestamps api",
      "title": "Логи одного сервиса",
      "prodCase": "Учебный сервис api. Привяжи ошибку к времени старта и проверь, не повторяется ли один блок логов."
    },
    {
      "id": 39,
      "cat": "Docker",
      "cmd": "docker inspect --format '{{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}} restarts={{.RestartCount}}' reports",
      "title": "Почему остановился контейнер",
      "prodCase": "Для контейнера reports сопоставь код выхода и флаг OOM. Сам по себе код 137 неоднозначен."
    },
    {
      "id": 40,
      "cat": "Docker",
      "cmd": "docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}no healthcheck{{end}}' reports",
      "title": "Статус healthcheck",
      "prodCase": "Отличи отсутствие проверки от статуса unhealthy. Если проверка падает, проверь маршрут и бинарный файл внутри образа."
    },
    {
      "id": 41,
      "cat": "Docker",
      "cmd": "docker inspect --format '{{range .Mounts}}{{println .Type .Name .Destination}}{{end}}' reports",
      "title": "Что смонтировано",
      "prodCase": "Сопоставь тип, имя тома и путь данных. Пустой каталог после релиза может означать другой том."
    },
    {
      "id": 42,
      "cat": "Docker",
      "cmd": "docker inspect --format '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}' reports",
      "title": "Сети контейнера",
      "prodCase": "Сравни сети API и БД. Имя сервиса разрешается в общей сети, а localhost у каждого свой."
    },
    {
      "id": 43,
      "cat": "Docker",
      "cmd": "docker stats --no-stream",
      "title": "Текущий расход ресурсов",
      "prodCase": "Найди контейнер с высокой нагрузкой и сравни с лимитом. Одного снимка недостаточно для диагноза утечки."
    },
    {
      "id": 44,
      "cat": "Docker",
      "cmd": "docker system df",
      "title": "Образы, тома и кэш",
      "prodCase": "Оцени, на что Docker расходует место. Отдельно проверь журналы контейнеров и файловую систему хоста."
    },
    {
      "id": 45,
      "cat": "Docker",
      "cmd": "docker inspect --format '{{.HostConfig.LogConfig.Type}} size={{index .HostConfig.LogConfig.Config \"max-size\"}} files={{index .HostConfig.LogConfig.Config \"max-file\"}}' reports",
      "title": "Драйвер и лимиты логов",
      "prodCase": "Для json-file сверь max-size и max-file на существующем контейнере. Новые настройки демона автоматически его не меняют."
    },
    {
      "id": 46,
      "cat": "Docker",
      "cmd": "docker image inspect --format 'size={{.Size}} user={{.Config.User}}' reports:lab",
      "title": "Размер образа и пользователь",
      "prodCase": "Для локального образа сравни байты и пользователя по умолчанию. Настройки запуска могут переопределить USER."
    },
    {
      "id": 47,
      "cat": "Docker",
      "cmd": "docker volume ls",
      "title": "Список именованных томов",
      "prodCase": "После смены имени Compose проекта проверь старый и новый префикс. Наличие тома ещё не доказывает целостность данных."
    },
    {
      "id": 48,
      "cat": "Docker",
      "cmd": "docker port reports",
      "title": "Публикация портов",
      "prodCase": "Отличи порт приложения внутри контейнера от порта хоста. Неожиданная публикация на всех интерфейсах требует проверки."
    },
    {
      "id": 49,
      "cat": "Postgres/Redis",
      "cmd": "psql -X -d reports -c \"SELECT current_database(), pg_is_in_recovery();\"",
      "title": "Где открыта сессия",
      "prodCase": "В разрешённом подключении проверь базу и режим восстановления. Ошибку записи на реплике не лечат повторными запросами."
    },
    {
      "id": 50,
      "cat": "Postgres/Redis",
      "cmd": "psql -X -d reports -c \"SELECT state,count(*) FROM pg_stat_activity WHERE datname=current_database() AND backend_type='client backend' GROUP BY state;\"",
      "title": "Состояния соединений",
      "prodCase": "Сравни active и idle in transaction с лимитами пула. Другие базы тоже потребляют соединения экземпляра."
    },
    {
      "id": 51,
      "cat": "Postgres/Redis",
      "cmd": "psql -X -d reports -c \"SELECT pid,now()-xact_start AS age,state FROM pg_stat_activity WHERE datname=current_database() AND xact_start IS NOT NULL ORDER BY xact_start LIMIT 10;\"",
      "title": "Долгие транзакции",
      "prodCase": "Посмотри возраст транзакций перед выводом о медленном SQL. Время транзакции и время запроса могут различаться."
    },
    {
      "id": 52,
      "cat": "Postgres/Redis",
      "cmd": "psql -X -d reports -c \"SELECT pid,pg_blocking_pids(pid) FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock';\"",
      "title": "Кто блокирует запросы",
      "prodCase": "Зафиксируй ожидающий PID и блокирующие сессии. Сначала найди владельца и цену отката."
    },
    {
      "id": 53,
      "cat": "Postgres/Redis",
      "cmd": "psql -X -d reports -c \"SELECT pg_size_pretty(pg_database_size(current_database()));\"",
      "title": "Размер текущей базы",
      "prodCase": "Отдели рост данных от общих расходов кластера. WAL и журналы могут заполнить диск независимо от размера этой базы."
    },
    {
      "id": 54,
      "cat": "Postgres/Redis",
      "cmd": "pg_restore --list reports.dump | head -n 25",
      "title": "Содержимое резервной копии",
      "prodCase": "Для доверенного архива pg_dump в custom формате проверь оглавление. Работоспособность доказывает только пробное восстановление."
    },
    {
      "id": 55,
      "cat": "Postgres/Redis",
      "cmd": "redis-cli -h 127.0.0.1 -p 6379 PING",
      "title": "Отвечает ли Redis",
      "prodCase": "Локальный PONG подтверждает доступность команды. Дальше проверь задержку и поведение клиентского пула."
    },
    {
      "id": 56,
      "cat": "Postgres/Redis",
      "cmd": "redis-cli INFO memory",
      "title": "Память Redis",
      "prodCase": "Сравни used_memory, used_memory_rss, maxmemory и maxmemory_policy. Для контейнера оставь запас для служебных структур процесса."
    },
    {
      "id": 57,
      "cat": "Postgres/Redis",
      "cmd": "redis-cli INFO stats",
      "title": "Вытеснение ключей",
      "prodCase": "Сравни изменения evicted_keys, keyspace_hits и keyspace_misses в одном окне. Счётчики накопительные и могут сбрасываться."
    },
    {
      "id": 58,
      "cat": "Postgres/Redis",
      "cmd": "redis-cli INFO clients",
      "title": "Нагрузка клиентов",
      "prodCase": "Проверь connected_clients и blocked_clients. Блокирующее чтение очереди может быть штатным, поэтому уточни тип клиента."
    },
    {
      "id": 59,
      "cat": "Postgres/Redis",
      "cmd": "redis-cli TTL lab:report",
      "title": "Срок жизни записи",
      "prodCase": "В локальном Redis результат минус один означает ключ без TTL, минус два означает отсутствие ключа. Для кэша проверь разброс сроков."
    },
    {
      "id": 60,
      "cat": "Git/CI",
      "cmd": "git status --short --branch",
      "title": "Ветка и рабочее дерево",
      "prodCase": "Перед анализом регрессии проверь незакоммиченные правки, чтобы не спутать локальный результат с версией CI."
    },
    {
      "id": 61,
      "cat": "Git/CI",
      "cmd": "git log -8 --format='%h %cs'",
      "title": "Недавние изменения",
      "prodCase": "Кратко сопоставь коммиты с релизом. Точный SHA возьми из метаданных сборки, время коммита и деплоя может различаться."
    },
    {
      "id": 62,
      "cat": "Git/CI",
      "cmd": "git diff --stat HEAD~1 HEAD",
      "title": "Объём последней правки",
      "prodCase": "Для репозитория с двумя коммитами сравни список файлов и масштаб изменения. Это первый шаг перед чтением diff."
    },
    {
      "id": 63,
      "cat": "Git/CI",
      "cmd": "git show --format=short --name-status HEAD",
      "title": "Какие файлы затронул коммит",
      "prodCase": "Найди изменённые миграции, манифесты и проверки перед решением об откате. Сведения об авторе не публикуй."
    },
    {
      "id": 64,
      "cat": "Git/CI",
      "cmd": "git diff --check",
      "title": "Ошибки пробелов",
      "prodCase": "Если CI ругается на пробелы или маркеры конфликта, проверь незаписанные в индекс изменения. Для индекса используй --cached."
    },
    {
      "id": 65,
      "cat": "Git/CI",
      "cmd": "git log --all -S'DEMO_ONLY_42' --format='%h %cs'",
      "title": "Учебный маркер в истории",
      "prodCase": "Только для фиктивной строки. Найди коммиты, где менялось число вхождений. Никогда не передавай реальные ключи в командной строке."
    },
    {
      "id": 66,
      "cat": "Git/CI",
      "cmd": "git rev-parse --verify HEAD",
      "title": "Точная ревизия",
      "prodCase": "Сверь полный хеш checkout с ожидаемым исходником артефакта. Хеш коммита и digest образа отвечают на разные вопросы."
    },
    {
      "id": 67,
      "cat": "Git/CI",
      "cmd": "git tag --points-at HEAD",
      "title": "Теги текущего коммита",
      "prodCase": "Проверь, соответствует ли локальная метка исходнику релиза. Теги могут перемещаться, поэтому сохрани точный SHA."
    },
    {
      "id": 68,
      "cat": "Git/CI",
      "cmd": "gh run list --limit 5 --json databaseId,headSha,status,conclusion",
      "title": "Последние запуски Actions",
      "prodCase": "Для своего репозитория и настроенного GitHub CLI найди неуспешный запуск по SHA без раскрытия содержимого логов."
    },
    {
      "id": 69,
      "cat": "Git/CI",
      "cmd": "gh run view 123456 --json conclusion,jobs --jq '.jobs[] | [.name,.conclusion] | @tsv'",
      "title": "Результат каждого job",
      "prodCase": "Замени 123456 на номер доступного запуска. Отличи упавший job от пропущенного по условию."
    },
    {
      "id": 70,
      "cat": "Cloud/Terraform",
      "cmd": "terraform version",
      "title": "Версия инструмента",
      "prodCase": "Сравни версию CLI с required_version и версией в CI. Для воспроизводимости отдельно проверь файлы блокировки провайдеров."
    },
    {
      "id": 71,
      "cat": "Cloud/Terraform",
      "cmd": "terraform fmt -check -diff",
      "title": "Проверка стиля HCL",
      "prodCase": "Для своих учебных файлов посмотри разницу без перезаписи. Скрывай содержимое diff перед публикацией."
    },
    {
      "id": 72,
      "cat": "Cloud/Terraform",
      "cmd": "terraform validate",
      "title": "Локальная проверка конфигурации",
      "prodCase": "В инициализированном каталоге проверь структуру и ссылки. Успех не проверяет права доступа к облаку."
    },
    {
      "id": 73,
      "cat": "Cloud/Terraform",
      "cmd": "terraform providers",
      "title": "Зависимости от провайдеров",
      "prodCase": "После изменения модуля проверь, какие провайдеры требуются конфигурации и состоянию."
    },
    {
      "id": 74,
      "cat": "Cloud/Terraform",
      "cmd": "terraform workspace show",
      "title": "Текущее рабочее пространство",
      "prodCase": "До plan проверь также backend и облачный аккаунт. Имя workspace само по себе не гарантирует изоляцию."
    },
    {
      "id": 75,
      "cat": "Cloud/Terraform",
      "cmd": "terraform state list",
      "title": "Адреса известных ресурсов",
      "prodCase": "В разрешённом backend сравни адреса с кодом. Список не показывает удалённые вручную объекты до сверки с провайдером."
    },
    {
      "id": 76,
      "cat": "Cloud/Terraform",
      "cmd": "terraform graph",
      "title": "Граф зависимостей",
      "prodCase": "По выводу DOT проверь лишнюю зависимость между модулями. Учитывай внутренние имена в выгрузке."
    },
    {
      "id": 77,
      "cat": "Cloud/Terraform",
      "cmd": "terraform plan -input=false -detailed-exitcode",
      "title": "Есть ли план изменений",
      "prodCase": "Только свой учебный каталог с terraform_data. Коды 0, 1, 2 означают пустой план, ошибку и изменения. Чужой код может запускать внешние источники."
    },
    {
      "id": 78,
      "cat": "Cloud/Terraform",
      "cmd": "curl -sS -I --max-time 5 https://example.org/",
      "title": "Заголовки на границе",
      "prodCase": "После учебной проверки замени адрес на свой публичный сайт. Сравни Cache-Control, Age и при наличии CF-Cache-Status. HEAD может отличаться от GET."
    },
    {
      "id": 79,
      "cat": "Observability",
      "cmd": "jq -c 'select(.request_id==\"req-417\") | {t,svc,event,status,ms}' .ops30/d19/events.jsonl",
      "title": "Один запрос через слои",
      "prodCase": "После инициализации дня 19 сопоставь время и код ответа. Совпадение ID связывает события, но не объясняет источник задержки."
    },
    {
      "id": 80,
      "cat": "Observability",
      "cmd": "jq -r 'select(.svc==\"edge\" and .status!=null) | .status' .ops30/d19/events.jsonl | sort | uniq -c | sort -nr",
      "title": "Распределение ответов",
      "prodCase": "Для дня 19 выбери только итоговые ответы edge. Дубли при повторных попытках искажают итог."
    },
    {
      "id": 81,
      "cat": "Observability",
      "cmd": "jq -s 'map(select(.svc==\"edge\")|select(.status|type==\"number\")) | {total:length, errors:(map(select(.status>=500 and .status<600))|length)}' .ops30/d19/events.jsonl",
      "title": "Числитель и знаменатель SLI",
      "prodCase": "Для дня 19 посчитай итоговые ответы edge и долю 5xx по двум числам. Загружай в jq -s только небольшие файлы. Уточни границы окна, исключения и запросы без кода."
    },
    {
      "id": 82,
      "cat": "Observability",
      "cmd": "promtool check config prometheus.yml",
      "title": "Конфигурация Prometheus",
      "prodCase": "До reload проверь синтаксис и доступные локальные файлы. Доставку уведомлений проверяй отдельным тестом."
    },
    {
      "id": 83,
      "cat": "Observability",
      "cmd": "promtool check rules alerts.yml",
      "title": "Правила алертов",
      "prodCase": "Выяви ошибку в выражении до публикации. Семантику запроса проверь с тестовыми рядами."
    },
    {
      "id": 84,
      "cat": "Observability",
      "cmd": "promtool test rules alerts.test.yml",
      "title": "Тест на срабатывание",
      "prodCase": "Для доверенного набора проверь короткий всплеск, устойчивую ошибку и возврат в норму. Этот тест работает с примерами рядов."
    },
    {
      "id": 85,
      "cat": "Observability",
      "cmd": "promtool query instant http://127.0.0.1:9090 'up == 0'",
      "title": "Недоступные scrape цели",
      "prodCase": "Проверяется только известный Prometheus набор. Отсутствие результата не исключает исчезновение цели из discovery."
    },
    {
      "id": 86,
      "cat": "Observability",
      "cmd": "promtool query instant http://127.0.0.1:9090 'sum by(job) (rate(http_requests_total[5m]))'",
      "title": "Запросов в секунду",
      "prodCase": "Для учебного счётчика сначала вычисли rate каждой серии, потом сумму. Так сброс одного экземпляра не искажает весь сервис."
    },
    {
      "id": 87,
      "cat": "Observability",
      "cmd": "promtool query instant http://127.0.0.1:9090 'histogram_quantile(0.95,sum by(le,job)(rate(http_request_duration_seconds_bucket[5m])))'",
      "title": "Задержка p95",
      "prodCase": "У классической гистограммы сохрани le при агрегации и проверь наличие наблюдений. Это оценка по диапазонам в секундах."
    },
    {
      "id": 88,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl config current-context",
      "title": "Текущий кластер",
      "prodCase": "До диагностики убедись, что работаешь в своём учебном контексте. В следующих примерах пространство имён lab."
    },
    {
      "id": 89,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab get deploy,rs,pods -o wide",
      "title": "Контроллеры и реплики",
      "prodCase": "Сравни желаемое число реплик, готовность и размещение Pod. Для внешней публикации скрой внутренние адреса."
    },
    {
      "id": 90,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab get pods --show-labels",
      "title": "Метки Pod",
      "prodCase": "Сопоставь метки с selector у Service. Одна опечатка отделяет работающий процесс от клиентского трафика."
    },
    {
      "id": 91,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab get service reports -o jsonpath='{.spec.selector}'",
      "title": "Селектор сервиса",
      "prodCase": "Уточни реальные пары ключ и значение. Service без selector требует отдельной проверки способа управления точками доступа."
    },
    {
      "id": 92,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab get endpointslices -l kubernetes.io/service-name=reports -o yaml",
      "title": "Готовые адреса Service",
      "prodCase": "Проверь адреса, порт и conditions.ready. На поведение влияет publishNotReadyAddresses. Не публикуй необработанный вывод."
    },
    {
      "id": 93,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab get events --sort-by=.metadata.creationTimestamp",
      "title": "События пространства имён",
      "prodCase": "Найди сбой назначения или загрузки образа. Сортировка по созданию не отражает время последнего повтора события."
    },
    {
      "id": 94,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab describe pod reports-0",
      "title": "Подробности запуска",
      "prodCase": "Замени reports-0 на имя своего Pod. Проверь Last State, причины остановок, probes и Events. Вывод может содержать значения переменных."
    },
    {
      "id": 95,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab logs reports-0 -c api --previous --tail=80",
      "title": "Предыдущий контейнер",
      "prodCase": "При повторных запусках прочитай предыдущий экземпляр внутри того же Pod. При ошибке загрузки образа его могло не быть."
    },
    {
      "id": 96,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab top pods --containers",
      "title": "Ресурсы контейнеров",
      "prodCase": "Нужен Metrics API. Текущий снимок после рестарта не показывает прежний пик. Сверь его с историей и лимитами."
    },
    {
      "id": 97,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab rollout status deployment/reports --timeout=30s",
      "title": "Состояние обновления",
      "prodCase": "Проверь rollout с ограниченным ожиданием. Даже при успехе нужен запрос через пользовательский маршрут."
    },
    {
      "id": 98,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab rollout history deployment/reports",
      "title": "История Deployment",
      "prodCase": "До плана отката сопоставь ревизию и образ. Версия внешней БД или конфигурации может не откатиться вместе с шаблоном Pod."
    },
    {
      "id": 99,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab auth can-i get pods",
      "title": "Права текущей учётной записи",
      "prodCase": "На своём стенде проверь одно действие в нужном namespace. Успех чтения Pod не даёт прав на чтение логов."
    },
    {
      "id": 100,
      "cat": "Kubernetes/Sec",
      "cmd": "kubectl -n lab get deployment reports -o jsonpath='{.spec.template.spec.serviceAccountName}'",
      "title": "Идентичность приложения",
      "prodCase": "Пустое поле у шаблона обычно означает стандартную учётную запись Pod. Проверь фактический Pod и минимальный набор разрешений."
    }
  ],
  "linkedinPosts": [
    {
      "num": 1,
      "week": 1,
      "dayLabel": "Понедельник",
      "linkedTicket": "INC-01",
      "goal": "Показать руководителю поддержки, как сузить область поиска до одного пути.",
      "post": "A customer asks for a report. The service is up. The report is still missing.\n\nHere is the first ticket in my DevOps practice series. A local Python server answers on the expected port. A request for /report.txt returns 404.\n\nMy first question: which directory is that process serving?\n\nI would match the listening socket to its PID, check the working directory and look for the directory passed to the server at startup. Here, the report sits one level above the public folder. Then I would restore the sample report and repeat the same GET.\n\nThe useful evidence fits on three lines: the original 404, a 200 with the expected body “ready”, and the same PID before and after.\n\nA restart would make this exercise less useful. It would change one of the conditions I want to hold still.",
      "firstComment": "I work in Technical Operations. These are my own projects, separate from the practice tickets:\nhttps://sssunder.github.io/",
      "visualBrief": "Сними локальный GET до и после восстановления report.txt. Покажи тот же PID и тело ready. Подпись: Local lab.",
      "ruWhy": "Вместо заявления о навыке видно, какую гипотезу проверяешь и что оставляешь неизменным."
    },
    {
      "num": 2,
      "week": 1,
      "dayLabel": "Вторник",
      "linkedTicket": "INC-02",
      "goal": "Дать Linux инженеру короткую задачу на расхождение df и du.",
      "post": "How can a file take up space after its name disappears?\n\nIn a small Linux exercise, a process opens a file, writes 8 MiB and keeps the file descriptor open. The directory entry is removed. The process can still read the file.\n\nThat explains a confusing support ticket: the directory looks small, but the filesystem is still full. The directory walk and the filesystem report are measuring different things.\n\nI would check free space and inodes first. If the numbers still disagree, lsof +L1 can show open files with no remaining links.\n\nThe next decision belongs to the service owner. Can the process reopen its logs safely? In the lab, closing the last descriptor releases the space. On a busy server I would want a recovery plan before touching that process.",
      "firstComment": "The +L section in the lsof manual explains why a link count below one matters:\nhttps://man7.org/linux/man-pages/man8/lsof.8.html",
      "visualBrief": "Скрой имя машины и путь пользователя. Покажи 8 MiB в учебном дескрипторе и отсутствие имени в каталоге. В конце закрой учебный дескриптор.",
      "ruWhy": "Наблюдаемое расхождение легко воспроизвести. Важнее всего граница между диагностикой и вмешательством."
    },
    {
      "num": 3,
      "week": 1,
      "dayLabel": "Среда",
      "linkedTicket": "INC-03",
      "goal": "Показать, как читать systemd до начала отладки приложения.",
      "post": "The application log is empty. Did the application even start?\n\nTake a Linux service that tries to start every ten seconds. The line I care about is status=203/EXEC. That puts the failure at the point where systemd tried to execute the program.\n\nI would check the executable path in ExecStart, the service account and its access to each directory on the way. A script can exist and still fail here if the interpreter named on its first line is missing.\n\nIn this example, the expected executable is missing. Increasing the restart delay would make the logs quieter and leave the service just as broken.\n\nMy recovery check would include a successful request and a restart counter that stays flat across several retry intervals.",
      "firstComment": "Look up EXIT_EXEC in the systemd execution reference. It narrows the search before you even open the application code:\nhttps://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html",
      "visualBrief": "На одном экране покажи учебную строку 203/EXEC, ExecStart и результат systemd-analyze verify до и после добавления исполняемого файла. Не выдавай учебный журнал за рабочий.",
      "ruWhy": "Показывает, как одна строка меняет порядок действий. Есть и проверка устойчивости после исправления."
    },
    {
      "num": 4,
      "week": 1,
      "dayLabel": "Четверг",
      "linkedTicket": "INC-05",
      "goal": "Разобрать поведение Nginx через два разных запроса к одному backend.",
      "post": "One slash can change which report an API receives.\n\nIn this Nginx example the client asks for /api/report.txt. The upstream serves /report.txt. Send it the full client path and it returns 404.\n\nInside a simple prefix location /api/, compare these two lines:\n\nproxy_pass http://app;\nproxy_pass http://app/;\n\nThe first keeps the original path in this case. The second supplies a URI of /, which replaces the matching prefix. The upstream now sees /report.txt.\n\nI would check the upstream access log before changing any timeout. Then I would test the config, request the original client URL and inspect the response body.\n\nThere is no rule that the second form is better. If the backend expects /api/, it is exactly the wrong change.",
      "firstComment": "The Nginx reference covers URI replacement and the exceptions for regex locations and rewrites:\nhttps://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass",
      "visualBrief": "Сравни две строки proxy_pass крупным шрифтом. Рядом подпиши фактический путь из локального access log для каждого варианта.",
      "ruWhy": "Здесь есть точная граница применимости правила. Её часто теряют при копировании конфигурации."
    },
    {
      "num": 5,
      "week": 1,
      "dayLabel": "Пятница",
      "linkedTicket": "INC-06",
      "goal": "Отделить ошибку браузера от проблем DNS и сертификата.",
      "post": "“Works in curl” leaves a few questions open.\n\nSuppose a dashboard cannot read an API response after a hostname change. I would start with the actual hostname the browser called. Does it resolve to the right service? Does the certificate cover that name, and does the client trust the chain?\n\nOnly after that would I inspect the browser request. If there is a preflight, what did the server return to OPTIONS? Does the allowed origin match the scheme, host and port of the page?\n\nA successful GET in curl can coexist with a browser blocking access to the response. The two clients enforce different rules.\n\nFor my own WebGL portfolio, the last check I would trust is the actual page in a browser, with the network panel open.",
      "firstComment": "The CORS guide includes examples of simple requests and requests that need a preflight:\nhttps://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS",
      "visualBrief": "Три коротких кадра: имя в сертификате учебного сервера, заголовок Origin и два значения Access-Control-Allow-Origin до и после исправления. Если показываешь портфолио, обозначь его как отдельный контрольный пример.",
      "ruWhy": "Логика идёт по слоям и не обвиняет инфраструктуру по одной ошибке консоли."
    },
    {
      "num": 6,
      "week": 2,
      "dayLabel": "Понедельник",
      "linkedTicket": "INC-08",
      "goal": "Показать компромисс между размером образа, сборкой и работоспособностью.",
      "post": "A smaller image can still take seven minutes to build.\n\nThe starting point in this exercise is a fictional alert: a 1.4 GB image and a slow build. I would split that into two measurements before changing the Dockerfile.\n\nFor build time, change one source file and watch which steps run again. A dependency install that repeats on every edit is a good place to investigate the order of COPY instructions.\n\nFor image size, inspect what actually reaches the final stage. The compiler and temporary build files often have no job there.\n\nThen comes the check that matters to support: can the final image start as its intended user and serve a request? A missing library or an unreadable directory can turn a tidy size chart into a broken release.",
      "firstComment": "The Docker guide shows how to copy only selected files from a build stage:\nhttps://docs.docker.com/build/building/multi-stage/",
      "visualBrief": "Снимай только свои замеры: размер и время отдельно. Подпиши холодную сборку и повтор после правки. Не показывай числа из условия как свой результат.",
      "ruWhy": "Есть два измерения и проверка реального запуска. Читатель видит, где оптимизация может навредить."
    },
    {
      "num": 7,
      "week": 2,
      "dayLabel": "Вторник",
      "linkedTicket": "INC-09",
      "goal": "Показать, что контейнер и запрос пользователя имеют разные критерии успеха.",
      "post": "A container can be running and unhealthy for a perfectly good reason.\n\nThe exercise is small: an HTTP process stays alive, but the file behind /ready is missing. Docker can see a running process. The health check can see a failed request. Both observations are correct.\n\nBefore restarting anything, I would inspect the health status and recent probe results. Is the command available inside the image? Does it use the right port? Does it fail on an HTTP error, or only when the connection fails?\n\nIn this lab the fix is to restore the readiness file. The proof is a passing probe, a successful request and the same container ID.\n\nOne more detail: a standalone Docker restart policy does not restart a running container just because its health status changed.",
      "firstComment": "The HEALTHCHECK section describes the separate health states and the exit codes a probe should return:\nhttps://docs.docker.com/reference/dockerfile/#healthcheck",
      "visualBrief": "Запиши состояние running / unhealthy, восстановление файла и первый healthy. Оставь короткий ID контейнера в обоих кадрах.",
      "ruWhy": "Связывает сигнал процесса с реальной проверкой HTTP и не обещает автоматическое восстановление."
    },
    {
      "num": 8,
      "week": 2,
      "dayLabel": "Среда",
      "linkedTicket": "INC-10",
      "goal": "Дать безопасный порядок действий при внезапно пустой базе в Compose.",
      "post": "An empty database after a Compose change can mean two very different things.\n\nCompose usually includes the project name in a volume name. Change that prefix and the application can start with a fresh volume while the old one still exists.\n\nBut if the shutdown included volume removal, the original project volume may be gone. A new container cannot recover deleted data.\n\nI would coordinate a pause on new writes, check which database the service reached and inspect its mount. In the first case, preserve both copies. In the second, look for a tested backup.\n\nThere is a second problem hiding in the word “restore”. Reattaching an old volume can hide records created after the change.\n\nThe check I want is a known record from before the release and a plan for any writes that arrived after it.",
      "firstComment": "Docker documents where volume data lives and how its lifetime differs from a container:\nhttps://docs.docker.com/engine/storage/volumes/",
      "visualBrief": "Покажи контрольный опыт: новый ID контейнера, тот же учебный файл в томе. На схеме раздели два сценария: подключён другой том или исходный удалён.",
      "ruWhy": "Сюжет подводит к восстановлению с учётом новых записей, а не только к поиску старого тома."
    },
    {
      "num": 9,
      "week": 2,
      "dayLabel": "Четверг",
      "linkedTicket": "INC-12",
      "goal": "Объяснить руководителю, что именно проверять после восстановления PostgreSQL.",
      "post": "A backup file exists. Can the application use the data inside it?\n\nIn this PostgreSQL restore drill there are three orders. Their amounts add up to 450. Order number two should still be worth 240 after the restore. The source needs to stay still during that comparison, or the numbers need to come from the same snapshot.\n\nI would restore the trusted archive into an isolated database, check for errors and compare the count, the total and that single order.\n\nTwo tables can have the same count and total with different rows. That is why I want a specific order. In a real recovery I would also load it with the permissions the application uses.\n\nI would time the whole drill, including the checks. The user is still waiting while someone proves the restored service works.",
      "firstComment": "The pg_restore reference explains archive inspection, error handling and why the source must be trusted:\nhttps://www.postgresql.org/docs/current/app-pgrestore.html",
      "visualBrief": "Покажи две колонки: исходная учебная БД и копия. Проверь три заказа, сумму 450 и заказ 2 на 240. Не приписывай себе время восстановления без замера.",
      "ruWhy": "Снимок и контрольная запись делают разговор о резервных копиях проверяемым."
    },
    {
      "num": 10,
      "week": 2,
      "dayLabel": "Пятница",
      "linkedTicket": "INC-14",
      "goal": "Показать разницу между исправлением ветки и восстановлением сервиса.",
      "post": "A Git revert can succeed while the broken release keeps serving traffic.\n\nIn my local exercise, a commit changes a status file from “ready” to “busy”. A check catches the change.\n\nHere is the detail I like: the simulated live file goes back to “ready” before the branch does. The lab verifies the previous artifact, restores it, checks the response and only then reverts the commit.\n\nFor a real release, I still need to know which artifact is running, whether the previous version can read the current database, and how to verify the result through the client route.\n\nA goal of rolling back in sixty seconds starts to mean something when the timer includes those last checks.\n\nThe detail I would put at the top of a release note: the last verified artifact and the conditions under which it is safe to use it.",
      "firstComment": "Git describes what revert records in history. Deployment and database compatibility need their own checks:\nhttps://git-scm.com/docs/git-revert",
      "visualBrief": "Разложи рядом live.txt и status.txt. Отметь момент, когда первый уже ready, а второй ещё busy. Подпиши, что до настоящего деплоя дело не доходило.",
      "ruWhy": "Не смешивает зелёный тест, изменение в Git и восстановление трафика."
    },
    {
      "num": 11,
      "week": 3,
      "dayLabel": "Понедельник",
      "linkedTicket": "INC-15",
      "goal": "Показать порядок реагирования на случайную публикацию ключа.",
      "post": "A clean branch can still contain a leaked key in its history.\n\nMy Git exercise uses a harmless marker called DEMO_ONLY_42. Add it in one commit, remove it in the next, then check the current files. The marker is gone. Git can still show which commits changed it.\n\nWith a real credential, the first useful action is to make the exposed value unusable. Coordinate revocation and replacement with the service owner, check where the credential was used and look for unexpected access. History cleanup comes after containment.\n\nOne easy way to make the situation worse is to paste the real value into a terminal command or a support ticket.\n\nFor the training version I want the learner to make a decision: which action actually changes what the old key can do?",
      "firstComment": "The GitHub guide separates credential remediation from removing material from a repository:\nhttps://docs.github.com/en/code-security/tutorials/remediate-leaked-secrets/remediating-a-leaked-secret",
      "visualBrief": "Покажи историю только своего пустого репозитория с DEMO_ONLY_42. В кадре оставь короткие хеши, без почты и имён.",
      "ruWhy": "Здесь нет реального секрета. Видно, почему удаление строки не решает задачу безопасности."
    },
    {
      "num": 12,
      "week": 3,
      "dayLabel": "Вторник",
      "linkedTicket": "INC-17",
      "goal": "Показать, какой код выхода Terraform стоит считать ошибкой в CI.",
      "post": "Would you fail a CI job because a command returned 2?\n\nFor terraform plan with the detailed exit code option, 2 means the plan contains changes. A return code of 1 means an error. A return code of 0 means the plan succeeded with no changes.\n\nThat gives a pipeline three useful outcomes. Stop on error. Send changes for review. Skip an unnecessary deployment when there is nothing to apply.\n\nA local terraform_data example is enough to test the branch logic. Change a label from v1 to v2, review the plan, apply it in the sandbox and plan again. The expected sequence is 2, then 0.\n\nThis only tests the decision in the pipeline. Detecting an unexpected edit in a cloud account would require a separate check against the provider.",
      "firstComment": "The flag is terraform plan -detailed-exitcode. The exact return values are documented here:\nhttps://developer.hashicorp.com/terraform/cli/commands/plan",
      "visualBrief": "Покажи коды 2 и 0 из локальной практики. Между ними отметь review и local apply. Не показывай state или сохранённый план.",
      "ruWhy": "Небольшой пример проверяет реальный выбор в CI, не подменяя его облачным опытом."
    },
    {
      "num": 13,
      "week": 3,
      "dayLabel": "Среда",
      "linkedTicket": "INC-19",
      "goal": "Показать точность эскалации по одному запросу.",
      "post": "“Database is slow” is a big claim to make from a single 504.\n\nHere is a smaller claim I can defend. In a sample log, request req-417 took 1,500 ms. The upstream interval accounted for 1,480 ms. The response was a 504.\n\nThat gives the next engineer an ID, a time window and a place to look. It leaves several explanations open: a queue, a slow dependency, a connection wait or a timeout at another layer.\n\nI would look for the matching event in the next service and check the timing boundaries before adding or subtracting durations. Some spans overlap.\n\nThe message I would send is short: “Can you trace req-417 on your side? Most of the observed time is inside the upstream interval.”",
      "firstComment": "The examples here show how spans fit inside a trace. A request ID helps with the search, but does not create spans by itself:\nhttps://opentelemetry.io/docs/concepts/signals/traces/",
      "visualBrief": "Проиллюстрируй req-417 на синтетических строках и вложенной шкале 1480 из 1500 мс. Спорные причины вынеси в поле «Проверить».",
      "ruWhy": "Нанимающий инженер видит готовую эскалацию и предел того, что можно утверждать."
    },
    {
      "num": 14,
      "week": 3,
      "dayLabel": "Четверг",
      "linkedTicket": "INC-20",
      "goal": "Связать алерт с симптомом пользователя и качеством сигнала.",
      "post": "CPU is at 42%. The dashboard is green. Thirty requests out of a thousand have failed in five minutes.\n\nA rule that pages someone at 80% CPU would stay quiet through this entire example.\n\nI want to know which route is failing, how much of the service objective is at risk and whether a shared dependency is struggling. CPU is useful context for that investigation.\n\nIn this example, the error ratio is 3%. I would still check the request mix and a longer window before choosing an alert threshold. Thirty retries from one job can tell a different story from thirty failed payments.\n\nA useful page also names an owner and a first action. If nobody can say what to do when it fires, that is the next problem to fix.",
      "firstComment": "The four signals in the SRE book are a good way to check which part of the picture is missing:\nhttps://sre.google/sre-book/monitoring-distributed-systems/",
      "visualBrief": "Покажи две карточки из одного учебного окна: CPU 42% и 30 ошибок на 1000 запросов за 5 минут. Порог 80% обозначь как условный. Отдельно подпиши, что доля затронутых людей неизвестна.",
      "ruWhy": "Сигнал связан с решением о дежурстве. Порог не выдаётся за универсальный."
    },
    {
      "num": 15,
      "week": 3,
      "dayLabel": "Пятница",
      "linkedTicket": "INC-21",
      "goal": "Объяснить остаток бюджета ошибок без ложной точности.",
      "post": "Twenty requests.\n\nThat is how much room is left in a simple reliability exercise with 100,000 eligible requests, a 99.9% success objective and 80 failures.\n\nThe budget for that sample is 100 failures. Eighty are already gone. The service is still above its objective, but a change that adds another 25 failures would push this sample over the limit.\n\nThere is a catch. With a rolling window, old requests leave and new ones arrive. The number 20 is a snapshot, not a coupon for twenty more failures.\n\nBefore a release, I would ask how fast the budget is being spent and whether we have a cheap way back. That gives a support team a concrete reason to change the rollout plan.",
      "firstComment": "This SRE workbook chapter connects the choice of an SLI to decisions about the error budget:\nhttps://sre.google/workbook/implementing-slos/",
      "visualBrief": "Нарисуй шкалу 28 дней, 100000 запросов, бюджет 100 и остаток 20. Отметь границы окна и покажи расчёт, не только процент.",
      "ruWhy": "Кандидат умеет переводить SLO в понятные единицы и замечает, когда меняется знаменатель."
    },
    {
      "num": 16,
      "week": 4,
      "dayLabel": "Понедельник",
      "linkedTicket": "INC-22",
      "goal": "Показать диагностику Kubernetes на стыке меток и маршрута.",
      "post": "Can one missing letter take every backend out of a Service?\n\nThe example fits in two lines:\n\nService selector: app=reports\nPod label: app=report\n\nThe Pod can be healthy and ready. This Service will still miss it.\n\nThe object I would inspect next is the EndpointSlice for that Service. I want to see which addresses were selected, whether they are ready and which port receives the traffic. If there are no matching endpoints, restarting the application is a poor first move.\n\nBefore changing either label I would find the intended owner of the route. An overly broad selector could bring in a second application and make a simple outage much harder to spot.\n\nThe final check is a request through the Service to the expected backend.",
      "firstComment": "The Kubernetes debugging guide walks from the Service definition to the endpoints and Pods:\nhttps://kubernetes.io/docs/tasks/debug/debug-application/debug-service/",
      "visualBrief": "Подсвети одну букву s в двух учебных манифестах. Рядом покажи результат сопоставления до и после. Если нет кластера, подпиши «Local model».",
      "ruWhy": "Две строки легко проверить на экране. В ответе есть риск слишком широкого селектора."
    },
    {
      "num": 17,
      "week": 4,
      "dayLabel": "Вторник",
      "linkedTicket": "INC-24",
      "goal": "Отличить сигналы готовности, жизни и нехватки памяти.",
      "post": "A slow database can turn into a restart storm if every application instance uses it to answer one question: “Am I alive?”\n\nImagine that the process is healthy but it cannot serve requests until a dependency recovers. In a practice case, /live returns 200 while /ready returns 503.\n\nA failed readiness check normally takes that Pod out of regular Service traffic. Repeated liveness failures can restart the container. Restarting every copy during a shared dependency failure may add more connection attempts just when the database needs fewer.\n\nI would also check the previous termination reason. A memory kill needs a different investigation.\n\nFor each probe, my design question is simple: what action should Kubernetes take if this exact check keeps failing?",
      "firstComment": "Kubernetes documents the different actions for startup, readiness and liveness probes:\nhttps://kubernetes.io/docs/concepts/workloads/pods/probes/",
      "visualBrief": "Раздели экран: /live 200 и /ready 503. Покажи, что произойдёт при повторных ошибках каждой пробы. Не изображай реальный сбой кластера.",
      "ruWhy": "Ответ начинается с решения оператора, а не с определения поля в YAML."
    },
    {
      "num": 18,
      "week": 4,
      "dayLabel": "Среда",
      "linkedTicket": "INC-27",
      "goal": "Показать собственный VibeShield Lab без обещаний абсолютной защиты.",
      "post": "An AGENTS.md file can say “read only”. Can the tool still write?\n\nThat gap is the reason I built a practice space for AI agent safety. VibeShield Lab 3.1 has an Incident War Room and a local grader for rules files.\n\nHere is the contrast I want people to try. Start with a sample policy. Improve the wording and look at the feedback. Then open the simulated incident and change what the tool is allowed to do.\n\nThose two screens answer different questions. One checks which instructions are present. The other models what an enforcement point could stop.\n\nA good score says something about the written policy. Before I trusted an actual agent, I would want a separate test that an operation outside its scope is denied by the runtime.",
      "firstComment": "Try the sample instead of pasting private project instructions. The War Room is a simulation:\nhttps://vibeshield-lab.kotenevp03.workers.dev/#warroom",
      "visualBrief": "Запиши 15 секунд в VibeShield: встроенный образец AGENTS.md, оценка, затем переключатель разрешений в War Room. Не показывай правила с работы.",
      "ruWhy": "Читатель видит собственный проект и понимает ограничение его оценки."
    },
    {
      "num": 19,
      "week": 4,
      "dayLabel": "Четверг",
      "linkedTicket": "CAP-29",
      "goal": "Показать ценность проверки цепочки поставки без публикации результатов чужого CI.",
      "post": "I want a release review to answer three questions without opening ten browser tabs.\n\nWhich source revision produced this image?\nWhat is inside it?\nDoes the exact image serve a valid response?\n\nMy local capstone has a useful limitation. The workflow tests a service in Compose and builds an image for a software inventory. Two builds from the same commit can still produce different results if a base tag moves.\n\nFor a real release, I would build once, record the digest, test that image and attach the inventory to the same digest.\n\nA vulnerability scan adds another signal. The result depends on the scanner, the database used and the date of the scan. A clean result today cannot tell me what will be disclosed next week.\n\nThis is also the kind of decision I like turning into short Telegram exercises: if one check passes, what evidence is still missing?",
      "firstComment": "I built @vibeshi_bot for short security decisions in English. It is a separate practice tool, not a scanner:\nhttps://t.me/vibeshi_bot",
      "visualBrief": "Сравни две сборки в учебном workflow с предлагаемой схемой: один digest для проверки и SBOM. Подпись: Proposed release checks. Проверь ссылку на бота вручную до публикации.",
      "ruWhy": "Короткий переход к боту следует из темы проверок. Нет заявления, будто конкретный скан уже прошёл."
    },
    {
      "num": 20,
      "week": 4,
      "dayLabel": "Пятница",
      "linkedTicket": "CAP-30",
      "goal": "Завершить месяц честным позиционированием для удалённых ролей.",
      "post": "How would I explain a month of DevOps practice in an interview?\n\nI would start with one report that a user cannot open.\n\nAt the Linux layer, I need the listening process and its working directory. At the proxy, I need the path that reached the backend. In Kubernetes, I need to know whether a ready endpoint actually received the request.\n\nThe same symptom can survive three different dashboards showing green. A useful answer names the observation that changes the next step and the check that proves recovery.\n\nMy background is in Technical Operations and support. I build automation with Python and I like turning repeated checks into small tools. I am looking for a remote operations team where I can keep doing that and take on more responsibility for reliability.",
      "firstComment": "My engineering portfolio includes automation work and a browser lab for AI agent safety. Start with the project closest to your team:\nhttps://sssunder.github.io/",
      "visualBrief": "Собери один лист из трёх подписанных учебных артефактов: PID, путь через прокси, выбор backend. Скрывай адреса, не добавляй неподтверждённые результаты.",
      "ruWhy": "Финальный пост связывает опыт поддержки с новой ролью, не обещая квалификацию за месяц."
    }
  ],
  "profileKit": {
    "headlines": [
      "Technical Operations Engineer | L2 Support | Linux, Docker, Python Automation",
      "Application Support Engineer | Incident Triage | REST APIs, SQL, Logs and Monitoring",
      "Technical Operations and Automation | Python, Playwright, Linux | Building for Reliability"
    ],
    "about": "I work in technical operations and support. I like the point in an incident when a small observation changes the next step. A process can be running while a customer still gets the wrong report.\n\nMy work includes troubleshooting Linux services, API requests, network and storage issues. I use Python and Playwright for repeatable checks. When an issue needs another team, I want the handoff to include the symptom, the evidence and a way to verify recovery.\n\nOutside work, I built VibeShield Lab, a browser sandbox for AI agent safety. I also make short security exercises for Telegram. My portfolio shows the tools and the choices behind them.\n\nI am looking for remote roles in Technical Operations, Application Support or Cloud Operations where I can investigate incidents, improve monitoring and automate recurring work.",
    "featured": [
      {
        "title": "VibeShield Lab 3.1 | AI Agent Incident War Room",
        "url": "https://vibeshield-lab.kotenevp03.workers.dev/"
      },
      {
        "title": "Engineering portfolio | Operations, automation and WebGL",
        "url": "https://sssunder.github.io/"
      },
      {
        "title": "@vibeshi_bot | AI security challenges in English",
        "url": "https://t.me/vibeshi_bot"
      }
    ],
    "routine": [
      "00:00 до 03:00. Выбери один разбор инцидента от SRE и один пост инженера из команды, в которую хочешь попасть. Прочитай исходный пример.",
      "03:00 до 08:00. Добавь одно проверяемое наблюдение к первому посту. Например: “Does the check use the same path and Host header as the client?” Пиши только если это меняет диагноз.",
      "08:00 до 12:00. Во втором обсуждении разбери одно решение и его цену. Например: “If the queue absorbs the spike, which age metric tells you that the oldest job is stuck?” Не вставляй ссылку на себя без запроса.",
      "12:00 до 15:00. Ответь на содержательные вопросы под предыдущей заметкой. Сохрани один полезный контраргумент для следующей лабораторной. Нет повода писать, пропусти комментарий."
    ]
  },
  "interviewBank": [
    {
      "id": 1,
      "topic": "Linux",
      "level": "Junior",
      "question": "Сервис active, но клиент получает 404. Какие три проверки сделаешь?",
      "answer": "Повторю запрос с тем же Host и путём. Сопоставлю порт и PID с нужной службой, затем сверю путь в журналах прокси и приложения с каталогом процесса. После исправления проверю статус и тело исходного ответа.",
      "redFlag": "«Сначала перезапущу всё». При этом теряется часть доказательств, а неверный путь останется."
    },
    {
      "id": 2,
      "topic": "Linux",
      "level": "Junior",
      "question": "На разделе свободно 8 ГБ. Почему создание файла может вернуть ENOSPC?",
      "answer": "Проверю df -i для самого каталога. Если закончились inodes, место для содержимого ещё есть, но новые файлы создать нельзя. Если inodes есть, сверю точку монтирования и ограничения конкретной файловой системы.",
      "redFlag": "«Надо добавить гигабайты». Сначала нужно понять, какой ресурс закончился."
    },
    {
      "id": 3,
      "topic": "Linux",
      "level": "Mid",
      "question": "После удаления большого журнала место не вернулось. Что дальше?",
      "answer": "Сравню df и du в границах одной файловой системы. Через lsof +L1 проверю, держит ли процесс файл без ссылок. Согласую штатное переоткрытие журнала и повторно измерю место.",
      "redFlag": "«Завершу процесс с самым большим файлом». Это может прервать запись данных."
    },
    {
      "id": 4,
      "topic": "Linux",
      "level": "Junior",
      "question": "Что означает 203/EXEC при запуске службы systemd?",
      "answer": "Сбой произошёл при попытке выполнить программу. Сверю ExecStart с реальным путём, проверю права пользователя службы на проход по каталогам и наличие интерпретатора. Проверю, что сервис отвечает и перестал перезапускаться.",
      "redFlag": "«Это код ошибки логики приложения». До старта приложения дело могло не дойти."
    },
    {
      "id": 5,
      "topic": "Linux",
      "level": "Mid",
      "question": "Load average растёт, а CPU свободен. Что может происходить?",
      "answer": "В Linux в load учитываются и задачи в непрерываемом ожидании. Посмотрю процессы в состоянии D, очередь vmstat и задержки хранилища. Сверю время с симптомом клиента, прежде чем менять CPU.",
      "redFlag": "«Load показывает процент занятости CPU». Нагрузка и доля занятого времени измеряют разное."
    },
    {
      "id": 6,
      "topic": "Networking",
      "level": "Junior",
      "question": "DNS вернул IP. Почему HTTPS всё ещё может не работать?",
      "answer": "Отдельно проверю доступность TCP порта и TLS с правильным именем SNI. Проверю срок, цепочку доверия и имя в SAN, затем HTTP маршрут. Один успешный DNS ответ подтверждает только разрешение имени у этого клиента.",
      "redFlag": "«Если имя разрешилось, виноват браузер». Пропущены транспорт и TLS."
    },
    {
      "id": 7,
      "topic": "Networking",
      "level": "Junior",
      "question": "Чем отличается 502 от 504 на обратном прокси?",
      "answer": "При 502 шлюз не смог получить корректный ответ от upstream, например соединение отклонено. При 504 шлюз не дождался ответа вовремя. В журнале уточню фазу сбоя и сверю её с событиями backend.",
      "redFlag": "«Оба кода означают, что надо поднять timeout». Это не исправит отказ соединения."
    },
    {
      "id": 8,
      "topic": "Networking",
      "level": "Mid",
      "question": "Почему /api/report после изменения proxy_pass стал отдавать 404?",
      "answer": "В простом location /api/ директива proxy_pass http://app/ заменяет совпавший префикс на /. Если URI в proxy_pass не указан, в обычном запросе upstream получит исходный путь. Сравню путь в журнале приложения с контрактом и повторю клиентский запрос.",
      "redFlag": "«У proxy_pass всегда нужен слеш». Правильный вариант зависит от маршрута приложения."
    },
    {
      "id": 9,
      "topic": "Networking",
      "level": "Mid",
      "question": "API отвечает curl, но браузер блокирует доступ. Как проверить CORS?",
      "answer": "Сопоставлю точный origin страницы, метод и заголовки запроса. Для preflight сверю ответ OPTIONS и разрешения на основном ответе. При запросе с учётными данными нельзя заменить разрешённый origin звёздочкой.",
      "redFlag": "«Выключу защиту браузера». Клиентам это не поможет."
    },
    {
      "id": 10,
      "topic": "Networking",
      "level": "Junior",
      "question": "Чем различаются A, CNAME и TXT и какой TTL важен при переезде?",
      "answer": "A задаёт IPv4 адрес, CNAME указывает на другое имя, TXT хранит текстовые данные. При переезде проверю кэш по всей цепочке и заранее уменьшу TTL, если это разрешено. Уже закэшированный ответ может жить до конца прежнего TTL.",
      "redFlag": "«Обновлю DNS, и все сразу получат новый адрес». Резолверы обновляются в разное время."
    },
    {
      "id": 11,
      "topic": "Docker",
      "level": "Junior",
      "question": "Чем образ отличается от контейнера и тома?",
      "answer": "Образ задаёт слои и параметры запуска. Контейнер добавляет процесс и собственный слой записи. Данные, которые нужны после пересоздания контейнера, выношу в том или явно выбранный каталог хоста и отдельно резервирую.",
      "redFlag": "«Образ сохранит все изменения базы». Изменения работающего контейнера сами в образ не попадают."
    },
    {
      "id": 12,
      "topic": "Docker",
      "level": "Mid",
      "question": "Как ускорить повторные сборки и уменьшить образ независимо друг от друга?",
      "answer": "Для кэша отделю копирование описания зависимостей от частых изменений исходников. Для размера перенесу в финальную стадию только нужные файлы и библиотеки. Замерю обе сборки и запущу тест от имени пользователя итогового образа.",
      "redFlag": "«Перейду на самый маленький базовый образ». Совместимость и время сборки так не проверяются."
    },
    {
      "id": 13,
      "topic": "Docker",
      "level": "Junior",
      "question": "Почему running и unhealthy могут быть правдой одновременно?",
      "answer": "Процесс работает, но отдельная команда проверки возвращает ошибку. Посмотрю последние результаты Health и проверю инструмент, адрес и код выхода внутри контейнера. В обычном Docker статус unhealthy сам по себе не запускает restart policy.",
      "redFlag": "«Docker обязательно сам починит контейнер». Реакция зависит от того, кто управляет запуском."
    },
    {
      "id": 14,
      "topic": "Docker",
      "level": "Junior",
      "question": "Почему API в Compose не подключается к БД через localhost?",
      "answer": "У обычных контейнеров разные сетевые пространства имён. Если оба в одной сети Compose, укажу имя сервиса БД и внутренний порт. Отдельно проверю готовность базы и учётные данные.",
      "redFlag": "«Опубликую порт базы наружу». Для связи внутри сети это обычно не нужно."
    },
    {
      "id": 15,
      "topic": "Docker",
      "level": "Mid",
      "question": "Как ограничить рост логов Docker без потери важных данных?",
      "answer": "Сначала отличу журналы от слоёв образов и томов. Для json-file настрою max-size и max-file, обеспечу нужное хранение вне контейнера и запланирую безопасное пересоздание. Сверю настройки уже нового контейнера и скорость роста диска.",
      "redFlag": "«Очищу всё, включая тома». Неизвестно, что заняло место и какие данные пропадут."
    },
    {
      "id": 16,
      "topic": "CI/CD",
      "level": "Junior",
      "question": "Чем artifact отличается от cache в GitHub Actions?",
      "answer": "В artifact сохраняю конкретный результат задания, например архив или отчёт. Кэш ускоряет повторное получение зависимостей, но может отсутствовать. Сборка обязана работать и с пустым кэшем.",
      "redFlag": "«Доставлю релиз из последнего кэша». Нет гарантии происхождения и совпадения версии."
    },
    {
      "id": 17,
      "topic": "CI/CD",
      "level": "Mid",
      "question": "Сборка прошла, но новая версия ломает запрос. Как организовать откат?",
      "answer": "Остановлю дальнейшее распространение, сопоставлю ошибки с конкретным digest и проверю совместимость предыдущей версии с БД. Если откат безопасен, верну проверенный артефакт по процедуре. Подтвержу результат реальным маршрутом и метриками, затем исправлю историю кода.",
      "redFlag": "«После git revert всё восстановлено». Трафик мог остаться на старой проблемной сборке."
    },
    {
      "id": 18,
      "topic": "CI/CD",
      "level": "Junior",
      "question": "Как ограничить права CI для запроса на слияние из внешней ветки?",
      "answer": "Проверку кода отделю от публикации. Для непроверенных изменений оставлю минимальные права чтения и исключу секреты и доступ к среде выкладки. Публикацию разрешу только для доверенного события после проверок.",
      "redFlag": "«Раз сборка тестовая, можно передать все переменные». Тесты тоже исполняют код."
    },
    {
      "id": 19,
      "topic": "CI/CD",
      "level": "Mid",
      "question": "Как доказать, что в прод ушёл именно проверенный образ?",
      "answer": "Один раз соберу образ, сохраню его digest и связь с исходным коммитом. Проверку и продвижение привяжу к этому digest, сверю происхождение и фактическую версию на целевой стороне. После выкладки повторю контрольный запрос.",
      "redFlag": "«Имя тега совпадает». Тег уже может указывать на другой образ."
    },
    {
      "id": 20,
      "topic": "Databases",
      "level": "Junior",
      "question": "Чем доказать пригодность резервной копии PostgreSQL?",
      "answer": "Восстановлю доверенную копию в отдельную базу и проверю ошибки. Сверю данные с контрольным снимком, выполню запрос от имени приложения и замерю полное время до готовности. Размер архива для этого недостаточен.",
      "redFlag": "«Ночной файл есть, значит всё хорошо». Чтение и восстановление данных не проверены."
    },
    {
      "id": 21,
      "topic": "Databases",
      "level": "Mid",
      "question": "Пул соединений исчерпан. Почему сразу не увеличить max_connections?",
      "answer": "Проверю ожидание в пуле, число экземпляров и лимит на каждый из них. В pg_stat_activity разделю активные запросы, ожидания блокировок и открытые транзакции без работы. Рост числа соединений может увеличить расход памяти и замедлить перегруженную БД.",
      "redFlag": "«Разрешу каждой реплике столько подключений, сколько допускает вся БД». Не учтены другие клиенты и резерв."
    },
    {
      "id": 22,
      "topic": "Databases",
      "level": "Mid",
      "question": "Как отличить медленный запрос от ожидания блокировки?",
      "answer": "Сопоставлю состояние, wait_event_type и возраст транзакции. Для ожидания Lock посмотрю pg_blocking_pids и найду владельца блокирующей транзакции. Только после этого обсужу безопасное завершение или изменение порядка операций.",
      "redFlag": "«Завершу самый долгий запрос». Он может быть ожидающей стороной."
    },
    {
      "id": 23,
      "topic": "Databases",
      "level": "Junior",
      "question": "Почему после истечения TTL в Redis нагрузка на БД выросла скачком?",
      "answer": "Много популярных записей могли истечь одновременно, и запросы пошли к источнику. Проверю изменения hits и misses рядом с нагрузкой БД. Разнесу TTL в допустимых пределах и объединю параллельные обновления одного ключа.",
      "redFlag": "«Увеличу память Redis». Истечение TTL и вытеснение по памяти требуют разных решений."
    },
    {
      "id": 24,
      "topic": "Cloud/IaC",
      "level": "Junior",
      "question": "Что меняется при включении проксирования Cloudflare вместо DNS only?",
      "answer": "Для поддерживаемого HTTP трафика клиент подключается к узлу Cloudflare, а тот обращается к origin. Отдельно проверю TLS на обоих участках и правила кэша. В режиме Full (strict) нужен действительный сертификат подходящего имени на origin.",
      "redFlag": "«За прокси можно забыть о сертификате исходного сервера». Режим соединения с origin важен."
    },
    {
      "id": 25,
      "topic": "Cloud/IaC",
      "level": "Junior",
      "question": "Для чего Terraform нужны конфигурация, state и provider?",
      "answer": "Конфигурация описывает цель, state связывает адреса ресурсов с реальными объектами, provider общается с API. Plan показывает предполагаемые изменения. Перед apply сверю аккаунт, workspace, backend и сам план.",
      "redFlag": "«State можно удалить и просто пересоздать». Так теряется связь с существующими объектами."
    },
    {
      "id": 26,
      "topic": "Cloud/IaC",
      "level": "Mid",
      "question": "Terraform сообщает о блокировке state. Какие действия безопасны?",
      "answer": "Проверю backend, workspace, владельца и время блокировки, затем найду соответствующий job. Пока запись активна, дождусь завершения и исключу параллельный запуск. Даже подтверждённую зависшую блокировку снимают по процедуре с владельцем состояния.",
      "redFlag": "«Отключу блокировку у нового запуска». Две записи могут повредить состояние."
    },
    {
      "id": 27,
      "topic": "Cloud/IaC",
      "level": "Mid",
      "question": "Что делать, если Terraform планирует заменить рабочую БД?",
      "answer": "Остановлю применение и найду поле, которое требует замены, а также возможный drift или переименование ресурса. Проверю резервную копию и путь миграции. prevent_destroy полезен, пока правило есть в конфигурации, но не заменяет защиту у провайдера и восстановление.",
      "redFlag": "«Добавлю prevent_destroy, и данные навсегда защищены». Удаление блока из кода меняет ситуацию."
    },
    {
      "id": 28,
      "topic": "Observability",
      "level": "Junior",
      "question": "Когда нужен лог, метрика или трассировка?",
      "answer": "Метрикой оценю масштаб и время деградации. По trace посмотрю, на каком участке запрос ждал, а по логам с тем же идентификатором восстановлю события. Из одного примера не делаю вывод обо всех пользователях.",
      "redFlag": "«Запишу request_id как label каждой метрики». Число временных рядов вырастет вместе с трафиком."
    },
    {
      "id": 29,
      "topic": "Observability",
      "level": "Junior",
      "question": "Чем отличаются SLI, SLO и SLA?",
      "answer": "SLI показывает измеренное качество, например долю успешных запросов. SLO задаёт целевой уровень и окно, а SLA фиксирует обязательства сторон и последствия нарушения. Одинаковое слово «доступность» не гарантирует одинаковое правило расчёта.",
      "redFlag": "«У нас SLA 99,9%, поэтому можно потерять ровно столько минут». Сначала надо определить единицу и окно."
    },
    {
      "id": 30,
      "topic": "Observability",
      "level": "Mid",
      "question": "Почему rate вычисляют до sum и как получить p95 по классической гистограмме?",
      "answer": "У счётчиков отдельных экземпляров сброс происходит в разное время. Сначала вычисляю rate для каждой серии, потом суммирую, сохраняя le и нужные группы. К результату применяю histogram_quantile и проверяю число наблюдений.",
      "redFlag": "«Усредню p95 всех реплик». Разные распределения и объёмы делают такой результат ненадёжным."
    },
    {
      "id": 31,
      "topic": "Observability",
      "level": "Mid",
      "question": "Как превратить шумный алерт в полезный сигнал для дежурного?",
      "answer": "Назову затронутый сценарий и проверю, что метрика отражает влияние на него. Для расхода бюджета ошибок сравню короткое и длинное окно, учту объём запросов. Добавлю владельца, первую проверку и условия завершения, затем проиграю известный сбой на тестовых данных.",
      "redFlag": "«Подниму порог, пока звонки не исчезнут». Можно скрыть реальную деградацию."
    },
    {
      "id": 32,
      "topic": "Kubernetes",
      "level": "Junior",
      "question": "Как связаны Deployment, ReplicaSet, Pod и Service?",
      "answer": "Deployment управляет версиями шаблона и ReplicaSet. ReplicaSet поддерживает нужное число Pod, а Service даёт стабильную точку доступа к выбранным адресам. При сбое сверю и готовность Pod, и фактический состав EndpointSlice.",
      "redFlag": "«Service сам перезапускает Pod». Он отвечает за доступ к выбранным backend."
    },
    {
      "id": 33,
      "topic": "Kubernetes",
      "level": "Junior",
      "question": "Что отличает ImagePullBackOff от CrashLoopBackOff?",
      "answer": "В первом случае образ не удалось получить, поэтому проверю Events, имя образа и разрешения на его чтение. Во втором контейнер повторно завершается и запуск откладывается. Посмотрю Last State, предыдущие логи и результаты проб.",
      "redFlag": "«В любом случае начну с логов приложения». При ошибке загрузки образа таких логов может ещё не быть."
    },
    {
      "id": 34,
      "topic": "Kubernetes",
      "level": "Mid",
      "question": "Контейнер завершился с кодом 137. Доказан ли OOM?",
      "answer": "Код согласуется с SIGKILL, но причину нужно подтвердить. Проверю OOMKilled, события узла и историю памяти относительно лимита. Затем сверю requests для размещения и limits для ограничения потребления.",
      "redFlag": "«Сразу удвою лимит». Причина остановки ещё неизвестна."
    },
    {
      "id": 35,
      "topic": "Kubernetes",
      "level": "Junior",
      "question": "Как разделить startup, readiness и liveness?",
      "answer": "Startup даёт время на инициализацию и до успеха удерживает остальные пробы. Readiness определяет готовность принимать обычный трафик. Повторный провал liveness приводит к перезапуску контейнера, поэтому зависимость от общей БД здесь опасна.",
      "redFlag": "«Пусть все три проверяют доступность всех внешних сервисов». Временная проблема зависимости способна вызвать массовые рестарты."
    },
    {
      "id": 36,
      "topic": "Kubernetes",
      "level": "Mid",
      "question": "Как проверить безопасность rolling update, если maxUnavailable равен нулю?",
      "answer": "Сверю запас мощности под maxSurge, корректность readiness и завершение старых соединений. Проверю совместимость версий с общими данными и конфигурацией. Посмотрю rollout status и долю ошибок по версии, затем выполню запрос через Ingress.",
      "redFlag": "«Ноль недоступных реплик гарантирует ноль ошибок». Готовность Pod не описывает весь путь клиента."
    },
    {
      "id": 37,
      "topic": "Security",
      "level": "Junior",
      "question": "Какие проверки нужны перед ограничением входа по SSH на свой VPS?",
      "answer": "Проверю рабочий вход отдельным ключом и доступ к резервной консоли. Сверю эффективную конфигурацию SSH, синтаксис и разрешённые источники в firewall. Сохраню текущую сессию до успешного второго подключения и согласую откат.",
      "redFlag": "«Сначала отключу прежний вход и закрою терминал». Можно остаться без пути восстановления."
    },
    {
      "id": 38,
      "topic": "Security",
      "level": "Mid",
      "question": "Ключ попал в Git и его удалили следующим коммитом. Что осталось сделать?",
      "answer": "Считаю ключ раскрытым. Вместе с владельцем ограничу риск, отзову или заменю значение и сверю журнал использования. Затем отдельно решу вопрос с копиями, историей и проверками новых коммитов, не пересылая сам секрет.",
      "redFlag": "«Строки больше нет в HEAD, риск закрыт». Старое значение может продолжать работать."
    },
    {
      "id": 39,
      "topic": "Security",
      "level": "Junior",
      "question": "Чем отличается SBOM от результата проверки образа?",
      "answer": "SBOM перечисляет обнаруженные компоненты и версии. Сканер сопоставляет их с известными проблемами на дату проверки. Свяжу оба артефакта с одним digest и назначу повторную оценку по мере обновления данных.",
      "redFlag": "«Чистый отчёт разрешает любой запуск». Он не доказывает происхождение сборки или корректность прав."
    },
    {
      "id": 40,
      "topic": "Security",
      "level": "Mid",
      "question": "Почему хорошая оценка AGENTS.md не гарантирует безопасность агента?",
      "answer": "Текст задаёт ожидаемое поведение, но реальные права определяют инструменты и сервер. Сверю минимальные разрешения, изоляцию данных и подтверждение рискованных операций. На вымышленных примерах проверю и разрешённый сценарий, и отказ за пределами политики.",
      "redFlag": "«Достаточно попросить модель никогда не ошибаться». Нет независимой проверки действия."
    }
  ]
};
