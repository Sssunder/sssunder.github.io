(window.DEVOPS_DATA ||= []).push(...[
  {
    "day": 1,
    "week": 1,
    "code": "INC-01",
    "title": "Процесс жив, но отчёт пропал",
    "severity": "P2",
    "duration": "20-30 мин",
    "alert": "09:05 UTC · GET /report.txt: 404 у 38 из 38 запросов после выкладки.\nМониторинг процесса зелёный. Главная отвечает 200. В чате ещё один скрин с 500.",
    "mentalModel": [
      "Открытый порт говорит только о том, что программа ожидает подключения. Сначала повтори запрос с тем же методом, путём и Host. Сохрани время, код, короткое тело и идентификатор запроса без личных данных.",
      "На одном узле могут работать прокси и несколько копий приложения. Свяжи порт с PID, затем посмотри пользователя и каталог. Статический сервер может раздавать файлы из другого корня, особенно если путь задали отдельным параметром.",
      "404 означает, что ответивший слой не нашёл ресурс или скрыл его. При 500 ищи исключение и связанную зависимость по тому же запросу. Не склеивай два разных симптома без совпадения маршрута, времени и версии.",
      "Если новый релиз забыл файл, перезапуск не создаст его. Исправь состав артефакта или верни предыдущую версию. Пользователь ждёт нужный отчёт, поэтому проверь не только 200, но и содержимое."
    ],
    "diagram": "GET /report.txt\n  |\n  +-> proxy log: 404   upstream: 404\n  +-> 127.0.0.1:18081   PID\n           +-> public/report.txt  ?",
    "commands": [
      {
        "cmd": "curl -sS -i http://127.0.0.1:18081/report.txt",
        "desc": "Повтори именно GET. Смотри код ответа и тело."
      },
      {
        "cmd": "ss -ltnp 'sport = :18081'",
        "desc": "Кто слушает порт? Для чужого процесса PID может быть скрыт."
      },
      {
        "cmd": "ps -p \"$pid\" -o pid,user,etime,comm",
        "desc": "Возраст и владелец известного PID. Бери pid из стенда."
      },
      {
        "cmd": "readlink -f \"/proc/$pid/cwd\"",
        "desc": "Проверь рабочий каталог. Параметр корня сайта может его переопределять."
      },
      {
        "cmd": "ls -la public",
        "desc": "Сверь регистр имени файла и права каталога."
      },
      {
        "cmd": "grep -F '/report.txt' access.log | tail -n 8",
        "desc": "Сопоставь запрос и код в журнале приложения."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны python3, curl, iproute2 и свободный порт 18081. Сервер слушает только loopback и раздаёт пустой тестовый каталог. Закрытие окна останавливает его.",
      "steps": [
        "Запусти выдачу только из public. Релиз ошибочно положил отчёт рядом с этим каталогом.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\nmkdir public\nprintf 'ready\\n' > report.txt\npython3 -u -m http.server 18081 --bind 127.0.0.1 --directory public >access.log 2>&1 &\npid=$!\ntrap 'kill \"$pid\" 2>/dev/null || :' EXIT\nsleep 1\nkill -0 \"$pid\"\nss -ltnp 'sport = :18081'",
        "Подтверди сбой и найди строку в журнале. Где лежит файл относительно корня раздачи?\nurl=http://127.0.0.1:18081/report.txt\ntest \"$(curl -sS -o /dev/null -w '%{http_code}' \"$url\")\" = 404\ngrep -F '/report.txt' access.log\nps -p \"$pid\" -o pid,user,etime,comm\nreadlink -f \"/proc/$pid/cwd\"\nls -l . public",
        "Исправь только раскладку артефакта. Не перезапускай процесс.\ncp report.txt public/report.txt"
      ],
      "verifyCmd": "test \"$(curl -sS -o response -w '%{http_code}' \"$url\")\" = 200\ncmp report.txt response\nkill -0 \"$pid\"\ngrep -F '/report.txt' access.log | tail -n 2\necho \"PASS 404 -> 200 ready, PID $pid\"\nkill \"$pid\"\ntrap - EXIT",
      "expectedPass": "В логе одного процесса видны 404 и 200. Тело совпало с исходным файлом, PID тот же. После PASS учебный сервер остановлен."
    },
    "prevent": [
      "Запусти smoke test критичного пути на готовой сборке, включая проверку содержимого.",
      "Пиши версию приложения и upstream status в логи прокси. Отделяй отказ маршрута от общей недоступности."
    ],
    "interviewPitch": [
      "Сначала проверяю пользовательский запрос. Затем нахожу слушающий процесс и строку в его логе, чтобы понять, какой слой вернул ошибку.",
      "Для этого 404 исправляю раздачу артефакта и проверяю тело без рестарта. Отдельный 500 проверю по трассе и исключению."
    ],
    "notePrompts": [
      "Что доказал порт и что осталось неизвестным?",
      "Почему рабочий каталог отличался от корня раздачи?",
      "Чем доказать восстановление именно отчёта?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Linux диагностика процессов порты логи",
        "url": "https://docs.python.org/3/library/http.server.html"
      },
      {
        "channel": "Learn Linux TV",
        "query": "Learn Linux TV Linux Crash Course understanding logging journalctl",
        "url": "https://man7.org/linux/man-pages/man8/ss.8.html"
      }
    ],
    "flashcards": [
      {
        "q": "Откуда начать при 404?",
        "a": "Повторить точный метод, Host и путь, найти первую запись с этим кодом по цепочке."
      },
      {
        "q": "Чем 500 отличается от 404?",
        "a": "При 500 сервер не смог выполнить запрос по внутренней причине. При 404 он не предоставил запрошенный ресурс."
      },
      {
        "q": "Зачем проверять /proc/PID/cwd?",
        "a": "От него могут считаться относительные пути. Явный корень раздачи проверь отдельно."
      },
      {
        "q": "Почему одного кода 200 мало?",
        "a": "Страница ошибки или заглушка тоже может вернуть 200. Сравни содержимое или схему ответа."
      }
    ]
  },
  {
    "day": 2,
    "week": 1,
    "code": "INC-02",
    "title": "Диск заполнен, а по каталогам пусто",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "01:20 UTC · Загрузка файлов остановилась: No space left on device.\nРаздел /var заполнен на 100%. После ротации du видит только 37 ГБ из 80 ГБ.",
    "mentalModel": [
      "Для новой записи нужны и свободные блоки, и индексные узлы. Миллионы мелких файлов могут исчерпать inodes даже при свободных гигабайтах. Сначала определи точку монтирования проблемного пути.",
      "df читает учёт файловой системы. du обходит имена файлов, которые может прочитать. Если имя удалили, а процесс держит дескриптор, блоки остаются заняты. Другая причина расхождения: недостаток прав, снимки или скрытые за монтированием данные.",
      "Сопоставь размер, устройство и владельца открытого файла. Согласуй штатное переоткрытие журнала, затем проверь свободное место и новую запись. Не обнуляй дескриптор и не убивай процесс наугад."
    ],
    "diagram": "writer -> fd -> inode -> blocks (df)\n                  ^\ndirectory entry --+  (du)\nunlink: name gone; fd still open",
    "commands": [
      {
        "cmd": "findmnt -T /var/log",
        "desc": "Определи файловую систему для конкретного пути."
      },
      {
        "cmd": "df -h /var/log",
        "desc": "Оцени остаток блоков."
      },
      {
        "cmd": "df -i /var/log",
        "desc": "Отдельно проверь свободные inodes."
      },
      {
        "cmd": "du -sh /var/log",
        "desc": "Оцени доступное дерево. На большом диске учитывай нагрузку обхода."
      },
      {
        "cmd": "lsof +L1",
        "desc": "Ищи открытые файлы без имён. Видимость зависит от прав."
      },
      {
        "cmd": "logrotate -d /etc/logrotate.conf",
        "desc": "Отладочный просмотр ротации без применения."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны python3, lsof, procfs и 8 МиБ в /tmp. Внешние журналы не затрагиваются. Не пытайся заполнить диск.",
      "steps": [
        "Сними показатели. Запиши 8 МиБ и убери только имя этого учебного файла. Дескриптор 9 остаётся у Bash.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ndf -h .\ndf -i .\nexec 9<>trace.log\ndd if=/dev/zero bs=1M count=8 status=none >&9\ndu -sh .\nunlink trace.log",
        "Сравни размер каталога с размером ещё открытого файла. Посмотри число жёстких ссылок.\ndu -sh .\nlsof -a -p \"$$\" +L1\nfd=\"/proc/$$/fd/9\"\nstat -Lc 'links=%h bytes=%s' \"$fd\"\ntest \"$(stat -Lc '%h:%s' \"$fd\")\" = 0:8388608\ntest \"$(head -c 1 \"$fd\" | wc -c)\" = 1",
        "Закрой свой дескриптор, как это сделал бы процесс при переоткрытии журнала.\nexec 9>&-"
      ],
      "verifyCmd": "test ! -L \"$fd\" && test ! -e trace.log && echo \"PASS: fd 9 closed\"\ndf -h .",
      "expectedPass": "До закрытия: links=0 bytes=8388608. После него PASS. На большом диске округлённый процент df может не измениться."
    },
    "prevent": [
      "Настрой logrotate с документированным сигналом переоткрытия и протестируй первую запись после смены файла.",
      "Следи за блоками, inodes и скоростью заполнения отдельно."
    ],
    "interviewPitch": [
      "При ENOSPC начинаю с раздела, блоков и inodes. Если du меньше df, сверяю точки монтирования и открытые файлы без имён.",
      "После штатного переоткрытия проверяю место и свежую запись. Закрыть дескриптор мало, если приложение перестало писать."
    ],
    "notePrompts": [
      "Что именно посчитали df и du?",
      "Как доказать, что блоки удерживались?",
      "Как не потерять новый лог после ротации?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Linux файловые системы inode диски",
        "url": "https://man7.org/linux/man-pages/man1/df.1.html"
      },
      {
        "channel": "Learn Linux TV",
        "query": "Learn Linux TV Linux disk usage df du inodes",
        "url": "https://man7.org/linux/man-pages/man2/unlink.2.html"
      }
    ],
    "flashcards": [
      {
        "q": "Есть свободные ГБ, но файл не создаётся. Что дальше?",
        "a": "Сверь df -i, квоты и путь монтирования, проверь точную ошибку."
      },
      {
        "q": "Как увидеть файл без имени?",
        "a": "lsof +L1 показывает открытые файлы с числом ссылок меньше единицы."
      },
      {
        "q": "Когда ядро сможет освободить блоки обычного файла?",
        "a": "После удаления последней ссылки и закрытия всех удерживающих его дескрипторов и отображений."
      },
      {
        "q": "Почему du может недосчитать данные?",
        "a": "Нет имени, не хватает прав или сравниваются разные точки монтирования."
      }
    ]
  },
  {
    "day": 3,
    "week": 1,
    "code": "INC-03",
    "title": "Каждые десять секунд новый запуск",
    "severity": "P2",
    "duration": "20-30 мин",
    "alert": "10:42 UTC · reports.service перезапустился 18 раз за 3 минуты.\nsystemd: status=203/EXEC. Очередь растёт. После релиза каталог приложения сменил имя.",
    "mentalModel": [
      "Сначала выясни, успел ли стартовать код приложения. 203/EXEC означает сбой самого запуска исполняемого файла. Проверь путь, права прохода по родительским каталогам, интерпретатор скрипта и ограничения монтирования.",
      "ExecStart разбирает systemd, а не интерактивная оболочка. Окружение, User и WorkingDirectory могут отличаться от твоего терминала. Посмотри итоговую конфигурацию вместе с drop in файлами.",
      "Restart=on-failure повторяет неудачный запуск. RestartSec задаёт паузу, а лимиты частоты могут остановить цикл. Сохрани первый сбой до вмешательства. После исправления проверь стабильный PID, отсутствие новых перезапусков и обработку очереди."
    ],
    "diagram": "unit + overrides -> User / cwd -> ExecStart\n                        ^             |\n                        +-- 10s -- 203/EXEC",
    "commands": [
      {
        "cmd": "systemctl status reports.service --no-pager",
        "desc": "Последний статус и код возврата."
      },
      {
        "cmd": "journalctl -u reports.service --since '15 min ago' --no-pager",
        "desc": "Найди самое раннее сообщение о сбое."
      },
      {
        "cmd": "journalctl -u reports.service -f",
        "desc": "Следи за новыми попытками. Для выхода Ctrl+C."
      },
      {
        "cmd": "systemctl show reports.service -p User -p ExecStart -p WorkingDirectory -p NRestarts",
        "desc": "Сверь эффективные параметры. Не копируй чувствительные аргументы в чат."
      },
      {
        "cmd": "namei -l /opt/reports/bin/worker",
        "desc": "Права каждого каталога до файла."
      },
      {
        "cmd": "systemd-analyze verify ./reports.service",
        "desc": "Статическая проверка unit без запуска."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен systemd-analyze на Linux или WSL с установленным systemd. Проверяем локальный файл, службу в систему не добавляем.",
      "steps": [
        "Воспроизведи неправильный путь. Временный каталог уникален.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ncat >reports.service <<EOF\n[Unit]\nDescription=Local report check\n[Service]\nType=simple\nExecStart=$PWD/worker\nRestart=on-failure\nRestartSec=10s\nEOF\ncat reports.service",
        "Проверь, указывает ли диагностика именно на worker. Ошибка ожидаема.\nif systemd-analyze verify ./reports.service 2>bad.log; then\n  echo 'Ожидалась ошибка пути'; exit 1\nfi\ngrep -F \"$PWD/worker\" bad.log",
        "Добавь безвредный исполняемый файл. Сверь права и запусти отдельно от systemd.\nprintf '%s\\n' '#!/bin/sh' 'echo ready' >worker\nchmod 700 worker\nnamei -l \"$PWD/worker\"\n./worker"
      ],
      "verifyCmd": "systemd-analyze verify ./reports.service && test \"$(./worker)\" = ready && echo \"PASS: ExecStart\"",
      "expectedPass": "PASS: ExecStart. Проверены путь и запуск текущим пользователем. Это ещё не запуск от User службы и не тест реальной очереди."
    },
    "prevent": [
      "Проверяй unit и бинарник из итогового релиза с теми же правами, что у службы.",
      "Задай разумные StartLimitIntervalSec и StartLimitBurst. Отдельно следи за возрастом очереди."
    ],
    "interviewPitch": [
      "При 203/EXEC проверяю, смогла ли ОС запустить файл. Смотрю исходную ошибку и путь под учётной записью службы.",
      "После правки unit нужен systemctl daemon-reload по процедуре. После согласованного старта проверю NRestarts и фактическую обработку задач."
    ],
    "notePrompts": [
      "Чем сбой exec отличается от исключения приложения?",
      "Какие права нужны на пути к файлу?",
      "Что проверить спустя три интервала RestartSec?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Linux systemd диагностика сервисов",
        "url": "https://man7.org/linux/man-pages/man5/systemd.service.5.html"
      },
      {
        "channel": "Learn Linux TV",
        "query": "Learn Linux TV journalctl basics systemd services",
        "url": "https://man7.org/linux/man-pages/man5/systemd.exec.5.html"
      }
    ],
    "flashcards": [
      {
        "q": "Что означает 203/EXEC?",
        "a": "ОС не смогла выполнить программу, указанную в unit."
      },
      {
        "q": "Что даёт RestartSec=10s?",
        "a": "Пауза перед автоматическим перезапуском. Причина отказа остаётся."
      },
      {
        "q": "Зачем проверять User?",
        "a": "У службы могут отсутствовать права, которые есть у оператора."
      },
      {
        "q": "Чем verify отличается от проверки работы?",
        "a": "verify проверяет описание и ряд путей. Реальный ответ сервиса и окружение проверяют отдельно."
      }
    ]
  },
  {
    "day": 4,
    "week": 1,
    "code": "INC-04",
    "title": "CPU упёрся в потолок. Что убило процесс?",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "15:07 UTC · worker завершился с кодом 137. Возраст очереди вырос до 11 минут.\nCPU: 100% на одном ядре. RSS рос с 210 до 490 МиБ. На хосте свободно 6 ГБ.",
    "mentalModel": [
      "Загрузка одного ядра и нехватка памяти могут совпасть по времени. Сравни текущую нагрузку с длительным средним и посмотри, растёт ли RSS при одинаковом объёме работы. Одного снимка для диагноза утечки мало.",
      "Контейнер может упереться в собственный memory.max при свободной памяти хоста. В cgroup v2 сравни два снимка memory.events одной группы: рост oom_kill означает, что OOM killer выбрал жертву в этой группе. Уровень давления выясняй по журналу ядра.",
      "Код 137 обычно указывает на SIGKILL. Он сам по себе не раскрывает причину. Свяжи PID, время, лимит и сообщение ядра. Сначала сократи параллелизм или откати дорогую версию, затем убедись, что очередь сокращается."
    ],
    "diagram": "queue -> workers -> cgroup\n           |           |\n           cpu       memory.max\n                       |\n            memory.events + kernel log",
    "commands": [
      {
        "cmd": "ps -eo pid,comm,pcpu,rss --sort=-rss | head",
        "desc": "Крупные потребители RSS в КиБ. Процент CPU в ps усреднён за время жизни."
      },
      {
        "cmd": "htop",
        "desc": "Смотри нагрузку ядер и динамику отдельных процессов."
      },
      {
        "cmd": "free -h",
        "desc": "Доступная память всего узла, не лимит конкретной группы."
      },
      {
        "cmd": "dmesg -T | grep -i oom",
        "desc": "При доступе к журналу ядра найди OOM. Проверь время и PID."
      },
      {
        "cmd": "cat /proc/\"$pid\"/cgroup",
        "desc": "Уточни группу процесса, если он ещё жив."
      },
      {
        "cmd": "cat \"$cg\"/memory.current \"$cg\"/memory.max \"$cg\"/memory.events",
        "desc": "Для пути cg в cgroup v2 сравни использование, предел и счётчики."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны awk и grep. Используй учебные снимки за одну минуту. Никаких генераторов нагрузки и реального OOM.",
      "steps": [
        "Собери две точки одной группы. Сравни значения счётчика, не делай вывод по первому снимку.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\nprintf 'oom 4\\noom_kill 4\\n' >before\nprintf 'oom 5\\noom_kill 5\\n' >after\nprintf '15:07 Memory cgroup out of memory: Killed process 871 (worker)\\n' >kernel.log\nprintf 'time pid cpu rssMiB limitMiB\\n15:06 871 100 210 512\\n15:07 871 99 490 512\\n' >usage\ncat usage before after",
        "Привяжи событие к PID. Что изменится, если взять сообщение от другого процесса?\ngrep 'Killed process 871 ' kernel.log\nawk '$1==\"oom_kill\"{print FILENAME,$2}' before after",
        "Запиши гипотезу по памяти. Отдельно оцени, не станет ли очередь расти после снижения числа воркеров.\nawk '$1==\"oom_kill\"{if(FILENAME==\"before\") n=$2; else print $2-n}' before after >delta\ncat delta"
      ],
      "verifyCmd": "test \"$(cat delta)\" = 1 && grep -q '15:07 .*Killed process 871 ' kernel.log && echo \"PASS: OOM +1, PID 871\"",
      "expectedPass": "PASS: OOM +1, PID 871. Причина завершения подтверждена в учебной выборке. Утечка памяти пока не доказана."
    },
    "prevent": [
      "Ограничь одновременные задания по бюджету памяти и размеру входных данных.",
      "Сопоставляй RSS, счётчик убийств и возраст очереди на одном графике."
    ],
    "interviewPitch": [
      "Код 137 привязываю к сигналу и проверяю причину по ядру и cgroup. Свободная память на хосте не исключает локальный лимит.",
      "Для вывода об утечке мне нужна серия повторяемых циклов. Проверю, возвращается ли память после обработки и паузы."
    ],
    "notePrompts": [
      "Почему 137 не доказывает OOM?",
      "Как связать счётчик с конкретным PID?",
      "Как отличить утечку от пика объёма задач?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Linux OOM Killer cgroups memory limit",
        "url": "https://docs.kernel.org/admin-guide/cgroup-v2.html"
      },
      {
        "channel": "Learn Linux TV",
        "query": "Learn Linux TV Linux process monitoring htop memory",
        "url": "https://man7.org/linux/man-pages/man1/ps.1.html"
      }
    ],
    "flashcards": [
      {
        "q": "100% CPU в процессе означает перегрузку всего хоста?",
        "a": "Нет. Смотри число ядер, доступную квоту и время ожидания."
      },
      {
        "q": "Почему важен прирост oom_kill?",
        "a": "Накопленное значение могло остаться от прошлой аварии."
      },
      {
        "q": "Может ли процесс погибнуть при 6 ГБ свободной памяти?",
        "a": "Да, при достижении лимита своей группы. Проверь иерархию cgroup."
      },
      {
        "q": "Что доказывает рост RSS за минуту?",
        "a": "Увеличение резидентной памяти. Для вывода об утечке нужны повторяемые наблюдения."
      }
    ]
  },
  {
    "day": 5,
    "week": 1,
    "code": "INC-05",
    "title": "Nginx: три разных сбоя за одним адресом",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "17:30 UTC · После правки прокси GET /api/report.txt возвращает 404.\nНочью на этом маршруте уже видели 502 и 504. Прямой GET /report.txt сейчас даёт 200.",
    "mentalModel": [
      "Для простого prefix location /api/ правило proxy_pass с URI / заменяет совпавший префикс этим URI. Без URI исходный путь обычно сохраняется. Сначала запиши, какой путь ожидает backend.",
      "При 502 проверь соединение и формат ответа upstream. При 504 ищи, на каком этапе истекло ожидание. Увеличение таймаута не ускоряет зависший запрос. Сверь upstream_status, upstream_connect_time и upstream_response_time.",
      "Синтаксически верная конфигурация может вести к неправильному ресурсу. Проверь nginx -t, прямой GET и тот же GET через прокси. Смотри, что получил backend. Лаба изолирует именно ошибку пути."
    ],
    "diagram": "GET /api/report.txt -> :18082 /api/\n  proxy_pass http://app;   -> /api/report.txt 404\n  proxy_pass http://app/;  -> /report.txt     200",
    "commands": [
      {
        "cmd": "nginx -t",
        "desc": "Сверь конфигурацию и доступность нужных файлов перед применением."
      },
      {
        "cmd": "curl -sS -i http://127.0.0.1:18083/report.txt",
        "desc": "Контрольный запрос в backend без прокси."
      },
      {
        "cmd": "curl -sS -i http://127.0.0.1:18082/api/report.txt",
        "desc": "Проверь клиентский маршрут."
      },
      {
        "cmd": "ss -ltn 'sport = :18083'",
        "desc": "Слушает ли ожидаемый upstream порт?"
      },
      {
        "cmd": "tail -n 10 backend.log",
        "desc": "Какой URI реально дошёл?"
      },
      {
        "cmd": "grep -E 'timed out|connect\\(\\) failed|upstream' error.log",
        "desc": "Различай сбой подключения и задержку чтения."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны Nginx, python3, curl, свободные 18082 и 18083. Только локальные процессы и конфиг, без sudo. Не меняй системный Nginx.",
      "steps": [
        "Создай backend и проверь ожидаемый путь. Тот же запрос с /api/ пока даст 404.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\nmkdir public\nprintf 'ready\\n' > public/report.txt\npython3 -u -m http.server 18083 --bind 127.0.0.1 --directory public >backend.log 2>&1 &\nback=$!\ntrap 'kill \"$back\" 2>/dev/null || :' EXIT\nsleep 1\nkill -0 \"$back\"\ncurl -fsS http://127.0.0.1:18083/report.txt",
        "Проверь и запусти отдельный прокси без URI в proxy_pass. Найди /api/ в логе backend.\ncat >nginx.conf <<'EOF'\npid nginx.pid;\nerror_log error.log notice;\nevents {}\nhttp {\n  access_log access.log;\n  client_body_temp_path bodies;\n  proxy_temp_path proxy_tmp;\n  fastcgi_temp_path fcgi;\n  uwsgi_temp_path uwsgi;\n  scgi_temp_path scgi;\n  upstream app { server 127.0.0.1:18083; }\n  server {\n    listen 127.0.0.1:18082;\n    location /api/ { proxy_pass http://app; }\n  }\n}\nEOF\nngx() { nginx -e stderr -p \"$PWD/\" -c nginx.conf \"$@\"; }\nngx -t\nngx\ntrap 'ngx -s quit 2>/dev/null || :; kill \"$back\" 2>/dev/null || :' EXIT\nurl=http://127.0.0.1:18082/api/report.txt\ntest \"$(curl -sS -o /dev/null -w '%{http_code}' \"$url\")\" = 404\ngrep 'GET /api/report.txt' backend.log",
        "Добавь URI / и перечитай только локальный конфиг после успешной проверки.\nsed -i 's|http://app;|http://app/;|' nginx.conf\nngx -t && ngx -s reload\nsleep 1"
      ],
      "verifyCmd": "test \"$(curl -sS -o response -w '%{http_code}' \"$url\")\" = 200\ncmp public/report.txt response\ntail -n 1 backend.log | grep 'GET /report.txt'\necho \"PASS: /api/report.txt -> /report.txt\"\nngx -s quit\nkill \"$back\"\ntrap - EXIT",
      "expectedPass": "После reload: 200, совпадение тела, в последней строке backend путь /report.txt. Временные процессы остановлены."
    },
    "prevent": [
      "Добавь интеграционный тест, который проходит через прокси и проверяет URI на backend.",
      "Сохраняй статус и длительности upstream, чтобы отделять 502 от таймаутов."
    ],
    "interviewPitch": [
      "Запрашиваю один ресурс напрямую и через Nginx. Если backend получает лишний префикс, проверю URI в proxy_pass и границы location.",
      "Для 504 локализую этап ожидания. Для 502 начну с подключения к backend и его ответа. Старые сбои не объясняют сегодняшний 404."
    ],
    "notePrompts": [
      "Какой URI видел backend до и после?",
      "Чего nginx -t не проверяет?",
      "Как различить отказ подключения и таймаут чтения?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Nginx reverse proxy upstream таймауты",
        "url": "https://nginx.org/en/docs/http/ngx_http_proxy_module.html"
      },
      {
        "channel": "Hussein Nasser",
        "query": "Hussein Nasser NginX Crash Course proxy_pass",
        "url": "https://nginx.org/en/docs/beginners_guide.html"
      }
    ],
    "flashcards": [
      {
        "q": "Уберёт ли proxy_pass http://app; префикс /api/?",
        "a": "В простом prefix location без rewrite он обычно сохранит исходный URI."
      },
      {
        "q": "Что заменит proxy_pass http://app/; в location /api/?",
        "a": "Префикс /api/ заменяется на /."
      },
      {
        "q": "Что означает 504 от прокси?",
        "a": "Шлюз не дождался своевременного ответа upstream. Найди этап и длительность ожидания."
      },
      {
        "q": "Почему прокси может дать 502?",
        "a": "Например, соединение отклонено или upstream закрыл его до корректного ответа."
      }
    ]
  },
  {
    "day": 6,
    "week": 1,
    "code": "INC-06",
    "title": "В браузере ошибка CORS. А сертификат ещё жив?",
    "severity": "P2",
    "duration": "20-30 мин",
    "alert": "08:12 UTC · После смены DNS часть клиентов видит ошибку сертификата.\nУ остальных браузер блокирует ответ API. Мониторинг HTTP с другого узла показывает 200.",
    "mentalModel": [
      "Проверяй слои в порядке запроса. DNS возвращает адреса. Сверь A, AAAA, CNAME и TTL на проблемном резолвере. Старый IPv6 адрес может объяснить, почему не все клиенты видят один и тот же сертификат.",
      "На выбранном адресе сервер отвечает на TLS с учётом SNI. Проверь цепочку доверия, срок, имя в SAN и часы клиента. Истёкший сертификат и сертификат чужого имени требуют разных исправлений. Не отключай валидацию ради зелёной проверки.",
      "После TLS браузер применяет CORS. Сверь точный Origin со схемой и портом, а при preflight проверь ещё метод и заголовки в OPTIONS. Для запросов с учётными данными звёздочка не заменяет конкретный Origin. curl показывает ответ без браузерной проверки."
    ],
    "diagram": "browser -> DNS -> IP -> TLS: SNI + SAN + date\n                                   |\n                     OPTIONS ? -> GET -> CORS",
    "commands": [
      {
        "cmd": "dig +noall +answer \"$host\" A",
        "desc": "Для своего домена посмотри адрес и TTL у используемого резолвера."
      },
      {
        "cmd": "dig +noall +answer \"$host\" AAAA",
        "desc": "Сверь IPv6 маршрут с IPv4."
      },
      {
        "cmd": "openssl s_client -connect \"$addr:443\" -servername \"$host\" -verify_hostname \"$host\" -verify_return_error </dev/null",
        "desc": "Проверь цепочку и имя на конкретном адресе."
      },
      {
        "cmd": "openssl x509 -in cert.pem -noout -dates -ext subjectAltName",
        "desc": "Даты действия и имена локального сертификата."
      },
      {
        "cmd": "curl -vI \"https://$host/\"",
        "desc": "Проверь TLS и HEAD без авторизации. Не публикуй служебные заголовки."
      },
      {
        "cmd": "curl -i -X OPTIONS -H \"Origin: $origin\" -H \"Access-Control-Request-Method: GET\" \"https://$host/api/\"",
        "desc": "Сравни с preflight браузера. Подставь точные заголовки для своего запроса."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны OpenSSL 3, python3, curl, свободный 18086. Учебный сертификат действует сутки и используется только через явный --cacert. DNS заменён локальным --resolve, доверенные корни ОС не меняются.",
      "steps": [
        "Выпусти сертификат на api.test. Проверь имя и заметный заранее порог окончания в двое суток.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\numask 077\ntrap 'unlink key.pem 2>/dev/null || :' EXIT\nopenssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \\\n  -subj /CN=api.test -addext 'subjectAltName=DNS:api.test' \\\n  -days 1 -keyout key.pem -out cert.pem\nopenssl x509 -in cert.pem -noout -dates -ext subjectAltName\nif openssl x509 -in cert.pem -checkend 172800 -noout; then exit 1; fi\nopenssl verify -CAfile cert.pem -verify_hostname api.test cert.pem",
        "Подними HTTPS только на loopback. Ответ пока разрешает старый Origin.\necho https://old.test >origin\ncat >api.py <<'PY'\nimport ssl\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\nfrom pathlib import Path\nclass API(BaseHTTPRequestHandler):\n    def do_GET(self):\n        self.send_response(200)\n        self.send_header(\"Content-Length\", \"5\")\n        self.send_header(\"Access-Control-Allow-Origin\", Path(\"origin\").read_text().strip())\n        self.end_headers()\n        self.wfile.write(b\"ready\")\nserver = HTTPServer((\"127.0.0.1\",18086),API)\nctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)\nctx.load_cert_chain(\"cert.pem\",\"key.pem\")\nserver.socket=ctx.wrap_socket(server.socket,server_side=True)\nserver.serve_forever()\nPY\npython3 api.py >api.log 2>&1 &\npid=$!\ntrap 'kill \"$pid\" 2>/dev/null || :; unlink key.pem 2>/dev/null || :' EXIT\nsleep 1\nkill -0 \"$pid\"",
        "Сравни разрешённый Origin с запрошенным. Исправь только локальную политику.\nprobe() {\n  curl --noproxy '*' --cacert cert.pem --resolve api.test:18086:127.0.0.1 \\\n    -fsS -H 'Origin: https://ui.test' -D headers -o body https://api.test:18086/\n}\nprobe\ngrep -i '^Access-Control-Allow-Origin: https://old.test' headers\necho https://ui.test >origin"
      ],
      "verifyCmd": "probe\ntest \"$(cat body)\" = ready\ntr -d '\\r' <headers | grep -iFx 'Access-Control-Allow-Origin: https://ui.test'\necho \"PASS: TLS + Origin\"\nkill \"$pid\"\nunlink key.pem\ntrap - EXIT",
      "expectedPass": "PASS: TLS + Origin. Сертификат подходит, заголовок совпал. Реальная DNS запись и браузерный preflight в опыте не проверялись."
    },
    "prevent": [
      "Проверяй окончание сертификата на каждом обслуживающем адресе с правильным SNI.",
      "Сверяй разрешённые источники по списку и проверяй preflight при смене домена."
    ],
    "interviewPitch": [
      "Я иду от DNS к TLS, затем к HTTP. Если TLS прервался, до проверки CORS дело не дошло.",
      "Чтобы проверить конкретный адрес, сохраняю исходное имя через --resolve. Затем сравниваю Origin и разрешённые методы с запросом браузера."
    ],
    "notePrompts": [
      "Какие две причины могут дать неверный сертификат?",
      "Почему 200 не доказывает доступность ответа для JS?",
      "Что именно обошёл --resolve?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм DNS TLS сертификаты HTTPS",
        "url": "https://docs.openssl.org/3.5/man1/openssl-s_client/"
      },
      {
        "channel": "Hussein Nasser",
        "query": "Hussein Nasser CORS preflight HTTPS TLS handshake",
        "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS"
      }
    ],
    "flashcards": [
      {
        "q": "Зачем SNI?",
        "a": "Чтобы сервер выбрал сертификат для нужного имени при установлении TLS."
      },
      {
        "q": "Что проверяет -checkend 172800?",
        "a": "Будет ли сертификат действителен ещё более двух суток по сроку окончания."
      },
      {
        "q": "Когда браузер может не показать ответ 200 скрипту?",
        "a": "Когда ответ не удовлетворяет политике CORS запрашивающего источника."
      },
      {
        "q": "Почему при миграции надо проверять AAAA?",
        "a": "Часть клиентов пойдёт по IPv6 и может попасть на прежний сервер."
      }
    ]
  },
  {
    "day": 7,
    "week": 1,
    "code": "INC-07",
    "title": "SSH шумит. Как сохранить доступ к VPS?",
    "severity": "P2",
    "duration": "20-30 мин",
    "alert": "03:10 UTC · В журнале SSH резко выросло число отказов за 15 минут.\nЗафиксирован один успешный вход по ключу. Его ещё не сверили с дежурным.",
    "mentalModel": [
      "Отказы не равны успешному проникновению. Найди успешные входы по тому же временному окну, сверяй аккаунт, источник и отпечаток ключа с согласованным доступом. При неизвестном успехе сохрани события и передай инцидент службе безопасности.",
      "Для администрирования оставь узкую точку входа, именные учётные записи и отдельные ключи Ed25519 с защитой приватной части. Сверяй итог sshd_config через sshd -T, учитывай Include и Match. Проверь парольные и интерактивные способы отдельно. Не ломай согласованный MFA.",
      "До изменений проверь резервную консоль и сохрани текущий сеанс. Сначала разреши одобренный путь, затем протестируй вход во втором окне. UFW регулирует сетевой доступ, fail2ban временно ограничивает повторные отказы. Ни один из них не заменяет отзыв чужого ключа."
    ],
    "diagram": "approved admin -> VPN -> firewall -> sshd -> user\n                              |         |\n                         port policy   auth log\n                                         +-> review",
    "commands": [
      {
        "cmd": "journalctl -u ssh.service --since '15 min ago' --no-pager",
        "desc": "На Ubuntu проверь успехи и отказы. На других системах unit может называться sshd."
      },
      {
        "cmd": "ssh-keygen -lf ~/.ssh/id_ed25519.pub",
        "desc": "Посмотри отпечаток своего открытого ключа. Не отправляй приватный файл."
      },
      {
        "cmd": "sshd -t",
        "desc": "Уполномоченный администратор проверяет конфиг и ключи перед применением."
      },
      {
        "cmd": "sshd -T | grep -E '^(permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication) '",
        "desc": "Итоговые параметры по умолчанию. При Match дополнительно укажи контекст через -C."
      },
      {
        "cmd": "ufw status numbered",
        "desc": "Сверь входящие правила с разрешённым списком и консолью провайдера."
      },
      {
        "cmd": "fail2ban-client status sshd",
        "desc": "Проверь состояние уже настроенного jail для SSH."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны awk, grep и клиент OpenSSH. Разбираем вымышленные строки журнала и локальный клиентский профиль, никаких подключений или изменений sshd и firewall.",
      "steps": [
        "Сгруппируй события. Источники и метки ключей полностью учебные.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ncat >auth.log <<'EOF'\n03:01 denied admin 192.0.2.7 password\n03:02 denied admin 192.0.2.7 password\n03:04 accepted ops 192.0.2.18 demoKey\n03:07 denied root 192.0.2.8 password\nEOF\nawk '{n[$2]++} END{for(i in n) print i,n[i]}' auth.log\nawk '$2==\"accepted\"{print $3,$4,$5}' auth.log >success\ncat success",
        "Сверь все поля успешного входа с учебным реестром. Оцени, что менять, если отпечатки разойдутся.\necho 'ops 192.0.2.18 demoKey' >approved\ndiff -u approved success",
        "Проверь параметры отдельного клиентского профиля. ssh -G только печатает настройки. Серверную политику он не проверяет.\ncat >client.conf <<'EOF'\nHost lab\n    HostName 192.0.2.18\n    User ops\n    IdentitiesOnly yes\n    IdentityFile ~/.ssh/id_ed25519\n    PreferredAuthentications publickey\n    StrictHostKeyChecking yes\nEOF\nssh -G -T -F ./client.conf lab >effective\ngrep -E '^(user |hostname |preferredauthentications |identitiesonly )' effective"
      ],
      "verifyCmd": "cmp approved success\ntest \"$(grep -c ' denied ' auth.log)\" = 3\ngrep -qx 'preferredauthentications publickey' effective\ngrep -qx 'identitiesonly yes' effective\necho 'PASS: 3 denied, 1 matched; no connection'",
      "expectedPass": "Учебный вход совпал с реестром. PASS. Это не заключение о безопасности VPS. Отдельно запиши порядок проверки резервного доступа."
    },
    "prevent": [
      "Ограничь порт администрирования VPN или доверенной сетью через согласованные правила UFW. Учитывай IPv6 и предусмотри откат.",
      "После проверки входа по ключу отключи ненужные методы по регламенту. Проверяй состав разрешённых ключей и права пользователей.",
      "Оповещай о неожиданных успешных входах отдельно от суммарного числа отказов."
    ],
    "interviewPitch": [
      "Разбираю успешные события отдельно от шума отказов. Неизвестный вход означает повод для эскалации и сохранения журнала.",
      "Меняю доступ только с резервной консолью, проверкой синтаксиса и вторым сеансом. Прежнее соединение оставляю до проверки."
    ],
    "notePrompts": [
      "Какие поля сверяются у успешного входа?",
      "Чем отличаются ssh -G и sshd -T?",
      "Как не потерять доступ при смене правил?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Linux безопасность SSH доступ по ключу",
        "url": "https://ubuntu.com/server/docs/how-to/security/openssh-server/"
      },
      {
        "channel": "Learn Linux TV",
        "query": "Learn Linux TV OpenSSH key authentication config",
        "url": "https://man.openbsd.org/sshd_config"
      }
    ],
    "flashcards": [
      {
        "q": "Доказывают ли отказы SSH компрометацию?",
        "a": "Нет. Сопоставь успешные входы с разрешёнными действиями и другими сигналами."
      },
      {
        "q": "Какой файл можно использовать для сверки отпечатка?",
        "a": "Открытый ключ с расширением .pub. Приватный ключ остаётся у владельца."
      },
      {
        "q": "Почему одной проверки sshd -t мало?",
        "a": "Корректный синтаксис не гарантирует, что нужный пользователь сможет подключиться."
      },
      {
        "q": "Почему fail2ban не заменяет политику доступа?",
        "a": "Он реагирует на повторяющиеся события. Права и доверенные ключи определяются отдельно."
      }
    ]
  },
  {
    "day": 8,
    "week": 2,
    "code": "INC-08",
    "title": "Образ на 1,4 ГБ. Сборка занимает семь минут",
    "severity": "P2",
    "duration": "20-30 мин",
    "alert": "12:20 UTC · Время сборки выросло с 80 секунд до 7 минут.\nОбраз витрины: 1,4 ГБ. Даже правка одного заголовка запускает установку зависимостей.",
    "mentalModel": [
      "Отдели передачу контекста от работы сборщика и загрузки слоёв в реестр. Один большой COPY перед установкой зависимостей делает мелкую правку приложения причиной промаха кэша.",
      "Сначала копируй манифесты и lock файл, потом ставь зависимости. Исходники перенеси ниже. Через .dockerignore исключай локальные данные ещё до передачи контекста. Удаление файла в позднем слое не стирает ранний слой.",
      "В многостадийной сборке тяжёлые инструменты остаются в builder. В финальном образе нужны только runtime и результат. Проверь пользователя и читаемость артефакта. Сравнивай одинаковые платформы и отдельно измеряй холодный и тёплый кэш."
    ],
    "diagram": "context -> .dockerignore -> build: python\n                                  |\n                            /out/index.html\n                                  v\n                     runtime: busybox, uid 10001",
    "commands": [
      {
        "cmd": "docker build --progress=plain -t \"$name:demo\" .",
        "desc": "В логе ищи передачу контекста и CACHED. Запускай только свой проверенный Dockerfile."
      },
      {
        "cmd": "docker image inspect \"$name:demo\" --format \"{{.Size}}\"",
        "desc": "Локальный размер в байтах. Сжатая загрузка в реестр может отличаться."
      },
      {
        "cmd": "docker history \"$name:demo\"",
        "desc": "Размер и порядок слоёв. Не публикуй внутренние команды сборки."
      },
      {
        "cmd": "docker image inspect \"$name:demo\" --format \"{{.Config.User}}\"",
        "desc": "Пользователь образа по умолчанию."
      },
      {
        "cmd": "docker run --rm --network none \"$name:demo\" id -u",
        "desc": "Убедись, что итоговый UID не нулевой."
      },
      {
        "cmd": "docker buildx du",
        "desc": "Сколько места занимает кэш выбранного builder."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Нужен BuildKit. Собираем локальную витрину без публикации порта. 1,4 ГБ и 7 минут взяты из учебного алерта, точные размеры зависят от машины.",
      "steps": [
        "Создай маленький контекст. В .env только учебная метка. Правило исключает и вложенные секреты.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ntest -z \"$(printenv DOCKER_HOST || :)\" || { echo \"DOCKER_HOST задан, остановка\"; exit 1; }\ndocker context show\ncase \"$(docker context inspect --format '{{.Endpoints.docker.Host}}')\" in\n  unix://*) : ;;\n  *) echo \"Нужен локальный сокет Docker в WSL\"; exit 1 ;;\nesac\nname=\"dev30d8$(od -An -N6 -tx1 /dev/urandom | tr -d \" \")\"\nprintf 'ready\\n' >title.txt\necho 'LAB=demo' >.env\nprintf '.env\\n**/.env\\n.git\\n*.log\\n' >.dockerignore\ncat >Dockerfile <<'EOF'\nFROM python:3.12-alpine AS build\nWORKDIR /src\nRUN mkdir /out\nCOPY . .\nRUN test ! -f .env && python -c \"from pathlib import Path; Path('/out/index.html').write_text(Path('title.txt').read_text().upper())\"\n\nFROM busybox:1.37\nCOPY --from=build /out/ /www/\nUSER 10001:10001\nCMD [\"httpd\", \"-f\", \"-p\", \"8080\", \"-h\", \"/www\"]\nEOF",
        "Собери образ и посмотри, попал ли Python в историю финальной стадии.\ndocker build --progress=plain -t \"$name:demo\" .\ndocker history \"$name:demo\"\ndocker image inspect \"$name:demo\" --format '{{.Size}} bytes, user={{.Config.User}}'",
        "Поменяй только заголовок. Сравни, какие шаги использовали кэш. Вторая сборка заменит только учебный тег.\necho 'ready v2' >title.txt\ndocker build --progress=plain -t \"$name:demo\" ."
      ],
      "verifyCmd": "docker run --rm --network none \"$name:demo\" sh -ec '\n  test \"$(id -u)\" = 10001\n  test \"$(cat /www/index.html)\" = \"READY V2\"\n  test ! -e /src/title.txt\n  if command -v python; then exit 1; fi\n  httpd -p 8080 -h /www\n  test \"$(wget -qO- http://127.0.0.1:8080/)\" = \"READY V2\"\n  echo \"PASS: uid 10001, READY V2\"\n'\ndocker image rm \"$name:demo\"",
      "expectedPass": "PASS: uid 10001, READY V2. Учебный тег удалён. Базовые образы и кэш остаются. Не делай вывод о задержке продакшена по двум локальным запускам."
    },
    "prevent": [
      "Разнеси установку зависимостей и частые изменения исходников по слоям.",
      "Проверь размер, отсутствие служебных файлов и запуск от отдельного UID в CI. Закрепи проверенные базовые образы по digest."
    ],
    "interviewPitch": [
      "Сначала замерю, где потеряли время. Сравню контекст, промахи кэша и выгрузку слоёв.",
      "Для статики оставлю сборщик вне runtime и проверю файл от фактического пользователя. Сокращение размера само по себе не доказывает исправность."
    ],
    "notePrompts": [
      "Что инвалидировалось при правке title.txt?",
      "Почему удалять .env в конце поздно?",
      "Как проверить runtime без публикации порта?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Docker оптимизация образов сборка кэш",
        "url": "https://docs.docker.com/build/building/multi-stage/"
      },
      {
        "channel": "freeCodeCamp.org",
        "query": "freeCodeCamp.org Learn Docker image layers caching Dockerignore",
        "url": "https://docs.docker.com/build/cache/optimize/"
      }
    ],
    "flashcards": [
      {
        "q": "Когда применяется .dockerignore?",
        "a": "При подготовке контекста, до его использования инструкциями COPY."
      },
      {
        "q": "Что переносит COPY --from?",
        "a": "Выбранные файлы или каталоги из другой стадии либо образа."
      },
      {
        "q": "Почему тёплая сборка не отражает чистый CI?",
        "a": "Удалённый runner может начать без предыдущего кэша и локальных слоёв."
      },
      {
        "q": "Как проверить UID фактически?",
        "a": "Запусти id -u в учебном образе и сравни с политикой запуска."
      }
    ]
  },
  {
    "day": 9,
    "week": 2,
    "code": "INC-09",
    "title": "Контейнер running, отчёты не выдаёт",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "09:14 UTC · Контейнер reports запущен 22 минуты. Health: unhealthy.\nИз десяти проверок /ready ни одной успешной. Перезапусков нет.",
    "mentalModel": [
      "Статус running подтверждает жизнь главного процесса. Проверка готовности отвечает на другой вопрос: можно ли сейчас направлять сюда пользовательскую нагрузку? Не ограничивайся фактом открытия порта.",
      "Проверь историю Health, выходной код, OOMKilled и RestartCount. Повторяющийся выход процесса, ошибка готовности и падение при старте требуют разных действий. При CrashLoop в Kubernetes нужны события и логи предыдущего запуска.",
      "Обычный Docker не перезапускает контейнер лишь по признаку unhealthy. Для живого процесса с недостающим файлом важно исправить сборку или конфигурацию. Ручная запись в стенде нужна, чтобы доказать гипотезу, а не для постоянного ремонта."
    ],
    "diagram": "PID 1: running -> HTTP :8080\n                   +-> /ready 404 -> unhealthy\n                   +-> /ready 200 -> healthy",
    "commands": [
      {
        "cmd": "docker ps -a --filter \"name=$name\"",
        "desc": "Сравни рабочий статус и состояние healthcheck."
      },
      {
        "cmd": "docker inspect -f \"{{.State.Status}} {{.State.Health.Status}}\" \"$name\"",
        "desc": "Вторая часть существует только при заданной проверке."
      },
      {
        "cmd": "docker inspect -f \"{{json .State.Health.Log}}\" \"$name\"",
        "desc": "Последние коды и диагностический вывод."
      },
      {
        "cmd": "docker logs --tail 30 \"$name\"",
        "desc": "Поищи запросы readiness и ошибки старта."
      },
      {
        "cmd": "docker inspect -f \"{{.RestartCount}} {{.State.ExitCode}} {{.State.OOMKilled}}\" \"$name\"",
        "desc": "Сравни рестарты, код и сигнал нехватки памяти."
      },
      {
        "cmd": "docker exec \"$name\" wget -qO- http://127.0.0.1:8080/ready",
        "desc": "Проверь ответ в том же сетевом пространстве, если wget доступен."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. BusyBox внутри контейнера слушает 8080, наружу порт не опубликован. Встроенный HEALTHCHECK задан параметрами запуска.",
      "steps": [
        "Запусти сервер с пустым каталогом. Проверка требует точное тело ready.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ntest -z \"$(printenv DOCKER_HOST || :)\" || { echo \"DOCKER_HOST задан, остановка\"; exit 1; }\ndocker context show\ncase \"$(docker context inspect --format '{{.Endpoints.docker.Host}}')\" in\n  unix://*) : ;;\n  *) echo \"Нужен локальный сокет Docker в WSL\"; exit 1 ;;\nesac\nname=\"dev30d9$(od -An -N6 -tx1 /dev/urandom | tr -d \" \")\"\ncid=$(docker run -d --rm --network none --name \"$name\" \\\n  --health-cmd='test \"$(wget -qO- http://127.0.0.1:8080/ready)\" = ready' \\\n  --health-interval=2s --health-timeout=1s --health-retries=2 \\\n  busybox:1.37 sh -ec 'mkdir /www; exec httpd -f -p 8080 -h /www')\ntrap 'docker stop -t 2 \"$cid\" >/dev/null 2>&1 || :' EXIT\nwait_health() {\n  for i in {1..30}; do\n    if [ \"$(docker inspect -f '{{.State.Health.Status}}' \"$cid\")\" = \"$1\" ]; then return 0; fi\n    sleep 1\n  done\n  return 1\n}\nwait_health unhealthy",
        "Сопоставь статус и лог. Зафиксируй исходный ID и время запуска.\ndocker inspect -f '{{.State.Status}} {{.State.Health.Status}} {{.State.OOMKilled}}' \"$cid\"\ndocker inspect -f '{{json .State.Health.Log}}' \"$cid\"\ndocker logs --tail 10 \"$cid\"\nstarted=$(docker inspect -f '{{.State.StartedAt}}' \"$cid\")",
        "Добавь только маркер в одноразовом контейнере. Дождись следующей успешной проверки.\ndocker exec \"$cid\" sh -ec 'echo ready >/www/ready'\nwait_health healthy"
      ],
      "verifyCmd": "test \"$(docker inspect -f '{{.Id}}' \"$name\")\" = \"$cid\"\ntest \"$(docker inspect -f '{{.State.StartedAt}}' \"$cid\")\" = \"$started\"\ntest \"$(docker exec \"$cid\" wget -qO- http://127.0.0.1:8080/ready)\" = ready\necho 'PASS: healthy, same ID and start time'\ndocker stop -t 2 \"$cid\"\ntrap - EXIT",
      "expectedPass": "PASS: healthy, same ID and start time. Восстановление без рестарта. Контейнер удаляется автоматически."
    },
    "prevent": [
      "Тестируй отдельно жизнеспособность процесса и готовность принимать нагрузку.",
      "Собирай историю проверок и число рестартов. Встраивай нужные артефакты в релиз."
    ],
    "interviewPitch": [
      "При running проверяю ещё готовность и пользовательский путь. Для unhealthy начну с вывода самой проверки.",
      "Сравню состояние, время запуска и число рестартов. При OOMKilled проверю потребление и лимит, а если отсутствует файл, проверю образ."
    ],
    "notePrompts": [
      "Что измеряет тест в контейнере и чего не видит?",
      "Почему один ID ещё не доказывает отсутствие перезапуска?",
      "Как перенести ремонт в следующую сборку?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Docker run healthcheck диагностика контейнера",
        "url": "https://docs.docker.com/reference/dockerfile/#healthcheck"
      },
      {
        "channel": "TechWorld with Nana",
        "query": "TechWorld with Nana Docker tutorial troubleshooting logs exec",
        "url": "https://docs.docker.com/reference/cli/docker/inspect/"
      }
    ],
    "flashcards": [
      {
        "q": "Что означает running?",
        "a": "Главный процесс работает. Пользовательский маршрут может быть сломан."
      },
      {
        "q": "Что даст отсутствие HEALTHCHECK?",
        "a": "Поля Health может не быть. Это не означает успешную проверку."
      },
      {
        "q": "Перезапустит ли обычный Docker процесс только за unhealthy?",
        "a": "Нет. Сам по себе статус проверки не равен завершению процесса."
      },
      {
        "q": "Как подтвердить отсутствие рестарта?",
        "a": "Сверь ID контейнера и StartedAt до и после. Один контейнер может перезапуститься с тем же ID."
      }
    ]
  },
  {
    "day": 10,
    "week": 2,
    "code": "INC-10",
    "title": "После пересоздания сервиса пропали данные",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "11:03 UTC · После docker compose down -v база стартовала пустой.\nПриложение обращается к localhost:8080 внутри своего контейнера. Вчера сервис был доступен как store.",
    "mentalModel": [
      "Сначала останови риск новых записей в пустую базу. Уточни имя проекта Compose, список томов и точки монтирования. Новый проект может создать пустой том рядом со старым. Это другой случай, чем удаление исходного тома.",
      "Именованный том живёт отдельно от контейнера. Обычный down оставляет его, а флаг -v может удалить тома проекта. У bind mount путь контролирует хост. Ни один тип монтирования не заменяет проверенную резервную копию.",
      "На общей bridge сети клиенты находят сервис по его имени, а localhost указывает на сам клиентский контейнер. Используй внутренний порт. Файл .env отвечает за подстановку значений и не становится от этого хранилищем секретов."
    ],
    "diagram": "client -> DNS: store -> store:8080\n                           |\n                         /www\n                           |\n                 named volume reports",
    "commands": [
      {
        "cmd": "docker compose ls",
        "desc": "Проверь, с каким проектом и конфигурацией работаешь."
      },
      {
        "cmd": "docker compose -p \"$name\" config --services",
        "desc": "Проверь имена сервисов без вывода секретных переменных."
      },
      {
        "cmd": "docker compose -p \"$name\" ps -a",
        "desc": "Что поднялось в этом проекте?"
      },
      {
        "cmd": "docker volume ls --filter \"label=com.docker.compose.project=$name\"",
        "desc": "Отфильтруй тома только этого проекта."
      },
      {
        "cmd": "docker inspect -f \"{{json .Mounts}}\" \"$sid\"",
        "desc": "Сопоставь тип, источник и каталог назначения. Пути не выкладывай публично."
      },
      {
        "cmd": "docker compose -p \"$name\" exec -T client wget -qO- http://store:8080/report.txt",
        "desc": "Проверь DNS и HTTP из соседнего контейнера."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Нужен Docker Compose v2. Два BusyBox в отдельной сети. Создаём и удаляем только свой временный проект со случайным именем. Удаление чужих томов не воспроизводим.",
      "steps": [
        "Определи хранилище и клиента без опубликованных портов. Изолируй сеть от внешнего трафика.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ntest -z \"$(printenv DOCKER_HOST || :)\" || { echo \"DOCKER_HOST задан, остановка\"; exit 1; }\ndocker context show\ncase \"$(docker context inspect --format '{{.Endpoints.docker.Host}}')\" in\n  unix://*) : ;;\n  *) echo \"Нужен локальный сокет Docker в WSL\"; exit 1 ;;\nesac\nname=\"dev30d10$(od -An -N6 -tx1 /dev/urandom | tr -d \" \")\"\ncat >compose.yaml <<'EOF'\nservices:\n  store:\n    image: busybox:1.37\n    command: [\"httpd\", \"-f\", \"-p\", \"8080\", \"-h\", \"/www\"]\n    volumes: [reports:/www]\n  client:\n    image: busybox:1.37\n    command: [\"sleep\", \"1800\"]\nvolumes:\n  reports: {}\nnetworks:\n  default:\n    internal: true\nEOF\ndc() { docker compose -p \"$name\" -f compose.yaml \"$@\"; }\ndc config --quiet\ndc up -d\ntrap 'dc down >/dev/null 2>&1 || :' EXIT\nsid=$(dc ps -q store)\ndocker inspect -f '{{json .Mounts}}' \"$sid\"",
        "Запиши маркер в том. Прочитай из другого сервиса по DNS имени store.\ndc exec -T store sh -ec 'echo ready >/www/report.txt'\nread_back() { dc exec -T client wget -qO- http://store:8080/report.txt; }\nread_back",
        "Пересоздай контейнеры, не удаляя том. Какие идентификаторы сменились?\ndc down\ndocker volume ls --filter \"label=com.docker.compose.project=$name\"\ndc up -d\ntest \"$(dc ps -q store)\" != \"$sid\"\nsleep 2"
      ],
      "verifyCmd": "test \"$(read_back)\" = ready\necho 'PASS: new container, same report'\ndc down\ntrap - EXIT\ndocker volume rm \"$name\"_reports",
      "expectedPass": "Старый файл прочитан через store из нового контейнера. После PASS удалён только созданный учебный том reports. Восстановление удалённой базы здесь не имитируется."
    },
    "prevent": [
      "Разделяй доступ к данным и обычные выкладки. Запрещай удаление томов в штатной процедуре релиза.",
      "Проверь восстановление в изолированной базе. Храни только несекретные образцы окружения в репозитории."
    ],
    "interviewPitch": [
      "Сначала исключаю смену имени проекта или ошибку монтирования. Пока причина не ясна, защищаю пустую базу от новых записей.",
      "Если исходного тома нет, ищу снапшот и проверенную копию. Сетевой доступ проверяю из контейнера клиента по имени сервиса."
    ],
    "notePrompts": [
      "Чем отличается пустой новый том от утраченного?",
      "Какой адрес нужен клиенту для store?",
      "Почему успешное пересоздание не проверяет резервную копию?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Docker Compose тома сети сервисы",
        "url": "https://docs.docker.com/compose/how-tos/networking/"
      },
      {
        "channel": "freeCodeCamp.org",
        "query": "freeCodeCamp.org Learn Docker Compose communicating between containers",
        "url": "https://docs.docker.com/engine/storage/volumes/"
      }
    ],
    "flashcards": [
      {
        "q": "Куда ведёт localhost внутри обычного контейнера?",
        "a": "В сетевое пространство этого контейнера, а не соседнего сервиса."
      },
      {
        "q": "Чем опасен флаг -v у compose down?",
        "a": "Он удаляет в том числе именованные тома, объявленные в проекте, если они не внешние."
      },
      {
        "q": "Что означает bind mount?",
        "a": "Сопоставление пути хоста с путём в контейнере."
      },
      {
        "q": "Что проверить перед восстановлением из копии?",
        "a": "Имя проекта, реальный том, путь монтирования и наличие новых данных, которые нельзя затереть."
      }
    ]
  },
  {
    "day": 11,
    "week": 2,
    "code": "INC-11",
    "title": "Журнал одного контейнера занял весь раздел",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "02:08 UTC · Свободно 600 МБ. За час потеряно 9 ГБ.\ndocker system df показывает мало временных данных. Сервис пишет одну ошибку по 140 раз в секунду.",
    "mentalModel": [
      "Драйвер json-file сохраняет stdout и stderr как записи с метаданными. docker system df полезен для образов и томов, но не закрывает вопрос размера журналов. Сначала определи раздел и активный драйвер конкретного контейнера.",
      "Сохрани короткий обезличенный пример, найди источник потока и снизь его на уровне приложения. Ручная правка файлов, которыми владеет Docker, может испортить журнал. Общая очистка образов не исправляет генератор ошибок.",
      "Для json-file лимит max-size запускает ротацию, max-file ограничивает число файлов. Настройки демона по умолчанию не обновляют старые контейнеры автоматически. Спланируй пересоздание и проверь параметры у новой копии."
    ],
    "diagram": "app stdout -> json-file -> current\n                              | 10m\n                              v\n                          older files\n                         3 total per app",
    "commands": [
      {
        "cmd": "df -h .",
        "desc": "Проверь сегмент файловой системы по реальному пути хранения."
      },
      {
        "cmd": "docker system df",
        "desc": "Разбивка по образам, слоям и томам. Не считай это полным учётом логов."
      },
      {
        "cmd": "docker info --format \"{{.LoggingDriver}}\"",
        "desc": "Драйвер по умолчанию для новых контейнеров."
      },
      {
        "cmd": "docker inspect -f \"{{json .HostConfig.LogConfig}}\" \"$name\"",
        "desc": "Проверь фактический драйвер и лимиты."
      },
      {
        "cmd": "docker logs --since 5m --tail 50 \"$name\"",
        "desc": "Ограничь вывод временем и числом строк."
      },
      {
        "cmd": "docker inspect -f \"{{.LogPath}}\" \"$name\"",
        "desc": "Путь на хосте демона, он может находиться внутри VM. Не редактируй его."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Один изолированный BusyBox создаст пять строк, раздел заполнять не нужно. Тест проверит настройки ротации, не объём реального диска.",
      "steps": [
        "Запусти контейнер с отдельной политикой. Значения действуют только для этого экземпляра.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ntest -z \"$(printenv DOCKER_HOST || :)\" || { echo \"DOCKER_HOST задан, остановка\"; exit 1; }\ndocker context show\ncase \"$(docker context inspect --format '{{.Endpoints.docker.Host}}')\" in\n  unix://*) : ;;\n  *) echo \"Нужен локальный сокет Docker в WSL\"; exit 1 ;;\nesac\nname=\"dev30d11$(od -An -N6 -tx1 /dev/urandom | tr -d \" \")\"\ncid=$(docker run -d --rm --name \"$name\" --network none \\\n  --log-driver json-file --log-opt max-size=10m --log-opt max-file=3 \\\n  busybox:1.37 sh -ec 'for n in 1 2 3 4 5; do echo \"retry $n\"; done; exec sleep 1200')\ntrap 'docker stop -t 2 \"$cid\" >/dev/null 2>&1 || :' EXIT\nsleep 1\ndocker logs --tail 3 \"$cid\"",
        "Сравни конфигурацию демона и конкретного экземпляра. Проверь типы значений.\ndocker info --format '{{.LoggingDriver}}'\ndocker inspect -f '{{json .HostConfig.LogConfig}}' \"$cid\"",
        "Посчитай ориентир на 12 реплик и предусмотренный запас на диске. Оцени, сколько минут логов останется при 9 ГБ в час.\necho \"$((10*3*12)) MiB nominal for 12 containers\""
      ],
      "verifyCmd": "policy=$(docker inspect -f '{{.HostConfig.LogConfig.Type}} {{index .HostConfig.LogConfig.Config \"max-size\"}} {{index .HostConfig.LogConfig.Config \"max-file\"}}' \"$cid\")\ntest \"$policy\" = 'json-file 10m 3'\ntest \"$(docker logs --tail 1 \"$cid\")\" = 'retry 5'\necho \"PASS: $policy\"\ndocker stop -t 2 \"$cid\"\ntrap - EXIT",
      "expectedPass": "PASS: json-file 10m 3. Последняя запись retry 5. При таком потоке локальная история очень короткая. Нужен отдельный канал хранения для расследований."
    },
    "prevent": [
      "Задай политику ротации при создании каждого контейнера. Проверь лимиты после выкладки.",
      "Убери лишние повторы ошибок, сохраняй счётчик повторов. Выведи полезные события во внешнее хранилище."
    ],
    "interviewPitch": [
      "Сверю реальную точку заполнения с настройкой драйвера. docker system df не использую как единственный источник.",
      "Сначала остановлю поток повторов по регламенту и сохраню материал для разбора. Затем ограничу ротацию и проверю новый контейнер."
    ],
    "notePrompts": [
      "Почему трактовка docker system df подвела?",
      "Что произойдёт со старым контейнером после правки defaults?",
      "Как оценить объём для двенадцати реплик?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Docker контейнеры логи ротация",
        "url": "https://docs.docker.com/engine/logging/drivers/json-file/"
      },
      {
        "channel": "TechWorld with Nana",
        "query": "TechWorld with Nana Docker logs troubleshooting containers",
        "url": "https://docs.docker.com/engine/logging/configure/"
      }
    ],
    "flashcards": [
      {
        "q": "Что учитывает max-file=3?",
        "a": "Общее число хранимых файлов при включённой ротации, включая текущий."
      },
      {
        "q": "Как узнать реальную политику контейнера?",
        "a": "Проверь HostConfig.LogConfig через docker inspect."
      },
      {
        "q": "Почему нельзя просто править журнал драйвера?",
        "a": "Docker управляет его содержимым и ротацией. Внешняя запись может нарушить чтение."
      },
      {
        "q": "Что важнее лимита при повторе сотен ошибок в секунду?",
        "a": "Устранить источник, сохранить образец и метрику. Иначе остаются затраты CPU и теряется история."
      }
    ]
  },
  {
    "day": 12,
    "week": 2,
    "code": "INC-12",
    "title": "PostgreSQL: копия есть. Можно ли вернуть заказы?",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "14:28 UTC · Пул ждёт свободное подключение. В базе 96 из 100 слотов заняты.\nНочью pg_dump завершился успешно. Дата последнего восстановления неизвестна.",
    "mentalModel": [
      "Сначала раздели занятые запросами, свободные и зависшие в транзакции сессии. Посмотри возраст транзакций, ожидания и блокирующие PID. Умножь лимит пула на число реплик и оставь резерв для администрирования. Не завершай сессии без согласования.",
      "Логический pg_dump снимает согласованный срез одной базы. Архив custom удобно проверять и выборочно восстанавливать через pg_restore. Он не включает роли всего кластера и не заменяет восстановление по журналу WAL на момент времени.",
      "В отдельной пустой базе проверь таблицы, ключи, число строк, контрольную сумму и чтение от нужной роли. Сравнивай с тем же срезом данных. Замерь время восстановления и возраст копии относительно целей RTO и RPO."
    ],
    "diagram": "app replicas -> pools -> sessions -> PostgreSQL\n                                       |\n                        pg_dump -Fc -> archive\n                                       |\n                        pg_restore -> restore_test",
    "commands": [
      {
        "cmd": "psql -X -d reports -c 'SELECT state,count(*) FROM pg_stat_activity GROUP BY state;'",
        "desc": "Раздели соединения по состояниям. Используй только разрешённую роль."
      },
      {
        "cmd": "psql -X -d reports -c 'SELECT pid,now()-xact_start AS age,wait_event_type,pg_blocking_pids(pid) FROM pg_stat_activity WHERE xact_start IS NOT NULL ORDER BY age DESC;'",
        "desc": "Найди длительные транзакции и зависимости без вывода текста запросов."
      },
      {
        "cmd": "psql -X -d reports -c 'SHOW max_connections;'",
        "desc": "Сравни верхний предел с суммарным размером пулов."
      },
      {
        "cmd": "pg_dump -Fc -d reports -f reports.dump",
        "desc": "Снимок одной базы в защищённый каталог. Учитывай нагрузку и размер."
      },
      {
        "cmd": "pg_restore -l reports.dump",
        "desc": "Проверь оглавление. Успешный список не равен восстановлению."
      },
      {
        "cmd": "pg_restore --exit-on-error --no-owner -d restore_test reports.dump",
        "desc": "Только для своей проверенной копии в отдельную пустую базу. Владельцы проверяются отдельно."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Только тестовый postgres:17-alpine без внешней сети. Случайный пароль создаётся внутри и не печатается. Данные и архив удаляются с контейнером. Не подставляй рабочие подключения.",
      "steps": [
        "Подними пустой сервер и дождись готовности основного процесса после завершения инициализации.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ntest -z \"$(printenv DOCKER_HOST || :)\" || { echo \"DOCKER_HOST задан, остановка\"; exit 1; }\ndocker context show\ncase \"$(docker context inspect --format '{{.Endpoints.docker.Host}}')\" in\n  unix://*) : ;;\n  *) echo \"Нужен локальный сокет Docker в WSL\"; exit 1 ;;\nesac\nname=\"dev30d12$(od -An -N6 -tx1 /dev/urandom | tr -d \" \")\"\ncid=$(docker run --name \"$name\" --rm -d --network none postgres:17-alpine \\\n  sh -ec 'export POSTGRES_PASSWORD=\"$(head -c 24 /dev/urandom | base64)\"; exec docker-entrypoint.sh postgres')\ntrap 'docker stop -t 5 \"$cid\" >/dev/null 2>&1 || :' EXIT\npg() { docker exec -u postgres \"$cid\" \"$@\"; }\nfor i in {1..60}; do\n  if pg pg_isready -h 127.0.0.1 -q -U postgres; then break; fi\n  sleep 1\ndone\npg pg_isready -h 127.0.0.1 -U postgres",
        "Заведи три заказа. Посмотри реальные состояния сессий без данных пользователей.\npg createdb reports\nsql() { pg psql -X -v ON_ERROR_STOP=1 -At -d \"$1\" -c \"$2\"; }\nsql reports 'CREATE TABLE orders(id int PRIMARY KEY, amount int NOT NULL); INSERT INTO orders VALUES (1,120),(2,240),(3,90);'\nsql reports 'SELECT state,count(*) FROM pg_stat_activity GROUP BY state;'\ncheck='SELECT count(*),sum(amount) FROM orders;'\nsql reports \"$check\"",
        "Сними архив, проверь оглавление и восстанови в другую пустую базу.\npg pg_dump -Fc -d reports -f /tmp/reports.dump\npg pg_restore -l /tmp/reports.dump | grep 'TABLE DATA'\npg createdb restore_test\ntime pg pg_restore --exit-on-error --no-owner -d restore_test /tmp/reports.dump"
      ],
      "verifyCmd": "test \"$(sql reports \"$check\")\" = '3|450'\ntest \"$(sql restore_test \"$check\")\" = '3|450'\ntest \"$(sql restore_test 'SELECT amount FROM orders WHERE id=2;')\" = 240\necho 'PASS: 3 orders, sum 450, id 2 = 240'\ndocker stop -t 5 \"$cid\"\ntrap - EXIT",
      "expectedPass": "Обе базы вернули 3|450. В восстановленной заказ 2 имеет сумму 240. Этот тест не моделирует перегрузку пула, права приложения и хранение внешних копий."
    },
    "prevent": [
      "Регулярно восстанавливай копию в отдельный контур, проверяй доступ роли и измеряй RTO.",
      "Ограничь сумму пулов, наблюдай за временем ожидания и длительными открытыми транзакциями."
    ],
    "interviewPitch": [
      "При исчерпании пула сверяю активность, ожидания и возраст транзакций. Простое увеличение max_connections может усугубить нехватку ресурсов.",
      "Успешный dump не доказывает восстановимость. Нужен изолированный restore с контрольным чтением и замером времени."
    ],
    "notePrompts": [
      "Чем idle отличается от idle in transaction?",
      "Какие данные кроме строк нужны после восстановления?",
      "Какие проверки добавишь к сумме и числу заказов?"
    ],
    "videoPointers": [
      {
        "channel": "Postgres Professional",
        "query": "Postgres Professional Резервное копирование и восстановление PostgreSQL",
        "url": "https://www.postgresql.org/docs/current/app-pgdump.html"
      },
      {
        "channel": "freeCodeCamp.org",
        "query": "freeCodeCamp.org PostgreSQL database full course psql",
        "url": "https://www.postgresql.org/docs/current/app-pgrestore.html"
      }
    ],
    "flashcards": [
      {
        "q": "Чем опасно idle in transaction?",
        "a": "Клиент ждёт, но транзакция остаётся открытой. Она может удерживать блокировки и мешать очистке старых версий строк."
      },
      {
        "q": "Что даёт формат -Fc?",
        "a": "Архив с оглавлением и управляемым восстановлением через pg_restore."
      },
      {
        "q": "Почему недостаточно проверить количество строк?",
        "a": "Количество может совпасть при неправильных значениях. Добавь проверку ожидаемой суммы и выборочное чтение."
      },
      {
        "q": "Чем отличаются RPO и RTO?",
        "a": "RPO задаёт допустимую потерю данных во времени, RTO задаёт срок восстановления сервиса."
      }
    ]
  },
  {
    "day": 13,
    "week": 2,
    "code": "INC-13",
    "title": "Redis исчерпал память, нагрузка ушла в базу",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "12:00 UTC · Redis: OOM command not allowed. Промахи кэша выросли в 4 раза.\nВ полдень у всей подборки закончился TTL. PostgreSQL теперь отвечает за 1,8 секунды вместо 60 мс.",
    "mentalModel": [
      "При достижении maxmemory политика noeviction отклоняет операции, требующие дополнительной памяти. Сам процесс ещё может отвечать. Сравни used_memory, RSS, значение лимита и ошибки. Оставляй запас для фрагментации, буферов и операций сохранения.",
      "Eviction вытесняет записи при нехватке памяти. Expiration удаляет записи по времени жизни. Политика allkeys-lru подходит для восстанавливаемого кэша, но может уничтожить важную сессию, если смешать разные назначения.",
      "Разброс TTL смягчает синхронное истечение многих ключей. Для одного горячего ключа дополнительно объединяй параллельные обновления в один запрос и ограничивай конкуренцию при обращении в базу."
    ],
    "diagram": "clients -> cache hit -> response\n              |\n             miss -> one refresh -> database\n              |\n          TTL + jitter",
    "commands": [
      {
        "cmd": "redis-cli INFO memory",
        "desc": "Сравни used_memory, used_memory_rss и maxmemory."
      },
      {
        "cmd": "redis-cli INFO stats",
        "desc": "Смотри приращения keyspace_hits, keyspace_misses, evicted_keys и expired_keys."
      },
      {
        "cmd": "redis-cli INFO errorstats",
        "desc": "Проверь число ошибок OOM за интересующий интервал."
      },
      {
        "cmd": "redis-cli CONFIG GET maxmemory-policy",
        "desc": "Текущая политика, если разрешено администратором."
      },
      {
        "cmd": "redis-cli TTL card:1",
        "desc": "Оставшееся время жизни в секундах."
      },
      {
        "cmd": "redis-cli MEMORY USAGE card:1",
        "desc": "Оценка памяти для конкретного известного ключа."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен личный локальный Docker с Linux контейнерами и доступ к образам. Заранее проверь docker context show. Не запускай в общем или удалённом контексте. Один временный redis:7-alpine без внешней сети. Не нагружаем память до отказа. Моделируем разнос срока жизни шести учебных карточек.",
      "steps": [
        "Запусти отдельный кэш с лимитом 32 МиБ. Посмотри параметры до записи.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ntest -z \"$(printenv DOCKER_HOST || :)\" || { echo \"DOCKER_HOST задан, остановка\"; exit 1; }\ndocker context show\ncase \"$(docker context inspect --format '{{.Endpoints.docker.Host}}')\" in\n  unix://*) : ;;\n  *) echo \"Нужен локальный сокет Docker в WSL\"; exit 1 ;;\nesac\nname=\"dev30d13$(od -An -N6 -tx1 /dev/urandom | tr -d \" \")\"\ncid=$(docker run --name \"$name\" --rm -d --network none redis:7-alpine \\\n  redis-server --maxmemory 32mb --maxmemory-policy allkeys-lru --save \"\" --appendonly no)\ntrap 'docker stop -t 3 \"$cid\" >/dev/null 2>&1 || :' EXIT\ncache() { docker exec \"$cid\" redis-cli --raw \"$@\"; }\nfor i in {1..20}; do\n  if [ \"$(cache PING)\" = PONG ]; then break; fi\n  sleep 1\ndone\ncache INFO memory | grep -E '^used_memory:|^maxmemory'\ncache CONFIG GET maxmemory-policy",
        "Задай всем карточкам одинаковый срок и сравни TTL. Что произойдёт при одновременном всплеске чтений?\nfor i in {1..6}; do cache SET \"card:$i\" demo EX 600; done\nfor i in {1..6}; do cache TTL \"card:$i\"; done",
        "Разнеси сроки детерминированно для повторяемости опыта. В сервисе выбирай случайный разброс с учётом допустимой свежести.\nfor i in {1..6}; do cache EXPIRE \"card:$i\" \"$((480+i*20))\"; done\nfor i in {1..6}; do cache TTL \"card:$i\"; done >ttls\ncat ttls\ncache INFO stats | grep -E '^(evicted_keys|expired_keys):'"
      ],
      "verifyCmd": "test \"$(cache DBSIZE)\" = 6\ntest \"$(cache CONFIG GET maxmemory-policy | tail -n 1)\" = allkeys-lru\nawk 'NR>1 && $1<=prev {bad=1} {prev=$1} END{exit (bad || NR!=6 || prev<=0)}' ttls\necho 'PASS: 6 keys, 6 TTLs'\ndocker stop -t 3 \"$cid\"\ntrap - EXIT",
      "expectedPass": "Шесть ключей, оставшиеся TTL возрастают примерно от 500 до 600 секунд. Вытеснение не провоцировали. Это проверка разнесения времени, не доказательство снижения нагрузки в проде."
    },
    "prevent": [
      "Раздели кэш и критичное состояние. Задай лимиты с запасом и подходящую политику для каждого назначения.",
      "Распредели TTL, объединяй одновременные промахи по ключу и следи за нагрузкой на базу."
    ],
    "interviewPitch": [
      "Сначала отличаю отказ записи от падения процесса. Смотрю лимит, политику, промахи и прирост вытеснений.",
      "Для массового истечения ключей распределю TTL. Для горячего ключа нужен один запрос на обновление вместо сотни одинаковых."
    ],
    "notePrompts": [
      "Почему PING может работать при отказе SET?",
      "Какие записи нельзя вытеснять как кэш?",
      "Как проверить эффект разнесения TTL на базе?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм Redis кэш память TTL",
        "url": "https://redis.io/docs/latest/develop/reference/eviction/"
      },
      {
        "channel": "DragonflyDB",
        "query": "DragonflyDB Redis Eviction Policies in 80 Seconds",
        "url": "https://redis.io/docs/latest/commands/info/"
      }
    ],
    "flashcards": [
      {
        "q": "Что означает TTL со значением минус один?",
        "a": "Ключ существует, но срока истечения нет. Минус два означает отсутствие ключа."
      },
      {
        "q": "Чем отличаются expired_keys и evicted_keys?",
        "a": "Первая метрика считает истечение срока, вторая считает вытеснение при нехватке памяти."
      },
      {
        "q": "Почему maxmemory ниже лимита контейнера?",
        "a": "RSS включает дополнительные расходы. Нужен резерв на служебные операции и фрагментацию."
      },
      {
        "q": "Решит ли разброс TTL проблему одного горячего ключа?",
        "a": "Не полностью. Для него ограничь одновременные обновления и используй общий результат."
      }
    ]
  },
  {
    "day": 14,
    "week": 2,
    "code": "INC-14",
    "title": "Пятница. Битый релиз и минута на откат",
    "severity": "P1",
    "duration": "20-30 мин",
    "alert": "18:40 UTC · После версии B проверка отчёта вернула busy вместо ready.\nПоследняя проверенная сборка A сохранена. Цель смены: вернуть чтение за 60 секунд.",
    "mentalModel": [
      "Сначала останови продвижение версии B. Сверь время выкладки, затронутый маршрут и состояние данных. Откат приложения может быть небезопасен после несовместимой миграции: проверь старый код на новой схеме до переключения.",
      "В CI три отдельных действия: проверить контракт, собрать артефакт и сохранить его вместе с версией. Для CD нужен защищённый этап выдачи прав и повторная проверка пользовательской операции. Не выдавай секреты выкладки обычному тесту PR.",
      "Redeploy переключает трафик на известный рабочий артефакт. git revert добавляет в историю обратное изменение исходников. Команда Git сама по себе не меняет прод. Минуту на возврат измеряй от решения до подтверждённого ответа, отдельно от правки ветки."
    ],
    "diagram": "PR -> test -> artifact A -> release -> smoke\n                |                        |\n                +---- rollback <------ B fails\n                         |\n                   smoke + revert B",
    "commands": [
      {
        "cmd": "git log --oneline -3",
        "desc": "Сопоставь версии и изменения."
      },
      {
        "cmd": "git diff HEAD~1 HEAD -- status.txt",
        "desc": "Изолируй правку целевого файла."
      },
      {
        "cmd": "git status --short",
        "desc": "Проверь отсутствие чужих изменений перед обратным коммитом."
      },
      {
        "cmd": "bash check.sh status.txt",
        "desc": "Локальный тест того же контракта, что в CI."
      },
      {
        "cmd": "sha256sum A.txt",
        "desc": "Сверь отпечаток с ранее сохранённой контрольной суммой."
      },
      {
        "cmd": "git revert --no-edit \"$bad\"",
        "desc": "Обратный коммит только для проверенного обычного коммита в учебной ветке. Не переключает работающий сервис."
      }
    ],
    "lab": {
      "setup": "Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужны Git, Bash и coreutils. Локальный репозиторий без remote. Файл live.txt изображает опубликованную версию. GitHub Actions здесь не запускается. Не переноси этот пример в прод без проверки политик и версий actions.",
      "steps": [
        "Создай контракт и workflow для PR. Сборка упаковывает один проверенный файл. Секреты и право записи не нужны.\nset -eu -o pipefail\ncd \"$(mktemp -d)\"\npwd\ngit init -q -b main\ngit config user.name Lab\ngit config user.email lab@example.invalid\ngit config commit.gpgsign false\nmkdir -p .github/workflows\ncat >check.sh <<'EOF'\nset -eu\nprintf 'ready\\n' | cmp - \"$1\"\nEOF\ncat >.github/workflows/check.yml <<'EOF'\nname: report\non: [pull_request, workflow_dispatch]\npermissions:\n  contents: read\njobs:\n  verify:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683\n        with:\n          persist-credentials: false\n      - run: bash check.sh status.txt\n      - run: tar -czf release.tgz status.txt\n      - uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02\n        with:\n          name: report\n          path: release.tgz\n          if-no-files-found: error\nEOF\nprintf 'ready\\n' >status.txt\ngit add .github check.sh status.txt\ngit commit -qm 'Release A'\nbash check.sh status.txt\ngit show HEAD:status.txt >A.txt\nsha256sum A.txt >A.sha256\ncp A.txt live.txt",
        "Для тренировки обойди проверку только на этом учебном файле. Сохрани SHA плохой версии. Убедись, что тест красный.\nprintf 'busy\\n' >status.txt\ngit commit -qam 'Broken B'\nbad=$(git rev-parse HEAD)\ncp status.txt live.txt\ngit diff HEAD~1 HEAD -- status.txt\nif bash check.sh live.txt; then exit 1; else echo 'FAIL expected: B'; fi",
        "Переключись на проверенный файл. Замерь время до успешного ответа. Затем исправь историю ветки отдельным коммитом.\nstart=$SECONDS\nsha256sum -c A.sha256\ncp A.txt next.txt\nmv next.txt live.txt\nbash check.sh live.txt\necho \"local rollback: $((SECONDS-start)) seconds\"\ngit revert --no-edit \"$bad\"\ngit log --oneline -3"
      ],
      "verifyCmd": "bash check.sh live.txt\nbash check.sh status.txt\ntest \"$(git rev-list --count HEAD)\" = 3\ngit diff --exit-code HEAD~2 HEAD -- status.txt\necho 'PASS: live + source ready, 3 commits'",
      "expectedPass": "Сбой B виден в тесте. Затем PASS для live и исходника. Три коммита сохранили историю. Время локальной замены не доказывает минуту на реальной инфраструктуре."
    },
    "prevent": [
      "Требуй успешную проверку до слияния. Публикуй неизменяемые артефакты и сохраняй идентификатор последней рабочей версии.",
      "Тренируй возврат вместе с обратной совместимостью схемы, шагом остановки и проверкой реального пути."
    ],
    "interviewPitch": [
      "При сбое останавливаю продвижение и проверяю совместимость предыдущей версии. Возвращаю проверенный артефакт, измеряю восстановление по пользовательской операции.",
      "Отдельно возвращаю исходники через revert и PR. Не обещаю минуту, пока не измерю полный цикл переключения и проверки."
    ],
    "notePrompts": [
      "Когда откат версии приложения опасен?",
      "Какой шаг восстановил live.txt, какой исправил историю?",
      "Что включить в честный замер времени возврата?"
    ],
    "videoPointers": [
      {
        "channel": "Слёрм",
        "query": "Слёрм CI CD релиз откат артефакты",
        "url": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax"
      },
      {
        "channel": "TechWorld with Nana",
        "query": "TechWorld with Nana GitHub Actions Tutorial Basic Concepts CI CD Pipeline",
        "url": "https://git-scm.com/docs/git-revert"
      }
    ],
    "flashcards": [
      {
        "q": "Что делает git revert?",
        "a": "Добавляет обратный коммит, не стирая историю исходного изменения."
      },
      {
        "q": "Зачем хранить рабочий артефакт?",
        "a": "Повторная сборка занимает время и может получить другие зависимости."
      },
      {
        "q": "Почему одного зелёного CI мало?",
        "a": "Реальная конфигурация и маршрут могут отличаться. После выкладки проверь критичное действие."
      },
      {
        "q": "Как снизить риск при смене схемы?",
        "a": "Сначала добавь совместимые изменения, переведи клиентов, проверь откат и лишь потом удаляй старые поля."
      }
    ]
  }
]);
