"""Score diagrams a model made: python3 test/score.py KIT SKILL RUN_DIR...   (run outside any sandbox)
Each RUN_DIR holds out.html. Prints one row per run and saves RUN_DIR/rest.png and RUN_DIR/hover.png (1200 px wide)."""
import json, pathlib, re, subprocess, sys, tempfile
C = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
kit, skill = pathlib.Path(sys.argv[1]).resolve(), sys.argv[2]
checker = kit / "skills" / skill / "fill.py"
tmp = pathlib.Path(tempfile.mkdtemp())
# Headless Chrome skips the first draw, so focus and blur the system box first. Measures boxes that overlap, labels cut off, and wire labels that collide once the first part is hovered.
PROBE = """<script>setTimeout(()=>{const s=document.querySelector('.board .box[data-lane=system]')||document.querySelector('.box');s&&(s.focus(),s.blur())},900);setTimeout(()=>{const R=e=>e.getBoundingClientRect(),hit=(a,c,m)=>a.left<c.right-m&&c.left<a.right-m&&a.top<c.bottom-m&&c.top<a.bottom-m;
const bx=[...document.querySelectorAll('.box')].filter(b=>R(b).width);let ov=0;
for(let i=0;i<bx.length;i++)for(let j=i+1;j<bx.length;j++)if(!bx[i].contains(bx[j])&&!bx[j].contains(bx[i])&&hit(R(bx[i]),R(bx[j]),2))ov++;
const res={drawn:bx.length,overlaps:ov,height:document.documentElement.scrollHeight,wires:document.querySelectorAll('svg.wires path[marker-end]').length};
const t=document.querySelector('.parts .box')||bx[0];
if(HOVER&&t){t.focus();setTimeout(()=>{const L=[...document.querySelectorAll('.wire-label')].map(R);let n=0;
for(let i=0;i<L.length;i++){for(let j=i+1;j<L.length;j++)if(hit(L[i],L[j],0))n++;for(const b of bx)if(hit(L[i],R(b),2))n++}
res.labelHits=n;document.body.dataset.probe=JSON.stringify(res)},900)}else document.body.dataset.probe=JSON.stringify(res)},1500)</script>"""

def chrome(page, hover, *args):
  f = tmp / ("h.html" if hover else "r.html")
  f.write_text(page.replace("</body>", PROBE.replace("HOVER", str(hover).lower()) + "</body>"))
  return subprocess.run([C, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={tmp/'p'}",
                         "--virtual-time-budget=4000", *args, f.as_uri()], capture_output=True, text=True, errors="replace").stdout

print(f"{'run':14} check drawn/boxes edges wires overlaps labelHits plan sources")
for d in (pathlib.Path(a).resolve() for a in sys.argv[3:]):
  page = (d / "out.html").read_text() if (d / "out.html").exists() else ""
  m = re.search(r'id="diagram-data" type="application/json">\s*(.*?)\s*</script>', page, re.S)
  try: data = json.loads(m.group(1))
  except Exception: print(f"{d.name:14} no page or bad JSON"); continue
  (tmp / "d.json").write_text(json.dumps(data))
  fill = subprocess.run(["python3", checker, tmp / "d.json", tmp / "o.html"], capture_output=True, text=True) if checker.exists() else None
  row = {}
  for hover in (False, True):
    p = re.search(r'data-probe="([^"]*)"', chrome(page, hover, "--window-size=1200,900", "--dump-dom"))
    row.update(json.loads(p.group(1).replace("&quot;", '"')) if p else {})
    chrome(page, hover, f"--window-size=1200,{min(row.get('height', 900), 6000)}", f"--screenshot={d / ('hover' if hover else 'rest')}.png")
  print(f"{d.name:14} {'-' if fill is None else 'ok' if fill.returncode == 0 else 'FIX':5} {str(row.get('drawn', '?')) + '/' + str(len(data.get('nodes', []))):<11} {len(data.get('edges', [])):<5} "
        f"{row.get('wires', '?'):<5} {row.get('overlaps', '?'):<8} {row.get('labelHits', '-'):<9} {'yes' if data.get('plan') else '-':4} {len(data.get('sources', []))}")
