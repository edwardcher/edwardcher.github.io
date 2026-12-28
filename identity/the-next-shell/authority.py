#!/usr/bin/env python3
"""One shell, three architectures. Follows delegated authority through an invented order service.

A simulation. It runs no exploit, opens no connection and says nothing about a real estate.
Every run starts with the same event: code execution inside order-service. The rules are:
  1. The attacker holds the identity of the process they are in.
  2. An action succeeds only if a held identity is granted it AND the network zone is reachable.
  3. Some actions yield further identities. Repeat until nothing new is gained.
  4. A patch ends execution. It does not cancel an identity that has already been taken.
     A taken identity is assumed usable from elsewhere until someone revokes it.
Usage: python3 authority.py [--json]      Compare with expected.json: python3 authority.py --check
"""
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent

def reach(model, arch):
    """Every action available and every identity held after the first shell."""
    a, held, done = model["architectures"][arch], {model["entry"]}, set()
    while True:
        granted = {x for i in held for x in (a[model["entry"]] if i == model["entry"] else model["grants"][i])}
        new = {x for x in granted if model["actions"][x]["zone"] in a["zones"]} - done
        if not new:
            return done, held
        done |= new
        held |= {i for x in new for i in model["actions"][x].get("yields", [])}

def run(model):
    out = {}
    for arch in model["architectures"]:
        done, held = reach(model, arch)
        pick = lambda kind: sorted(x for x in done if model["actions"][x]["severity"] == kind)
        out[arch] = {
            "business actions reachable": pick("business"),
            "designed actions reachable": pick("designed"),
            "identities taken": sorted(held - {model["entry"]}),
            "still live after": {
                name: sorted((held | {"execution"}) - set(stops)) for name, stops in model["responses"].items()},
        }
    return out

def table(model, result):
    for arch, r in result.items():
        a = model["architectures"][arch]
        print(f'{a["title"]}: {a["about"]}')
        print("  Business actions reachable:", ", ".join(r["business actions reachable"]) or "none")
        print("  Further identities taken:  ", ", ".join(r["identities taken"]) or "none")
        for name, live in r["still live after"].items():
            if name != "none":
                print(f'  Live after "{name}":', ", ".join(live) or "nothing")
        print()

if __name__ == "__main__":
    model = json.loads((HERE / "model.json").read_text())
    result = run(model)
    if "--check" in sys.argv:
        same = result == json.loads((HERE / "expected.json").read_text())
        print("Reproduced" if same else "Different from expected.json")
        sys.exit(0 if same else 1)
    print(json.dumps(result, indent=2)) if "--json" in sys.argv else table(model, result)
