#!/usr/bin/env python3
"""Convert the IEC 62443 question matrix (CSV) into the JSON used by the app.

Usage:
    python3 scripts/extract_questions.py           # regenerate src/data/questions.json
    python3 scripts/extract_questions.py --check   # fail if the JSON is out of date
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "iec62443_question_matrix.csv"
TARGET = ROOT / "src" / "data" / "questions.json"

QUESTION_SET_VERSION = "1.0.0"
GROUPS = ["general", "policies", "system", "component"]
GROUP_PREFIX = {"general": "GEN", "policies": "POL", "system": "SYS", "component": "CMP"}
REQUIRED_COLUMNS = ["id", "group", "part", "reference", "topic", "csf", "question"]
CSF_CATEGORY = re.compile(r"^(GV|ID|PR|DE|RS|RC)\.[A-Z]{2}$")


def load_rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        missing = [c for c in REQUIRED_COLUMNS if c not in (reader.fieldnames or [])]
        if missing:
            raise SystemExit(f"{path.name}: missing columns {missing}")
        return [{k: (v or "").strip() for k, v in row.items()} for row in reader]


def validate(rows: list[dict[str, str]]) -> list[str]:
    errors: list[str] = []
    seen: set[str] = set()
    for line, row in enumerate(rows, start=2):
        qid, group = row["id"], row["group"]
        if group not in GROUPS:
            errors.append(f"line {line}: unknown group '{group}'")
            continue
        if not re.fullmatch(rf"{GROUP_PREFIX[group]}-\d{{2}}", qid):
            errors.append(f"line {line}: id '{qid}' does not match group '{group}'")
        if qid in seen:
            errors.append(f"line {line}: duplicate id '{qid}'")
        seen.add(qid)
        for column in REQUIRED_COLUMNS:
            if not row[column]:
                errors.append(f"line {line}: empty '{column}'")
        for category in filter(None, row["csf"].split(";")):
            if not CSF_CATEGORY.match(category):
                errors.append(f"line {line}: invalid CSF category '{category}'")
    return errors


def build(rows: list[dict[str, str]], source_bytes: bytes) -> dict:
    questions = [
        {
            "id": row["id"],
            "group": row["group"],
            "part": row["part"],
            "reference": row["reference"],
            "topic": row["topic"],
            "csf": [c for c in row["csf"].split(";") if c],
            "text": row["question"],
        }
        for row in rows
    ]
    counts = {g: sum(1 for q in questions if q["group"] == g) for g in GROUPS}
    return {
        "version": QUESTION_SET_VERSION,
        "source": SOURCE.relative_to(ROOT).as_posix(),
        "sourceSha256": hashlib.sha256(source_bytes).hexdigest(),
        "counts": {**counts, "total": len(questions)},
        "questions": questions,
    }


def render(data: dict) -> str:
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="verify the generated JSON is current")
    args = parser.parse_args()

    rows = load_rows(SOURCE)
    errors = validate(rows)
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    output = render(build(rows, SOURCE.read_bytes()))
    if args.check:
        if not TARGET.exists() or TARGET.read_text(encoding="utf-8") != output:
            print(f"{TARGET.relative_to(ROOT)} is out of date; run: npm run extract", file=sys.stderr)
            return 1
        print(f"{TARGET.relative_to(ROOT)} is up to date ({len(rows)} questions)")
        return 0

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(output, encoding="utf-8")
    counts = json.loads(output)["counts"]
    print(f"wrote {TARGET.relative_to(ROOT)}: {counts}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
