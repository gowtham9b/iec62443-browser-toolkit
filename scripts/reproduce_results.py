#!/usr/bin/env python3
"""Recompute the paper's pilot results independently of the TypeScript app.

Reads the question matrix CSV and a project file, then prints Table I (maturity by group),
Table II (zone SL gaps) and Table III (critical open hazards).

Usage:
    python3 scripts/reproduce_results.py [project.json] [--check]

--check compares the output with the values reported in the paper and exits non-zero on mismatch.
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS = ROOT / "data" / "iec62443_question_matrix.csv"
DEFAULT_PROJECT = ROOT / "pilot" / "assembly-line-2.project.json"

GROUPS = [
    ("general", "General"),
    ("policies", "Policies and Procedures"),
    ("system", "System"),
    ("component", "Component"),
]
ASSET_OWNER_GROUPS = {"general", "policies", "system"}

PAPER = {
    "table1": {
        "General": (3, 1, 2, 66.7),
        "Policies and Procedures": (20, 8, 6, 55.0),
        "System": (55, 14, 20, 43.6),
        "Component": (29, 11, 9, 53.4),
        "Overall": (107, 34, 37, 49.1),
    },
    "asset_owner_scope": 47.4,
    "zones": {"Enterprise": (2, 2), "Site Business": (2, 2), "DMZ": (3, 2), "Operations": (3, 2), "Control": (3, 3)},
    "positive_gaps": 2,
    "hazards_total": 10,
    "hazards_open": 8,
    "hazards_mitigated": 2,
    "critical_total": 4,
    "critical_open": [
        ("Vendor remote access jump server", 4, 5, 20),
        ("Engineering workstation USB exposure", 4, 4, 16),
        ("Unpatched PLC firmware", 3, 5, 15),
        ("MES–OT integration", 3, 5, 15),
    ],
}


def maturity(question_ids: list[str], responses: dict) -> tuple[int, int, int, float | None]:
    answers = [responses.get(q, {}).get("answer") for q in question_ids]
    yes, partial, no = answers.count("yes"), answers.count("partial"), answers.count("no")
    n = yes + partial + no
    return n, yes, partial, (None if n == 0 else (yes + 0.5 * partial) / n * 100)


def band(score: int) -> str:
    return "Critical" if score >= 15 else "High" if score >= 8 else "Medium" if score >= 4 else "Low"


def compute(project: dict) -> dict:
    with QUESTIONS.open(newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    responses = project["responses"]

    table1 = {}
    for gid, label in GROUPS:
        table1[label] = maturity([r["id"] for r in rows if r["group"] == gid], responses)
    table1["Overall"] = maturity([r["id"] for r in rows], responses)
    asset_owner = maturity([r["id"] for r in rows if r["group"] in ASSET_OWNER_GROUPS], responses)

    zones = {z["name"]: (z["slT"], z["slA"]) for z in project["zones"]}
    risks = project["risks"]
    scored = [(r, r["likelihood"] * r["impact"]) for r in risks]
    critical_open = sorted(
        ((r["hazard"], r["likelihood"], r["impact"], s) for r, s in scored if r["status"] == "open" and band(s) == "Critical"),
        key=lambda h: (-h[3], -h[2]),
    )
    return {
        "table1": table1,
        "asset_owner_scope": asset_owner,
        "zones": zones,
        "positive_gaps": sum(1 for t, a in zones.values() if t - a > 0),
        "hazards_total": len(risks),
        "hazards_open": sum(1 for r in risks if r["status"] == "open"),
        "hazards_mitigated": sum(1 for r in risks if r["status"] == "mitigated"),
        "critical_total": sum(1 for _, s in scored if band(s) == "Critical"),
        "critical_open": critical_open,
    }


def fmt(value: float | None) -> str:
    return "-" if value is None else f"{value:.1f}"


def report(result: dict) -> None:
    print("TABLE I  Checklist maturity by assessment group")
    print(f"  {'Group':26s} {'n':>4s} {'Yes':>4s} {'Partial':>8s} {'Maturity (%)':>13s}")
    for label, (n, y, p, m) in result["table1"].items():
        print(f"  {label:26s} {n:4d} {y:4d} {p:8d} {fmt(m):>13s}")
    n, _, _, m = result["asset_owner_scope"]
    print(f"  Asset-owner scope (Parts 1-3, n={n}): {fmt(m)}%\n")

    print("TABLE II  Zone-level security target and achieved values")
    print(f"  {'Zone':16s} {'SL-T':>5s} {'SL-A':>5s} {'Gap':>5s}")
    for name, (t, a) in result["zones"].items():
        gap = t - a
        print(f"  {name:16s} {t:5d} {a:5d} {('+' if gap > 0 else '') + str(gap):>5s}")
    print(f"  Zones with positive gap: {result['positive_gaps']} of {len(result['zones'])}\n")

    print("TABLE III  Critical open hazards")
    print(f"  {'Hazard':40s} {'L':>2s} {'I':>2s} {'R':>3s}")
    for hazard, l, i, s in result["critical_open"]:
        print(f"  {hazard:40s} {l:2d} {i:2d} {s:3d}")
    print(
        f"  Hazards: {result['hazards_total']} total, {result['hazards_open']} open, "
        f"{result['hazards_mitigated']} mitigated, {result['critical_total']} critical"
    )


def check(result: dict) -> list[str]:
    errors = []
    for label, (n, y, p, m) in PAPER["table1"].items():
        got = result["table1"][label]
        if (got[0], got[1], got[2], round(got[3], 1)) != (n, y, p, m):
            errors.append(f"Table I {label}: expected {(n, y, p, m)}, got {got[:3] + (fmt(got[3]),)}")
    if round(result["asset_owner_scope"][3], 1) != PAPER["asset_owner_scope"]:
        errors.append(f"asset-owner scope: expected {PAPER['asset_owner_scope']}, got {fmt(result['asset_owner_scope'][3])}")
    if result["zones"] != PAPER["zones"]:
        errors.append(f"Table II zones: expected {PAPER['zones']}, got {result['zones']}")
    for key in ("positive_gaps", "hazards_total", "hazards_open", "hazards_mitigated", "critical_total", "critical_open"):
        if result[key] != PAPER[key]:
            errors.append(f"{key}: expected {PAPER[key]}, got {result[key]}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("project", nargs="?", type=Path, default=DEFAULT_PROJECT)
    parser.add_argument("--check", action="store_true", help="compare with the values reported in the paper")
    args = parser.parse_args()

    result = compute(json.loads(args.project.read_text(encoding="utf-8")))
    report(result)
    if args.check:
        errors = check(result)
        if errors:
            print("\nMISMATCH with paper:\n  " + "\n  ".join(errors), file=sys.stderr)
            return 1
        print("\nAll values match the paper.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
