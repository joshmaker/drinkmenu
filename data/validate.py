#!/usr/bin/env python3
"""Check data/cocktails.json before it ships. Exits non-zero on any error.

  python data/validate.py                      # compare ids against git HEAD, if available
  python data/validate.py --baseline-ref REF   # compare ids against another git commit (CI uses the last deployed one)
  python data/validate.py --baseline OLD.json  # compare ids against a specific file

Checks: every record has the required fields; ids are unique positive integers;
and no id from the baseline has disappeared (shared menu links depend on them).
Also checks the recipe modal's files, public/recipes/<id // 100>.json: every visible drink has
an entry, in the right file, and every entry has the fields the app reads.
"""
import re
import argparse
import json
import subprocess
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent / "cocktails.json"
RECIPES = Path(__file__).resolve().parent.parent / "public" / "recipes"
RECIPE_BUCKET = 100  # must match BUCKET in src/data/recipe.ts
RECIPE_FORMAT = 1
REQUIRED = {"id": int, "name": str, "method": str, "ingredients": list, "source": str}
OPTIONAL = {"category": str, "garnish": str, "glassware": str, "served_on": str, "hidden": bool}
INGREDIENT = {"quantity": str, "unit": str, "ingredient": str}


def load_baseline(path, ref="HEAD"):
    if path:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    try:
        root = subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=DATA.parent,
                              capture_output=True, text=True, check=True).stdout.strip()
        rel = DATA.relative_to(root).as_posix()
        out = subprocess.run(["git", "show", f"{ref}:{rel}"], cwd=root,
                             capture_output=True, text=True, check=True).stdout
        return json.loads(out)
    except (subprocess.CalledProcessError, FileNotFoundError, ValueError):
        return None  # not a git repo, or the file isn't committed yet


def validate(data, baseline):
    errors = []
    if not isinstance(data, list):
        return ["top level must be a list"]
    ids = {}
    for i, rec in enumerate(data):
        where = f"record {i} ({rec.get('name', '?')!r})"
        for field, typ in REQUIRED.items():
            if not isinstance(rec.get(field), typ) or isinstance(rec.get(field), bool) != (typ is bool):
                errors.append(f"{where}: missing or invalid {field!r}")
        for field, typ in OPTIONAL.items():
            if field in rec and not isinstance(rec[field], typ):
                errors.append(f"{where}: {field!r} should be {typ.__name__}")
        unknown = set(rec) - set(REQUIRED) - set(OPTIONAL)
        if unknown:
            errors.append(f"{where}: unknown fields {sorted(unknown)}")
        if not rec.get("name", "").strip():
            errors.append(f"{where}: empty name")
        if not rec.get("ingredients"):
            errors.append(f"{where}: no ingredients")
        for j, ing in enumerate(rec.get("ingredients") or []):
            for field, typ in INGREDIENT.items():
                if not isinstance(ing.get(field), typ):
                    errors.append(f"{where} ingredient {j}: missing or invalid {field!r}")
        rid = rec.get("id")
        if isinstance(rid, int) and not isinstance(rid, bool):
            if rid < 1:
                errors.append(f"{where}: id must be positive, got {rid}")
            if rid in ids:
                errors.append(f"{where}: duplicate id {rid} (also {ids[rid]!r})")
            ids[rid] = rec.get("name")

    if baseline is not None:
        old = {r["id"]: r.get("name") for r in baseline if isinstance(r.get("id"), int)}
        for rid in sorted(set(old) - set(ids)):
            errors.append(f"id {rid} ({old[rid]!r}) was removed; mark it \"hidden\": true instead")
    return errors


def _number(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def validate_recipes(data, directory=RECIPES):
    """Errors in the recipe files: missing entries, entries in the wrong file, bad fields."""
    errors = []
    known = {r["id"]: r for r in data if isinstance(r.get("id"), int)}
    seen = set()
    for path in sorted(directory.glob("*.json")):
        where = f"recipes/{path.name}"
        if not re.fullmatch(r"\d+\.json", path.name):
            errors.append(f"{where}: unexpected file")
            continue
        try:
            bucket = json.loads(path.read_text(encoding="utf-8"))
        except ValueError as e:
            errors.append(f"{where}: not JSON ({e})")
            continue
        if bucket.get("v") != RECIPE_FORMAT or not isinstance(bucket.get("recipes"), dict):
            errors.append(f"{where}: expected {{\"v\": {RECIPE_FORMAT}, \"recipes\": {{...}}}}")
            continue
        for key, rec in bucket["recipes"].items():
            at = f"{where} #{key}"
            if not key.isdigit() or int(key) not in known:
                errors.append(f"{at}: not a drink id")
                continue
            rid = int(key)
            seen.add(rid)
            if rid // RECIPE_BUCKET != int(path.stem):
                errors.append(f"{at}: belongs in {rid // RECIPE_BUCKET}.json")
            if not isinstance(rec.get("name"), str) or not rec["name"].strip():
                errors.append(f"{at}: missing name")
            if "glassware" in rec and not (isinstance(rec["glassware"], str) and rec["glassware"].strip()):
                errors.append(f"{at}: glassware, when present, must be a non-empty string")
            ings = rec.get("ingredients")
            if not isinstance(ings, list) or not ings:
                errors.append(f"{at}: no ingredients")
            for j, ing in enumerate(ings or []):
                if not isinstance(ing.get("name"), str) or ("amount" in ing and not _number(ing["amount"])) \
                        or any(k in ing and not isinstance(ing[k], str) for k in ("unit", "note")):
                    errors.append(f"{at} ingredient {j}: bad name, amount, unit or note")
            steps = rec.get("instructions")
            if steps is not None and (not isinstance(steps, list) or not steps
                                      or not all(isinstance(s, str) and s.strip() for s in steps)):
                errors.append(f"{at}: instructions, when present, must be non-empty strings")
            if not isinstance(rec.get("source"), dict) or not isinstance(rec["source"].get("name"), str):
                errors.append(f"{at}: missing source name")
            for v in rec.get("videos") or []:
                if not re.fullmatch(r"[\w-]{11}", str(v.get("id"))) or ("start" in v and not _number(v["start"])):
                    errors.append(f"{at}: bad video {v!r}")
    for rid, rec in sorted(known.items()):
        if not rec.get("hidden") and rid not in seen:
            errors.append(f"drink {rid} ({rec.get('name')!r}) has no recipe in recipes/{rid // RECIPE_BUCKET}.json")
    return errors


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    src = ap.add_mutually_exclusive_group()
    src.add_argument("--baseline", help="previous cocktails.json to compare ids against")
    src.add_argument("--baseline-ref", default="HEAD", help="git commit to compare ids against (default: HEAD)")
    args = ap.parse_args()
    data = json.loads(DATA.read_text(encoding="utf-8"))
    baseline = load_baseline(args.baseline, args.baseline_ref)
    errors = validate(data, baseline) + validate_recipes(data)
    hidden = sum(1 for r in data if r.get("hidden"))
    if errors:
        print(f"{len(errors)} error(s) in {DATA.name}:", *errors, sep="\n  ", file=sys.stderr)
        sys.exit(1)
    note = "no baseline to compare ids against" if baseline is None else f"all {len(baseline)} baseline ids present"
    print(f"ok: {len(data)} recipes ({hidden} hidden), ids 1..{max(r['id'] for r in data)}; {note}; "
          f"recipe files cover all {len(data) - hidden} visible drinks")


if __name__ == "__main__":
    main()
