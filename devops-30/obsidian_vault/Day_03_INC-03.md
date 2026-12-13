# INC-03 · Каждые десять секунд новый запуск

[[00_Roadmap|Маршрут]] · [[Day_02_INC-02|Назад]] · [[Day_04_INC-04|Дальше]]

Неделя 1 · День 3 · P2 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
10:42 UTC · reports.service перезапустился 18 раз за 3 минуты.
systemd: status=203/EXEC. Очередь растёт. После релиза каталог приложения сменил имя.
```

## Как это работает

Сначала выясни, успел ли стартовать код приложения. 203/EXEC означает сбой самого запуска исполняемого файла. Проверь путь, права прохода по родительским каталогам, интерпретатор скрипта и ограничения монтирования.

```text
unit + overrides -> User / cwd -> ExecStart
                        ^             |
                        +-- 10s -- 203/EXEC
```

ExecStart разбирает systemd, а не интерактивная оболочка. Окружение, User и WorkingDirectory могут отличаться от твоего терминала. Посмотри итоговую конфигурацию вместе с drop in файлами.

Restart=on-failure повторяет неудачный запуск. RestartSec задаёт паузу, а лимиты частоты могут остановить цикл. Сохрани первый сбой до вмешательства. После исправления проверь стабильный PID, отсутствие новых перезапусков и обработку очереди.

## Команды для разбора

Последний статус и код возврата.

```bash
systemctl status reports.service --no-pager
```

Найди самое раннее сообщение о сбое.

```bash
journalctl -u reports.service --since '15 min ago' --no-pager
```

Следи за новыми попытками. Для выхода Ctrl+C.

```bash
journalctl -u reports.service -f
```

Сверь эффективные параметры. Не копируй чувствительные аргументы в чат.

```bash
systemctl show reports.service -p User -p ExecStart -p WorkingDirectory -p NRestarts
```

Права каждого каталога до файла.

```bash
namei -l /opt/reports/bin/worker
```

Статическая проверка unit без запуска.

```bash
systemd-analyze verify ./reports.service
```

## Практика

Отдельное окно Bash в WSL или Linux. Шаги по порядку в одной сессии. Нужен systemd-analyze на Linux или WSL с установленным systemd. Проверяем локальный файл, службу в систему не добавляем.

**Шаг 1.** Воспроизведи неправильный путь. Временный каталог уникален.

```bash
set -eu -o pipefail
cd "$(mktemp -d)"
pwd
cat >reports.service <<EOF
[Unit]
Description=Local report check
[Service]
Type=simple
ExecStart=$PWD/worker
Restart=on-failure
RestartSec=10s
EOF
cat reports.service
```

**Шаг 2.** Проверь, указывает ли диагностика именно на worker. Ошибка ожидаема.

```bash
if systemd-analyze verify ./reports.service 2>bad.log; then
  echo 'Ожидалась ошибка пути'; exit 1
fi
grep -F "$PWD/worker" bad.log
```

**Шаг 3.** Добавь безвредный исполняемый файл. Сверь права и запусти отдельно от systemd.

```bash
printf '%s\n' '#!/bin/sh' 'echo ready' >worker
chmod 700 worker
namei -l "$PWD/worker"
./worker
```

### Проверка

```bash
systemd-analyze verify ./reports.service && test "$(./worker)" = ready && echo "PASS: ExecStart"
```

Ожидаемый результат: PASS: ExecStart. Проверены путь и запуск текущим пользователем. Это ещё не запуск от User службы и не тест реальной очереди.

## Профилактика

* Проверяй unit и бинарник из итогового релиза с теми же правами, что у службы.
* Задай разумные StartLimitIntervalSec и StartLimitBurst. Отдельно следи за возрастом очереди.

## 30 секунд на собеседовании

* При 203/EXEC проверяю, смогла ли ОС запустить файл. Смотрю исходную ошибку и путь под учётной записью службы.
* После правки unit нужен systemctl daemon-reload по процедуре. После согласованного старта проверю NRestarts и фактическую обработку задач.

## Поиск на YouTube и документация

**Слёрм**: Слёрм Linux systemd диагностика сервисов. [Документация](https://man7.org/linux/man-pages/man5/systemd.service.5.html)

**Learn Linux TV**: Learn Linux TV journalctl basics systemd services. [Документация](https://man7.org/linux/man-pages/man5/systemd.exec.5.html)

## Проверка памяти

> [!question]- Что означает 203/EXEC?
> ОС не смогла выполнить программу, указанную в unit.

> [!question]- Что даёт RestartSec=10s?
> Пауза перед автоматическим перезапуском. Причина отказа остаётся.

> [!question]- Зачем проверять User?
> У службы могут отсутствовать права, которые есть у оператора.

> [!question]- Чем verify отличается от проверки работы?
> verify проверяет описание и ряд путей. Реальный ответ сервиса и окружение проверяют отдельно.

## Мой конспект

### Чем сбой exec отличается от исключения приложения?

Ответ:

### Какие права нужны на пути к файлу?

Ответ:

### Что проверить спустя три интервала RestartSec?

Ответ:
