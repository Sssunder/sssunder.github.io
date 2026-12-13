"""Private, local portfolio rehearsal. Standard library only."""
import argparse
import json
from pathlib import Path
import subprocess
import sys

home = Path(__file__).resolve().parent
proof = home / "proof"
template = {
    "scope": "local lab",
    "symptom": "",
    "proof_before": "",
    "hypothesis": "",
    "change": "",
    "proof_after": "",
    "rollback": "",
    "not_tested": "",
    "cv_line": "",
    "mock_why_no_restart": "",
    "mock_what_if_502": "",
    "mock_rollback_data": ""
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("action", choices=["init", "check"])
args = parser.parse_args()
try:
    if proof.is_symlink() or (proof / "review.json").is_symlink():
        raise ValueError("Используй обычную папку, без ссылок.")
    proof.mkdir(mode=0o700, exist_ok=True)
    file = proof / "review.json"
    if args.action == "init":
        if not file.exists():
            with file.open("x", encoding="utf-8") as out:
                json.dump(template, out, ensure_ascii=False, indent=2)
                out.write("\n")
        print("Заполни proof/review.json. Существующий файл сохранён.")
    else:
        data = json.loads(file.read_text(encoding="utf-8-sig"))
        if not isinstance(data, dict) or data.get("scope") != "local lab":
            raise ValueError("Сохрани учебный контекст local lab.")
        for field in template:
            if field == "scope":
                continue
            if not isinstance(data.get(field), str) or len(data[field].strip()) < 12:
                raise ValueError(f"Дополни поле {field}: минимум 12 символов.")
        if "503" not in data["proof_before"] or "200" not in data["proof_after"]:
            raise ValueError("Покажи код до исправления и после него.")
        if len(set(data.values())) != len(template):
            raise ValueError("Нужны разные наблюдения и ответы.")
        subprocess.run([sys.executable, "-B", "test_app.py"], cwd=home, check=True, timeout=30)
        print("PASS CAP-30: форма и тесты. Смысл ответов оцени вручную.")
except (OSError, ValueError, subprocess.SubprocessError) as exc:
    sys.exit(f"CHECK: {exc}")
