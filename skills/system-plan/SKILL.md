---
name: system-plan
description: Use when planning a large epic that reads from some systems, changes or builds one, and serves others, or when asked for a system context diagram. Fills an HTML diagram whose connections are faint at rest and light up, labelled, on hover, with a plain-language plan below.
---

# System plan

1. Read the system's README and docs, then grep its code for what crosses its edge: URLs, API keys, SDKs, sync, shared files. Each of those is a box. Stop reading once you can name every box.
2. Write `<name>.json`, shaped like the example below. This page and `fill.py` are all you use from the kit:
   - one `system` box, and in each other lane as many boxes as the ask needs;
   - an edge for each flow the reader must follow, parts included; join outside boxes to the part they touch, and write a two-way flow as one edge whose label says both ways;
   - every box has at least one edge;
   - in a lane with more than 8 boxes, give each box a `group`.
3. Run `python3 fill.py <name>.json <name>.html` with the `fill.py` in this skill's folder. It lists anything to fix; fix the JSON and rerun until it prints `wrote`.
4. Give the user the HTML path to open in a browser.

Write for a busy reader getting up to speed. The title names the subject plainly. Labels name the real thing in 40 characters or fewer; details are one or two plain sentences of 200 characters or fewer. Mark a name you are unsure of with `(guess)`. The `caption` gives the one fact about the subject that frames the page; `footnote` points to the code it came from; `sources` lists web pages you opened.

## Fields

| Field | What to write |
|---|---|
| `title` | The subject, in under 8 words |
| `summary` | One sentence: what the system does, or what the epic changes, and for whom |
| `nodes` | `{id, lane, label, detail}`; `id` is one lowercase word |
| `nodes[].lane` | `feeds` (systems it reads from), `system` (exactly one), `part` (services or steps inside it), `stores` (its databases, caches and queues), `serves` (who or what uses its output), `runs` (people who run it), `checks` (what shows it works) |
| `nodes[].group` | Only in a lane with more than 8 boxes: the kind of box it is ("Candidate sources", "Feature stores"), the same words on 2 or more boxes; 2 to 6 groups a lane. The page shows a group as one box that opens |
| `nodes[].status` | Only for a change: `new`, `changed` or `unsure` |
| `nodes[].risks` | Optional: `{label, detail}` for what can go wrong at this box |
| `edges` | `{from, to, label, detail}`; `label` says what moves ("orders, every hour") |
| `lanes` | A heading per lane saying what it is in this story: `{"feeds": "Where every answer starts", "serves": "Who waits on the totals"}` |
| `plan` | Only for an epic: 3–5 steps in order, `{label, detail, boxes}`, `boxes` being the node ids it touches. Add `phase`, `owner` and `needs` (labels of steps that finish first) for a plan people will build from |
| `phases` | With phased steps: `{label, when, detail}` in order |
| `eyebrow`, `caption`, `footnote`, `sources` | Optional |

Use plain words: "sends to", "reads from", "asks for", "copy of", "shows", "not sure yet".

## Example

