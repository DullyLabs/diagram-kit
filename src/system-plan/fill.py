"""Fill a template with your JSON and check it: python3 fill.py data.json out.html
Prints what to fix and writes nothing until the JSON is clean."""
import json, pathlib, sys
here = pathlib.Path(__file__).resolve().parent
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
try:
  data = json.loads(src.read_text())
except json.JSONDecodeError as e:
  sys.exit(f"{src}: not valid JSON at line {e.lineno}, column {e.colno}: {e.msg}")
fix = []
items = [("nodes", n) for n in data.get("nodes", [])] + [("edges", e) for e in data.get("edges", [])] + [("plan", p) for p in data.get("plan", [])]
for kind, it in items:
  name = it.get("label") or it.get("id") or "?"
  if not it.get("label"): fix.append(f"{kind}: {name} has no label")
  elif len(it["label"]) > 40: fix.append(f"{kind}: label over 40 characters: {it['label']}")
  if len(it.get("detail", "")) > 200: fix.append(f"{kind}: detail over 200 characters: {name}")
  if any(c in json.dumps(it) for c in "<`*"): fix.append(f"{kind}: plain text only, no HTML or markdown: {name}")
nodes = {n.get("id"): n for n in data.get("nodes", [])}
lane = {i: n.get("lane") for i, n in nodes.items()}
seen = set()
for e in data.get("edges", []):
  a, b = e.get("from"), e.get("to")
  for end in (a, b):
    if end not in nodes and end != "system": fix.append(f"edges: no node with id {end!r}")
  pair = frozenset((a, b))
  if pair in seen: fix.append(f"edges: {a} and {b} are joined twice; keep one and say both directions in its label")
  seen.add(pair)
  if {lane.get(a), lane.get(b)} == {"system", "part"}: fix.append(f"edges: drop {a} -> {b}; the system already holds its parts")
for l in sorted(set(lane.values()) - {"system", None}):
  sets = [n.get("group") for n in nodes.values() if n.get("lane") == l]
  shown = len({g for g in sets if g and sets.count(g) > 1}) + sum(1 for g in sets if not g or sets.count(g) < 2)
  if len(sets) > 8 and shown > 8: fix.append(f"nodes: lane {l} has {len(sets)} boxes; give each a `group`, with 2 to 6 group names in the lane, so the page can fold them")
wired = {e.get(k) for e in data.get("edges", []) for k in ("from", "to")}
for i, n in nodes.items():
  if i not in wired and n.get("lane") not in ("system", "part"): fix.append(f"nodes: {n.get('label', i)} has no edge; join it to what it touches or drop it")
if fix: sys.exit("Fix these, then run again:\n- " + "\n- ".join(fix))
out.write_text((here / "template.html").read_text().replace('{"title":"REPLACE_ME"}', json.dumps(data, ensure_ascii=False, indent=1), 1))
print(f"wrote {out}" + ("\nsources: keep only pages you opened while making this page" if data.get("sources") else ""))
