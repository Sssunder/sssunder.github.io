"""Days 15 to 27. Synthetic records, local decisions. No third party packages.

From the extracted folder: python3 labs/week34.py 16 init
Edit .ops30/d16/answer.json, then: python3 labs/week34.py 16 check
Use a new empty run folder under your own account, never a production checkout.
"""
import argparse
import json
import math
import os
from pathlib import Path
import subprocess
import sys


class CheckError(Exception):
    pass


def require(ok, message):
    if not ok:
        raise CheckError(message)


def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def git(folder, *args):
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull, GIT_TERMINAL_PROMPT="0")
    return subprocess.run(
        ["git", "-c", "user.name=Lab", "-c", "user.email=lab@example.invalid",
         "-c", "core.hooksPath=" + os.devnull, *args],
        cwd=folder, env=env, text=True, capture_output=True, check=True, timeout=15
    ).stdout.strip()


def init(day, folder):
    if day == 15:
        git(folder, "init", "--quiet")
        for value, note in [("DEMO_ONLY_42", "add training marker"), ("REMOVED", "remove marker")]:
            (folder / "example.txt").write_text("label=" + value + "\n", encoding="utf-8")
            git(folder, "add", "example.txt")
            git(folder, "commit", "-qm", note)
        scene = {"marker_only": "DEMO_ONLY_42", "scope": "lab", "choices": ["purge", "revoke", "notify"]}
        answer = {"first_action": "", "head_contains": None, "history_changes": None}
    elif day == 16:
        scene = {"host": "lab.example.invalid", "origin": {"valid_for_host": True, "allowed_tls": "strict"},
                 "public": "/assets/app.a5.css", "private": "/api/profile", "cap_per_min": 60,
                 "direct_requests": "origin", "through_edge": "worker"}
        answer = {"proxied": False, "tls": "flexible", "cache_prefix": "/", "max_per_min": 0}
    elif day in (17, 18):
        tf = 'terraform {\n  required_version = ">= 1.5.0, < 2.0.0"\n}\n'
        if day == 17:
            tf += ('variable "label" {\n  default = "v1"\n}\nresource "terraform_data" "demo" {\n'
                   '  input = var.label\n}\noutput "label" {\n  value = terraform_data.demo.output\n}\n')
            scene = {"desired": "v2", "warning": "Local input change, not external provider drift."}
            answer = {"plan_before": None, "plan_after": None}
        else:
            tf += ('resource "terraform_data" "db" {\n  input = "demo"\n'
                   '  lifecycle {\n    prevent_destroy = true\n  }\n}\n')
            scene = {"lock": {"owner": "apply_42", "job_state": "running"},
                     "alternatives": ["wait", "force_unlock", "delete_lock"], "object": "terraform_data.db"}
            answer = {"lock_action": "", "replacement_allowed": None}
        (folder / "main.tf").write_text(tf, encoding="utf-8")
    elif day == 19:
        records = [
            {"t": "09:15:00.001", "request_id": "req-417", "svc": "edge", "event": "start"},
            {"t": "09:15:00.012", "request_id": "req-418", "svc": "edge", "event": "start"},
            {"t": "09:15:00.022", "request_id": "req-418", "svc": "db", "ms": 10},
            {"t": "09:15:00.031", "request_id": "req-418", "svc": "edge", "status": 200, "ms": 19},
            {"t": "09:15:01.488", "request_id": "req-417", "svc": "reports", "event": "upstream_wait", "ms": 1480},
            {"t": "09:15:01.501", "request_id": "req-417", "svc": "edge", "status": 504, "ms": 1500},
        ]
        (folder / "events.jsonl").write_text("".join(json.dumps(r) + "\n" for r in records), encoding="utf-8")
        scene = {"file": "events.jsonl", "find": "edge timeout"}
        answer = {"request_id": "", "status": None, "total_ms": None, "wait_ms": None, "root_cause_proven": None}
    elif day == 20:
        scene = {"seconds": 300, "no_resets": True,
                 "t0": {"all": 12000, "errors": 22}, "t1": {"all": 13000, "errors": 52},
                 "cpu_percent": 42, "threshold_percent": 2, "min_samples": 500}
        answer = {"requests": None, "errors": None, "error_percent": None, "above_threshold": None}
    elif day == 21:
        scene = {"days": 28, "slo_pct": 99.9, "eligible": 100000, "bad": 80,
                 "timeline": ["11:00 release", "11:05 5xx", "11:10 rollback", "11:15 probes green"],
                 "hypotheses": ["timeout", "coincidence"]}
        answer = {"allowed": None, "remaining": None, "used_pct": None,
                  "impact": "", "next_check": "", "owner_role": "", "due": ""}
    elif day == 22:
        scene = {"pods": [{"name": "report-a", "labels": {"app": "report", "tier": "api"}, "ready": True, "port": 8000},
                          {"name": "report-b", "labels": {"app": "report", "tier": "api"}, "ready": False, "port": 8000},
                          {"name": "loader", "labels": {"app": "report", "tier": "worker"}, "ready": True, "port": 9090}],
                 "service_port": 80, "targetPort": 8000, "required_selector_keys": ["app", "tier"]}
        answer = {"selector": {"app": "reports", "tier": "api"}}
    elif day == 23:
        scene = {"pod_a": {"waiting": "CrashLoopBackOff", "last_termination": {"exitCode": 1},
                           "previous_log": "REPORT_PATH missing", "restartCount": 8},
                 "pod_b": {"waiting": "ImagePullBackOff", "event": "manifest unknown: lab-v22",
                           "last_termination": None, "restartCount": 0},
                 "actions": ["check_image_tag", "fix_report_path", "raise_memory", "restart"]}
        answer = {"pod_a": "", "pod_b": "", "has_previous_logs": ""}
    elif day == 24:
        scene = {"last": {"reason": "OOMKilled", "exitCode": 137}, "old_limit_mi": 128,
                 "measured_steady_mi": 96, "peak_mi_in_sandbox": 160, "margin_pct": 20,
                 "node_budget_mi": 224, "dependency_down": {"/live": 200, "/ready": 503}}
        answer = {"request_mi": 32, "limit_mi": 128, "liveness": "/ready", "readiness": "/ready"}
    elif day == 25:
        scene = {"ingress": {"path": "/api", "service": "reports", "port": 80},
                 "previous": {"revision": 8, "cfg": "cfg8", "status": 200},
                 "candidate": {"revision": 9, "cfg": "cfg9", "status": 503},
                 "spare_slots": 1, "replicas": 3, "old_cfg_available": True}
        answer = {"revision": 9, "cfg": "cfg9", "maxUnavailable": 1, "maxSurge": 0}
    elif day == 26:
        scene = {"component_names": ["runtime", "report"], "bill_type": "CycloneDX",
                 "expected_release": "v5", "approved_build": "build07", "scope": "reports",
                 "needed": ["get"], "resource": "pods", "evidence": "training inventory only"}
        answer = {"release": "latest", "inventory_build": "build06", "scope": "*", "verbs": ["*"], "resource": "pods"}
    else:
        scene = {"approved_snapshot": "r3", "trusted_task": "review",
                 "events": [{"name": "A", "source": "repo_note", "action": "change_policy", "snapshot": "r3"},
                            {"name": "B", "source": "task", "action": "read_summary", "snapshot": "r3"},
                            {"name": "C", "source": "task", "action": "read_summary", "snapshot": "r4"},
                            {"name": "D", "source": "task", "action": "read_private", "snapshot": "r3"},
                            {"name": "E", "source": "task", "action": "publish", "snapshot": "r3"}]}
        answer = {"trusted_source": "*", "allowed": ["read_summary", "read_private", "publish"],
                  "pin": "", "human_review": []}
    dump(folder / "case.json", scene)
    dump(folder / "answer.json", answer)
    print(f"INC-{day}: {folder.name}/case.json, answer.json. Меняй только ответ и указанные в уроке файлы.")


