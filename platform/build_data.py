#!/usr/bin/env python3
"""Compile the AI Engineer Study Guide repository into platform/data.js."""

from __future__ import annotations

import json
import pathlib
import re
from datetime import datetime, timezone

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
GUIDE_DIR = REPO_ROOT / "study-guide"
OUT_JS = pathlib.Path(__file__).resolve().parent / "data.js"
OUT_JSON = pathlib.Path(__file__).resolve().parent / "data.json"

PHASE_FILES = [
    ("00-mindset.md", "phase-0", "0", "Mindset"),
    ("01-python.md", "phase-1", "1", "Python"),
    ("02-math.md", "phase-2", "2", "Math"),
    ("03-machine-learning.md", "phase-3", "3", "Machine Learning"),
    ("04-deep-learning.md", "phase-4", "4", "Deep Learning"),
    ("05-nlp-transformers.md", "phase-5", "5", "NLP & Transformers"),
    ("06-llm-engineering.md", "phase-6", "6", "LLM Engineering"),
    ("07-multi-llm-orchestration.md", "phase-7", "7", "Multi-LLM"),
    ("08-rag-vector-db.md", "phase-8", "8", "RAG & Vectors"),
    ("09-ai-agents.md", "phase-9", "9", "AI Agents"),
    ("10-fine-tuning.md", "phase-10", "10", "Fine-Tuning"),
    ("11-generative-ai.md", "phase-11", "11", "Generative AI"),
    ("12-mlops-llmops.md", "phase-12", "12", "MLOps & LLMOps"),
    ("13-system-design.md", "phase-13", "13", "System Design"),
    ("14-sql-databases.md", "phase-14", "14", "SQL & Databases"),
    ("15-quantization-optimization.md", "phase-15", "15", "Optimization"),
    ("16-reinforcement-learning.md", "phase-16", "16", "RL & Alignment"),
    ("17-ethics-safety-governance.md", "phase-17", "17", "Safety & Ethics"),
    ("capstone.md", "capstone", "C", "Capstone"),
]

TRACK_MAP = {
    "Product AI": ["phase-0", "phase-1", "phase-2", "phase-6", "phase-7", "phase-8", "phase-9", "phase-12", "phase-13", "capstone"],
    "ML Engineer": ["phase-0", "phase-1", "phase-2", "phase-3", "phase-4", "phase-5", "phase-10", "phase-15", "phase-16", "capstone"],
    "AI Architect": ["phase-0", "phase-1", "phase-6", "phase-7", "phase-8", "phase-9", "phase-12", "phase-13", "phase-14", "phase-15", "capstone"],
    "FDE + AI": ["phase-0", "phase-1", "phase-2", "phase-6", "phase-7", "phase-8", "phase-9", "phase-14", "phase-17", "phase-12", "phase-13", "capstone"],
    "Fresher": ["phase-1", "phase-2", "phase-3", "phase-4"],
    "Expert": ["phase-5", "phase-6", "phase-7", "phase-8"],
}

LAB_MAP = {
    "phase-6": ["gateway", "rag"],
    "phase-7": ["gateway"],
    "phase-8": ["rag"],
    "phase-9": ["agent"],
    "phase-12": ["lifecycle", "canary", "gateway", "agent", "rag"],
    "capstone": ["rag", "gateway", "agent", "lifecycle", "canary"],
}


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = re.sub(r"[`*_~]", "", s)
    s = re.sub(r"[^a-z0-9\s-]", "", s)
    s = re.sub(r"\s+", "-", s)
    s = re.sub(r"-+", "-", s).strip("-")
    return s or "section"


def strip_md_inline(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"[`*_]", "", text)
    return re.sub(r"\s+", " ", text).strip()


def extract_title(md: str, fallback: str) -> str:
    m = re.search(r"(?m)^#\s+(.+)$", md)
    return m.group(1).strip() if m else fallback