<!-- example -->
```json
{
 "title": "Singapore water supply: plan to 2061",
 "eyebrow": "Singapore · water",
 "caption": "The 1962 Johor water agreement ends in 2061; Singapore's own sources must cover demand by then.",
 "summary": "Singapore turns used water and seawater into most of its supply, so by 2060 recycled and desalinated water can meet up to 85% of needs.",
 "lanes": {"runs": "Owner and price", "feeds": "Water sources", "system": "PUB water system", "serves": "Water users", "checks": "Quality checks"},
 "sources": [
  {"label": "MSE · water policy", "url": "https://www.mse.gov.sg/policies/water/"},
  {"label": "gov.sg · the 1962 Water Agreement", "url": "https://www.gov.sg/explainers/can-the-prices-in-the-1962-water-agreement-be-revised/"},
  {"label": "PUB · 2060 targets (2017)", "url": "https://www.nas.gov.sg/archivesonline/data/pdfdoc/20170220013/Press%20Statement%20on%20Water%20Price%20Revision_20Feb2017.pdf"},
  {"label": "PUB · deep tunnels, Dec 2025", "url": "https://www.pub.gov.sg/-/media/PUB/DTSS/PDF/DTSS2-Newsletter_Dec2025.pdf"},
  {"label": "PUB · 2024 and 2025 price rise", "url": "https://www.pub.gov.sg/Resources/News-Room/PressReleases/2023/09/Water-price-To-rise-from-April-2024-Government-to-provide-support"},
  {"label": "SFA · drinking water quality", "url": "https://sfa.gov.sg/food-retail/drinking-water-quality"}
 ],
 "nodes": [
  {"id": "pub", "lane": "runs", "label": "PUB", "detail": "The national water agency.\nIt plans, builds and runs every tap."},
  {"id": "price", "lane": "runs", "label": "Water price", "detail": "Up 20 cents a cubic metre in April 2024 and 30 more in April 2025, so each litre carries its real cost."},
  {"id": "rain", "lane": "feeds", "label": "Rain catchment", "detail": "About two-thirds of the land drains into reservoirs, through more than 8,000 km of drains and canals."},
  {"id": "johor", "lane": "feeds", "label": "Johor River (imported)", "detail": "The 1962 agreement lets Singapore draw up to 250 million gallons a day, at 3 sen per 1,000 gallons.", "risks": [{"label": "Agreement ends in 2061", "detail": "After that, the island's own taps must carry the load."}]},
  {"id": "sea", "lane": "feeds", "label": "Seawater", "detail": "Unlimited supply; desalination uses the most energy of the four sources."},
  {"id": "used", "lane": "feeds", "label": "Used water", "detail": "Used water from homes and industry is collected and reclaimed, not discharged."},
  {"id": "loop", "lane": "system", "label": "PUB water system", "detail": "Collects, treats, supplies and reclaims water across all four sources."},
  {"id": "tunnels", "lane": "part", "label": "Deep Tunnel Sewerage System", "status": "new", "detail": "Carry used water by gravity to the reclamation plants.\nPhase 2 was about 80% complete at the end of November 2025."},
  {"id": "newater", "lane": "part", "label": "NEWater factories", "detail": "Four factories clean reclaimed water until it is ultra-pure.\nUp to 55% of needs by 2060."},
  {"id": "desal", "lane": "part", "label": "Desalination plants", "detail": "Five plants today, a sixth being studied.\nUp to 30% of needs by 2060."},
  {"id": "reservoirs", "lane": "part", "label": "Reservoirs and waterworks", "detail": "Hold rain and imported water, then treat it to drinking standard."},
  {"id": "homes", "lane": "serves", "label": "Households", "detail": "About 45% of today's demand.\n141 litres a person a day in 2023."},
  {"id": "fabs", "lane": "serves", "label": "Industry, including wafer fabs", "detail": "About 55% of demand today, more than 60% by 2065.\nFabs are NEWater's biggest users."},
  {"id": "buyback", "lane": "serves", "label": "Johor (treated water sold back)", "detail": "Singapore usually sells back 16 million gallons of treated water a day, at 50 sen per 1,000 gallons."},
  {"id": "tests", "lane": "checks", "label": "Drinking-water tests", "detail": "Samples are tested against Singapore's drinking-water rules, which follow WHO guidelines."}
 ],
 "edges": [
  {"from": "pub", "to": "loop", "label": "Plans, builds and operates", "detail": "One agency owns the whole loop, from drain to tap."},
  {"from": "price", "to": "homes", "label": "Price per cubic metre", "detail": "Higher prices pay for the new plants and nudge use down."},
  {"from": "rain", "to": "reservoirs", "label": "Rainwater run-off", "detail": "Drains and canals steer rain into reservoirs."},
  {"from": "johor", "to": "reservoirs", "label": "Up to 250 million gallons a day", "detail": "Raw river water, under the 1962 agreement."},
  {"from": "sea", "to": "desal", "label": "Seawater", "detail": "Pumped in and pushed through membranes."},
  {"from": "used", "to": "tunnels", "label": "Used water from homes and industry", "detail": "Homes and factories alike."},
  {"from": "tunnels", "to": "newater", "label": "Used water, by gravity", "detail": "Cleaned first at the reclamation plants."},
  {"from": "newater", "to": "reservoirs", "label": "Added to reservoirs in dry periods", "detail": "NEWater is added to reservoirs when rain runs short."},
  {"from": "newater", "to": "fabs", "label": "Ultra-pure water", "detail": "Cleaner than tap water, which chipmaking needs."},
  {"from": "reservoirs", "to": "homes", "label": "Tap water", "detail": "Treated to drinking standard."},
  {"from": "desal", "to": "homes", "label": "Drinking water", "detail": "Joins the same pipes as reservoir water."},
  {"from": "loop", "to": "buyback", "label": "Treated water, sold back", "detail": "Johor may buy up to 2% of what Singapore draws."},
  {"from": "loop", "to": "tests", "label": "Samples from the network", "detail": "Checked against standards based on WHO guidelines."}
 ],
 "phases": [
  {"label": "Now", "when": "2024–2026", "detail": "Finish the tunnels, price water at its cost."},
  {"label": "By 2060", "detail": "Grow the taps that don't depend on rain or Johor."},
  {"label": "2061", "detail": "The Johor agreement ends."}
 ],
 "plan": [
  {"label": "Finish the deep tunnel system, phase 2", "detail": "Phase 2 was about 80% complete at 30 November 2025.", "boxes": ["tunnels", "used"], "phase": "Now", "owner": "PUB"},
  {"label": "Open Tuas Water Reclamation Plant", "detail": "Treats 650,000 cubic metres of used water from homes and 150,000 from industry a day.", "boxes": ["tunnels"], "phase": "Now", "owner": "PUB", "needs": ["Finish the deep tunnel system, phase 2"]},
  {"label": "Price water at its cost", "detail": "Up 20 cents a cubic metre in 2024 and 30 more in 2025.", "boxes": ["price", "homes"], "phase": "Now", "owner": "Government"},
  {"label": "Grow NEWater to 55%", "detail": "More reclaimed water, mostly for industry.", "boxes": ["newater", "fabs"], "phase": "By 2060", "owner": "PUB", "needs": ["Open Tuas Water Reclamation Plant"]},
  {"label": "Grow desalination to 30%", "detail": "A sixth plant is being studied.", "boxes": ["desal"], "phase": "By 2060", "owner": "PUB"},
  {"label": "Meet demand without Johor", "detail": "When the 1962 agreement ends, local sources must meet all demand.", "boxes": ["johor", "reservoirs"], "phase": "2061", "owner": "Government", "needs": ["Grow NEWater to 55%", "Grow desalination to 30%"]}
 ]
}
```
<!-- /example -->
