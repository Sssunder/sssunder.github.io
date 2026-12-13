#!/usr/bin/env python3
"""Offline verification: Python standard library and Node.js only."""

from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
DOC = "obsidian_vault/Micro_SaaS_10_Идей_Авито.md"
SCRIPTS = ["data/blueprints.js", "data/quiz.js", "app.js"]
NODE = shutil.which("node")


def check(ok, message):
    if not ok:
        raise ValueError(message)


def node(*argv, source=None):
    task = subprocess.run(
        [NODE, *argv], input=source, cwd=ROOT, capture_output=True,
        encoding="utf-8", errors="replace", timeout=30,
    )
    check(task.returncode == 0, task.stderr.strip() or "Ошибка Node.js")
    return task.stdout.strip()


class Boot(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.styles = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        check(not any(k.startswith("on") for k in values), "Встроенный обработчик HTML")
        if tag == "script":
            check("defer" in values and "async" not in values and
                  values.get("type", "text/javascript") == "text/javascript",
                  "Скрипты должны быть обычными, с defer")
            self.scripts.append(values.get("src"))
        if tag == "link" and values.get("rel") == "stylesheet":
            self.styles.append(values.get("href"))
        for k, v in values.items():
            if k in {"src", "srcset", "poster", "href", "xlink:href", "action", "background"} and tag != "a":
                if v and not v.startswith(("#", "data:")):
                    check(v in SCRIPTS + ["styles.css"], "Внешний или неизвестный ресурс: " + v)
        check(tag not in {"base", "iframe", "embed", "object", "style"}, "Непредусмотренный тег: " + tag)
        check((values.get("http-equiv") or "").lower() != "refresh", "Перенаправление HTML")


# Data files are local JS code from this kit. Run only on a trusted copy.
DATA_CHECK = r"""
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = vm.createContext({window:{}});
for (const filename of ['data/blueprints.js', 'data/quiz.js']) {
  vm.runInContext(fs.readFileSync(filename, 'utf8'), context, {filename, timeout:5000});
}
const {SAAS_BLUEPRINTS: ideas, SAAS_QUIZ: quiz} = context.window;
const ids = ['price-archive-saas','b2b-pricelist-matcher','listing-sniper-radar',
  'avito-lead-qualifier','tg-chat-lead-radar','tender-ai-triage','tutor-master-crm-bot',
  'motion-by-code-factory','mini-uptime-guard','vibeshield-agency-pro'];
const cats = ['Парсер/Радар','B2B-Автоматизация','ТГ-SaaS','Моушн/Веб','DevOps/Sec'];
const dims = ['recurring','noCalls','avitoFit','parserLove','zeroAntibot',
  'fastCash','b2bBudget','previewSpeed','cleanLegal','assetValue'];
const nonempty = s => typeof s === 'string' && s.trim().length > 0;
const fields = (obj, keys, id) => keys.split(' ').forEach(k => assert(nonempty(obj[k]), id+': '+k));
const sameKeys = (obj,keys) => Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k));
const unique = (list,key) => new Set(list.map(x => x[key])).size === list.length;
const integer = (n,low,high) => Number.isInteger(n) && n>=low && n<=high;
assert(Array.isArray(ideas) && ideas.length===10 && unique(ideas,'id'), 'Нужны десять идей');
const ads = new Set();
for (const p of ideas) {
  assert(integer(p.num,1,10) && ids[p.num-1]===p.id, 'Неверный номер: '+p.id);
  fields(p,'name tagline category pain buyer pricing preview2h mvp48h risks firstStep',p.id);
  assert(cats.includes(p.category), p.id+': category');
  assert(sameKeys(p.scores,dims) && dims.every(k => integer(p.scores[k],1,10)),p.id+': scores');
  assert(Array.isArray(p.avitoAds) && p.avitoAds.length===2, p.id+': avitoAds');
  for(const a of p.avitoAds) {
    fields(a,'title body cta',p.id);
    assert(Number.isFinite(a.price) && a.price>0,p.id+': price');
    ads.add(a.title.trim()+'\n'+a.body.trim());
  }
  const e = p.economics;
  assert(e && ['pilot','monthly','infra','variable','clients30','clients100'].every(
    k=>Number.isFinite(e[k]) && e[k]>=0),p.id+': economics');
  assert(e.monthly>0 && e.pilot>0 && Number.isInteger(e.clients30) && Number.isInteger(e.clients100)
    && e.clients100>=e.clients30 && e.clients30>0,p.id+': calculator');
  assert(e.clients30===Math.ceil(30000/e.monthly) && e.clients100===Math.ceil(100000/e.monthly),
    p.id+': число продаж для целевой выручки');
  assert(Array.isArray(p.sources) && p.sources.length>0, p.id+': sources');
  for (const s of p.sources) {
    fields(s,'title url',p.id);
    const u = new URL(s.url);
    assert(u.protocol==='https:' && !u.username && !u.password, p.id+': source URL');
  }
}
assert.equal(ads.size,20,'Повтор объявления');
assert.equal(new Set(ideas.map(p=>p.category)).size,5,'Не все категории');
console.log('OK: 10 идей, 10 критериев, 20 разных объявлений, 5 категорий, данные калькулятора и ссылки');
assert(quiz && sameKeys(quiz.dimensions,dims) && dims.every(k => nonempty(quiz.dimensions[k])));
const qs = quiz.questions;
assert(Array.isArray(qs) && qs.length===10 && unique(qs,'id'), 'Вопросы');
for (const q of qs) {
  fields(q,'id prompt','question');
  assert(Array.isArray(q.options) && integer(q.options.length,3,4) && unique(q.options,'id'),q.id+': options');
  for(const o of q.options) {
    fields(o,'id text feedback',q.id);
    const w=Object.entries(o.weights);
    assert(w.length && w.every(([k,v])=>dims.includes(k) && integer(v,1,6))
      && w.reduce((s,[,v])=>s+v,0)===6, q.id+': weights');
  }
}
assert(quiz.archetypes.length===5 && unique(quiz.archetypes,'id') && unique(quiz.archetypes,'name'));
for (const a of quiz.archetypes) fields(a,'id name description','archetype');
assert.equal(quiz.personas.length,5,'Пять профилей проверки');
const winners=new Set(), types=new Set();
function evaluate(answers,n) {
  const r=quiz.score(answers,ideas);
  assert.equal(r.answered,n,'Число ответов');
  assert.equal(r.ranked.length,10,'Размер рейтинга');
  assert(unique(r.ranked,'id') && quiz.archetypes.some(a=>a.id===r.archetype.id));
  assert(Array.isArray(r.preferences) && r.preferences.length>0 && r.preferences.every(nonempty));
  let prev=100;
  for(const row of r.ranked) {
    assert(ids.includes(row.id) && integer(row.match,0,prev),'Порядок рейтинга или балл: '+row.id);
    assert(Array.isArray(row.reasons) && row.reasons.length>0 && row.reasons.every(nonempty),row.id+': reasons');
    prev=row.match;
  }
  assert.equal(JSON.stringify(r),JSON.stringify(quiz.score({...answers},ideas)),'Нестабильная оценка');
  assert.equal(JSON.stringify(r),JSON.stringify(quiz.score(answers,[...ideas].reverse())),'Зависимость от порядка идей');
  return r;
}
for(const t of quiz.personas) {
  const r=evaluate({...t.answers},10);
  const win=r.ranked[0];
  assert.equal(win.id,t.expectedWinner,t.name+': первый проект');
  assert.equal(r.archetype.id,t.expectedArchetype,t.name+': профиль');
  winners.add(win.id);types.add(r.archetype.id);
  console.log('  '+t.name+': '+win.id+' ('+win.match+'%), '+r.archetype.name);
}
assert.equal(winners.size,5,'Победители не различаются');
assert.equal(types.size,5,'Профили не различаются');
for(const a of [{},{[qs[0].id]:'invalid'},null]) {
  const r=quiz.score(a,ideas);
  assert(!r.answered && !r.ranked.length && r.archetype===null,'Ложная рекомендация без ответов');
}
let singles=0;
for(const q of qs) for(const o of q.options) {
  evaluate({[q.id]:o.id},1);
  singles++;
}
console.log('OK: 5 разных победителей, 5 профилей, '+singles+' единичных ответов, пропуски и пустой тест');
"""


def main():
    check(NODE, "Нужен Node.js в PATH")
    for name in SCRIPTS + ["index.html", "styles.css", DOC]:
        f = ROOT / name
        check(f.is_file() and f.read_text(encoding="utf-8-sig").strip(), "Нет файла или он пуст: " + name)
    check((ROOT / ".nojekyll").is_file(), "Нет .nojekyll")
    files = sorted(f for f in ROOT.rglob("*") if f.is_file() and
                   f.suffix.lower() in {".js", ".css", ".md", ".html"})
    for f in files:
        src = f.read_text(encoding="utf-8-sig")
        rel = f.relative_to(ROOT).as_posix()
        check(not re.search(r"[\u2013\u2014]|&(?:[mn]dash|#(?:8211|8212|x201[34]));", src, re.I),
              "Длинное тире: " + rel)
        if f.suffix.lower() == ".js":
            node("--check", rel)
            check(not re.search(r"\b(?:fetch|WebSocket|XMLHttpRequest|sendBeacon|import|EventSource)\s*\(", src),
                  "Динамическая загрузка: " + rel)
        if f.suffix.lower() == ".css":
            check(not re.search(r"@import\b|url\s*\(", src, re.I), "Ресурс CSS: " + rel)
    page = Boot()
    page.feed((ROOT / "index.html").read_text(encoding="utf-8-sig"))
    page.close()
    check(page.scripts == SCRIPTS and page.styles == ["styles.css"], "Неверные зависимости или их порядок")
    print("OK: HTML, локальные ресурсы, node --check, без длинных тире. Файлов:", len(files))
    print(node("-", source=DATA_CHECK))
    print("PASS: SaaS Picker")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
        sys.stderr.reconfigure(errors="replace")
    try:
        main()
    except (OSError, ValueError, subprocess.SubprocessError) as err:
        print("FAIL:", err, file=sys.stderr)
        sys.exit(1)
