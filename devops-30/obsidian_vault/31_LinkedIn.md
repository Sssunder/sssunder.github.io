# LinkedIn · План на месяц

[[00_Roadmap|Маршрут]]

Сверь пост с собственным результатом. Публикуй только то, что можешь показать, без служебных данных.

## Профиль

### Headline

1. Technical Operations Engineer | L2 Support | Linux, Docker, Python Automation
2. Application Support Engineer | Incident Triage | REST APIs, SQL, Logs and Monitoring
3. Technical Operations and Automation | Python, Playwright, Linux | Building for Reliability

### About

I work in technical operations and support. I like the point in an incident when a small observation changes the next step. A process can be running while a customer still gets the wrong report.

My work includes troubleshooting Linux services, API requests, network and storage issues. I use Python and Playwright for repeatable checks. When an issue needs another team, I want the handoff to include the symptom, the evidence and a way to verify recovery.

Outside work, I built VibeShield Lab, a browser sandbox for AI agent safety. I also make short security exercises for Telegram. My portfolio shows the tools and the choices behind them.

I am looking for remote roles in Technical Operations, Application Support or Cloud Operations where I can investigate incidents, improve monitoring and automate recurring work.

### Featured

1. [VibeShield Lab 3.1 | AI Agent Incident War Room](https://vibeshield-lab.kotenevp03.workers.dev/)
2. [Engineering portfolio | Operations, automation and WebGL](https://sssunder.github.io/)
3. [@vibeshi_bot | AI security challenges in English](https://t.me/vibeshi_bot)

### 15 минут в день

1. 00:00 до 03:00. Выбери один разбор инцидента от SRE и один пост инженера из команды, в которую хочешь попасть. Прочитай исходный пример.
2. 03:00 до 08:00. Добавь одно проверяемое наблюдение к первому посту. Например: “Does the check use the same path and Host header as the client?” Пиши только если это меняет диагноз.
3. 08:00 до 12:00. Во втором обсуждении разбери одно решение и его цену. Например: “If the queue absorbs the spike, which age metric tells you that the oldest job is stuck?” Не вставляй ссылку на себя без запроса.
4. 12:00 до 15:00. Ответь на содержательные вопросы под предыдущей заметкой. Сохрани один полезный контраргумент для следующей лабораторной. Нет повода писать, пропусти комментарий.

## Неделя 1

### Пост 01 · Понедельник

[[Day_01_INC-01|INC-01]] · Показать руководителю поддержки, как сузить область поиска до одного пути.

* [ ] Опубликовано

```text
A customer asks for a report. The service is up. The report is still missing.

Here is the first ticket in my DevOps practice series. A local Python server answers on the expected port. A request for /report.txt returns 404.

My first question: which directory is that process serving?

I would match the listening socket to its PID, check the working directory and look for the directory passed to the server at startup. Here, the report sits one level above the public folder. Then I would restore the sample report and repeat the same GET.

The useful evidence fits on three lines: the original 404, a 200 with the expected body “ready”, and the same PID before and after.

A restart would make this exercise less useful. It would change one of the conditions I want to hold still.
```

**Первый комментарий**

```text
I work in Technical Operations. These are my own projects, separate from the practice tickets:
https://sssunder.github.io/
```

**Визуал:** Сними локальный GET до и после восстановления report.txt. Покажи тот же PID и тело ready. Подпись: Local lab.

**Зачем:** Вместо заявления о навыке видно, какую гипотезу проверяешь и что оставляешь неизменным.

### Пост 02 · Вторник

[[Day_02_INC-02|INC-02]] · Дать Linux инженеру короткую задачу на расхождение df и du.

* [ ] Опубликовано

```text
How can a file take up space after its name disappears?

In a small Linux exercise, a process opens a file, writes 8 MiB and keeps the file descriptor open. The directory entry is removed. The process can still read the file.

That explains a confusing support ticket: the directory looks small, but the filesystem is still full. The directory walk and the filesystem report are measuring different things.

I would check free space and inodes first. If the numbers still disagree, lsof +L1 can show open files with no remaining links.

The next decision belongs to the service owner. Can the process reopen its logs safely? In the lab, closing the last descriptor releases the space. On a busy server I would want a recovery plan before touching that process.
```

**Первый комментарий**

```text
The +L section in the lsof manual explains why a link count below one matters:
https://man7.org/linux/man-pages/man8/lsof.8.html
```

**Визуал:** Скрой имя машины и путь пользователя. Покажи 8 MiB в учебном дескрипторе и отсутствие имени в каталоге. В конце закрой учебный дескриптор.

**Зачем:** Наблюдаемое расхождение легко воспроизвести. Важнее всего граница между диагностикой и вмешательством.

### Пост 03 · Среда

[[Day_03_INC-03|INC-03]] · Показать, как читать systemd до начала отладки приложения.

* [ ] Опубликовано

```text
The application log is empty. Did the application even start?

Take a Linux service that tries to start every ten seconds. The line I care about is status=203/EXEC. That puts the failure at the point where systemd tried to execute the program.

I would check the executable path in ExecStart, the service account and its access to each directory on the way. A script can exist and still fail here if the interpreter named on its first line is missing.

In this example, the expected executable is missing. Increasing the restart delay would make the logs quieter and leave the service just as broken.

My recovery check would include a successful request and a restart counter that stays flat across several retry intervals.
```

**Первый комментарий**

```text
Look up EXIT_EXEC in the systemd execution reference. It narrows the search before you even open the application code:
https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html
```

**Визуал:** На одном экране покажи учебную строку 203/EXEC, ExecStart и результат systemd-analyze verify до и после добавления исполняемого файла. Не выдавай учебный журнал за рабочий.

**Зачем:** Показывает, как одна строка меняет порядок действий. Есть и проверка устойчивости после исправления.

### Пост 04 · Четверг

[[Day_05_INC-05|INC-05]] · Разобрать поведение Nginx через два разных запроса к одному backend.

* [ ] Опубликовано

```text
One slash can change which report an API receives.

In this Nginx example the client asks for /api/report.txt. The upstream serves /report.txt. Send it the full client path and it returns 404.

Inside a simple prefix location /api/, compare these two lines:

proxy_pass http://app;
proxy_pass http://app/;

The first keeps the original path in this case. The second supplies a URI of /, which replaces the matching prefix. The upstream now sees /report.txt.

I would check the upstream access log before changing any timeout. Then I would test the config, request the original client URL and inspect the response body.

There is no rule that the second form is better. If the backend expects /api/, it is exactly the wrong change.
```

**Первый комментарий**

```text
The Nginx reference covers URI replacement and the exceptions for regex locations and rewrites:
https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass
```

**Визуал:** Сравни две строки proxy_pass крупным шрифтом. Рядом подпиши фактический путь из локального access log для каждого варианта.

**Зачем:** Здесь есть точная граница применимости правила. Её часто теряют при копировании конфигурации.

### Пост 05 · Пятница

[[Day_06_INC-06|INC-06]] · Отделить ошибку браузера от проблем DNS и сертификата.

* [ ] Опубликовано

```text
“Works in curl” leaves a few questions open.

Suppose a dashboard cannot read an API response after a hostname change. I would start with the actual hostname the browser called. Does it resolve to the right service? Does the certificate cover that name, and does the client trust the chain?

Only after that would I inspect the browser request. If there is a preflight, what did the server return to OPTIONS? Does the allowed origin match the scheme, host and port of the page?

A successful GET in curl can coexist with a browser blocking access to the response. The two clients enforce different rules.

For my own WebGL portfolio, the last check I would trust is the actual page in a browser, with the network panel open.
```

**Первый комментарий**

```text
The CORS guide includes examples of simple requests and requests that need a preflight:
https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS
```

**Визуал:** Три коротких кадра: имя в сертификате учебного сервера, заголовок Origin и два значения Access-Control-Allow-Origin до и после исправления. Если показываешь портфолио, обозначь его как отдельный контрольный пример.

**Зачем:** Логика идёт по слоям и не обвиняет инфраструктуру по одной ошибке консоли.

## Неделя 2

### Пост 06 · Понедельник

[[Day_08_INC-08|INC-08]] · Показать компромисс между размером образа, сборкой и работоспособностью.

* [ ] Опубликовано

```text
A smaller image can still take seven minutes to build.

The starting point in this exercise is a fictional alert: a 1.4 GB image and a slow build. I would split that into two measurements before changing the Dockerfile.

For build time, change one source file and watch which steps run again. A dependency install that repeats on every edit is a good place to investigate the order of COPY instructions.

For image size, inspect what actually reaches the final stage. The compiler and temporary build files often have no job there.

Then comes the check that matters to support: can the final image start as its intended user and serve a request? A missing library or an unreadable directory can turn a tidy size chart into a broken release.
```

**Первый комментарий**

```text
The Docker guide shows how to copy only selected files from a build stage:
https://docs.docker.com/build/building/multi-stage/
```

**Визуал:** Снимай только свои замеры: размер и время отдельно. Подпиши холодную сборку и повтор после правки. Не показывай числа из условия как свой результат.

**Зачем:** Есть два измерения и проверка реального запуска. Читатель видит, где оптимизация может навредить.

### Пост 07 · Вторник

[[Day_09_INC-09|INC-09]] · Показать, что контейнер и запрос пользователя имеют разные критерии успеха.

* [ ] Опубликовано

```text
A container can be running and unhealthy for a perfectly good reason.

The exercise is small: an HTTP process stays alive, but the file behind /ready is missing. Docker can see a running process. The health check can see a failed request. Both observations are correct.

Before restarting anything, I would inspect the health status and recent probe results. Is the command available inside the image? Does it use the right port? Does it fail on an HTTP error, or only when the connection fails?

In this lab the fix is to restore the readiness file. The proof is a passing probe, a successful request and the same container ID.

One more detail: a standalone Docker restart policy does not restart a running container just because its health status changed.
```

**Первый комментарий**

```text
The HEALTHCHECK section describes the separate health states and the exit codes a probe should return:
https://docs.docker.com/reference/dockerfile/#healthcheck
```

**Визуал:** Запиши состояние running / unhealthy, восстановление файла и первый healthy. Оставь короткий ID контейнера в обоих кадрах.

**Зачем:** Связывает сигнал процесса с реальной проверкой HTTP и не обещает автоматическое восстановление.

### Пост 08 · Среда

[[Day_10_INC-10|INC-10]] · Дать безопасный порядок действий при внезапно пустой базе в Compose.

* [ ] Опубликовано

```text
An empty database after a Compose change can mean two very different things.

Compose usually includes the project name in a volume name. Change that prefix and the application can start with a fresh volume while the old one still exists.

But if the shutdown included volume removal, the original project volume may be gone. A new container cannot recover deleted data.

I would coordinate a pause on new writes, check which database the service reached and inspect its mount. In the first case, preserve both copies. In the second, look for a tested backup.

There is a second problem hiding in the word “restore”. Reattaching an old volume can hide records created after the change.

The check I want is a known record from before the release and a plan for any writes that arrived after it.
```

**Первый комментарий**

```text
Docker documents where volume data lives and how its lifetime differs from a container:
https://docs.docker.com/engine/storage/volumes/
```

**Визуал:** Покажи контрольный опыт: новый ID контейнера, тот же учебный файл в томе. На схеме раздели два сценария: подключён другой том или исходный удалён.

**Зачем:** Сюжет подводит к восстановлению с учётом новых записей, а не только к поиску старого тома.

### Пост 09 · Четверг

[[Day_12_INC-12|INC-12]] · Объяснить руководителю, что именно проверять после восстановления PostgreSQL.

* [ ] Опубликовано

```text
A backup file exists. Can the application use the data inside it?

In this PostgreSQL restore drill there are three orders. Their amounts add up to 450. Order number two should still be worth 240 after the restore. The source needs to stay still during that comparison, or the numbers need to come from the same snapshot.

I would restore the trusted archive into an isolated database, check for errors and compare the count, the total and that single order.

Two tables can have the same count and total with different rows. That is why I want a specific order. In a real recovery I would also load it with the permissions the application uses.

I would time the whole drill, including the checks. The user is still waiting while someone proves the restored service works.
```

**Первый комментарий**

```text
The pg_restore reference explains archive inspection, error handling and why the source must be trusted:
https://www.postgresql.org/docs/current/app-pgrestore.html
```

**Визуал:** Покажи две колонки: исходная учебная БД и копия. Проверь три заказа, сумму 450 и заказ 2 на 240. Не приписывай себе время восстановления без замера.

**Зачем:** Снимок и контрольная запись делают разговор о резервных копиях проверяемым.

### Пост 10 · Пятница

[[Day_14_INC-14|INC-14]] · Показать разницу между исправлением ветки и восстановлением сервиса.

* [ ] Опубликовано

```text
A Git revert can succeed while the broken release keeps serving traffic.

In my local exercise, a commit changes a status file from “ready” to “busy”. A check catches the change.

Here is the detail I like: the simulated live file goes back to “ready” before the branch does. The lab verifies the previous artifact, restores it, checks the response and only then reverts the commit.

For a real release, I still need to know which artifact is running, whether the previous version can read the current database, and how to verify the result through the client route.

A goal of rolling back in sixty seconds starts to mean something when the timer includes those last checks.

The detail I would put at the top of a release note: the last verified artifact and the conditions under which it is safe to use it.
```

**Первый комментарий**

```text
Git describes what revert records in history. Deployment and database compatibility need their own checks:
https://git-scm.com/docs/git-revert
```

**Визуал:** Разложи рядом live.txt и status.txt. Отметь момент, когда первый уже ready, а второй ещё busy. Подпиши, что до настоящего деплоя дело не доходило.

**Зачем:** Не смешивает зелёный тест, изменение в Git и восстановление трафика.

## Неделя 3

### Пост 11 · Понедельник

[[Day_15_INC-15|INC-15]] · Показать порядок реагирования на случайную публикацию ключа.

* [ ] Опубликовано

```text
A clean branch can still contain a leaked key in its history.

My Git exercise uses a harmless marker called DEMO_ONLY_42. Add it in one commit, remove it in the next, then check the current files. The marker is gone. Git can still show which commits changed it.

With a real credential, the first useful action is to make the exposed value unusable. Coordinate revocation and replacement with the service owner, check where the credential was used and look for unexpected access. History cleanup comes after containment.

One easy way to make the situation worse is to paste the real value into a terminal command or a support ticket.

For the training version I want the learner to make a decision: which action actually changes what the old key can do?
```

**Первый комментарий**

```text
The GitHub guide separates credential remediation from removing material from a repository:
https://docs.github.com/en/code-security/tutorials/remediate-leaked-secrets/remediating-a-leaked-secret
```

**Визуал:** Покажи историю только своего пустого репозитория с DEMO_ONLY_42. В кадре оставь короткие хеши, без почты и имён.

**Зачем:** Здесь нет реального секрета. Видно, почему удаление строки не решает задачу безопасности.

### Пост 12 · Вторник

[[Day_17_INC-17|INC-17]] · Показать, какой код выхода Terraform стоит считать ошибкой в CI.

* [ ] Опубликовано

```text
Would you fail a CI job because a command returned 2?

For terraform plan with the detailed exit code option, 2 means the plan contains changes. A return code of 1 means an error. A return code of 0 means the plan succeeded with no changes.

That gives a pipeline three useful outcomes. Stop on error. Send changes for review. Skip an unnecessary deployment when there is nothing to apply.

A local terraform_data example is enough to test the branch logic. Change a label from v1 to v2, review the plan, apply it in the sandbox and plan again. The expected sequence is 2, then 0.

This only tests the decision in the pipeline. Detecting an unexpected edit in a cloud account would require a separate check against the provider.
```

**Первый комментарий**

```text
The flag is terraform plan -detailed-exitcode. The exact return values are documented here:
https://developer.hashicorp.com/terraform/cli/commands/plan
```

**Визуал:** Покажи коды 2 и 0 из локальной практики. Между ними отметь review и local apply. Не показывай state или сохранённый план.

**Зачем:** Небольшой пример проверяет реальный выбор в CI, не подменяя его облачным опытом.

### Пост 13 · Среда

[[Day_19_INC-19|INC-19]] · Показать точность эскалации по одному запросу.

* [ ] Опубликовано

```text
“Database is slow” is a big claim to make from a single 504.

Here is a smaller claim I can defend. In a sample log, request req-417 took 1,500 ms. The upstream interval accounted for 1,480 ms. The response was a 504.

That gives the next engineer an ID, a time window and a place to look. It leaves several explanations open: a queue, a slow dependency, a connection wait or a timeout at another layer.

I would look for the matching event in the next service and check the timing boundaries before adding or subtracting durations. Some spans overlap.

The message I would send is short: “Can you trace req-417 on your side? Most of the observed time is inside the upstream interval.”
```

**Первый комментарий**

```text
The examples here show how spans fit inside a trace. A request ID helps with the search, but does not create spans by itself:
https://opentelemetry.io/docs/concepts/signals/traces/
```

**Визуал:** Проиллюстрируй req-417 на синтетических строках и вложенной шкале 1480 из 1500 мс. Спорные причины вынеси в поле «Проверить».

**Зачем:** Нанимающий инженер видит готовую эскалацию и предел того, что можно утверждать.

### Пост 14 · Четверг

[[Day_20_INC-20|INC-20]] · Связать алерт с симптомом пользователя и качеством сигнала.

* [ ] Опубликовано

```text
CPU is at 42%. The dashboard is green. Thirty requests out of a thousand have failed in five minutes.

A rule that pages someone at 80% CPU would stay quiet through this entire example.

I want to know which route is failing, how much of the service objective is at risk and whether a shared dependency is struggling. CPU is useful context for that investigation.

In this example, the error ratio is 3%. I would still check the request mix and a longer window before choosing an alert threshold. Thirty retries from one job can tell a different story from thirty failed payments.

A useful page also names an owner and a first action. If nobody can say what to do when it fires, that is the next problem to fix.
```

**Первый комментарий**

```text
The four signals in the SRE book are a good way to check which part of the picture is missing:
https://sre.google/sre-book/monitoring-distributed-systems/
```

**Визуал:** Покажи две карточки из одного учебного окна: CPU 42% и 30 ошибок на 1000 запросов за 5 минут. Порог 80% обозначь как условный. Отдельно подпиши, что доля затронутых людей неизвестна.

**Зачем:** Сигнал связан с решением о дежурстве. Порог не выдаётся за универсальный.

### Пост 15 · Пятница

[[Day_21_INC-21|INC-21]] · Объяснить остаток бюджета ошибок без ложной точности.

* [ ] Опубликовано

```text
Twenty requests.

That is how much room is left in a simple reliability exercise with 100,000 eligible requests, a 99.9% success objective and 80 failures.

The budget for that sample is 100 failures. Eighty are already gone. The service is still above its objective, but a change that adds another 25 failures would push this sample over the limit.

There is a catch. With a rolling window, old requests leave and new ones arrive. The number 20 is a snapshot, not a coupon for twenty more failures.

Before a release, I would ask how fast the budget is being spent and whether we have a cheap way back. That gives a support team a concrete reason to change the rollout plan.
```

**Первый комментарий**

```text
This SRE workbook chapter connects the choice of an SLI to decisions about the error budget:
https://sre.google/workbook/implementing-slos/
```

**Визуал:** Нарисуй шкалу 28 дней, 100000 запросов, бюджет 100 и остаток 20. Отметь границы окна и покажи расчёт, не только процент.

**Зачем:** Кандидат умеет переводить SLO в понятные единицы и замечает, когда меняется знаменатель.

## Неделя 4

### Пост 16 · Понедельник

[[Day_22_INC-22|INC-22]] · Показать диагностику Kubernetes на стыке меток и маршрута.

* [ ] Опубликовано

```text
Can one missing letter take every backend out of a Service?

The example fits in two lines:

Service selector: app=reports
Pod label: app=report

The Pod can be healthy and ready. This Service will still miss it.

The object I would inspect next is the EndpointSlice for that Service. I want to see which addresses were selected, whether they are ready and which port receives the traffic. If there are no matching endpoints, restarting the application is a poor first move.

Before changing either label I would find the intended owner of the route. An overly broad selector could bring in a second application and make a simple outage much harder to spot.

The final check is a request through the Service to the expected backend.
```

**Первый комментарий**

```text
The Kubernetes debugging guide walks from the Service definition to the endpoints and Pods:
https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
```

**Визуал:** Подсвети одну букву s в двух учебных манифестах. Рядом покажи результат сопоставления до и после. Если нет кластера, подпиши «Local model».

**Зачем:** Две строки легко проверить на экране. В ответе есть риск слишком широкого селектора.

### Пост 17 · Вторник

[[Day_24_INC-24|INC-24]] · Отличить сигналы готовности, жизни и нехватки памяти.

* [ ] Опубликовано

```text
A slow database can turn into a restart storm if every application instance uses it to answer one question: “Am I alive?”

Imagine that the process is healthy but it cannot serve requests until a dependency recovers. In a practice case, /live returns 200 while /ready returns 503.

A failed readiness check normally takes that Pod out of regular Service traffic. Repeated liveness failures can restart the container. Restarting every copy during a shared dependency failure may add more connection attempts just when the database needs fewer.

I would also check the previous termination reason. A memory kill needs a different investigation.

For each probe, my design question is simple: what action should Kubernetes take if this exact check keeps failing?
```

**Первый комментарий**

```text
Kubernetes documents the different actions for startup, readiness and liveness probes:
https://kubernetes.io/docs/concepts/workloads/pods/probes/
```

**Визуал:** Раздели экран: /live 200 и /ready 503. Покажи, что произойдёт при повторных ошибках каждой пробы. Не изображай реальный сбой кластера.

**Зачем:** Ответ начинается с решения оператора, а не с определения поля в YAML.

### Пост 18 · Среда

[[Day_27_INC-27|INC-27]] · Показать собственный VibeShield Lab без обещаний абсолютной защиты.

* [ ] Опубликовано

```text
An AGENTS.md file can say “read only”. Can the tool still write?

That gap is the reason I built a practice space for AI agent safety. VibeShield Lab 3.1 has an Incident War Room and a local grader for rules files.

Here is the contrast I want people to try. Start with a sample policy. Improve the wording and look at the feedback. Then open the simulated incident and change what the tool is allowed to do.

Those two screens answer different questions. One checks which instructions are present. The other models what an enforcement point could stop.

A good score says something about the written policy. Before I trusted an actual agent, I would want a separate test that an operation outside its scope is denied by the runtime.
```

**Первый комментарий**

```text
Try the sample instead of pasting private project instructions. The War Room is a simulation:
https://vibeshield-lab.kotenevp03.workers.dev/#warroom
```

**Визуал:** Запиши 15 секунд в VibeShield: встроенный образец AGENTS.md, оценка, затем переключатель разрешений в War Room. Не показывай правила с работы.

**Зачем:** Читатель видит собственный проект и понимает ограничение его оценки.

### Пост 19 · Четверг

[[Day_29_CAP-29|CAP-29]] · Показать ценность проверки цепочки поставки без публикации результатов чужого CI.

* [ ] Опубликовано

```text
I want a release review to answer three questions without opening ten browser tabs.

Which source revision produced this image?
What is inside it?
Does the exact image serve a valid response?

My local capstone has a useful limitation. The workflow tests a service in Compose and builds an image for a software inventory. Two builds from the same commit can still produce different results if a base tag moves.

For a real release, I would build once, record the digest, test that image and attach the inventory to the same digest.

A vulnerability scan adds another signal. The result depends on the scanner, the database used and the date of the scan. A clean result today cannot tell me what will be disclosed next week.

This is also the kind of decision I like turning into short Telegram exercises: if one check passes, what evidence is still missing?
```

**Первый комментарий**

```text
I built @vibeshi_bot for short security decisions in English. It is a separate practice tool, not a scanner:
https://t.me/vibeshi_bot
```

**Визуал:** Сравни две сборки в учебном workflow с предлагаемой схемой: один digest для проверки и SBOM. Подпись: Proposed release checks. Проверь ссылку на бота вручную до публикации.

**Зачем:** Короткий переход к боту следует из темы проверок. Нет заявления, будто конкретный скан уже прошёл.

### Пост 20 · Пятница

[[Day_30_CAP-30|CAP-30]] · Завершить месяц честным позиционированием для удалённых ролей.

* [ ] Опубликовано

```text
How would I explain a month of DevOps practice in an interview?

I would start with one report that a user cannot open.

At the Linux layer, I need the listening process and its working directory. At the proxy, I need the path that reached the backend. In Kubernetes, I need to know whether a ready endpoint actually received the request.

The same symptom can survive three different dashboards showing green. A useful answer names the observation that changes the next step and the check that proves recovery.

My background is in Technical Operations and support. I build automation with Python and I like turning repeated checks into small tools. I am looking for a remote operations team where I can keep doing that and take on more responsibility for reliability.
```

**Первый комментарий**

```text
My engineering portfolio includes automation work and a browser lab for AI agent safety. Start with the project closest to your team:
https://sssunder.github.io/
```

**Визуал:** Собери один лист из трёх подписанных учебных артефактов: PID, путь через прокси, выбор backend. Скрывай адреса, не добавляй неподтверждённые результаты.

**Зачем:** Финальный пост связывает опыт поддержки с новой ролью, не обещая квалификацию за месяц.
