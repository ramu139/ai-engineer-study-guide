/* AI Engineer Learning Platform — Core App Logic */
(function () {
  "use strict";

  const DATA = window.PLATFORM_DATA;
  const MD = window.MarkdownRenderer;
  const STORE_KEY = "ai_engineer_os_v1";
  const AI_KEY = "ai_engineer_os_ai_cfg_v1";

  const defaultState = () => ({
    completedPhases: {},   // { phaseId: timestamp }
    notes: {},             // { phaseId: string }
    projects: {},          // { projectId: { status, repo, problem, result, next } }
    checkpoints: {},       // { checkpointId: true }
    quiz: {},              // { questionId: { answer, confidence: 'got'|'partial'|'review' } }
    cards: {},             // { cardId: { reps, interval, ease, due } }
    selectedTrack: "all",  // 'all' | path.id
    lastPhaseId: "phase-0",
    streak: { count: 0, lastDate: "" },
    theme: "system",
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch (_) {
      return defaultState();
    }
  }

  function loadAICfg() {
    try {
      const raw = localStorage.getItem(AI_KEY);
      if (!raw) return { provider: "offline", baseUrl: "https://api.openai.com/v1", model: "gemini-2.5-flash", apiKey: "" };
      return JSON.parse(raw);
    } catch (_) {
      return { provider: "offline", baseUrl: "https://api.openai.com/v1", model: "gemini-2.5-flash", apiKey: "" };
    }
  }

  let state = loadState();
  let aiCfg = loadAICfg();
  let currentRoute = { view: "dashboard", param: "", anchor: "" };
  let tutorHistory = [];
  let flashcardSession = { phaseFilter: "due", queue: [], idx: 0, flipped: false };
  let projFilters = { search: "", level: "all", status: "all", phase: "all" };
  let quizFilters = { phase: "all", status: "all" };
  let searchFilter = "all";
  let editingProjectId = null;
  let scrollObserver = null;

  function saveState() {
    touchStreak();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) {}
    updateChromeStats();
  }

  function touchStreak() {
    const today = new Date().toISOString().slice(0, 10);
    if (state.streak.lastDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    state.streak.count = state.streak.lastDate === yesterday ? (state.streak.count || 0) + 1 : 1;
    state.streak.lastDate = today;
  }

  function isDarkTheme() {
    if (state.theme === "dark") return true;
    if (state.theme === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function applyTheme() {
    if (state.theme === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", state.theme);
    }
    document.querySelectorAll("#theme-segmented button").forEach(b => {
      b.classList.toggle("active", b.dataset.theme === state.theme);
    });
  }

  function toast(msg) {
    const host = document.getElementById("toast-host");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function activePhaseObj() {
    return currentRoute.view === "phase" ? DATA.phases.find(p => p.id === currentRoute.param) || null : null;
  }

  function trackPhaseSet() {
    if (state.selectedTrack === "all") return null;
    const path = DATA.paths.find(p => p.id === state.selectedTrack);
    return path ? new Set(path.phases) : null;
  }

  function computeMetrics() {
    const phasesDone = DATA.phases.filter(p => state.completedPhases[p.id]).length;
    const projsDone = DATA.projects.filter(p => (state.projects[p.id]?.status || "todo") === "done").length;
    const projsProg = DATA.projects.filter(p => (state.projects[p.id]?.status || "todo") === "progress").length;
    const quizGot = DATA.questions.filter(q => state.quiz[q.id]?.confidence === "got").length;
    const quizAnswered = DATA.questions.filter(q => state.quiz[q.id]?.answer?.trim() || state.quiz[q.id]?.confidence).length;
    const now = Date.now();
    const cardsDue = DATA.flashcards.filter(c => {
      const s = state.cards[c.id];
      return !s || s.due <= now;
    }).length;
    const cardsMastered = DATA.flashcards.filter(c => (state.cards[c.id]?.interval || 0) >= 6).length;
    const totalCp = DATA.weeks.reduce((sum, w) => sum + w.checkpoints.length, 0);
    const doneCp = DATA.weeks.reduce((sum, w) => sum + w.checkpoints.filter(cp => state.checkpoints[cp.id]).length, 0);

    const mastery = Math.round(
      (phasesDone / Math.max(1, DATA.phases.length)) * 45 +
      (projsDone / Math.max(1, DATA.projects.length)) * 30 +
      (quizGot / Math.max(1, DATA.questions.length)) * 15 +
      (cardsMastered / Math.max(1, DATA.flashcards.length)) * 10
    );

    return {
      phasesDone, projsDone, projsProg, quizGot, quizAnswered,
      cardsDue, cardsMastered, totalCp, doneCp, mastery: Math.min(100, mastery),
    };
  }

  function updateChromeStats() {
    const m = computeMetrics();
    document.getElementById("sidebar-mastery-pct").textContent = `${m.mastery}%`;
    const bar = document.getElementById("sidebar-mastery-bar");
    bar.value = m.mastery;
    document.getElementById("sidebar-phases-meta").textContent = `${m.phasesDone}/${DATA.phases.length} phases`;
    document.getElementById("sidebar-streak-meta").textContent = `${state.streak.count || 0}d streak`;
    document.getElementById("badge-projects").textContent = `${m.projsDone}/${DATA.projects.length}`;
    document.getElementById("badge-cards").textContent = `${m.cardsDue}`;
    document.getElementById("badge-quiz").textContent = `${m.quizGot}/${DATA.questions.length}`;

    const track = DATA.paths.find(p => p.id === state.selectedTrack);
    document.getElementById("sidebar-track-pill").textContent = track ? track.name.split(" ")[0] : "All";

    // Sidebar phase list
    const tSet = trackPhaseSet();
    const listEl = document.getElementById("phase-nav-list");
    listEl.innerHTML = DATA.phases.map(p => {
      const done = !!state.completedPhases[p.id];
      const active = currentRoute.view === "phase" && currentRoute.param === p.id;
      const dimmed = tSet && !tSet.has(p.id);
      return `
        <button type="button" class="phase-nav-btn ${active ? "active" : ""} ${done ? "done" : ""} ${dimmed ? "dimmed" : ""}" data-nav="phase" data-param="${p.id}">
          <span class="phase-num">${MD.escapeHtml(p.number)}</span>
          <span class="phase-nav-title">${MD.escapeHtml(p.shortTitle)}</span>
          ${done ? '<span class="phase-check" aria-label="completed">✓</span>' : ""}
        </button>
      `;
    }).join("");

    // Nav items active state
    document.querySelectorAll(".nav-item[data-nav]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.nav === currentRoute.view);
    });

    // Tutor context & mode badge
    const modeNames = {
      offline: "Offline Coach",
      proxy: "Secure Proxy",
      gemini: "Gemini Live",
      openai: "OpenAI-Compat",
    };
    document.getElementById("tutor-mode-badge").textContent = modeNames[aiCfg.provider] || "Offline Coach";
    const ap = activePhaseObj();
    document.getElementById("tutor-context-label").textContent = ap ? `Phase ${ap.number} · ${ap.shortTitle}` : "Full Roadmap";
  }

  function updateBreadcrumb() {
    const bc = document.getElementById("breadcrumb");
    const v = currentRoute.view;
    if (v === "dashboard") bc.textContent = "Dashboard";
    else if (v === "sprint") bc.innerHTML = "<span>Workspace /</span> 8-Week FDE Sprint";
    else if (v === "projects") bc.innerHTML = "<span>Workspace /</span> Projects Lab";
    else if (v === "flashcards") bc.innerHTML = "<span>Workspace /</span> SM-2 Flashcards";
    else if (v === "quiz") bc.innerHTML = "<span>Workspace /</span> Quiz Arena";
    else if (v === "lab") bc.innerHTML = "<span>Workspace /</span> Visual Lab";
    else if (v === "resources") bc.innerHTML = "<span>Workspace /</span> Resources & Coverage";
    else if (v === "phase") {
      const p = activePhaseObj();
      bc.innerHTML = p ? `<span>Curriculum /</span> ${MD.escapeHtml(p.number === "C" ? "Capstone" : "Phase " + p.number)} — ${MD.escapeHtml(p.shortTitle)}` : "Phase";
    }
  }

  function syncRingFallback(root) {
    if (CSS.supports && CSS.supports("width: attr(value type(<number>))")) return;
    root.querySelectorAll("progress.progress-ring").forEach(el => {
      el.style.setProperty("--value", el.getAttribute("value") || "0");
    });
  }

  function parseHash() {
    const raw = (location.hash || "#/dashboard").replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    const view = parts[0] || "dashboard";
    const allowed = new Set(["dashboard", "phase", "sprint", "projects", "flashcards", "quiz", "lab", "resources"]);
    if (!allowed.has(view)) return { view: "dashboard", param: "", anchor: "" };
    return { view, param: decodeURIComponent(parts[1] || ""), anchor: decodeURIComponent(parts[2] || "") };
  }

  function navigate(view, param = "", anchor = "") {
    const next = `#/${view}${param ? "/" + encodeURIComponent(param) : ""}${anchor ? "/" + encodeURIComponent(anchor) : ""}`;
    if (location.hash !== next) {
      location.hash = next;
    } else {
      handleRoute();
    }
    closeMobileSidebar();
  }

  function handleRoute() {
    if (scrollObserver) { scrollObserver.disconnect(); scrollObserver = null; }
    currentRoute = parseHash();
    if (currentRoute.view === "phase" && currentRoute.param) {
      const p = DATA.phases.find(x => x.id === currentRoute.param);
      if (p) { state.lastPhaseId = p.id; try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) {} }
    }
    updateChromeStats();
    updateBreadcrumb();

    const main = document.getElementById("main-content");
    if (currentRoute.view === "dashboard") renderDashboard(main);
    else if (currentRoute.view === "phase") renderPhase(main, currentRoute.param, currentRoute.anchor);
    else if (currentRoute.view === "sprint") renderSprint(main);
    else if (currentRoute.view === "projects") renderProjects(main);
    else if (currentRoute.view === "flashcards") renderFlashcards(main);
    else if (currentRoute.view === "quiz") renderQuiz(main);
    else if (currentRoute.view === "lab") renderLab(main, currentRoute.param || "rag");
    else if (currentRoute.view === "resources") renderResources(main, currentRoute.param);

    syncRingFallback(main);
    if (!currentRoute.anchor) window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* ---------------- DASHBOARD ---------------- */
  function renderDashboard(main) {
    const m = computeMetrics();
    const lastPhase = DATA.phases.find(p => p.id === state.lastPhaseId) || DATA.phases[0];
    const tSet = trackPhaseSet();
    const activeTrack = DATA.paths.find(p => p.id === state.selectedTrack);

    main.innerHTML = `
      <section class="hero-card">
        <div>
          <p class="eyebrow">AI Engineer Roadmap 2026 · Interactive OS</p>
          <h1>Learn, build, test, and ship one AI platform.</h1>
          <p>All ${DATA.meta.phaseCount} phases, ${DATA.meta.llmopsCount} LLMOps production topics, ${DATA.meta.diagramCount} workflow diagrams, ${DATA.meta.projectCount} projects, ${DATA.meta.flashcardCount} spaced-repetition flashcards, and a grounded AI Study Tutor — running completely locally.</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-accent" data-nav="phase" data-param="${lastPhase.id}">
              Continue: ${lastPhase.number === "C" ? "Capstone" : "Phase " + lastPhase.number} · ${MD.escapeHtml(lastPhase.shortTitle)} →
            </button>
            <button type="button" class="btn" data-nav="flashcards">Review ${m.cardsDue} Due Cards</button>
            <button type="button" class="btn" data-nav="sprint">8-Week Sprint (${m.doneCp}/${m.totalCp})</button>
          </div>
        </div>
        <div class="progress-ring-wrapper" aria-label="Overall roadmap mastery">
          <progress value="${m.mastery}" max="100" aria-label="Overall roadmap mastery ${m.mastery}%" class="progress-ring"></progress>
          <div class="progress-ring-content" aria-hidden="true">
            <strong>${m.mastery}%</strong>
            <small>Mastery</small>
          </div>
        </div>
      </section>

      <section class="kpi-grid" aria-label="Progress metrics">
        <div class="kpi-card">
          <div class="kpi-label">Phases Done</div>
          <div class="kpi-val">${m.phasesDone} / ${DATA.phases.length}</div>
          <div class="kpi-sub">${DATA.meta.topicCount + DATA.meta.llmopsCount} topics covered</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Projects Shipped</div>
          <div class="kpi-val">${m.projsDone} / ${DATA.projects.length}</div>
          <div class="kpi-sub">${m.projsProg} in progress</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Quiz Mastered</div>
          <div class="kpi-val">${m.quizGot} / ${DATA.questions.length}</div>
          <div class="kpi-sub">${m.quizAnswered} answered</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Cards Mastered</div>
          <div class="kpi-val">${m.cardsMastered} / ${DATA.flashcards.length}</div>
          <div class="kpi-sub">${m.cardsDue} due for review</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sprint Checks</div>
          <div class="kpi-val">${m.doneCp} / ${m.totalCp}</div>
          <div class="kpi-sub">${state.streak.count || 0}-day study streak</div>
        </div>
      </section>

      <div class="section-head">
        <h2>Learning Tracks</h2>
        <span class="muted tiny">Highlight the phases tailored to your target role</span>
      </div>
      <div class="track-strip" role="group" aria-label="Learning tracks">
        <button type="button" class="chip ${state.selectedTrack === "all" ? "active" : ""}" data-track="all">All Phases (19)</button>
        ${DATA.paths.map(p => `<button type="button" class="chip ${state.selectedTrack === p.id ? "active" : ""}" data-track="${p.id}">${MD.escapeHtml(p.name)}</button>`).join("")}
      </div>
      ${activeTrack ? `
        <div class="track-summary">
          <div><strong>${MD.escapeHtml(activeTrack.name)}</strong> (${MD.escapeHtml(activeTrack.time)}) — ${MD.escapeHtml(activeTrack.summary)}</div>
          <span class="phase-pill track">${activeTrack.phases.filter(id => state.completedPhases[id]).length}/${activeTrack.phases.length} complete</span>
        </div>
      ` : ""}

      <div class="section-head">
        <h2>Curriculum (Phase 0–17 + Capstone)</h2>
        <span class="muted tiny">Click any phase to read, trace diagrams, take notes, and self-test</span>
      </div>
      <div class="phase-grid">
        ${DATA.phases.map(p => {
          const done = !!state.completedPhases[p.id];
          const inTrack = !tSet || tSet.has(p.id);
          const pDone = p.projects.filter(pr => state.projects[pr.id]?.status === "done").length;
          return `
            <button type="button" class="phase-card ${done ? "done" : ""} ${!inTrack ? "dimmed" : ""}" data-nav="phase" data-param="${p.id}">
              <div class="phase-card-top">
                <span class="phase-pill ${done ? "done" : (tSet && inTrack ? "track" : "")}">
                  ${done ? "✓ Completed" : (p.number === "C" ? "Capstone" : `Phase ${p.number}`)}
                </span>
                <span class="muted tiny">${p.readMinutes} min</span>
              </div>
              <h3>${MD.escapeHtml(p.shortTitle)}</h3>
              <p>${MD.escapeHtml(p.oneLiner || p.goal)}</p>
              <div class="phase-card-meta">
                <span>${p.sections.filter(s => s.kind === "topic" || s.kind === "llmops").length} sections</span>
                <span>${p.diagramCount} diagrams</span>
                ${p.projects.length ? `<span>${pDone}/${p.projects.length} projects</span>` : ""}
                <span>${p.questions.length} Qs</span>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  /* ---------------- PHASE READER ---------------- */
  function renderPhase(main, phaseId, anchor) {
    const idx = DATA.phases.findIndex(p => p.id === phaseId);
    const p = DATA.phases[idx >= 0 ? idx : 0];
    const prev = idx > 0 ? DATA.phases[idx - 1] : null;
    const next = idx < DATA.phases.length - 1 ? DATA.phases[idx + 1] : null;
    const done = !!state.completedPhases[p.id];
    const note = state.notes[p.id] || "";

    const bodyHtml = MD.renderMarkdown(p.content);

    main.innerHTML = `
      <div class="reader-layout">
        <article class="reader-article">
          <header class="reader-banner">
            <div class="reader-banner-top">
              <div class="reader-badges">
                <span class="phase-pill ${done ? "done" : "track"}">${p.number === "C" ? "Capstone" : `Phase ${p.number}`}</span>
                <span class="reader-meta-pill">${p.readMinutes} min read</span>
                <span class="reader-meta-pill">${p.diagramCount} diagrams</span>
                <span class="reader-meta-pill">${p.flashcardCount} flashcards</span>
              </div>
              <button type="button" class="btn sm ${done ? "done-state" : "btn-accent"}" data-toggle-phase="${p.id}">
                ${done ? "✓ Completed" : "Mark Complete"}
              </button>
            </div>
            <h1 style="margin:6px 0 4px;font-size:clamp(1.6rem,3vw,2.15rem);letter-spacing:-0.025em;line-height:1.15;">${MD.escapeHtml(p.title)}</h1>
            ${p.oneLiner ? `<p class="reader-oneliner"><strong>One-line definition:</strong> ${MD.escapeHtml(p.oneLiner)}</p>` : ""}
            <div class="reader-actions">
              <button type="button" class="btn sm" data-tutor-ask="Explain this phase simply with a real-world analogy.">✦ Ask AI Tutor</button>
              <button type="button" class="btn sm" data-open-phase-cards="${p.id}">▤ Study ${p.flashcardCount} Flashcards</button>
              ${p.labLinks.length ? `<button type="button" class="btn sm" data-nav="lab" data-param="${p.labLinks[0]}">▶ Open Visual Lab (${p.labLinks[0]})</button>` : ""}
            </div>
          </header>

          <div class="md-body" id="reader-md-body">${bodyHtml}</div>

          ${p.projects.length ? `
            <section class="interactive-block" aria-label="Phase projects">
              <h3>Phase Projects — Track & Ship</h3>
              <div class="project-grid">
                ${p.projects.map(pr => renderProjectCardHtml(pr)).join("")}
              </div>
            </section>
          ` : ""}

          ${p.questions.length ? `
            <section class="interactive-block" aria-label="Interactive self-check quiz">
              <h3>Interactive Check Yourself (${p.questions.length} Questions)</h3>
              <p class="muted tiny" style="margin-top:-6px;">Draft your answer from memory before checking hints or grading with the AI Tutor.</p>
              <div class="quiz-list">
                ${p.questions.map(q => renderQuizCardHtml(q)).join("")}
              </div>
            </section>
          ` : ""}

          <section class="interactive-block" aria-label="Personal phase notes">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <h3 style="margin:0;">Your Personal Notes</h3>
              <span class="muted tiny" id="note-save-status">Saved locally</span>
            </div>
            <textarea class="notes-textarea" id="phase-notes-input" data-phase-id="${p.id}" placeholder="Capture insights, gotchas, commands, or your customer problem framing for ${MD.escapeHtml(p.shortTitle)}…">${MD.escapeHtml(note)}</textarea>
          </section>

          <nav class="phase-pager" aria-label="Phase pagination">
            ${prev ? `<button type="button" class="btn" data-nav="phase" data-param="${prev.id}">← ${MD.escapeHtml(prev.shortTitle)}</button>` : "<span></span>"}
            ${next ? `<button type="button" class="btn btn-accent" data-nav="phase" data-param="${next.id}">${MD.escapeHtml(next.shortTitle)} →</button>` : `<button type="button" class="btn btn-accent" data-nav="projects">Open Projects Lab →</button>`}
          </nav>
        </article>

        <aside class="toc-panel" aria-label="On this page">
          <h3>On this page</h3>
          <ul class="toc-list">
            ${p.sections.map(s => `<li><a href="#${s.id}" class="toc-link" data-toc-id="${s.id}">${MD.escapeHtml(s.title)}</a></li>`).join("")}
          </ul>
        </aside>
      </div>
    `;

    // Enhance Mermaid SVGs if online (offline fallback already rendered!)
    MD.enhanceMermaid(document.getElementById("reader-md-body"), isDarkTheme());

    // Scrollspy for TOC
    const headings = Array.from(main.querySelectorAll("#reader-md-body h2[id]"));
    if (headings.length && "IntersectionObserver" in window) {
      scrollObserver = new IntersectionObserver(entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!visible.length) return;
        const id = visible[0].target.id;
        main.querySelectorAll(".toc-link").forEach(l => l.classList.toggle("active", l.dataset.tocId === id));
      }, { rootMargin: "-70px 0px -70% 0px", threshold: 0 });
      headings.forEach(h => scrollObserver.observe(h));
    }

    if (anchor) {
      setTimeout(() => {
        const target = document.getElementById(anchor);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  }

  /* ---------------- 8-WEEK FDE SPRINT ---------------- */
  function renderSprint(main) {
    const m = computeMetrics();
    const pct = Math.round((m.doneCp / Math.max(1, m.totalCp)) * 100);
    main.innerHTML = `
      <div class="section-head" style="margin-top:0;">
        <div>
          <p class="eyebrow">2-Month Intensive Plan</p>
          <h1 style="margin:0;font-size:1.75rem;letter-spacing:-0.02em;">FDE + AI Engineer 8-Week Sprint</h1>
          <p class="muted" style="margin:4px 0 0;">Build one growing repo every week. Ship thin vertical slices and finish with a deployable Capstone + handover pack.</p>
        </div>
        <div style="min-width:200px;">
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:5px;">
            <span>Checkpoints</span><strong>${m.doneCp}/${m.totalCp} (${pct}%)</strong>
          </div>
          <progress class="pbar amber" value="${pct}" max="100" aria-label="Sprint completion"></progress>
        </div>
      </div>

      <div class="sprint-grid">
        ${DATA.weeks.map(w => {
          const wDone = w.checkpoints.filter(c => state.checkpoints[c.id]).length;
          return `
            <article class="week-card">
              <div class="week-head">
                <div>
                  <span class="phase-pill ${wDone === w.checkpoints.length && w.checkpoints.length ? "done" : "track"}">${MD.escapeHtml(w.phasesLabel || "Sprint")}</span>
                  <h3 style="margin-top:6px;">${MD.escapeHtml(w.title)}</h3>
                </div>
                <span class="muted tiny">${wDone}/${w.checkpoints.length} checkpoints</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                ${w.linkedPhases.map(pid => {
                  const p = DATA.phases.find(x => x.id === pid);
                  return p ? `<button type="button" class="chip" data-nav="phase" data-param="${pid}">Open ${p.number === "C" ? "Capstone" : "Phase " + p.number}: ${MD.escapeHtml(p.shortTitle)}</button>` : "";
                }).join("")}
              </div>
              ${w.fdeLens ? `<div class="fde-callout"><strong>FDE Lens:</strong> ${MD.escapeHtml(w.fdeLens)}</div>` : ""}
              <ul class="checkpoint-list">
                ${w.checkpoints.map(cp => `
                  <li class="checkpoint-item">
                    <label>
                      <input type="checkbox" data-checkpoint="${cp.id}" ${state.checkpoints[cp.id] ? "checked" : ""}>
                      <span>${MD.escapeHtml(cp.text)}</span>
                    </label>
                  </li>
                `).join("")}
              </ul>
            </article>
          `;
        }).join("")}
      </div>

      <details class="interactive-block" style="margin-top:20px;">
        <summary style="cursor:pointer;font-weight:800;">View full 2-month plan reference Markdown</summary>
        <div class="md-body" style="margin-top:12px;">${MD.renderMarkdown(DATA.fullPlanMarkdown)}</div>
      </details>
    `;
  }

  /* ---------------- PROJECTS LAB ---------------- */
  function renderProjectCardHtml(pr) {
    const saved = state.projects[pr.id] || { status: "todo" };
    const statusLabel = saved.status === "done" ? "✓ Shipped" : saved.status === "progress" ? "In progress" : "To do";
    return `
      <button type="button" class="proj-card" data-open-project="${pr.id}">
        <div class="proj-card-head">
          <span class="level-badge ${pr.level}">${pr.level}</span>
          <span class="status-badge ${saved.status}">${statusLabel}</span>
        </div>
        <h3>${MD.escapeHtml(pr.title)}</h3>
        <p>${MD.escapeHtml(pr.description || "Open to log problem statement, measured result, and repo link.")}</p>
        <div class="proj-card-foot">
          <span>Phase ${MD.escapeHtml(pr.phaseNumber)} · ${MD.escapeHtml(pr.phaseShort)}</span>
          <span>${saved.repo ? "Repo linked ↗" : "Log progress →"}</span>
        </div>
      </button>
    `;
  }

  function renderProjects(main) {
    const filtered = DATA.projects.filter(pr => {
      const saved = state.projects[pr.id] || { status: "todo" };
      if (projFilters.level !== "all" && pr.level !== projFilters.level) return false;
      if (projFilters.status !== "all" && saved.status !== projFilters.status) return false;
      if (projFilters.phase !== "all" && pr.phaseId !== projFilters.phase) return false;
      if (projFilters.search) {
        const q = projFilters.search.toLowerCase();
        if (!`${pr.title} ${pr.description} ${pr.phaseShort}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const m = computeMetrics();
    main.innerHTML = `
      <div class="section-head" style="margin-top:0;">
        <div>
          <p class="eyebrow">Build To Learn</p>
          <h1 style="margin:0;font-size:1.75rem;">Projects Lab (${m.projsDone}/${DATA.projects.length} shipped)</h1>
          <p class="muted" style="margin:4px 0 0;">Click any project to log its 3-line shipping note: Problem → Measured result → What you'd change next.</p>
        </div>
        <button type="button" class="btn btn-accent sm" id="export-portfolio-btn">Export Portfolio Markdown</button>
      </div>

      <div class="filter-bar">
        <input type="search" id="proj-search" placeholder="Search projects…" value="${MD.escapeHtml(projFilters.search)}">
        <select id="proj-filter-level" aria-label="Filter by difficulty">
          <option value="all" ${projFilters.level === "all" ? "selected" : ""}>All levels</option>
          <option value="easy" ${projFilters.level === "easy" ? "selected" : ""}>Easy (18)</option>
          <option value="medium" ${projFilters.level === "medium" ? "selected" : ""}>Medium (18)</option>
          <option value="hard" ${projFilters.level === "hard" ? "selected" : ""}>Hard (18)</option>
        </select>
        <select id="proj-filter-status" aria-label="Filter by status">
          <option value="all" ${projFilters.status === "all" ? "selected" : ""}>All statuses</option>
          <option value="todo" ${projFilters.status === "todo" ? "selected" : ""}>To do</option>
          <option value="progress" ${projFilters.status === "progress" ? "selected" : ""}>In progress</option>
          <option value="done" ${projFilters.status === "done" ? "selected" : ""}>Shipped</option>
        </select>
        <select id="proj-filter-phase" aria-label="Filter by phase">
          <option value="all" ${projFilters.phase === "all" ? "selected" : ""}>All phases</option>
          ${DATA.phases.filter(p => p.projects.length).map(p => `<option value="${p.id}" ${projFilters.phase === p.id ? "selected" : ""}>Phase ${p.number}: ${MD.escapeHtml(p.shortTitle)}</option>`).join("")}
        </select>
        <span class="muted tiny">${filtered.length} shown</span>
      </div>

      <div class="project-grid">
        ${filtered.length ? filtered.map(renderProjectCardHtml).join("") : `<p class="muted">No projects match those filters.</p>`}
      </div>
    `;
  }

  function openProjectDialog(projectId) {
    const pr = DATA.projects.find(x => x.id === projectId);
    if (!pr) return;
    editingProjectId = projectId;
    const saved = state.projects[projectId] || {};
    document.getElementById("proj-dialog-level").textContent = pr.level;
    document.getElementById("proj-dialog-level").className = `level-badge ${pr.level}`;
    document.getElementById("proj-dialog-title").textContent = pr.title;
    document.getElementById("proj-dialog-desc").textContent = pr.description || `Phase ${pr.phaseNumber} — ${pr.phaseShort}`;
    document.getElementById("proj-status").value = saved.status || "todo";
    document.getElementById("proj-repo").value = saved.repo || "";
    document.getElementById("proj-problem").value = saved.problem || "";
    document.getElementById("proj-result").value = saved.result || "";
    document.getElementById("proj-next").value = saved.next || "";
    document.getElementById("proj-dialog").showModal();
  }

  function exportPortfolioMarkdown() {
    const shipped = DATA.projects.filter(pr => state.projects[pr.id]?.status === "done");
    const list = shipped.length ? shipped : DATA.projects.filter(pr => state.projects[pr.id]?.status === "progress");
    if (!list.length) {
      toast("Mark at least one project In Progress or Shipped first.");
      return;
    }
    const lines = [
      "# AI Engineer Portfolio — 2026 Roadmap",
      "",
      `Completed **${shipped.length}/${DATA.projects.length}** projects across the AI Engineer Roadmap.`,
      "",
    ];
    for (const pr of list) {
      const s = state.projects[pr.id] || {};
      lines.push(`## ${pr.title} (${pr.level.toUpperCase()} · Phase ${pr.phaseNumber})`);
      if (s.repo) lines.push(`- **Repo / Demo:** ${s.repo}`);
      if (s.problem) lines.push(`- **Problem:** ${s.problem}`);
      if (s.result) lines.push(`- **Measured result:** ${s.result}`);
      if (s.next) lines.push(`- **Next iteration:** ${s.next}`);
      lines.push("");
    }
    downloadText("ai-engineer-portfolio.md", lines.join("\n"), "text/markdown");
    toast("Exported ai-engineer-portfolio.md");
  }

  /* ---------------- FLASHCARDS (SM-2) ---------------- */
  function buildFlashcardQueue(filter) {
    const now = Date.now();
    let pool = DATA.flashcards.slice();
    if (filter === "due") {
      pool = pool.filter(c => !state.cards[c.id] || state.cards[c.id].due <= now);
    } else if (filter !== "all") {
      pool = pool.filter(c => c.phaseId === filter);
    }
    flashcardSession = { phaseFilter: filter, queue: pool, idx: 0, flipped: false };
  }

  function rateSM2(cardId, quality) {
    const prev = state.cards[cardId] || { reps: 0, interval: 0, ease: 2.5, due: 0 };
    let { reps, interval, ease } = prev;
    if (quality < 3) {
      reps = 0;
      interval = 0;
    } else {
      if (reps === 0) interval = 1;
      else if (reps === 1) interval = 3;
      else interval = Math.max(1, Math.round(interval * ease));
      if (quality === 5) interval = Math.round(interval * 1.3);
      reps += 1;
    }
    ease = Math.max(1.3, +(ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2));
    const dueMs = quality === 1 ? Date.now() + 60 * 1000 : Date.now() + interval * 86400000;
    state.cards[cardId] = { reps, interval, ease, due: dueMs };
    saveState();

    // Re-queue "Again" right away
    if (quality === 1) {
      const card = flashcardSession.queue[flashcardSession.idx];
      if (card) flashcardSession.queue.push(card);
    }
    flashcardSession.idx += 1;
    flashcardSession.flipped = false;
    renderFlashcards(document.getElementById("main-content"));
  }

  function renderFlashcards(main) {
    if (!flashcardSession.queue.length && flashcardSession.idx === 0) {
      buildFlashcardQueue(flashcardSession.phaseFilter);
    }
    const q = flashcardSession.queue;
    const done = flashcardSession.idx >= q.length;
    const card = !done ? q[flashcardSession.idx] : null;
    const m = computeMetrics();

    main.innerHTML = `
      <div class="section-head" style="margin-top:0;">
        <div>
          <p class="eyebrow">Spaced Repetition (SM-2)</p>
          <h1 style="margin:0;font-size:1.75rem;">Flashcards (${m.cardsMastered}/${DATA.flashcards.length} mastered)</h1>
        </div>
        <div class="filter-bar" style="margin:0;">
          <select id="card-deck-select" aria-label="Choose flashcard deck">
            <option value="due" ${flashcardSession.phaseFilter === "due" ? "selected" : ""}>Due today (${m.cardsDue})</option>
            <option value="all" ${flashcardSession.phaseFilter === "all" ? "selected" : ""}>All definitions (${DATA.flashcards.length})</option>
            ${DATA.phases.filter(p => p.flashcardCount > 0).map(p => `<option value="${p.id}" ${flashcardSession.phaseFilter === p.id ? "selected" : ""}>Phase ${p.number}: ${MD.escapeHtml(p.shortTitle)} (${p.flashcardCount})</option>`).join("")}
          </select>
          <button type="button" class="btn sm" id="shuffle-cards-btn">Shuffle</button>
        </div>
      </div>

      <div class="flashcard-stage">
        ${done ? `
          <div class="flashcard">
            <div class="flashcard-side">Session Complete</div>
            <div class="flashcard-text">${q.length ? `Nice work — you reviewed ${q.length} card${q.length === 1 ? "" : "s"}!` : "All caught up for today!"}</div>
            <p class="muted" style="margin-top:10px;">Pick another phase deck above or practice the full deck anytime.</p>
            <div style="display:flex;gap:8px;margin-top:16px;">
              <button type="button" class="btn btn-accent" id="study-all-cards-btn">Practice All (${DATA.flashcards.length})</button>
              <button type="button" class="btn" data-nav="quiz">Open Quiz Arena</button>
            </div>
          </div>
        ` : `
          <div class="flashcard-meta">
            <span>Card ${flashcardSession.idx + 1} of ${q.length}</span>
            <span>Phase ${MD.escapeHtml(card.phaseNumber)} · ${MD.escapeHtml(card.phaseShort)}</span>
          </div>
          <progress class="pbar" value="${flashcardSession.idx + 1}" max="${q.length}" style="margin-bottom:14px;"></progress>
          <button type="button" class="flashcard ${flashcardSession.flipped ? "flipped" : ""}" id="active-flashcard" aria-label="Flip flashcard">
            <span class="flashcard-side">${flashcardSession.flipped ? "Definition" : "Concept — Think First"}</span>
            <span class="flashcard-text">${MD.escapeHtml(flashcardSession.flipped ? card.back : card.front)}</span>
            <span class="flashcard-hint">${flashcardSession.flipped ? "Rate recall below (or press keys 1–4)" : "Click card or press Space to reveal"}</span>
          </button>
          ${flashcardSession.flipped ? `
            <div class="sm2-actions">
              <button type="button" class="sm2-btn again" data-sm2="1" data-card-id="${card.id}">Again <small>1 · 1 min</small></button>
              <button type="button" class="sm2-btn hard" data-sm2="3" data-card-id="${card.id}">Hard <small>2 · Soon</small></button>
              <button type="button" class="sm2-btn good" data-sm2="4" data-card-id="${card.id}">Good <small>3 · Normal</small></button>
              <button type="button" class="sm2-btn easy" data-sm2="5" data-card-id="${card.id}">Easy <small>4 · Later</small></button>
            </div>
          ` : ""}
        `}
      </div>
    `;
  }

  /* ---------------- QUIZ ARENA ---------------- */
  function renderQuizCardHtml(q) {
    const saved = state.quiz[q.id] || { answer: "", confidence: "" };
    const badge = saved.confidence === "got" ? `<span class="status-badge done">✓ Got it</span>` :
      saved.confidence === "partial" ? `<span class="status-badge progress">Partial</span>` :
      saved.confidence === "review" ? `<span class="level-badge hard">Review</span>` : "";
    return `
      <article class="quiz-card" data-quiz-id="${q.id}">
        <div class="quiz-card-head">
          <div>
            <span class="muted tiny">Phase ${MD.escapeHtml(q.phaseNumber)} · ${MD.escapeHtml(q.phaseShort)} · Q${q.number}</span>
            <h4>${MD.escapeHtml(q.text)}</h4>
          </div>
          ${badge}
        </div>
        <textarea data-quiz-input="${q.id}" placeholder="Write your own answer before revealing hints or grading…">${MD.escapeHtml(saved.answer || "")}</textarea>
        <div class="quiz-card-actions">
          <button type="button" class="chip ${saved.confidence === "got" ? "active" : ""}" data-quiz-conf="got" data-qid="${q.id}">Got it</button>
          <button type="button" class="chip ${saved.confidence === "partial" ? "active" : ""}" data-quiz-conf="partial" data-qid="${q.id}">Partial</button>
          <button type="button" class="chip ${saved.confidence === "review" ? "active" : ""}" data-quiz-conf="review" data-qid="${q.id}">Needs review</button>
          <div class="spacer"></div>
          <button type="button" class="btn sm" data-quiz-hint="${q.id}">Study Hint</button>
          <button type="button" class="btn sm btn-accent" data-quiz-grade="${q.id}">✦ Grade with AI</button>
        </div>
        <div class="quiz-hint-box" id="hint-${q.id}" hidden></div>
      </article>
    `;
  }

  function renderQuiz(main) {
    const filtered = DATA.questions.filter(q => {
      const s = state.quiz[q.id] || {};
      if (quizFilters.phase !== "all" && q.phaseId !== quizFilters.phase) return false;
      if (quizFilters.status === "unanswered" && (s.confidence || s.answer?.trim())) return false;
      if (quizFilters.status === "review" && s.confidence !== "review" && s.confidence !== "partial") return false;
      if (quizFilters.status === "got" && s.confidence !== "got") return false;
      return true;
    });
    const m = computeMetrics();
    main.innerHTML = `
      <div class="section-head" style="margin-top:0;">
        <div>
          <p class="eyebrow">Active Recall</p>
          <h1 style="margin:0;font-size:1.75rem;">Check Yourself Quiz Arena (${m.quizGot}/${DATA.questions.length} mastered)</h1>
        </div>
        <button type="button" class="btn btn-accent sm" id="random-quiz-btn">Pick Random Mock Question</button>
      </div>
      <div class="filter-bar">
        <select id="quiz-filter-phase" aria-label="Filter quiz by phase">
          <option value="all" ${quizFilters.phase === "all" ? "selected" : ""}>All phases (${DATA.questions.length})</option>
          ${DATA.phases.filter(p => p.questions.length).map(p => `<option value="${p.id}" ${quizFilters.phase === p.id ? "selected" : ""}>Phase ${p.number}: ${MD.escapeHtml(p.shortTitle)} (${p.questions.length})</option>`).join("")}
        </select>
        <select id="quiz-filter-status" aria-label="Filter quiz by confidence">
          <option value="all" ${quizFilters.status === "all" ? "selected" : ""}>All statuses</option>
          <option value="unanswered" ${quizFilters.status === "unanswered" ? "selected" : ""}>Unanswered</option>
          <option value="review" ${quizFilters.status === "review" ? "selected" : ""}>Needs review / Partial</option>
          <option value="got" ${quizFilters.status === "got" ? "selected" : ""}>Got it</option>
        </select>
        <span class="muted tiny">${filtered.length} questions</span>
      </div>
      <div class="quiz-list">
        ${filtered.slice(0, 60).map(renderQuizCardHtml).join("")}
        ${filtered.length > 60 ? `<p class="muted tiny">Showing first 60 of ${filtered.length} — filter by phase to focus.</p>` : ""}
      </div>
    `;
  }

  /* ---------------- VISUAL LAB ---------------- */
  function renderLab(main, tab) {
    const labs = [
      { id: "rag", label: "RAG Pipeline" },
      { id: "gateway", label: "Gateway & Fallback" },
      { id: "agent", label: "Agent Loop" },
      { id: "lifecycle", label: "LLMOps Lifecycle" },
      { id: "canary", label: "Canary Rollout" },
    ];
    const active = labs.some(l => l.id === tab) ? tab : "rag";
    main.innerHTML = `
      <div class="section-head" style="margin-top:0;">
        <div>
          <p class="eyebrow">Animated Workflows</p>
          <h1 style="margin:0;font-size:1.75rem;">Visual Lab</h1>
        </div>
        <a class="btn sm" href="../study-guide/visual-lab.html#${active}" target="_blank" rel="noopener">Open Standalone ↗</a>
      </div>
      <div class="underline-tabs" role="tablist" aria-label="Visual lab workflows">
        ${labs.map(l => `<button type="button" class="underline-tab" role="tab" aria-selected="${l.id === active}" data-nav="lab" data-param="${l.id}">${l.label}</button>`).join("")}
      </div>
      <div class="lab-embed-wrap">
        <iframe class="lab-embed-frame" src="../study-guide/visual-lab.html#${active}" title="AI Engineer Visual Lab — ${active}"></iframe>
      </div>
    `;
  }

  /* ---------------- RESOURCES & COVERAGE MAP ---------------- */
  function renderResources(main, subtab) {
    const tab = subtab === "coverage" ? "coverage" : "resources";
    main.innerHTML = `
      <div class="section-head" style="margin-top:0;">
        <div>
          <p class="eyebrow">Reference Library</p>
          <h1 style="margin:0;font-size:1.75rem;">Resources & Topic Coverage Map</h1>
        </div>
      </div>
      <div class="underline-tabs" role="tablist" aria-label="Reference views">
        <button type="button" class="underline-tab" role="tab" aria-selected="${tab === "resources"}" data-nav="resources" data-param="list">Recommended Resources</button>
        <button type="button" class="underline-tab" role="tab" aria-selected="${tab === "coverage"}" data-nav="resources" data-param="coverage">Full Coverage Audit</button>
      </div>
      ${tab === "resources" ? `
        <div class="resource-grid">
          ${DATA.resources.map(r => `<div class="resource-card"><strong>${MD.escapeHtml(r.topic)}</strong><span>${MD.escapeHtml(r.resource)}</span></div>`).join("")}
        </div>
      ` : `
        <article class="reader-article">
          <div class="md-body">${MD.renderMarkdown(DATA.coverageMarkdown)}</div>
        </article>
      `}
    `;
  }

  /* ---------------- GLOBAL SEARCH ---------------- */
  function buildSearchHits(query) {
    const q = query.trim().toLowerCase();
    const hits = [];
    const allow = type => searchFilter === "all" || searchFilter === type;

    if (allow("phase")) {
      for (const p of DATA.phases) {
        if (!q || `${p.title} ${p.oneLiner} ${p.goal}`.toLowerCase().includes(q)) {
          hits.push({ type: "Phase", title: p.title, sub: p.oneLiner || p.goal, view: "phase", param: p.id, anchor: "" });
        }
      }
    }
    if (allow("topic")) {
      for (const p of DATA.phases) {
        for (const s of p.sections) {
          if (s.kind !== "topic" && s.kind !== "llmops") continue;
          if (!q || `${s.title} ${p.shortTitle}`.toLowerCase().includes(q)) {
            hits.push({
              type: s.kind === "llmops" ? "LLMOps" : "Topic",
              title: s.title,
              sub: `Phase ${p.number} · ${p.shortTitle}`,
              view: "phase", param: p.id, anchor: s.id
            });
          }
        }
      }
    }
    if (allow("project")) {
      for (const pr of DATA.projects) {
        if (!q || `${pr.title} ${pr.description} ${pr.phaseShort}`.toLowerCase().includes(q)) {
          hits.push({ type: `Project · ${pr.level}`, title: pr.title, sub: `Phase ${pr.phaseNumber} — ${pr.description}`, view: "project", param: pr.id, anchor: "" });
        }
      }
    }
    if (allow("card")) {
      for (const c of DATA.flashcards) {
        if (q && `${c.front} ${c.back}`.toLowerCase().includes(q)) {
          hits.push({ type: "Flashcard", title: c.front, sub: c.back.slice(0, 110), view: "flashcards", param: c.phaseId, anchor: "" });
        }
      }
    }
    if (allow("question")) {
      for (const item of DATA.questions) {
        if (q && item.text.toLowerCase().includes(q)) {
          hits.push({ type: "Quiz", title: item.text, sub: `Phase ${item.phaseNumber} · ${item.phaseShort}`, view: "phase", param: item.phaseId, anchor: "check-yourself" });
        }
      }
    }
    return hits.slice(0, 40);
  }

  function renderSearchResults() {
    const q = document.getElementById("search-input").value;
    const hits = buildSearchHits(q);
    const box = document.getElementById("search-results");
    if (!hits.length) {
      box.innerHTML = `<p class="muted tiny" style="padding:16px;text-align:center;">No matches for "${MD.escapeHtml(q)}".</p>`;
      return;
    }
    box.innerHTML = hits.map(h => `
      <button type="button" class="search-hit" data-hit-view="${h.view}" data-hit-param="${MD.escapeHtml(h.param)}" data-hit-anchor="${MD.escapeHtml(h.anchor)}">
        <div class="search-hit-top">
          <span class="phase-pill">${MD.escapeHtml(h.type)}</span>
          <span>${MD.escapeHtml(h.title)}</span>
        </div>
        <div class="search-hit-sub">${MD.escapeHtml(h.sub || "")}</div>
      </button>
    `).join("");
  }

  function openSearch() {
    const dlg = document.getElementById("search-dialog");
    if (!dlg.open) dlg.showModal();
    const input = document.getElementById("search-input");
    input.focus();
    renderSearchResults();
  }

  /* ---------------- AI TUTOR DRAWER ---------------- */
  function openTutor() {
    const panel = document.getElementById("tutor-panel");
    const shell = document.getElementById("app-shell");
    panel.hidden = false;
    shell.classList.add("tutor-open");
    document.getElementById("toggle-tutor-btn").setAttribute("aria-expanded", "true");
    if (!tutorHistory.length) {
      tutorHistory.push({
        role: "assistant",
        text: "Welcome! I'm your **AI Study Tutor**, grounded in the entire 2026 Roadmap.\n\nRight now I'm in **" +
          (aiCfg.provider === "offline" ? "Offline Study Coach" : aiCfg.provider.toUpperCase()) +
          "** mode. Click a quick prompt above, ask any question, or open **⚙** to connect **Gemini, OpenAI, Ollama, or the local `.env` proxy**."
      });
      renderTutorMessages();
    }
    document.getElementById("tutor-input").focus();
  }

  function closeTutor() {
    document.getElementById("tutor-panel").hidden = true;
    document.getElementById("app-shell").classList.remove("tutor-open");
    document.getElementById("toggle-tutor-btn").setAttribute("aria-expanded", "false");
  }

  function renderTutorMessages() {
    const box = document.getElementById("tutor-messages");
    box.innerHTML = tutorHistory.map(m => {
      const content = m.role === "user"
        ? MD.escapeHtml(m.text).replace(/\n/g, "<br>")
        : MD.renderMarkdown(m.text);
      return `<div class="tutor-msg ${m.role}">${content}</div>`;
    }).join("");
    box.scrollTop = box.scrollHeight;
    requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
  }

  async function sendTutorPrompt(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    if (document.getElementById("tutor-panel").hidden) openTutor();

    tutorHistory.push({ role: "user", text: clean });
    tutorHistory.push({ role: "assistant", text: "_Thinking…_" });
    renderTutorMessages();

    const btn = document.getElementById("tutor-send-btn");
    btn.disabled = true;
    try {
      const res = await window.AITutor.ask({
        cfg: aiCfg,
        query: clean,
        history: tutorHistory.slice(0, -2),
        activePhase: activePhaseObj(),
        allPhases: DATA.phases,
      });
      tutorHistory[tutorHistory.length - 1] = { role: "assistant", text: res.text };
    } catch (err) {
      tutorHistory[tutorHistory.length - 1] = { role: "assistant", text: `**Error:** ${err.message}\n\nCheck your provider config in **⚙ Settings** or switch back to **Offline Study Coach**.` };
    } finally {
      btn.disabled = false;
      renderTutorMessages();
    }
  }

  /* ---------------- SETTINGS DIALOG ---------------- */
  function openSettings() {
    document.getElementById("cfg-provider").value = aiCfg.provider || "offline";
    document.getElementById("cfg-baseurl").value = aiCfg.baseUrl || "https://api.openai.com/v1";
    document.getElementById("cfg-model").value = aiCfg.model || "gemini-2.5-flash";
    document.getElementById("cfg-apikey").value = aiCfg.apiKey || "";
    document.getElementById("cfg-remote-fields").hidden = aiCfg.provider === "offline";
    document.getElementById("ai-cfg-status").textContent = "";
    applyTheme();
    document.getElementById("settings-dialog").showModal();
  }

  function downloadText(filename, text, type = "application/json") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").hidden = true;
    document.getElementById("open-sidebar-btn").setAttribute("aria-expanded", "false");
  }

  /* ---------------- EVENT WIRING ---------------- */
  document.addEventListener("click", (e) => {
    const t = e.target;

    const navBtn = t.closest("[data-nav]");
    if (navBtn) {
      e.preventDefault();
      navigate(navBtn.dataset.nav, navBtn.dataset.param || "");
      return;
    }

    const routePhase = t.closest("[data-route-phase]");
    if (routePhase) {
      e.preventDefault();
      navigate("phase", routePhase.dataset.routePhase, routePhase.dataset.anchor || "");
      return;
    }

    const routeLab = t.closest("[data-route-lab]");
    if (routeLab) {
      e.preventDefault();
      navigate("lab", routeLab.dataset.routeLab);
      return;
    }

    const tocLink = t.closest(".toc-link");
    if (tocLink) {
      e.preventDefault();
      const target = document.getElementById(tocLink.dataset.tocId);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const anchorLink = t.closest("[data-anchor]");
    if (anchorLink && !anchorLink.dataset.routePhase) {
      const target = document.getElementById(anchorLink.dataset.anchor);
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: "smooth" }); }
      return;
    }

    const copyBtn = t.closest("[data-copy-code]");
    if (copyBtn) {
      const code = copyBtn.closest(".code-block")?.querySelector("code")?.textContent || "";
      navigator.clipboard?.writeText(code).then(() => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => { copyBtn.textContent = "Copy"; }, 1400);
      });
      return;
    }

    const trackBtn = t.closest("[data-track]");
    if (trackBtn) {
      state.selectedTrack = trackBtn.dataset.track;
      saveState();
      renderDashboard(document.getElementById("main-content"));
      syncRingFallback(document.getElementById("main-content"));
      return;
    }

    const togglePhase = t.closest("[data-toggle-phase]");
    if (togglePhase) {
      const id = togglePhase.dataset.togglePhase;
      if (state.completedPhases[id]) {
        delete state.completedPhases[id];
        toast("Phase marked incomplete");
      } else {
        state.completedPhases[id] = Date.now();
        toast("Phase completed! 🎉");
      }
      saveState();
      renderPhase(document.getElementById("main-content"), id, "");
      return;
    }

    const openCards = t.closest("[data-open-phase-cards]");
    if (openCards) {
      buildFlashcardQueue(openCards.dataset.openPhaseCards);
      navigate("flashcards");
      return;
    }

    const projBtn = t.closest("[data-open-project]");
    if (projBtn) {
      openProjectDialog(projBtn.dataset.openProject);
      return;
    }

    const sm2Btn = t.closest("[data-sm2]");
    if (sm2Btn) {
      rateSM2(sm2Btn.dataset.cardId, Number(sm2Btn.dataset.sm2));
      return;
    }

    if (t.closest("#active-flashcard")) {
      flashcardSession.flipped = !flashcardSession.flipped;
      renderFlashcards(document.getElementById("main-content"));
      return;
    }

    if (t.closest("#shuffle-cards-btn")) {
      const arr = flashcardSession.queue;
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      flashcardSession.idx = 0;
      flashcardSession.flipped = false;
      renderFlashcards(document.getElementById("main-content"));
      return;
    }

    if (t.closest("#study-all-cards-btn")) {
      buildFlashcardQueue("all");
      renderFlashcards(document.getElementById("main-content"));
      return;
    }

    if (t.closest("#export-portfolio-btn")) { exportPortfolioMarkdown(); return; }

    if (t.closest("#random-quiz-btn")) {
      const pick = DATA.questions[Math.floor(Math.random() * DATA.questions.length)];
      sendTutorPrompt(`Mock interview question from Phase ${pick.phaseNumber} (${pick.phaseShort}): "${pick.text}" — give me a quick framing hint first, don't spoil the full answer yet.`);
      return;
    }

    const quizConf = t.closest("[data-quiz-conf]");
    if (quizConf) {
      const qid = quizConf.dataset.qid;
      state.quiz[qid] = { ...(state.quiz[qid] || {}), confidence: quizConf.dataset.quizConf };
      saveState();
      const card = quizConf.closest(".quiz-card");
      card.querySelectorAll("[data-quiz-conf]").forEach(b => b.classList.toggle("active", b.dataset.quizConf === quizConf.dataset.quizConf));
      toast("Self-assessment saved");
      return;
    }

    const quizHint = t.closest("[data-quiz-hint]");
    if (quizHint) {
      const qid = quizHint.dataset.quizHint;
      const q = DATA.questions.find(x => x.id === qid);
      const box = document.getElementById(`hint-${qid}`);
      if (!box.hidden) { box.hidden = true; return; }
      const hits = window.AITutor.retrieveOffline(q.text, DATA.phases.find(p => p.id === q.phaseId), DATA.phases);
      box.innerHTML = hits.length
        ? `<strong>Hint from ${MD.escapeHtml(hits[0].heading)}:</strong> ${MD.escapeHtml(hits[0].body.replace(/```mermaid[\s\S]*?```/g, "").replace(/\s+/g, " ").slice(0, 280))}…`
        : "Review the Definitions and Watch out callouts in this phase.";
      box.hidden = false;
      return;
    }

    const quizGrade = t.closest("[data-quiz-grade]");
    if (quizGrade) {
      const qid = quizGrade.dataset.quizGrade;
      const q = DATA.questions.find(x => x.id === qid);
      const ans = (state.quiz[qid]?.answer || "").trim();
      if (!ans) {
        toast("Write your answer in the box first, then click Grade!");
        return;
      }
      sendTutorPrompt(`Please grade my answer to this Phase ${q.phaseNumber} (${q.phaseShort}) question.\n\nQuestion: ${q.text}\n\nMy answer: ${ans}`);
      return;
    }

    const tutorChip = t.closest("[data-tutor-prompt]");
    if (tutorChip) { sendTutorPrompt(tutorChip.dataset.tutorPrompt); return; }

    const tutorAsk = t.closest("[data-tutor-ask]");
    if (tutorAsk) { sendTutorPrompt(tutorAsk.dataset.tutorAsk); return; }

    const hit = t.closest(".search-hit");
    if (hit) {
      document.getElementById("search-dialog").close();
      const v = hit.dataset.hitView;
      if (v === "project") openProjectDialog(hit.dataset.hitParam);
      else if (v === "flashcards") { buildFlashcardQueue(hit.dataset.hitParam); navigate("flashcards"); }
      else navigate(v, hit.dataset.hitParam, hit.dataset.hitAnchor);
      return;
    }

    const sFilter = t.closest("[data-sfilter]");
    if (sFilter) {
      searchFilter = sFilter.dataset.sfilter;
      document.querySelectorAll("[data-sfilter]").forEach(b => b.classList.toggle("active", b === sFilter));
      renderSearchResults();
      return;
    }

    const themeBtn = t.closest("#theme-segmented button");
    if (themeBtn) {
      state.theme = themeBtn.dataset.theme;
      applyTheme();
      saveState();
      return;
    }
  });

  // Form / Input listeners
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "phase-notes-input") {
      state.notes[t.dataset.phaseId] = t.value;
      saveState();
      const st = document.getElementById("note-save-status");
      if (st) st.textContent = "Saved ✓";
    } else if (t.dataset.quizInput) {
      const qid = t.dataset.quizInput;
      state.quiz[qid] = { ...(state.quiz[qid] || {}), answer: t.value };
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) {}
    } else if (t.id === "search-input") {
      renderSearchResults();
    } else if (t.id === "proj-search") {
      projFilters.search = t.value;
      renderProjects(document.getElementById("main-content"));
      const inp = document.getElementById("proj-search");
      inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.checkpoint) {
      if (t.checked) state.checkpoints[t.dataset.checkpoint] = true;
      else delete state.checkpoints[t.dataset.checkpoint];
      saveState();
      renderSprint(document.getElementById("main-content"));
    } else if (t.id === "proj-filter-level") {
      projFilters.level = t.value; renderProjects(document.getElementById("main-content"));
    } else if (t.id === "proj-filter-status") {
      projFilters.status = t.value; renderProjects(document.getElementById("main-content"));
    } else if (t.id === "proj-filter-phase") {
      projFilters.phase = t.value; renderProjects(document.getElementById("main-content"));
    } else if (t.id === "quiz-filter-phase") {
      quizFilters.phase = t.value; renderQuiz(document.getElementById("main-content"));
    } else if (t.id === "quiz-filter-status") {
      quizFilters.status = t.value; renderQuiz(document.getElementById("main-content"));
    } else if (t.id === "card-deck-select") {
      buildFlashcardQueue(t.value); renderFlashcards(document.getElementById("main-content"));
    } else if (t.id === "cfg-provider") {
      document.getElementById("cfg-remote-fields").hidden = t.value === "offline";
      const modelInp = document.getElementById("cfg-model");
      if (t.value === "gemini" && !modelInp.value.includes("gemini")) modelInp.value = "gemini-2.5-flash";
      if (t.value === "openai" && modelInp.value.includes("gemini")) modelInp.value = "gpt-4o-mini";
    }
  });

  // Topbar / Sidebar / Drawer controls
  document.getElementById("open-sidebar-btn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").hidden = false;
    document.getElementById("open-sidebar-btn").setAttribute("aria-expanded", "true");
  });
  document.getElementById("close-sidebar-btn").addEventListener("click", closeMobileSidebar);
  document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);
  document.getElementById("open-search-btn").addEventListener("click", openSearch);
  document.getElementById("open-settings-btn").addEventListener("click", openSettings);
  document.getElementById("tutor-settings-btn").addEventListener("click", openSettings);
  document.getElementById("close-tutor-btn").addEventListener("click", closeTutor);
  document.getElementById("toggle-tutor-btn").addEventListener("click", () => {
    document.getElementById("tutor-panel").hidden ? openTutor() : closeTutor();
  });
  document.getElementById("tutor-clear-btn").addEventListener("click", () => {
    tutorHistory = [];
    renderTutorMessages();
    toast("Tutor chat cleared");
  });
  document.getElementById("theme-toggle-btn").addEventListener("click", () => {
    state.theme = isDarkTheme() ? "light" : "dark";
    applyTheme();
    saveState();
  });

  // Tutor form
  document.getElementById("tutor-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("tutor-input");
    const val = inp.value;
    inp.value = "";
    sendTutorPrompt(val);
  });
  document.getElementById("tutor-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      document.getElementById("tutor-form").requestSubmit();
    }
  });

  // Project dialog buttons
  document.getElementById("close-project-dialog").addEventListener("click", () => document.getElementById("project-dialog").close());
  document.getElementById("proj-cancel-btn").addEventListener("click", () => document.getElementById("project-dialog").close());
  document.getElementById("proj-jump-phase").addEventListener("click", () => {
    const pr = DATA.projects.find(x => x.id === editingProjectId);
    document.getElementById("project-dialog").close();
    if (pr) navigate("phase", pr.phaseId);
  });
  document.getElementById("proj-save-btn").addEventListener("click", () => {
    if (!editingProjectId) return;
    state.projects[editingProjectId] = {
      status: document.getElementById("proj-status").value,
      repo: document.getElementById("proj-repo").value.trim(),
      problem: document.getElementById("proj-problem").value.trim(),
      result: document.getElementById("proj-result").value.trim(),
      next: document.getElementById("proj-next").value.trim(),
    };
    saveState();
    document.getElementById("project-dialog").close();
    toast("Project log saved!");
    if (currentRoute.view === "projects") renderProjects(document.getElementById("main-content"));
    else if (currentRoute.view === "phase") renderPhase(document.getElementById("main-content"), currentRoute.param, "");
  });

  // Settings save / test / backup
  document.getElementById("save-ai-cfg-btn").addEventListener("click", () => {
    aiCfg = {
      provider: document.getElementById("cfg-provider").value,
      baseUrl: document.getElementById("cfg-baseurl").value.trim(),
      model: document.getElementById("cfg-model").value.trim(),
      apiKey: document.getElementById("cfg-apikey").value.trim(),
    };
    try { localStorage.setItem(AI_KEY, JSON.stringify(aiCfg)); } catch (_) {}
    updateChromeStats();
    document.getElementById("ai-cfg-status").textContent = "Saved!";
    toast(`AI Tutor set to ${aiCfg.provider}`);
  });

  document.getElementById("test-ai-cfg-btn").addEventListener("click", async () => {
    const status = document.getElementById("ai-cfg-status");
    status.textContent = "Testing…";
    const tempCfg = {
      provider: document.getElementById("cfg-provider").value,
      baseUrl: document.getElementById("cfg-baseurl").value.trim(),
      model: document.getElementById("cfg-model").value.trim(),
      apiKey: document.getElementById("cfg-apikey").value.trim(),
    };
    try {
      const res = await window.AITutor.ask({
        cfg: tempCfg,
        query: "Say 'Connected!' in one short sentence.",
        history: [],
        activePhase: null,
        allPhases: DATA.phases,
      });
      status.textContent = `✓ OK (${res.mode})`;
    } catch (err) {
      status.textContent = `✕ ${err.message.slice(0, 70)}`;
    }
  });

  document.getElementById("export-progress-btn").addEventListener("click", () => {
    downloadText(`ai-engineer-progress-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2));
    toast("Backup exported");
  });
  document.getElementById("import-progress-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        state = { ...defaultState(), ...parsed };
        saveState();
        applyTheme();
        handleRoute();
        toast("Backup imported!");
      } catch (_) {
        toast("Invalid JSON backup file");
      }
    };
    reader.readAsText(file);
  });
  document.getElementById("reset-progress-btn").addEventListener("click", () => {
    if (!confirm("Reset ALL saved progress, notes, flashcards, and project logs?")) return;
    state = defaultState();
    saveState();
    buildFlashcardQueue("due");
    handleRoute();
    toast("All progress reset");
  });

  // Global keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select";

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
      return;
    }
    if (typing) return;

    if (e.key.toLowerCase() === "t") {
      e.preventDefault();
      document.getElementById("tutor-panel").hidden ? openTutor() : closeTutor();
    } else if (e.key === "Escape") {
      if (!document.getElementById("tutor-panel").hidden) closeTutor();
      closeMobileSidebar();
    } else if (currentRoute.view === "flashcards") {
      const card = flashcardSession.queue[flashcardSession.idx];
      if (!card) return;
      if (e.key === " ") {
        e.preventDefault();
        flashcardSession.flipped = !flashcardSession.flipped;
        renderFlashcards(document.getElementById("main-content"));
      } else if (flashcardSession.flipped && ["1", "2", "3", "4"].includes(e.key)) {
        const map = { "1": 1, "2": 3, "3": 4, "4": 5 };
        rateSM2(card.id, map[e.key]);
      }
    } else if (currentRoute.view === "phase" && (e.key === "[" || e.key === "]")) {
      const idx = DATA.phases.findIndex(p => p.id === currentRoute.param);
      if (idx < 0) return;
      const nextIdx = e.key === "[" ? idx - 1 : idx + 1;
      if (nextIdx >= 0 && nextIdx < DATA.phases.length) navigate("phase", DATA.phases[nextIdx].id);
    }
  });

  window.addEventListener("hashchange", handleRoute);

  // Boot
  applyTheme();
  handleRoute();
})();
