#!/usr/bin/env python3
"""Create a local study vault from this trusted JS package, without personal browser data."""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
from verify_web_app import ROOT, load_data, verify_data


def fence(value, language="bash"):
    edge = chr(96) * 3
    while edge in value:
        edge += chr(96)
    return f"{edge}{language}\n{value}\n{edge}"


def bullets(items):
    return "\n".join("* " + s.replace("\n", "\n  ") for s in items)


def number(items):
    return "\n".join(f"{n}. {s}" for n, s in enumerate(items, start=1))


def file_base(d):
    return f'Day_{d["day"]:02}_{d["code"]}'


def wikilink(name, title):
    return f"[[{name}|{title.replace('|', '/')}]]"


def ref(d):
    return wikilink(file_base(d), d["code"] + " · " + d["title"])


def joined(parts):
    return "\n\n".join(x.rstrip() for x in parts if x).rstrip() + "\n"


def day_md(d, days):
    i = d["day"]
    nav = [wikilink("00_Roadmap", "Маршрут")]
    if i > 1:
        nav.append(wikilink(file_base(days[i-2]), "Назад"))
    if i < 30:
        nav.append(wikilink(file_base(days[i]), "Дальше"))
    result = [
        f"# {d['code']} · {d['title']}", " · ".join(nav),
        f"Неделя {d['week']} · День {i} · {d['severity']} · {d['duration']}",
        "> [!warning] Учебный инцидент\n> Сигнал вымышлен. Команды запускай только на своём локальном стенде.",
        "* [ ] Теория\n* [ ] Лаба пройдена\n* [ ] Конспект написан",
        "## Сигнал", fence(d["alert"], "text"),
        "## Как это работает", d["mentalModel"][0], fence(d["diagram"], "text"),
        *d["mentalModel"][1:], "## Команды для разбора",
    ]
    for item in d["commands"]:
        result.extend([item["desc"], fence(item["cmd"])])
    lab = d["lab"]
    result += ["## Практика", lab["setup"]]
    for n, step in enumerate(lab["steps"], start=1):
        lead, _, command = step.partition("\n")
        result.append(f"**Шаг {n}.** {lead}")
        if command.strip():
            result.append(fence(command))
    result += ["### Проверка", fence(lab["verifyCmd"]), "Ожидаемый результат: " + lab["expectedPass"],
               "## Профилактика", bullets(d["prevent"]),
               "## 30 секунд на собеседовании", bullets(d["interviewPitch"]),
               "## Поиск на YouTube и документация"]
    for v in d["videoPointers"]:
        result.append(f"**{v['channel']}**: {v['query']}. [Документация]({v['url']})")
    result.append("## Проверка памяти")
    for f in d["flashcards"]:
        result.append(f"> [!question]- {f['q']}\n> " + f["a"].replace("\n", "\n> "))
    result += ["## Мой конспект", *("### " + prompt + "\n\nОтвет: " for prompt in d["notePrompts"])]
    return joined(result)


def linkedin_md(extra):
    kit = extra["profileKit"]
    parts = ["# LinkedIn · План на месяц", wikilink("00_Roadmap", "Маршрут"),
             "Сверь пост с собственным результатом. Публикуй только то, что можешь показать, без служебных данных.",
             "## Профиль", "### Headline", number(kit["headlines"]), "### About", kit["about"],
             "### Featured", number([f"[{v['title']}]({v['url']})" for v in kit["featured"]]),
             "### 15 минут в день", number(kit["routine"])]
    for p in extra["linkedinPosts"]:
        if p["num"] % 5 == 1:
            parts.append("## Неделя " + str(p["week"]))
        code = p["linkedTicket"]
        parts += [f"### Пост {p['num']:02} · {p['dayLabel']}",
                  wikilink("Day_" + code[-2:] + "_" + code, code) + " · " + p["goal"],
                  "* [ ] Опубликовано", fence(p["post"], "text"), "**Первый комментарий**",
                  fence(p["firstComment"], "text"), "**Визуал:** " + p["visualBrief"], "**Зачем:** " + p["ruWhy"]]
    return joined(parts)


def build(d, extra):
    roadmap = ["# DevOps 30 · Prod Ops Lab",
               "Теория, локальный стенд, конспект. На каждый день отведи около 25 минут после установки инструментов.",
               "Для команд открывай терминал в корне распакованного архива, если в задании не указан другой каталог.",
               "Эта копия независима от приложения. Прогресс из браузера переноси через JSON. Для личных записей скачай Markdown на странице курса.",
               " · ".join([wikilink("31_LinkedIn", "LinkedIn"), wikilink("32_CLI", "100 команд"),
                           wikilink("33_Interview", "40 вопросов")])]
    files = {}
    for week in range(1, 5):
        group = [item for item in d if item["week"] == week]
        roadmap += [f"## Неделя {week}", bullets([ref(item) for item in group])]
    files["00_Roadmap.md"] = joined(roadmap)
    for item in d:
        files[file_base(item) + ".md"] = day_md(item, d)
    files["31_LinkedIn.md"] = linkedin_md(extra)
    cli = ["# CLI · 100 команд", wikilink("00_Roadmap", "Маршрут"),
           "Проверь свой контекст, права и пути. Используй только учебный стенд."]
    for topic in dict.fromkeys(c["cat"] for c in extra["cliRunbook"]):
        cli.append("## " + topic)
        for c in extra["cliRunbook"]:
            if c["cat"] == topic:
                cli += ["### " + c["title"], c["prodCase"], fence(c["cmd"])]
    files["32_CLI.md"] = joined(cli)
    qa = ["# Собеседование · 40 вопросов", wikilink("00_Roadmap", "Маршрут"),
          "До чтения ответа назови вслух гипотезу, сигнал и проверку."]
    for topic in dict.fromkeys(c["topic"] for c in extra["interviewBank"]):
        qa.append("## " + topic)
        for q in extra["interviewBank"]:
            if q["topic"] == topic:
                qa += [f"### {q['level']} · {q['question']}",
                       "> [!tip]- Сильный ответ\n> " + q["answer"].replace("\n", "\n> "),
                       "> [!warning]- Слабый ответ\n> " + q["redFlag"].replace("\n", "\n> ")]
    files["33_Interview.md"] = joined(qa)
    return files


def write_vault(folder, files):
    # Existing edited Markdown is never replaced. Validate all destinations before creating any file.
    if folder.is_symlink():
        raise ValueError("Choose a real directory, not a symbolic link.")
    folder.mkdir(parents=True, exist_ok=True)
    missing = []
    for name, body in files.items():
        path = folder / name
        if path.is_symlink() or (path.exists() and
                (not path.is_file() or path.read_text(encoding="utf-8-sig") != body)):
            raise ValueError(f"{name} already contains different content. Use --output new_vault")
        if not path.exists():
            missing.append((path, body))
    for path, body in missing:
        # Exclusive creation also protects files that appear during the export.
        with path.open("x", encoding="utf-8", newline="\n") as target:
            target.write(body)
    print(f"OK | {len(files)} Markdown files: {len(missing)} created, {len(files)-len(missing)} unchanged")
    print("Vault:", folder)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "obsidian_vault",
                        help="Directory to create or fill. Edited files are never overwritten.")
    args = parser.parse_args()
    days, extras = load_data()
    verify_data(days, extras)
    write_vault(args.output.expanduser().absolute(), build(days, extras))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.SubprocessError) as err:
        print("FAIL |", err, file=sys.stderr)
        raise SystemExit(1)

