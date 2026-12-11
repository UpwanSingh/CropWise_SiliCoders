#!/usr/bin/env python3
"""Validate a locale file: every English key present, placeholders preserved. Usage: check-locale.py hi"""
import json, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
keys = json.load(open(root / "scripts/strings.en.json"))
lang = sys.argv[1]
d = json.load(open(root / f"src/locales/{lang}.json"))
ph = lambda s: sorted(re.findall(r"\{\w+\}", s))
missing = [k for k in keys if not d.get(k)]
bad = [k for k in keys if d.get(k) and ph(d[k]) != ph(k)]
print(f"{lang}: {len(keys) - len(missing)}/{len(keys)} translated, {len(missing)} missing, {len(bad)} placeholder errors")
for k in (missing + bad)[:20]:
    print("  -", k)
sys.exit(1 if missing or bad else 0)
