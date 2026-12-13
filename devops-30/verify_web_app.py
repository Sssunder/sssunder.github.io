#!/usr/bin/env python3
"""Offline checks for a trusted copy of Prod Ops Lab. Requires Python 3.9+ and Node 18+."""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
SOURCES = ("data/week1_2.js", "data/week3_4.js", "data/extras.js")
NEEDED = ("index.html", "styles.css", "app.js", "export_obsidian.py", *SOURCES)
CATEGORIES = {"Linux", "Network", "Nginx", "Docker", "Postgres/Redis", "Git/CI",
              "Cloud/Terraform", "Observability", "Kubernetes/Sec"}
FORBIDDEN = (chr(0x2013), chr(0x2014))
CLICHES = ("game-changer", "in today's fast-paced world", "agree?", "delve", "unlock")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def node(*args):
    exe = shutil.which("node")
    require(exe, "Install Node.js 18+ for the pack checks. The browser does not need it.")
    proc = subprocess.run([exe, *args], cwd=ROOT, stdin=subprocess.DEVNULL,
                          capture_output=True, encoding="utf-8", errors="replace", timeout=20)
    require(not proc.returncode, "Node: " + proc.stderr[:1500])
    return proc.stdout


def load_data():
    # The input is the shipped JS, never imported browser notes or an external URL.
    snippet = r"""
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({ window: {} }, { codeGeneration:{ strings:false, wasm:false } });
for (const filename of process.argv.slice(1)) {
  vm.runInContext(fs.readFileSync(filename,'utf8'),context,{filename,timeout:2000});
}
const { DEVOPS_DATA: days, DEVOPS_EXTRAS: extras } = context.window;
process.stdout.write(JSON.stringify({days,extras}));
"""
    contents = json.loads(node("-e", snippet, *SOURCES))
    require(isinstance(contents.get("days"), list), "window.DEVOPS_DATA must be an array")
    require(isinstance(contents.get("extras"), dict), "window.DEVOPS_EXTRAS must be an object")
    return contents["days"], contents["extras"]


def text(s):
    return isinstance(s, str) and bool(s.strip())


def fields(obj, names, context):
    for key in names.split():
        require(isinstance(obj, dict) and text(obj.get(key)), f"{context}: invalid {key}")


def seq(items, lo, hi=None, *, strings=False):
    return (isinstance(items, list) and lo <= len(items) <= (lo if hi is None else hi)
            and (not strings or all(text(v) for v in items)))


def unique(items, key, context):
    values = [obj[key] for obj in items]
    require(len(set(values)) == len(values), f"{context}: repeated {key}")


def valid_url(s):
    p = urlsplit(s)
    return (p.scheme == "https" and bool(p.hostname) and p.username is None and p.password is None
            and not any(ch.isspace() for ch in s))