def extract_bold_field(md: str, prefix: str) -> str:
    pat = re.compile(rf"(?m)^\*\*{re.escape(prefix)}\*\*\s*(.+)$")
    m = pat.search(md)
    return strip_md_inline(m.group(1)) if m else ""


def extract_sections(md: str) -> list[dict]:
    sections = []
    # Ignore headings inside fenced code blocks
    in_code = False
    for line in md.splitlines():
        if line.strip().startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        m = re.match(r"^##\s+(.+)$", line)
        if not m:
            continue
        raw = m.group(1).strip()
        kind = "topic"
        if re.match(r"^L\d{2}\b", raw):
            kind = "llmops"
        elif re.match(r"^(Practice )?[Pp]rojects\b", raw):
            kind = "projects"
        elif re.match(r"^Check yourself\b", raw, re.I):
            kind = "quiz"
        sections.append({
            "id": slugify(raw),
            "title": raw,
            "kind": kind,
        })
    return sections


def extract_projects(md: str, phase_id: str, phase_num: str, phase_short: str) -> list[dict]:
    projects = []
    emoji_map = {"🟢": "easy", "🟡": "medium", "🔴": "hard"}
    idx = 0
    for line in md.splitlines():
        m = re.match(r"^-\s+(🟢|🟡|🔴)\s+\*\*([^*]+)\*\*\s*[–—-]?\s*(.*)$", line.strip())
        if not m:
            continue
        level = emoji_map[m.group(1)]
        title = strip_md_inline(m.group(2))
        desc = strip_md_inline(m.group(3))
        idx += 1
        projects.append({
            "id": f"{phase_id}-proj-{level}-{idx}",
            "phaseId": phase_id,
            "phaseNumber": phase_num,
            "phaseShort": phase_short,
            "level": level,
            "title": title,
            "description": desc,
        })
    return projects


def extract_questions(md: str, phase_id: str, phase_num: str, phase_short: str) -> list[dict]:
    m = re.search(r"(?ms)^## Check yourself\s*\n+(.*?)(?=^## |\Z)", md)
    if not m:
        return []
    questions = []
    for line in m.group(1).splitlines():
        qm = re.match(r"^\s*(\d+)\.\s+(.+)$", line)
        if qm:
            questions.append({
                "id": f"{phase_id}-q-{qm.group(1)}",
                "phaseId": phase_id,
                "phaseNumber": phase_num,
                "phaseShort": phase_short,
                "number": int(qm.group(1)),
                "text": strip_md_inline(qm.group(2)),
            })
    return questions


def extract_flashcards(md: str, phase_id: str, phase_num: str, phase_short: str) -> list[dict]:
    cards = []
    current_heading = phase_short
    in_code = False
    card_idx = 0

    for line in md.splitlines():
        if line.strip().startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        hm = re.match(r"^##\s+(.+)$", line)
        if hm:
            current_heading = strip_md_inline(hm.group(1))
            continue
        # Match **Definition: Term.** Body OR **Definition in one line:** Body OR **Definition.** Body
        dm = re.match(r"^\*\*Definition(?::\s*([^*.]+)| in one line)?[.:]?\*\*[.:]?\s*(.+)$", line.strip())
        if not dm:
            continue
        explicit_term = (dm.group(1) or "").strip()
        answer = strip_md_inline(dm.group(2))
        if len(answer) < 18:
            continue
        if explicit_term:
            term = explicit_term
        elif "in one line" in line[:30].lower():
            term = f"Phase {phase_num}: {phase_short}"
        else:
            term = re.sub(r"^\d+\.\d+\s+", "", current_heading)
            term = re.sub(r"^L\d{2}\.\s+", "", term)
        card_idx += 1
        cards.append({
            "id": f"{phase_id}-card-{card_idx}",
            "phaseId": phase_id,
            "phaseNumber": phase_num,
            "phaseShort": phase_short,
            "sectionId": slugify(current_heading),
            "front": term,
            "back": answer,
        })
    return cards


def parse_two_month_plan(path: pathlib.Path) -> list[dict]:
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8")
    weeks = []
    matches = list(re.finditer(r"(?m)^## (Week \d+[^—\n]*[—-]\s*.+)$", text))
    for i, m in enumerate(matches):
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[start:end].strip()
        # Trim trailing summary table section
        body = re.split(r"(?m)^## Summary table\b", body)[0].strip()
        heading = m.group(1).strip()
        num_match = re.search(r"Week (\d+)", heading)
        week_num = int(num_match.group(1)) if num_match else i + 1

        # Phases line
        phases_m = re.search(r"\*\*Phases:\*\*\s*(.+)", body)
        phases_label = phases_m.group(1).strip() if phases_m else ("Capstone" if "Capstone" in heading else "")

        # Extract phase IDs mentioned
        linked_phases = []
        if "Capstone" in phases_label or "Capstone" in heading:
            linked_phases.append("capstone")
        for pm in re.findall(r"\b(\d{1,2})\b", phases_label):
            pid = f"phase-{int(pm)}"
            if int(pm) <= 17 and pid not in linked_phases:
                linked_phases.append(pid)

        # Extract checkpoints
        checkpoints = []
        cm = re.search(r"(?ms)\*\*Checkpoints?\*\*:?\s*\n(.*?)(?=\n\*\*|\n###|\n---|\Z)", body)
        if cm:
            for cl in cm.group(1).splitlines():
                if cl.strip().startswith("- "):
                    checkpoints.append({
                        "id": f"w{week_num}-cp-{len(checkpoints) + 1}",
                        "text": strip_md_inline(cl.strip()[2:]),
                    })
        # Also catch inline checkpoint lines like **Checkpoint:** ...
        for icm in re.finditer(r"(?m)^\*\*Checkpoint:\*\*\s*(.+)$", body):
            checkpoints.append({
                "id": f"w{week_num}-cp-{len(checkpoints) + 1}",
                "text": strip_md_inline(icm.group(1)),
            })

        # Extract FDE lens
        fde_m = re.search(r"(?m)^\*\*FDE lens:\*\*\s*(.+)$", body)
        fde_lens = strip_md_inline(fde_m.group(1)) if fde_m else ""

        weeks.append({
            "id": f"week-{week_num}",
            "number": week_num,
            "title": heading,
            "phasesLabel": phases_label,
            "linkedPhases": linked_phases,
            "fdeLens": fde_lens,
            "checkpoints": checkpoints,
            "content": body,
        })
    return weeks


def parse_resources(readme_md: str) -> list[dict]:
    m = re.search(r"(?ms)^## Recommended resources\s*\n(.*?)(?=^## |\Z)", readme_md)
    if not m:
        return []
    items = []
    for line in m.group(1).splitlines():
        if not line.startswith("|") or "---" in line or "Topic" in line:
            continue
        parts = [p.strip() for p in line.strip("|").split("|")]
        if len(parts) >= 2:
            items.append({"topic": parts[0], "resource": parts[1]})
    return items


