# Improve a diagram skill with Haiku

For any skill or template in the kit. The bar: a fresh Haiku, pointed at the kit with no other context, makes a good page on its first try 9 times in 10. Everything below serves measuring that and closing the gap.

## Pick cases

Two real, public codebases per diagram type, read only and never run, shallow-cloned once to a scratch folder (`git clone --depth 1 --filter=blob:limit=1m`):

- **Small**: one app or service. Catches padding, made-up sections and wordiness.
- **Huge**: a famous platform with many services and data stores. Catches crowding, dropped pieces and wires nobody can follow.

Write one plain ask per case in the reader's words, shaped to the skill: "how X builds Y" for a flow or system, "what changed when X moved to Y" for before-after, a real dated project for a Gantt chart.

Tried and useful, with asks for `system-plan`:

| Size | Repo | Ask |
|---|---|---|
| Small | [Ice Cubes](https://github.com/Dimillian/IceCubesApp), a SwiftUI Mastodon client | What feeds the app, what's inside, what it serves |
| Huge | [X's recommendation algorithm](https://github.com/twitter/the-algorithm) | How the "For You" timeline is built, from the stores that feed it to the timeline served |

## Run blind

Copy the kit once per variant (`rsync -a --exclude .git`), change one thing in the copy, and give each Haiku its own empty output folder and only this prompt:

> Use the diagram kit at `<kit copy>` to explain, as a diagram, `<ask>`, from the code at `<repo>`. Use the kit's `<skill>` skill. Save the HTML as `<run>/out.html` and keep working files in that folder. Read only; modify nothing else. When done, reply with the file path, every file you read, and how many times you ran the skill's checker, if it has one.

Two Haikus per variant per case is enough to see a pattern; add more when two disagree. Haiku is cheap, your attention is not.

## Judge

`python3 test/score.py <kit copy> <skill> <run>...` renders each run, saves `rest.png` and `hover.png`, and prints a row of numbers: did the JSON pass the skill's checker, overlapping boxes, colliding labels, boxes, wires. Then look at every screenshot and read each Haiku's file list:

- Would a busy engineer get the system from this page in a minute?
- Is every piece the ask needs there, and nothing padding it out?
- Did it make anything up: a plan, sources, a caption about how the page was made?
- Did it read the kit's internals, or only the skill and its checker?
- Tokens per run: going down, or flat while the pages get better?

Keep the variant that wins and make it the base for the next change. Stop after three rounds without a clear win.

## What to change

- A mistake every Haiku makes belongs to the template or the checker, not the instructions: the page should lay out well whatever it's given, and the checker should catch what layout can't.
- The template takes any number of boxes and wires; a cap only makes Haiku drop real pieces. After a layout change, render 1 to 40 boxes a lane (`test/stress.py`, for system-plan) and score them too.
- A rule a script can check moves into the skill's checker (`fill.py`), which prints what to fix; it leaves SKILL.md.
- Instructions say what to do. A "never X" line often makes a small model do X.
- When a change works, delete the instruction it replaced. When it doesn't move anything, revert it. SKILL.md should get shorter over time.
- Everything Haiku reads costs its context on large codebases. Keep the skill's examples and tables to what changes the output.

Then copy the winner into `src/` or the skill's SKILL.md, build and run the checks in [SKILL.md](SKILL.md).
