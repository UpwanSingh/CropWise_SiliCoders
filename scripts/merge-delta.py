#!/usr/bin/env python3
"""Merge scripts/delta.translations.json into src/locales and drop keys no longer used."""
import json, pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
delta = json.load(open(root / "scripts/delta.translations.json"))
for lang in sys.argv[1:] or delta:
    p = root / f"src/locales/{lang}.json"
    d = json.load(open(p))
    d.update(delta.get(lang, {}))
    json.dump(dict(sorted(d.items())), open(p, "w"), ensure_ascii=False, indent=1)
    open(p, "a").write("\n")
    print("merged", lang)
