"""System plans from 1 to 40 boxes a lane, chained and flat parts, few and many wires, with and without groups:
python3 test/stress.py OUT_DIR  ->  OUT_DIR/<case>/out.html, then: python3 test/score.py . system-plan OUT_DIR/*"""
import json, pathlib, random, sys
root = pathlib.Path(__file__).resolve().parent.parent
template = (root / "skills/system-plan/template.html").read_text()
out = pathlib.Path(sys.argv[1])
random.seed(1)

def page(n, chain, extra, groups=0):
  lanes = {"feeds": n, "part": n, "serves": n, "stores": max(1, n // 2), "runs": min(n, 3), "checks": min(n, 3)}
  nodes = [{"id": "sys", "lane": "system", "label": "The system", "detail": "Holds every part."}]
  for lane, k in lanes.items():
    nodes += [{"id": f"{lane}{i}", "lane": lane, "label": f"{lane.title()} {i} with a longer name"[:40], "detail": "What it does.",
               **({"group": f"{lane.title()} set {i * groups // k + 1}"} if groups else {})} for i in range(k)]
  parts = [x["id"] for x in nodes if x["lane"] == "part"]
  edges = [{"from": parts[i], "to": parts[i + 1], "label": "passes work on"} for i in range(len(parts) - 1)] if chain else []
  for x in nodes:
    if x["lane"] in ("feeds", "runs"): edges.append({"from": x["id"], "to": random.choice(parts), "label": "sends data"})
    if x["lane"] in ("serves", "checks"): edges.append({"from": random.choice(parts), "to": x["id"], "label": "sends results"})
    if x["lane"] == "stores": edges.append({"from": random.choice(parts), "to": x["id"], "label": "reads and writes"})
  for _ in range(extra):
    a, b = random.sample(parts, 2) if len(parts) > 1 else (parts[0], "feeds0")
    if not any({e["from"], e["to"]} == {a, b} for e in edges): edges.append({"from": a, "to": b, "label": "also asks"})
  return {"title": f"{n} a lane, {'chained' if chain else 'flat'}{', in sets' if groups else ''}", "nodes": nodes, "edges": edges}

# The last two give every box a group: 8 a lane must stay flat, 40 a lane must fold to 5 boxes a lane.
for n, groups in ((1, 0), (3, 0), (8, 0), (20, 0), (40, 0), (8, 3), (40, 5)):
  for chain in (True, False):
    d = out / f"{n:02}-{'chain' if chain else 'flat'}{'-sets' if groups else ''}"
    d.mkdir(parents=True, exist_ok=True)
    (d / "out.html").write_text(template.replace('{"title":"REPLACE_ME"}', json.dumps(page(n, chain, n, groups)), 1))
print("wrote", out)
