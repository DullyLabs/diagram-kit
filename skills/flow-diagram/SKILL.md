---
name: flow-diagram
description: Use when asked to explain how some code, job, process or pipeline works step by step, or for a flowchart, flow or pipeline diagram. Fills a hover-to-reveal HTML flow.
---

# Flow diagram

1. Read the code until you can tell it in 4–8 steps, in the order they happen.
2. Copy the template with one shell command. Never retype or rewrite it:
   `cp ~/.config/opencode/skills/flow-diagram/template.html ./<topic>-flow.html`
   (If your skills live elsewhere, use that folder.)
   No shell or file tools? Reply with only your JSON and tell the user to paste it over `{"title":"REPLACE_ME"}` in a copy of `template.html`.
3. In the copy, replace `{"title":"REPLACE_ME"}` with your JSON, shaped exactly like the example below. Change nothing else in the file.
4. Check before you finish:
   - valid JSON: double quotes, no trailing commas, no comments;
   - every box and arrow has a `label` (40 characters at most) and a `detail` (200 at most, split lines with `\n`);
   - plain text only: no HTML, no markdown, no backticks;
   - a name you are not sure of ends with `(guess)`.
5. Tell the user the file path and ask them to open it in a browser. You cannot open it yourself.

Write for a busy reader who must get up to speed: every word must help them understand the content, so cut anything else and never explain how to use the page. Name things a newcomer would know: no internal folder, project or tool names they'd have to look up. The title says plainly what the page covers; no teasers, puns or jokes.

## Fields

| Field | What to write |
|---|---|
| `title` | What the flow does, in under 8 words |
| `summary` | One sentence: what goes in and what comes out |
| `steps` | 4–8 items: `label` starts with a verb ("Check the order"), `detail` says what happens and why |
| `steps[].kind` | One of `fetch`, `check`, `change`, `save`, `send`, `stop`. Leave it out if unsure |
| `steps[].phase` | Optional stage name, the same on neighbouring steps ("Load", "Clean"); each stage gets its own tinted band |
| `steps[].left` | Optional, 0–3 `{label, detail}` beside the step: what a person does by hand, or what changes every run |
| `steps[].right` | Optional, 0–3 `{label, detail}` beside the step: tools, services, models or other teams it relies on |
| `sides` | Optional headings for those columns: `{left, right}`, such as "Crew by hand" |
| `steps[].arrow` | `{label, detail}`: what moves to the next step ("the cleaned rows"). Leave out on the last step |
| `steps[].branch` | At most one in the whole flow: `{label, detail, arrow}` for a side exit, like an error path |
| `steps[].parts` | Optional, on the 1–2 steps that need it: 2–4 smaller steps inside this one, `{label, detail}` |
| `steps[].risks` | Optional: what can go wrong at this step, `{label, detail}` |
| `steps[].work` | Optional jobs to do: `{label, detail, phase, owner, needs}`; `phase` is a name from `phases`; `needs` lists the labels of jobs that must finish first |
| `phases` | Optional, with jobs: `{label, when, detail}` in order, such as "Build", "Switch", "Clean up" |
| `footnote`, `sources` | Optional; leave out if unsure |
| `style` | Optional look tweaks: variables from the top of the template's `<style>`, such as `{"--radius": "8px", "--serif": "system-ui"}`. A colour set here applies in light and dark mode |

## Words

Plain words, not jargon:

| Say | Not |
|---|---|
| check | validate, assert |
| send | dispatch, emit, publish |
| save | persist, commit |
| fetch | retrieve, query, ingest |
| turn into | transform, map, serialize |
| keeps trying | retries with backoff |
| gives up | throws, fails fast |

## Example

