<h1 align="center">Content with a route.</h1>

<p align="center">
  A professional content model your own AI can read: what could serve your audience, where it could reach them, and how one piece could lead to the next.
</p>

## Start

Install the atlas:

```sh
git clone https://github.com/LeanOS-Technologies/content-atlas.git && cd content-atlas && python3 -m pip install openpyxl
```

Ask your agent for the first result:

```sh
claude "Read AGENTS.md. Our buyers are comparing us with two competitors. What content could help them decide?"
```

**Example output** (LeanOS's own content run):

```text
artifacts/leanos-content-possibilities-2026-12-01-r2/
├── possibilities.html     ← opens when the run finishes: 534 steps, 29 routes, 0 findings
├── possibilities.json
├── possibilities.xlsx
├── summary.md
├── routes.json
├── request.json
└── work-result.md
```

---

Your agent explains the content possibilities, writes them with their checked routes to `artifacts/<name>/` and opens the HTML result. With Codex, run the same request with `codex`; in Cursor, paste it into the agent chat. You need Python 3.10 or later.

> [!TIP]
> **Delete this README after cloning.** It is the GitHub marketing page, not part of the Content Atlas model. Your agent starts at [AGENTS.md](AGENTS.md); [PROFILE.md](PROFILE.md) explains the capability. Keep [LICENSE](LICENSE).

## Give your AI the field. Keep the decision.

You know your product. Content Atlas gives your agent the professional vocabulary and relationships to explore how content could help: reader states, audiences, formats, channels, surfaces, recipes and reuse transformations.

Programs enumerate what the declared model holds for your question and check the connections. Your agent explains the possibilities and their conditions. You choose what to make.

## Three ways in

| Your question | What you receive |
| --- | --- |
| [What could we do?](.claude/skills/resolve-possibilities/SKILL.md) | Content constructions, links and checked routes for your requirement. |
| [What do we already have?](.claude/skills/map-existing-content/SKILL.md) | Placements, coverage and mismatches, with the possibilities that start from existing pieces. |
| [Show me this part.](.claude/skills/filter-possibilities/SKILL.md) | A narrower result by channel, format, ownership, audience or fit, with the original kept. |

<details>
<summary><strong>More prompt examples</strong></summary>

**Explore existing content**

> Here are our blog posts, newsletter issues and case studies: [attach the pieces or an inventory]. Map whom they serve, what they cover and how they could connect or be reused.

**Narrow a result**

> From the result we just explored, show only written formats on channels we own. Keep the full result so I can return to it.

</details>

## A result you can inspect and reuse

| File | What you get |
| --- | --- |
| `possibilities.json` | The canonical result: constructions, links, routes, findings and the model rows they use. |
| `possibilities.xlsx` | The same sheets in a workbook for inspection. |
| `summary.md` | The request, sheet counts and findings. |
| `routes.json` | Your agent's composed routes, with their reasoning preserved. |

Results live in `artifacts/<name>/` in your clone. The repository delivers the reusable atlas; those files are the work you produce with it.

<details>
<summary><strong>For agents: iterate quickly, render the workbook once</strong></summary>

Use `--no-xlsx` for intermediate resolve, map, check and filter operations. The JSON and findings stay the same. A refresh removes an earlier workbook so it cannot be mistaken for the current result.

```sh
python tools/possibilities.py resolve contracts/examples/b2b-decision.resolve.json --no-xlsx
python tools/possibilities.py export-xlsx artifacts/b2b-decision
```

The final export reads the saved JSON without recomputing possibilities or route checks. Existing commands produce a workbook by default.

</details>

## Inside the atlas

| Layer | The question it answers |
| --- | --- |
| Enumerate | What states, audiences, formats, channels and surfaces exist in this model? |
| Combine | Which pairs fit, and at what grade? |
| Compose | Which recipes combine those choices, under what conditions? |
| Place | Where do content units sit, and what do they cover? |
| Amplify | Which format transformations and reuse relationships are declared? |

The source is [knowledge/model/](knowledge/model/). Your agent interprets the request, composes routes and explains why they fit. Programs enumerate, check and filter. Choosing priorities and producing the content stay with you and your writers.

<details>
<summary><strong>Open the operating files and checks</strong></summary>

- [AGENTS.md](AGENTS.md) — request routing and execution.
- [PROFILE.md](PROFILE.md) — capability, interfaces and boundaries.
- [INVARIANTS.md](INVARIANTS.md) — the properties a result must preserve.
- [Inputs](contracts/inputs.md) and [outputs](contracts/outputs.md) — request and result shapes.

`make check` confirms that derived data is current and that the model's spreadsheets and Markdown match its JSON source. It reports differences; it does not regenerate those files.

```sh
make check
make verify
python -m unittest discover -s tools -p 'test_*.py'
```

Fit grades describe declared relationships. They do not certify audience response or commercial results.

</details>

<details>
<summary><strong>Install into a virtual environment</strong></summary>

If `pip` refuses with `externally-managed-environment`, install `openpyxl` inside the clone instead, and open your agent in the activated shell:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install openpyxl
```

JSON-only operations use Python's standard library; the workbook needs `openpyxl`.

</details>

<details>
<summary><strong>Open the readable HTML result</strong></summary>

Your agent opens it at the end of the first run. To rebuild it later:

```sh
python3 tools/possibilities.py export-html artifacts/<name> --open
```

The reader is one self-contained HTML file with its data, styles, scripts and fonts; it opens locally without a server or internet connection. If no browser is available, the command keeps the file and prints its path. The reader does not accept a decision, upgrade evidence or publish anything.

</details>

<details>
<summary><strong>Generate the tool guide</strong></summary>

Run `python3 tools/model_view.py`; the guide is `view/index.html`. It reads the saved definitions and runs no venture work.

</details>

---

<p align="center">
  Put your own AI to work across the business.<br>
  <a href="https://www.leanos.tech/?src=atlas-readme#pricing">LeanOS founding tier</a>
</p>

<p align="center">
  <strong>The whole atlas. Free for personal use and inside your own business.</strong><br>
  You may not sell it, repackage it for sale, offer it as a service or include it in a paid product.<br>
  The work you produce with it is yours. <a href="LICENSE">Read the licence</a>.<br><br>
  Built by <a href="https://www.leanos.tech/?src=gh-content-atlas">LeanOS</a> · Operating with AI
</p>
