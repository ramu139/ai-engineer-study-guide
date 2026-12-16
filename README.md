# AI Engineer Roadmap 2026 — Study Guide & Visual Lab

A complete, beginner-friendly guide to the **AI Engineer Roadmap 2026**. It includes every roadmap topic, a 2-month FDE + AI Engineer plan, all 31 LLMOps production topics, workflow diagrams, and an animated Visual Lab.

## Start here

- **[Study guide index](study-guide/README.md)** — start with Phase 0, or follow a learning path.
- **[Animated Visual Lab](study-guide/visual-lab.html)** — five playable workflows: RAG, gateway, agent, LLMOps lifecycle, and canary rollout.
- **[Topic coverage map](study-guide/topic-coverage.md)** — see where every roadmap topic and LLMOps topic is covered.
- **[2-month FDE + AI Engineer plan](fde-ai-engineer-2-month-plan.md)** — an 8-week compressed plan.

![Visual Lab preview](study-guide/visual-lab-preview.png)

## What is inside

| Item | Count |
|---|---|
| Roadmap phases | 17 (Phase 0–17) + Capstone |
| Numbered roadmap topics | 111, all with definitions and explanations |
| LLMOps production topics | 31, in Phase 12 (L01–L31) |
| Mermaid workflow diagrams | 72 |
| Animated flows in the Visual Lab | 5 |
| Projects | 3 per phase (Phase 17 practice projects are additions) |

## Open the Visual Lab

The lab is one HTML file with no dependencies. It works offline.

1. Download or clone this repository.
2. Open `study-guide/visual-lab.html` in any browser.
3. Or serve the folder locally:

```bash
python3 -m http.server 8000 --directory study-guide
```

Then open `http://localhost:8000` in a browser. `study-guide/index.html` sends you to the lab.

Controls: **Play/Pause**, **Next step**, **Reset**. Click any card to jump to that step. In the canary flow, switch between **Healthy release** and **Bad release** to see automatic rollback.

## Repository layout

```text
.
├── README.md                          # this page
├── fde-ai-engineer-2-month-plan.md    # 8-week FDE + AI Engineer plan
└── study-guide/
    ├── README.md                      # study guide index and learning paths
    ├── 00-mindset.md … 17-ethics-safety-governance.md
    ├── capstone.md                    # multi-LLM AI platform
    ├── 12-mlops-llmops.md             # roadmap MLOps + all 31 LLMOps production topics
    ├── topic-coverage.md              # coverage audit map
    ├── visual-lab.html                # animated flows (HTML/CSS/JS)
    ├── visual-lab-preview.png         # preview image
    └── index.html                     # opens the lab when served locally
```

## How to read

1. Read the phase file before you study that phase.
2. Read each definition first, then the explanation and the diagram.
3. Answer the "Check yourself" questions.
4. Do the three projects: Easy → Medium → Hard.
5. Keep one growing repository for all projects.

Mermaid diagrams render on GitHub and in most Markdown viewers (VS Code with a Mermaid extension, Obsidian, Typora, MkDocs). If your viewer shows the diagram code, use the Visual Lab for the animated version.

## Rewrite or extend the project

- **Guide pages:** plain Markdown. Edit any `study-guide/*.md` file. Diagrams are inside ` ```mermaid ` blocks.
- **Visual Lab:** one file, `study-guide/visual-lab.html`. The page structure is in the HTML panels, and the step text is in the `labs` object inside the `<script>` tag. There is no build step.
- **Coverage map:** update `study-guide/topic-coverage.md` when you add or rename a topic.
- **Git workflow:**

```bash
git checkout -b my-changes
# edit files
git add .
git commit -m "Describe your change"
git push
```

## License

MIT License. Copyright (c) 2026 ramu139. See [LICENSE](LICENSE).