<!-- example -->
```json
{
 "title": "Apollo 11 lunar landing sequence",
 "summary": "How Eagle descended from orbit to the surface, including the 1202 and 1201 program alarms and Armstrong's manual landing.",
 "sides": {"left": "Crew by hand", "right": "What the crew relies on"},
 "steps": [
  {"label": "Eagle undocks", "detail": "The lander leaves Columbia, the ship that stays in orbit.", "arrow": {"label": "Look it over", "detail": "Collins checks Eagle from Columbia's window."}, "kind": "send", "phase": "Leave orbit", "left": [{"label": "Turn Eagle around", "detail": "Armstrong turns Eagle so Collins can see its legs.\n\"The Eagle has wings.\""}], "right": [{"label": "Columbia", "detail": "Collins stays aboard in orbit and checks Eagle from its window before they part."}]},
  {"label": "Lower the orbit", "detail": "A 30-second burn behind the Moon.\nThe low point drops to about 15 km.", "arrow": {"label": "Coast down", "detail": "About an hour of falling, engine off."}, "kind": "change", "phase": "Leave orbit", "right": [{"label": "Mission Control", "detail": "Reads up the burn's numbers before Eagle goes behind the Moon, then hears how it went when Eagle comes back around."}]},
  {"label": "Powered descent", "detail": "The engine fires again to brake.\nTwelve minutes to the surface.", "arrow": {"label": "Computer falls behind", "detail": "A radar that isn't needed keeps sending it work."}, "kind": "change", "phase": "Descend", "parts": [{"label": "Brake", "detail": "The engine fires against the direction of travel to shed orbital speed."}, {"label": "Approach", "detail": "Eagle pitches upright, so the crew can see where they are heading."}, {"label": "Final descent", "detail": "The pilot picks the spot; the computer holds the rate of descent."}], "risks": [{"label": "Landing long", "detail": "Landmarks pass early.\nEagle will come down beyond the planned spot."}], "left": [{"label": "Start the landing program", "detail": "The crew keys program 63 into the computer, which runs the braking phase."}], "right": [{"label": "Mission Control", "detail": "Gives the go for powered descent.\nCollins relays it, because Eagle's radio keeps dropping out."}, {"label": "Landing radar", "detail": "Measures height and speed over the ground, so the computer can correct its estimate."}]},
  {"label": "1202 and 1201 alarms", "detail": "The computer is overloaded.\nIt drops minor jobs and keeps steering.\nMission Control says go.", "branch": {"label": "Abort to orbit", "detail": "Not taken.\nEagle would have climbed back to Columbia.", "arrow": {"label": "If steering stops", "detail": "A computer that stopped guiding meant an abort."}}, "arrow": {"label": "Keep going", "detail": "Eagle tips upright. The crew can see the ground."}, "kind": "check", "phase": "Descend", "left": [{"label": "Report the alarm", "detail": "Armstrong reads out the code: 1202.\nThe crew doesn't know what it means."}], "right": [{"label": "Mission Control", "detail": "Steve Bales and Jack Garman know the alarm is safe if it doesn't keep repeating.\nCapcom Charlie Duke says go."}, {"label": "Guidance computer", "detail": "Restarts, drops minor jobs and keeps steering."}]},
  {"label": "Armstrong takes over", "detail": "The autopilot is heading for a crater full of boulders.\nHe flies past it.", "arrow": {"label": "Find flat ground", "detail": "Low-fuel calls count down while he looks."}, "kind": "change", "phase": "Land", "risks": [{"label": "Fuel runs low", "detail": "Mission Control calls 60 seconds, then 30."}, {"label": "Dust hides the ground", "detail": "The engine blows dust across the surface in the last metres."}], "left": [{"label": "Armstrong flies by hand", "detail": "He switches the computer to semi-manual and steers past the boulders."}, {"label": "Aldrin calls out the numbers", "detail": "Height, speed and fuel, aloud, so Armstrong can keep looking outside."}], "right": [{"label": "Mission Control", "detail": "Calls the fuel left: 60 seconds, then 30."}]},
  {"label": "Eagle touches down", "detail": "Sea of Tranquility, 20:17 UTC.\nUnder a minute of fuel left.", "kind": "stop", "phase": "Land", "left": [{"label": "Engine off", "detail": "A probe under a leg touches the ground and the contact light comes on.\nArmstrong shuts the engine down."}], "right": [{"label": "Mission Control", "detail": "\"We copy you on the ground.\""}]}
 ],
 "sources": [
  {"label": "NASA · landing transcript", "url": "https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html"},
  {"label": "NASA · Apollo by the Numbers", "url": "https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf"}
 ]
}
```
<!-- /example -->
