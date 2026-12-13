# CAP-29 · Добавь выпуск в песочницу, опись и план возврата

[[00_Roadmap|Маршрут]] · [[Day_28_CAP-28|Назад]] · [[Day_30_CAP-30|Дальше]]

Неделя 4 · День 29 · P2 · 20-30 мин

> [!warning] Учебный инцидент
> Сигнал вымышлен. Команды запускай только на своём локальном стенде.

* [ ] Теория
* [ ] Лаба пройдена
* [ ] Конспект написан

## Сигнал

```text
Практикум · кандидат report-v2 готов к проверке.
Нужны воспроизводимый CI, локальный plan без удаления, SBOM и план возврата.
```

## Как это работает

CI проверяет сам код. Следующая граница: можно ли развернуть кандидата в одноразовой среде и получить ожидаемый ответ через прокси? Workflow запускается вручную. Он проверяет код и Compose, создаёт учебный стек и останавливает его. Доступа к продакшену у него нет.

```text
manual CI -> tests -> temporary Compose -> HTTP smoke -> stop
                 +-> second build -> Trivy -> CycloneDX
local Terraform: report-v1 -> plan report-v2 -> review only
```

Отдельный шаг Trivy формирует CycloneDX для локальной сборки. У демонстрации есть ограничение: образ для описи собирается повторно. Совпадение исходников ещё не гарантирует совпадение образов. В настоящем CI собирай единожды, проверяй и продвигай один digest.

Конфигурация Terraform хранит только локальную метку выпуска. Сперва примени версию v1, затем сохрани и изучи план v2 без применения. В RUNBOOK.md перечислены пути диагностики и восстановления. Проверка плана не означает успешный запуск GitHub Actions.

## Команды для разбора

Найди workflow_dispatch, ограниченные права и проверку суммы загрузки.

```bash
cat capstone/.github/workflows/check.yml
```

Проверь синтаксис, не запуская контейнеры.

```bash
bash -n capstone/smoke.sh
```

Подготовь встроенный локальный provider.

```bash
terraform -chdir=capstone/infra init -input=false
```

Проверь конфигурацию перед первым планом.

```bash
terraform -chdir=capstone/infra validate
```

Оцени затрагиваемый ресурс и действия.

```bash
terraform -chdir=capstone/infra show candidate.tfplan
```

Опционально: локальная учебная сборка при установленном Trivy и Docker.

```bash
trivy image --image-src docker --format cyclonedx -o capstone/sbom.json ops30:local
```

## Практика

WSL, Bash, Python 3.9+. Начинай из корня распакованного архива в личной учебной папке. Нужен Terraform от 1.5 до версии ниже 2 с настройками по умолчанию. Используй чистую копию. Docker, Trivy и аккаунт GitHub не обязательны для локальной проверки.

**Шаг 1.** Прочти разрешения и команды. Найди, что отвечает за доставку в одноразовую среду. Проверь порядок возврата.

```bash
cat capstone/.github/workflows/check.yml
cat capstone/RUNBOOK.md
bash -n capstone/smoke.sh
```

**Шаг 2.** Проверь, что в main.tf только terraform_data.release. Создай локальную метку report-v1 после просмотра и подтверди yes.

```bash
cat capstone/infra/main.tf
terraform -chdir=capstone/infra init -input=false
terraform -chdir=capstone/infra validate
terraform -chdir=capstone/infra apply
```

**Шаг 3.** Сохрани план следующего выпуска. Проверь адрес и отсутствие удаления. Не применяй кандидат.

```bash
terraform -chdir=capstone/infra plan -var=release=report-v2 -out=candidate.tfplan
terraform -chdir=capstone/infra show candidate.tfplan
```

**Шаг 4.** Опционально в локальном Docker собери образ через docker build -t ops30:local capstone и запусти команду Trivy выше. В остальных случаях отметь инвентаризацию и внешний CI как непроверенные. Не добавляй state и планы в Git.

### Проверка

```bash
python3 -B capstone/validate_release.py
```

Ожидаемый результат: PASS CAP-29: local tests, one update, no delete. Hosted CI not tested. Скрипт проверяет план и тесты, но не выполняет workflow.

## Профилактика

* Сделай проверку того же digest обязательной перед выпуском и фиксируй версию инструментов.
* Для настоящего окружения раздели разрешения сборки и выкладки. Дай оператору критерий остановки и совместимый предыдущий артефакт.

## 30 секунд на собеседовании

* Вместо обещания надёжной выкладки показываю, какие этапы проверены локально. Отдельно называю действия, которые пока есть только в workflow.
* Локальный план обновляет одну метку. Для реального выпуска нужны тот же digest на всех этапах, известный путь возврата и пользовательская проверка.

## Поиск на YouTube и документация

**ADV-IT**: ADV-IT GitHub Actions CI CD Terraform. [Документация](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)

**TechWorld with Nana**: TechWorld with Nana DevSecOps pipeline container security. [Документация](https://docs.github.com/en/actions/reference/security/secure-use)

## Проверка памяти

> [!question]- Что запускает предложенный workflow?
> Только ручной workflow_dispatch при наличии файла на основной ветке.

> [!question]- Что означает один update в этом плане?
> Смена локальной метки report-v1 на report-v2, не выкладка приложения.

> [!question]- Доказывает ли второй build идентичность первого?
> Нет. Нужен один неизменяемый артефакт с подтверждённым digest.

> [!question]- Зачем сохранять plan?
> Чтобы проверять конкретные действия, а не предполагать их по конфигурации.

## Мой конспект

### Что реально запускалось, а что описано в YAML?

Ответ:

### Где возможна подмена артефакта при повторной сборке?

Ответ:

### Что проверить перед возвратом версии?

Ответ:
