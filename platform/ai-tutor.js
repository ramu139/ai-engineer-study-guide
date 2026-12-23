/* Grounded AI Tutor: Offline Study Coach + Local Proxy + Gemini + OpenAI-Compatible */
(function () {
  "use strict";

  const STOP_WORDS = new Set([
    "the", "and", "for", "that", "this", "with", "what", "how", "why", "when", "where",
    "from", "into", "your", "about", "phase", "explain", "give", "make", "does", "have",
    "can", "will", "should", "would", "could", "are", "you", "they", "them", "some", "more",
    "very", "just", "like", "here", "then", "also", "been", "only", "much", "need"
  ]);

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter(t => t.length > 2 && !STOP_WORDS.has(t));
  }

  function chunkMarkdown(md, phaseTitle) {
    const parts = String(md || "").split(/(?=^##\s+)/m);
    return parts.map(p => {
      const heading = (p.match(/^##\s+(.+)$/m) || [null, phaseTitle])[1];
      return { heading: heading.trim(), body: p.replace(/^##\s+.+$/m, "").trim() };
    }).filter(c => c.body.length > 20);
  }

  function retrieveOffline(query, activePhase, allPhases) {
    const tokens = tokenize(query);
    const pool = activePhase ? [activePhase] : allPhases;
    const scored = [];

    for (const p of pool) {
      const chunks = chunkMarkdown(p.content, p.title);
      for (const ch of chunks) {
        const hay = (ch.heading + " " + ch.body).toLowerCase();
        let score = 0;
        for (const t of tokens) {
          if (ch.heading.toLowerCase().includes(t)) score += 5;
          const matches = hay.split(t).length - 1;
          score += Math.min(matches, 5);
        }
        if (score > 0) scored.push({ phase: p, heading: ch.heading, body: ch.body, score });
      }
    }

    // If no match inside active phase, search full guide
    if (!scored.length && activePhase) {
      return retrieveOffline(query, null, allPhases);
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 3);
  }

  function buildOfflineAnswer(query, activePhase, allPhases) {
    const q = query.toLowerCase();
    const p = activePhase;

    if (p && q.includes("quiz me")) {
      const qs = p.questions.slice(0, 3);
      if (qs.length) {
        return [
          `**Practice quiz — ${p.shortTitle}:**`,
          ...qs.map((item, i) => `${i + 1}. ${item.text}`),
          "",
          "Reply with your answers (or use the **Check yourself** box below the phase) and I'll compare them against the guide definitions."
        ].join("\n");
      }
    }

    if (p && (q.includes("pitfall") || q.includes("mistake"))) {
      const watchOuts = Array.from(p.content.matchAll(/\*\*Watch out[.:]?\*\*\s*(.+)/gi)).map(m => m[1].trim());
      if (watchOuts.length) {
        return [
          `**Key pitfalls to avoid in ${p.shortTitle}:**`,
          ...watchOuts.slice(0, 5).map(w => `- ${w}`),
          "",
          "Want to turn one of these into a test case or eval check?"
        ].join("\n");
      }
    }

    if (p && (q.includes("project plan") || q.includes("weekend plan"))) {
      const med = p.projects.find(pr => pr.level === "medium") || p.projects[0];
      if (med) {
        return [
          `**Weekend shipping plan — ${med.title}:**`,
          med.description ? `Goal: ${med.description}` : "",
          "1. **Friday night (2h):** Define input/output, success metric, and repo skeleton with tests.",
          "2. **Saturday morning (3h):** Build the smallest working happy path end-to-end.",
          "3. **Saturday afternoon (3h):** Add error handling, logging, and 5–10 real test inputs.",
          "4. **Sunday (3h):** Measure latency/cost/quality, write the 3-line ship log (problem → result → next), and push to GitHub.",
          "",
          "Click **Projects Lab** to log your repo link and measured result!"
        ].filter(Boolean).join("\n");
      }
    }

    if (p && q.includes("fde")) {
      return [
        `**FDE lens for ${p.shortTitle}:**`,
        `- **Customer value:** ${p.oneLiner || p.goal || "Connects AI capability to measurable workflow outcomes."}`,
        "- **Demo rule:** Show one real customer input, one failure case handled safely, and the cost/latency number.",
        "- **Handover artifacts:** Architecture note, `.env.example`, runbook for failures, and 5–10 eval examples the customer owns.",
        "",
        "Connect a live LLM key in **⚙ Settings** if you want custom mock-interview roleplay!"
      ].join("\n");
    }

    if (p && q.includes("explain this phase simply")) {
      const defs = (p.content.match(/^\*\*Definition[^*]*\*\*\s*(.+)$/gm) || []).slice(0, 3);
      return [
        `**${p.title} — Plain Summary**`,
        p.oneLiner ? `> ${p.oneLiner}` : "",
        p.goal ? `**Goal:** ${p.goal}` : "",
        defs.length ? "\n**Core definitions to nail first:**\n" + defs.map(d => `- ${d}`).join("\n") : "",
        `\nThis phase has **${p.diagramCount} diagrams**, **${p.projects.length} projects**, and **${p.questions.length} check-yourself questions**.`,
        "\n*(Running in zero-config Offline Study Coach mode — add a Gemini, OpenAI, or Ollama endpoint in ⚙ Settings for free-form AI tutoring!)*"
      ].filter(Boolean).join("\n");
    }

    const hits = retrieveOffline(query, activePhase, allPhases);
    if (!hits.length) {
      return "I couldn't find an exact match in the local study guide for that prompt. Try asking about a specific topic (e.g., *RAG reranking*, *HNSW*, *LoRA*, *circuit breaker*, *prompt injection*), or connect **Gemini / OpenAI / Ollama** in **⚙ Settings** for open-ended tutoring.";
    }

    const lines = [`**From the Study Guide (Offline RAG Coach):**`];
    for (const h of hits) {
      const snippet = h.body
        .replace(/```mermaid[\s\S]*?```/g, "[diagram]")
        .replace(/```[\s\S]*?```/g, "[code]")
        .replace(/^\|.*\|$/gm, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 340);
      lines.push(`\n**${h.phase.shortTitle} → ${h.heading}**\n${snippet}${h.body.length > 340 ? "…" : ""}`);
    }
    lines.push("\n*(Tip: Add a live API key or local server proxy in **⚙ Settings** for custom explanations, code reviews, and answer grading!)*");
    return lines.join("\n");
  }

  function buildSystemPrompt(activePhase) {
    const context = activePhase
      ? `The student is currently studying "${activePhase.title}".\n\nRelevant study guide content (truncated):\n---\n${activePhase.content.slice(0, 14000)}\n---`
      : "The student is browsing the AI Engineer Roadmap 2026 overview (Phases 0–17 + Capstone).";
    return [
      "You are an expert, encouraging AI Engineering & Forward Deployed Engineering (FDE) tutor inside the student's interactive learning platform.",
      "Explain concepts clearly with concrete examples, concise bullet points, and practical production trade-offs.",
      "When grading a student's answer, give: (1) Score out of 10, (2) What they got right, (3) Missing nuance or pitfall, (4) A crisp model answer.",
      "Ground your answers in the provided study guide content whenever relevant.",
      "",
      context
    ].join("\n");
  }

  async function callGemini(cfg, messages, systemPrompt) {
    const model = cfg.model || "gemini-2.5-flash";
    const key = (cfg.apiKey || "").trim();
    if (!key) throw new Error("Gemini API key is missing. Add it in Settings or switch to Offline / Local Proxy.");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const contents = messages.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }]
    }));
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.45, maxOutputTokens: 1200 }
      })
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Gemini error (${resp.status}): ${errText.slice(0, 220)}`);
    }
    const data = await resp.json();
    const out = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "";
    if (!out) throw new Error("Gemini returned an empty response.");
    return out;
  }

  async function callOpenAI(cfg, messages, systemPrompt) {
    const base = (cfg.baseUrl || "https://api.openai.com/v1").replace(/\/+$/, "");
    const model = cfg.model || "gpt-4o-mini";
    const headers = { "Content-Type": "application/json" };
    if (cfg.apiKey && cfg.apiKey.trim()) {
      headers["Authorization"] = `Bearer ${cfg.apiKey.trim()}`;
    }
    const resp = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.45,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map(m => ({ role: m.role, content: m.text }))
        ]
      })
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`API error (${resp.status}): ${errText.slice(0, 220)}`);
    }
    const data = await resp.json();
    const out = data?.choices?.[0]?.message?.content || "";
    if (!out) throw new Error("Provider returned an empty response.");
    return out;
  }

  async function callLocalProxy(cfg, messages, systemPrompt) {
    const resp = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system: systemPrompt,
        model: cfg.model || "",
        messages: messages.map(m => ({ role: m.role, content: m.text }))
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || `Proxy error (${resp.status}). Is start_platform.py running with an API key in .env?`);
    }
    return data.reply || "Empty response from proxy.";
  }

  async function ask({ cfg, query, history, activePhase, allPhases }) {
    if (!cfg || cfg.provider === "offline") {
      return { text: buildOfflineAnswer(query, activePhase, allPhases), mode: "offline" };
    }
    const systemPrompt = buildSystemPrompt(activePhase);
    const messages = [...history.slice(-8), { role: "user", text: query }];

    if (cfg.provider === "proxy") {
      const text = await callLocalProxy(cfg, messages, systemPrompt);
      return { text, mode: "proxy" };
    }
    if (cfg.provider === "gemini") {
      const text = await callGemini(cfg, messages, systemPrompt);
      return { text, mode: "gemini" };
    }
    if (cfg.provider === "openai") {
      const text = await callOpenAI(cfg, messages, systemPrompt);
      return { text, mode: "openai" };
    }
    return { text: buildOfflineAnswer(query, activePhase, allPhases), mode: "offline" };
  }

  window.AITutor = { ask, retrieveOffline };
})();