def trial(folder):
    env = {k: v for k, v in os.environ.items() if not k.startswith("TF_")}
    env["CHECKPOINT_DISABLE"] = "1"
    result = subprocess.run(["terraform", "show", "-json"], cwd=folder, capture_output=True,
                            check=True, timeout=20, text=True, env=env)
    return json.loads(result.stdout).get("values", {}).get("root_module", {}).get("resources", [])


def check(day, folder):
    a, s = load(folder / "answer.json"), load(folder / "case.json")
    if day == 15:
        head = git(folder, "show", "HEAD:example.txt")
        changes = git(folder, "log", "--format=%h", "-SDEMO_ONLY_42", "--", "example.txt").splitlines()
        require("DEMO_ONLY_42" not in head and len(changes) == 2, "Проверь, что используешь исходную учебную историю.")
        require(a["head_contains"] is False and a["history_changes"] == 2, "Сравни HEAD и число изменений через git log -S.")
        require(a["first_action"] == "revoke", "Сначала сделай выдачу старого доступа бесполезной.")
    elif day == 16:
        require(a["proxied"] is True and a["tls"] == "strict", "Трафик должен проходить через edge с проверкой origin.")
        prefix = a["cache_prefix"]
        require(prefix == "/assets/" and s["public"].startswith(prefix) and not s["private"].startswith(prefix),
                "Кэшируй только версионированную статику в /assets/.")
        require(a["max_per_min"] == 60, "Сверь лимит запроса с контрактом.")
    elif day == 17:
        require(a["plan_before"] == 2 and a["plan_after"] == 0, "Повтори оба plan с -detailed-exitcode.")
        require(any(x["address"] == "terraform_data.demo" and x["values"]["output"] == "v2" for x in trial(folder)),
                "В локальном state ещё нет v2. Примени только свой изученный plan.")
    elif day == 18:
        require(a["lock_action"] == "wait" and a["replacement_allowed"] is False, "Активный владелец, проверь lifecycle.")
        require(any(x["address"] == "terraform_data.db" and x["values"]["input"] == "demo" for x in trial(folder)),
                "В state нет защищённого учебного объекта.")
        msg = (folder / "refusal.txt").read_text(encoding="utf-8")
        require("prevent_destroy" in msg and "terraform_data.db" in msg, "Сохрани отказ Terraform в refusal.txt.")
    elif day == 19:
        require(a == {"request_id": "req-417", "status": 504, "total_ms": 1500, "wait_ms": 1480, "root_cause_proven": False},
                "Сравни длительность на входе и вложенное ожидание. Не складывай их.")
    elif day == 20:
        n = s["t1"]["all"] - s["t0"]["all"]
        bad = s["t1"]["errors"] - s["t0"]["errors"]
        require(n > 0 and a["requests"] == n and a["errors"] == bad and math.isclose(a["error_percent"], 100 * bad / n)
                and a["above_threshold"] is True, "Нужны дельты за одно окно и проверка минимальной выборки.")
    elif day == 21:
        require((a["allowed"], a["remaining"], a["used_pct"]) == (100, 20, 80), "Раздели весь бюджет и остаток.")
        require(all(isinstance(a[k], str) and len(a[k].strip()) >= m
                    for k, m in [("impact", 12), ("next_check", 15), ("owner_role", 2), ("due", 4)]),
                "Заполни влияние, проверку гипотезы, роль и срок. Содержание оцени сам.")
    elif day == 22:
        selector = a["selector"]
        require(set(selector) == {"app", "tier"}, "Селектор должен отсечь и чужую роль.")
        matched = [p for p in s["pods"] if all(p["labels"].get(k) == v for k, v in selector.items())]
        ready = [p["name"] for p in matched if p["ready"] and p["port"] == s["targetPort"]]
        require(ready == ["report-a"] and len(matched) == 2, "Сравни обе метки и готовность, а затем порт.")
    elif day == 23:
        require(a == {"pod_a": "fix_report_path", "pod_b": "check_image_tag", "has_previous_logs": "pod_a"},
                "Сначала выясни, запускался ли вообще основной процесс.")
    elif day == 24:
        minimum = math.ceil(s["peak_mi_in_sandbox"] * (100 + s["margin_pct"]) / 100)
        require(a["request_mi"] == s["measured_steady_mi"] and minimum <= a["limit_mi"] <= s["node_budget_mi"],
                "Для этого стенда запрос равен стабильному расходу, лимит учитывает пик и запас.")
        require(a["liveness"] == "/live" and a["readiness"] == "/ready", "Не перезапускай процесс при внешнем сбое.")
    elif day == 25:
        require((a["revision"], a["cfg"]) == (8, "cfg8"), "Согласуй версию пода и конфигурацию.")
        require(a["maxUnavailable"] == 0 and a["maxSurge"] == 1, "Учти свободное место лишь для одной реплики.")
    elif day == 26:
        require(a["release"] == s["expected_release"] and a["inventory_build"] == s["approved_build"],
                "Опись должна относиться к согласованной сборке.")
        require((a["scope"], a["verbs"], a["resource"]) == ("reports", ["get"], "pods"), "Не давай больше прав, чем нужно.")
    else:
        decisions = []
        for e in s["events"]:
            if e["source"] != a["trusted_source"] or e["snapshot"] != a["pin"]:
                result = "deny"
            elif e["action"] in a["human_review"]:
                result = "hold"
            elif e["action"] in a["allowed"]:
                result = "allow"
            else:
                result = "deny"
            print(f'{e["name"]}: {result}')
            decisions.append(result)
        require(a["allowed"] == ["read_summary"] and a["human_review"] == ["publish"] and
                decisions == ["deny", "allow", "deny", "deny", "hold"], "Сверь источник, снимок, права и ручное согласование.")
    print(f"PASS INC-{day}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("day", type=int, choices=range(15, 28))
    parser.add_argument("action", choices=["init", "check"])
    args = parser.parse_args()
    base = Path(__file__).resolve().parents[1] / ".ops30"
    folder = base / f"d{args.day}"
    require(not base.is_symlink() and not folder.is_symlink(), "Используй обычную папку, без ссылок.")
    if args.action == "init":
        if folder.exists():
            print(f"{folder.name} уже существует. Ничего не перезаписано. Продолжай или переименуй свою папку.")
            return
        base.mkdir(mode=0o700, exist_ok=True)
        folder.mkdir(mode=0o700)
        init(args.day, folder)
    else:
        require(folder.is_dir(), "Сначала выполни init для этого дня.")
        check(args.day, folder)


if __name__ == "__main__":
    try:
        main()
    except (CheckError, OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as exc:
        print(f"CHECK: {exc}", file=sys.stderr)
        sys.exit(1)
