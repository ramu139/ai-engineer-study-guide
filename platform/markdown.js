/* Zero-dependency Markdown + Mermaid renderer for AI Engineer OS */
(function () {
  "use strict";

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/[`*_~]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "section";
  }

  function resolveHref(href) {
    const raw = href.trim();
    if (/^https?:\/\//i.test(raw) || raw.startsWith("mailto:")) {
      return { href: raw, attrs: 'target="_blank" rel="noopener noreferrer"' };
    }
    if (raw.startsWith("visual-lab.html")) {
      const hash = raw.includes("#") ? raw.split("#")[1] : "rag";
      return { href: `#/lab/${encodeURIComponent(hash)}`, attrs: `data-route-lab="${escapeHtml(hash)}"` };
    }
    if (raw.startsWith("#")) {
      return { href: raw, attrs: `data-anchor="${escapeHtml(raw.slice(1))}"` };
    }
    const mdMatch = raw.match(/^(?:\.\.\/)?(?:study-guide\/)?([a-z0-9-]+)\.md(?:#([a-z0-9-]+))?$/i);
    if (mdMatch && window.PLATFORM_DATA) {
      const file = mdMatch[1].toLowerCase() + ".md";
      const anchor = mdMatch[2] || "";
      const found = window.PLATFORM_DATA.phases.find(p => p.filename.toLowerCase() === file);
      if (found) {
        return {
          href: `#/phase/${found.id}${anchor ? "/" + anchor : ""}`,
          attrs: `data-route-phase="${escapeHtml(found.id)}" data-anchor="${escapeHtml(anchor)}"`
        };
      }
      if (file === "topic-coverage.md") return { href: "#/resources/coverage", attrs: 'data-route-view="resources"' };
      if (file === "readme.md") return { href: "#/dashboard", attrs: 'data-route-view="dashboard"' };
    }
    return { href: raw, attrs: "" };
  }

  function renderInline(raw) {
    // Protect inline code spans first
    const codes = [];
    let s = String(raw).replace(/`([^`]+)`/g, (_, code) => {
      codes.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${codes.length - 1}\u0000`;
    });

    s = escapeHtml(s);

    // Images (avoid broken relative images except visual-lab preview)
    s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
      const cleanSrc = src.startsWith("http") ? src : `../study-guide/${src}`;
      return `<img src="${escapeHtml(cleanSrc)}" alt="${escapeHtml(alt)}" loading="lazy" style="max-width:100%;border-radius:12px;border:1px solid var(--line);margin:10px 0;">`;
    });

    // Links
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      const r = resolveHref(href);
      return `<a href="${escapeHtml(r.href)}" ${r.attrs}>${label}</a>`;
    });

    // Bold & italic
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");

    // Restore inline code
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codes[Number(idx)]);
    return s;
  }

  function extractMermaidLabels(src) {
    const labels = [];
    const seen = new Set();
    // Extract node labels like A[Label], B(Label), C[(Label)], D{Label}
    const regex = /[A-Za-z0-9_]+\s*(?:\[\(([^)]+)\)\]|\["([^"]+)"\]|\[([^\]]+)\]|\{([^}]+)\}|\(([^)]+)\))/g;
    let m;
    while ((m = regex.exec(src)) !== null && labels.length < 14) {
      const txt = (m[1] || m[2] || m[3] || m[4] || m[5] || "").trim();
      if (txt && txt.length > 1 && txt.length < 64 && !seen.has(txt)) {
        seen.add(txt);
        labels.push(txt);
      }
    }
    return labels;
  }

  let mermaidCounter = 0;

  function renderMermaidCard(code) {
    const id = `mermaid-fig-${++mermaidCounter}`;
    const labels = extractMermaidLabels(code);
    const firstLine = code.trim().split(/\r?\n/)[0] || "Diagram";
    const kind = firstLine.split(/\s+/)[0];
    const fallbackHtml = labels.length
      ? `<div class="mermaid-flow-fallback">${labels.map(l => `<span class="m-node">${escapeHtml(l)}</span>`).join('<span class="m-arrow" aria-hidden="true">→</span>')}</div>`
      : `<div class="muted tiny">Diagram source ready (renders visually when online with Mermaid CDN).</div>`;

    return `
      <figure class="mermaid-card" data-mermaid-id="${id}">
        <div class="mermaid-card-head">
          <span>Workflow Diagram · ${escapeHtml(kind)}</span>
          <span class="mermaid-status" data-status>Flow preview</span>
        </div>
        <div class="mermaid-render" id="${id}" data-mermaid-src="${escapeHtml(code)}">${fallbackHtml}</div>
        <div class="mermaid-source">
          <details>
            <summary>View Mermaid source</summary>
            <pre><code>${escapeHtml(code)}</code></pre>
          </details>
        </div>
      </figure>
    `;
  }

  function renderTable(lines) {
    if (lines.length < 2) return "";
    const parseRow = line => line.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
    const headers = parseRow(lines[0]);
    const rows = lines.slice(2).map(parseRow);
    return `
      <div class="md-table-wrap">
        <table>
          <thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join("")}</tr></thead>
          <tbody>${rows.map(r => `<tr>${headers.map((_, i) => `<td>${renderInline(r[i] || "")}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  }

  function renderMarkdown(md) {
    mermaidCounter = 0;
    const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code blocks & Mermaid
      const fence = line.match(/^```(\w*)\s*$/);
      if (fence) {
        const lang = (fence[1] || "").toLowerCase();
        const buf = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          buf.push(lines[i]);
          i++;
        }
        i++; // consume closing fence
        const code = buf.join("\n");
        if (lang === "mermaid") {
          out.push(renderMermaidCard(code));
        } else {
          const safeCode = escapeHtml(code);
          out.push(`
            <div class="code-block">
              <div class="code-bar">
                <span>${escapeHtml(lang || "code")}</span>
                <button type="button" class="copy-btn" data-copy-code>Copy</button>
              </div>
              <pre role="region" aria-label="${escapeHtml(lang || "code")} snippet" tabindex="0"><code>${safeCode}</code></pre>
            </div>
          `);
        }
        continue;
      }

      // Blank line
      if (!line.trim()) { i++; continue; }

      // Horizontal rule
      if (/^---+$/.test(line.trim())) { out.push("<hr>"); i++; continue; }

      // Headings
      const hm = line.match(/^(#{1,4})\s+(.+)$/);
      if (hm) {
        const lvl = hm[1].length;
        const text = hm[2].trim();
        const id = slugify(text);
        out.push(`<h${lvl} id="${escapeHtml(id)}">${renderInline(text)}</h${lvl}>`);
        i++;
        continue;
      }

      // Tables
      if (line.trim().startsWith("|") && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim()) && lines[i + 1].includes("-")) {
        const tLines = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          tLines.push(lines[i]);
          i++;
        }
        out.push(renderTable(tLines));
        continue;
      }

      // Blockquotes
      if (line.trim().startsWith(">")) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          qLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        out.push(`<blockquote>${renderInline(qLines.join(" "))}</blockquote>`);
        continue;
      }

      // Unordered lists
      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
          i++;
        }
        out.push(`<ul>${items.map(it => `<li>${renderInline(it)}</li>`).join("")}</ul>`);
        continue;
      }

      // Ordered lists
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        out.push(`<ol>${items.map(it => `<li>${renderInline(it)}</li>`).join("")}</ol>`);
        continue;
      }

      // Paragraph (with smart callout detection for Watch out / Definition)
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith("```") &&
        !lines[i].trim().startsWith("#") &&
        !lines[i].trim().startsWith(">") &&
        !lines[i].trim().startsWith("|") &&
        !/^---+$/.test(lines[i].trim()) &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i])
      ) {
        pLines.push(lines[i]);
        i++;
      }
      const pText = pLines.join(" ");
      if (/^\*\*Watch out[.:]?\*\*/i.test(pText)) {
        out.push(`<div class="md-callout warn">${renderInline(pText)}</div>`);
      } else if (/^\*\*Definition[^*]*\*\*/i.test(pText)) {
        out.push(`<div class="md-callout def">${renderInline(pText)}</div>`);
      } else {
        out.push(`<p>${renderInline(pText)}</p>`);
      }
    }

    return out.join("\n");
  }

  // Lazy-load Mermaid 11 CDN when online; silently keep clean fallback if offline
  let mermaidPromise = null;
  function loadMermaid() {
    if (mermaidPromise) return mermaidPromise;
    mermaidPromise = new Promise((resolve) => {
      if (window.mermaid) return resolve(window.mermaid);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js";
      s.async = true;
      const timer = setTimeout(() => resolve(null), 4500);
      s.onload = () => {
        clearTimeout(timer);
        if (window.mermaid) {
          resolve(window.mermaid);
        } else {
          resolve(null);
        }
      };
      s.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      document.head.appendChild(s);
    });
    return mermaidPromise;
  }

  async function enhanceMermaid(container, isDark) {
    const targets = container.querySelectorAll(".mermaid-render[data-mermaid-src]");
    if (!targets.length) return;
    const mermaid = await loadMermaid();
    if (!mermaid) return; // keep graceful offline fallback!

    try {
      mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? "dark" : "neutral",
        securityLevel: "loose",
        fontFamily: "ui-sans-serif, system-ui, Segoe UI, sans-serif",
      });
    } catch (_) { /* ignore re-init errors */ }

    for (const el of targets) {
      const src = el.getAttribute("data-mermaid-src");
      const id = `svg-${el.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      try {
        const res = await mermaid.render(id, src);
        el.innerHTML = res.svg;
        const badge = el.closest(".mermaid-card")?.querySelector("[data-status]");
        if (badge) badge.textContent = "Mermaid SVG";
      } catch (_) {
        // Keep clean fallback on parse errors
      }
    }
  }

  window.MarkdownRenderer = {
    escapeHtml,
    slugify,
    renderInline,
    renderMarkdown,
    enhanceMermaid,
  };
})();