def verify_data(days, extra):
    require(len(days) == 30, "Expected 30 tickets")
    cards = []
    code_week = {}
    for i, d in enumerate(days, start=1):
        code = ("INC" if i <= 27 else "CAP") + f"-{i:02}"
        week = min(4, (i - 1) // 7 + 1)
        fields(d, "code title severity duration alert diagram", code)
        require(type(d["day"]) is int and type(d["week"]) is int and
                (d["day"], d["week"], d["code"]) == (i, week, code), f"Order/week: {code}")
        code_week[code] = week
        require(d["severity"] in {"P1", "P2"}, f"{code}: severity")
        require(2 <= len([x for x in d["alert"].splitlines() if x.strip()]) <= 3,
                f"{code}: expected 2 or 3 alert lines")
        for key, lo, hi in (("mentalModel", 3, 5), ("prevent", 2, 3), ("interviewPitch", 2, 3),
                            ("notePrompts", 3, 3)):
            require(seq(d[key], lo, hi, strings=True), f"{code}: {key}")
        require(seq(d["commands"], 5, 7), f"{code}: commands")
        for c in d["commands"]:
            fields(c, "cmd desc", code)
        lab = d["lab"]
        fields(lab, "setup verifyCmd expectedPass", code)
        require(seq(lab["steps"], 3, 50, strings=True), f"{code}: lab steps")
        require(seq(d["videoPointers"], 2), f"{code}: video pointers")
        for v in d["videoPointers"]:
            fields(v, "channel query url", code)
            host = urlsplit(v["url"]).hostname or ""
            require(valid_url(v["url"]) and "youtube." not in host and "youtu.be" not in host,
                    f"{code}: use a documentation URL, not a video link")
        unique(d["videoPointers"], "channel", code)
        require(seq(d["flashcards"], 4), f"{code}: cards")
        for c in d["flashcards"]:
            fields(c, "q a", code)
            cards.append(c)
    unique(days, "title", "days")
    unique(cards, "q", "cards")
    require(len(cards) == 120, "Expected 120 cards")
    entries, posts, qa = extra["cliRunbook"], extra["linkedinPosts"], extra["interviewBank"]
    require(seq(entries, 100), "Expected 100 CLI commands")
    require(seq(posts, 20), "Expected 20 posts")
    require(seq(qa, 40), "Expected 40 questions")
    for item in entries:
        fields(item, "cat cmd title prodCase", "CLI")
        require(str(item["id"]).strip(), "CLI item id")
    unique(entries, "id", "CLI")
    unique(entries, "cmd", "CLI")
    require({c["cat"] for c in entries} == CATEGORIES, "CLI categories")
    require(Counter(p["week"] for p in posts) == Counter({i: 5 for i in range(1, 5)}),
            "Expected 5 posts per week")
    for n, p in enumerate(posts, start=1):
        fields(p, "dayLabel linkedTicket goal post firstComment visualBrief ruWhy", f"post {n}")
        require(p["num"] == n and code_week.get(p["linkedTicket"]) == p["week"], f"post {n}: link")
    unique(posts, "post", "posts")
    for q in qa:
        fields(q, "topic level question answer redFlag", "interviews")
        require(str(q["id"]).strip(), "interview id")
    unique(qa, "id", "interviews")
    unique(qa, "question", "interviews")
    profile = extra["profileKit"]
    fields(profile, "about", "profile")
    require(seq(profile["headlines"], 3, strings=True) and seq(profile["featured"], 3, 10)
            and seq(profile["routine"], 1, 25, strings=True), "profile kit")
    for featured in profile["featured"]:
        fields(featured, "title url", "Featured")
        require(valid_url(featured["url"]), "Featured: invalid URL")
    all_data = json.dumps([days, extra], ensure_ascii=False).lower()
    require(not any(ch in all_data for ch in FORBIDDEN), "Long dash found in evaluated data")
    for phrase in CLICHES:
        require(not re.search(r"\b" + re.escape(phrase) + (r"\b" if phrase[-1].isalpha() else ""),
                              all_data), "Banned phrase: " + phrase)


def local_asset(value):
    if value.startswith(("data:", "#")):
        return
    parsed = urlsplit(unquote(value))
    target = (ROOT / parsed.path).resolve()
    require(not parsed.scheme and not parsed.netloc and not parsed.path.startswith(("/", "\\"))
            and ROOT in target.parents and target.is_file(), f"Not a local dependency: {value}")


class Boot(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.scripts = []
        self.css = []
        self.ids = set()

    def handle_starttag(self, name, attrs):
        row = dict(attrs)
        if "id" in row:
            require(row["id"] not in self.ids, f"Duplicate id: {row['id']}")
            self.ids.add(row["id"])
        if name == "script":
            require(row.get("src") and row.get("type") in (None, "text/javascript")
                    and "async" not in row, "Expected local classic ordered scripts")
            self.scripts.append(row["src"].removeprefix("./"))
        if name == "link" and row.get("rel") == "stylesheet":
            self.css.append(row["href"].removeprefix("./"))
        if name == "base" or name == "meta" and (row.get("http-equiv") or "").lower() == "refresh":
            raise ValueError("No base tag or automatic redirects")
        for k, v in row.items():
            if k in {"src", "poster", "data-src"} or k == "href" and name != "a":
                require(v, f"Empty resource in {name}")
                local_asset(v)
            if k == "srcset":
                for slot in v.split(","):
                    local_asset(slot.strip().split()[0])
            require(not k.startswith("on"), f"Inline handler: {k}")

    def handle_data(self, data):
        require(not any(ch in data for ch in FORBIDDEN), "Long dash in HTML")


def verify_files():
    for path in NEEDED:
        require((ROOT / path).is_file() and (ROOT / path).stat().st_size, f"Missing {path}")
    files = [p for p in ROOT.rglob("*") if p.is_file() and p.suffix.lower() in {".js", ".css", ".md", ".html"}
             and not any(item in {".git", "node_modules", ".terraform", ".ops30"}
                         for item in p.relative_to(ROOT).parts)]
    js = []
    for path in files:
        body = path.read_text(encoding="utf-8")
        require(body.strip(), f"Empty file: {path.name}")
        require(not any(ch in body for ch in FORBIDDEN), f"Long dash: {path.relative_to(ROOT)}")
        if path.suffix.lower() == ".js":
            node("--check", str(path))
            js.append(path)
    print(f"PASS 01 | {len(js)} JS files: node --check")
    print(f"PASS 02 | {len(files)} HTML, CSS, JS and Markdown files: no long dashes")
    page = Boot()
    page.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    page.close()
    require(page.scripts == [*SOURCES, "app.js"] and page.css == ["styles.css"], "Asset order")
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    require(not re.search(r"@import", css, re.I), "CSS import")
    for asset in re.findall(r"""url\(\s*['"]?([^)'"]+)""", css, re.I):
        local_asset(asset.strip())
    for name in [*SOURCES, "app.js"]:
        body = (ROOT / name).read_text(encoding="utf-8")
        require(not re.search(r"(?:\bfetch|\bimport|\bXMLHttpRequest|\bWebSocket|\bEventSource|\bsendBeacon|\bimportScripts)\s*\(",
                              body), f"Network or dynamic dependency in {name}")
    print("PASS 03 | Relative local assets, script order and static boot checks")


def main():
    verify_files()
    days, extras = load_data()
    verify_data(days, extras)
    print("PASS 04 | 30 tickets in order, 27 incidents and 3 capstones, 120 recall cards")
    print("PASS 05 | 100 unique commands in 9 categories, 40 interview questions")
    print("PASS 06 | 20 LinkedIn posts, 5 per week, valid ticket links and profile kit")
    print("All checks passed. This is a structural check, not a live deployment or execution of the labs.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, AttributeError, subprocess.SubprocessError) as err:
        print("FAIL |", err, file=sys.stderr)
        raise SystemExit(1)