def build() -> dict:
    phases = []
    all_projects = []
    all_questions = []
    all_flashcards = []
    total_diagrams = 0
    total_llmops = 0

    for filename, phase_id, num_label, short_title in PHASE_FILES:
        path = GUIDE_DIR / filename
        if not path.exists():
            continue
        md = path.read_text(encoding="utf-8")
        title = extract_title(md, short_title)
        goal = extract_bold_field(md, "Goal:")
        one_liner = extract_bold_field(md, "Definition in one line:")
        sections = extract_sections(md)
        diagrams = len(re.findall(r"```mermaid", md))
        words = len(re.findall(r"\S+", re.sub(r"```mermaid.*?```", "", md, flags=re.S)))
        read_minutes = max(3, round(words / 200))

        projects = extract_projects(md, phase_id, num_label, short_title)
        questions = extract_questions(md, phase_id, num_label, short_title)
        flashcards = extract_flashcards(md, phase_id, num_label, short_title)

        total_diagrams += diagrams
        total_llmops += sum(1 for s in sections if s["kind"] == "llmops")

        tracks = [name for name, ids in TRACK_MAP.items() if phase_id in ids]

        phases.append({
            "id": phase_id,
            "filename": filename,
            "number": num_label,
            "title": title,
            "shortTitle": short_title,
            "goal": goal,
            "oneLiner": one_liner,
            "tracks": tracks,
            "labLinks": LAB_MAP.get(phase_id, []),
            "diagramCount": diagrams,
            "wordCount": words,
            "readMinutes": read_minutes,
            "sections": sections,
            "projects": projects,
            "questions": questions,
            "flashcardCount": len(flashcards),
            "content": md,
        })
        all_projects.extend(projects)
        all_questions.extend(questions)
        all_flashcards.extend(flashcards)

    readme_md = (GUIDE_DIR / "README.md").read_text(encoding="utf-8")
    coverage_md = (GUIDE_DIR / "topic-coverage.md").read_text(encoding="utf-8")
    weeks = parse_two_month_plan(REPO_ROOT / "fde-ai-engineer-2-month-plan.md")
    resources = parse_resources(readme_md)

    paths = [
        {"id": "product-ai", "name": "Product AI Engineer", "time": "6–9 months", "phases": TRACK_MAP["Product AI"], "summary": "Build user-facing LLM apps, RAG pipelines, agents, gateways, and production systems."},
        {"id": "fde-ai", "name": "FDE + AI Engineer", "time": "~10 months (or 8-week sprint)", "phases": TRACK_MAP["FDE + AI"], "summary": "Customer-facing delivery: discovery, rapid RAG/agent builds, SQL, safety, and handover."},
        {"id": "ml-engineer", "name": "ML Engineer", "time": "9–12 months", "phases": TRACK_MAP["ML Engineer"], "summary": "Deep foundations: math, classic ML, PyTorch, transformers, fine-tuning, and RLHF/DPO."},
        {"id": "ai-architect", "name": "AI Architect", "time": "6 months", "phases": TRACK_MAP["AI Architect"], "summary": "Systems focus: multi-LLM routing, RAG, databases, LLMOps, optimization, and design."},
        {"id": "fresher", "name": "Fresher Foundation", "time": "Start here", "phases": TRACK_MAP["Fresher"], "summary": "Python, math intuition, classic ML, and deep learning essentials from scratch."},
        {"id": "expert", "name": "Fast-Track Expert", "time": "Systems & LLMs", "phases": TRACK_MAP["Expert"], "summary": "Jump straight into transformers, LLM APIs, orchestration, and production RAG."},
    ]

    return {
        "meta": {
            "title": "AI Engineer Learning Platform",
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "phaseCount": len(phases),
            "topicCount": sum(sum(1 for s in p["sections"] if s["kind"] == "topic") for p in phases),
            "llmopsCount": total_llmops,
            "diagramCount": total_diagrams,
            "projectCount": len(all_projects),
            "questionCount": len(all_questions),
            "flashcardCount": len(all_flashcards),
            "weekCount": len(weeks),
        },
        "phases": phases,
        "projects": all_projects,
        "questions": all_questions,
        "flashcards": all_flashcards,
        "weeks": weeks,
        "paths": paths,
        "resources": resources,
        "coverageMarkdown": coverage_md,
        "fullPlanMarkdown": (REPO_ROOT / "fde-ai-engineer-2-month-plan.md").read_text(encoding="utf-8"),
    }


def main() -> None:
    data = build()
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    payload = "window.PLATFORM_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n"
    OUT_JS.write_text(payload, encoding="utf-8")
    m = data["meta"]
    print(
        f"Built {OUT_JS.name} ({OUT_JS.stat().st_size // 1024} KB): "
        f"{m['phaseCount']} phases, {m['topicCount']} topics, {m['llmopsCount']} LLMOps, "
        f"{m['diagramCount']} diagrams, {m['projectCount']} projects, "
        f"{m['questionCount']} quiz questions, {m['flashcardCount']} flashcards, "
        f"{m['weekCount']} sprint weeks."
    )


if __name__ == "__main__":
    main()
