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
    if end not in nodes: fix.append(f"edges: no node with id {end!r}")
  pair = frozenset((a, b))
  if pair in seen: fix.append(f"edges: {a} and {b} are joined twice; keep one and say both directions in its label")
  seen.add(pair)
  if {lane.get(a), lane.get(b)} == {"system", "part"}: fix.append(f"edges: drop {a} -> {b}; the system already holds its parts")
wired = {e.get(k) for e in data.get("edges", []) for k in ("from", "to")}
for i, n in nodes.items():
  if i not in wired and n.get("lane") not in ("system", "part"): fix.append(f"nodes: {n.get('label', i)} has no edge; join it to what it touches or drop it")
if len(data.get("edges", [])) > 14: fix.append(f"edges: {len(data['edges'])} edges; keep the 14 that matter most")
for k in ("feeds", "part", "serves", "runs", "checks"):
  n = sum(v == k for v in lane.values())
  if n > 4: fix.append(f"nodes: {n} in lane {k}; at most 4, so merge or drop some")
if fix: sys.exit("Fix these, then run again:\n- " + "\n- ".join(fix))
out.write_text((here / "template.html").read_text().replace('{"title":"REPLACE_ME"}', json.dumps(data, ensure_ascii=False, indent=1), 1))
print(f"wrote {out}" + ("\nsources: keep only pages you opened while making this page" if data.get("sources") else ""))
