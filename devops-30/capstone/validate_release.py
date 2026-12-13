"""Stand-alone check of a built-in local Terraform plan, no cloud access."""
import json
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent
try:
    subprocess.run([sys.executable, "-B", "test_app.py"], cwd=root, check=True, timeout=30)
    files = ("Dockerfile", "compose.yaml", "nginx.conf", "RUNBOOK.md", ".github/workflows/check.yml")
    if not all((root / name).is_file() and (root / name).stat().st_size for name in files):
        raise ValueError("Нужны все файлы стенда, включая скрытый каталог .github.")
    result = subprocess.run(["terraform", "show", "-json", "candidate.tfplan"], cwd=root / "infra",
                            capture_output=True, check=True, text=True, timeout=30)
    plan = json.loads(result.stdout)
    changes = [r for r in plan["resource_changes"] if r["change"]["actions"] != ["no-op"]]
    if len(changes) != 1 or changes[0]["address"] != "terraform_data.release":
        raise ValueError("Ожидалось ровно одно изменение учебной версии.")
    change = changes[0]["change"]
    if (change["actions"] != ["update"] or change["before"]["input"] != "report-v1"
            or change["after"]["input"] != "report-v2"):
        raise ValueError("Сверь предыдущую версию, новую и отсутствие удаления.")
    print("PASS CAP-29: local tests, one update, no delete. Hosted CI not tested.")
except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as exc:
    sys.exit(f"CHECK: {exc}")
