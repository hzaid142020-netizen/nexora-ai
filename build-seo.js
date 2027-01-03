
/*
  NEXORA AI — COMPLETE SEO BUILDER
  Save this file as: build-seo.js
  Run: node build-seo.js
*/

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = __dirname;
const SITE = "https://nexora-ai-inky-three.vercel.app";
const DATA_FILE = path.join(ROOT, "assets", "data.js");
const TOOLS_DIR = path.join(ROOT, "tools");
const APP_FILE = path.join(ROOT, "assets", "app.js");
const SITEMAP_FILE = path.join(ROOT, "sitemap.xml");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function safeURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function makeMeta(description) {
  const text = String(description || "Explore useful AI tools with Nexora AI.")
    .replace(/\s+/g, " ")
    .trim();

  return text.length > 155
    ? text.slice(0, 152).trimEnd() + "..."
    : text;
}

if (!fs.existsSync(DATA_FILE)) {
  console.error("ERROR: assets/data.js not found.");
  process.exit(1);
}

/* Read the existing tool database */
const sandbox = { window: {} };

vm.runInNewContext(
  fs.readFileSync(DATA_FILE, "utf8"),
  sandbox,
  { timeout: 3000 }
);

const tools = sandbox.window.NEXORA_TOOLS;

if (!Array.isArray(tools) || tools.length === 0) {
  console.error("ERROR: No tools found in window.NEXORA_TOOLS.");
  process.exit(1);
}

fs.mkdirSync(TOOLS_DIR, { recursive: true });

/* Generate individual SEO pages */
const generatedURLs = [];
const usedSlugs = new Set();

for (const tool of tools) {
  const slug = slugify(tool.id || tool.name);

  if (!slug || usedSlugs.has(slug)) {
    console.log("Skipped duplicate:", tool.name);
    continue;
  }

  usedSlugs.add(slug);

  const name = escapeHTML(tool.name);
  const category = escapeHTML(tool.category || "AI Tools");
  const description = escapeHTML(tool.description || "");
  const provider = escapeHTML(tool.provider || "Official Provider");
  const tag = escapeHTML(tool.tag || "AI Tool");
  const logo = escapeHTML(tool.logo || "✦");
  const meta = escapeHTML(makeMeta(tool.description));
  const officialURL = safeURL(tool.url);

  const officialButton = officialURL
    ? `<a class="button button-primary" href="${escapeHTML(officialURL)}" target="_blank" rel="noopener noreferrer">Visit Official Website ↗</a>`
    : `<p>Official HTTPS website link is not available.</p>`;

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">

<title>${name} — AI Tool Details | Nexora AI</title>
<meta name="description" content="${meta}">
<meta name="robots" content="index,follow">

<link rel="canonical" href="${SITE}/tools/${slug}.html">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/style.css">

<meta property="og:type" content="website">
<meta property="og:title" content="${name} | Nexora AI">
<meta property="og:description" content="${meta}">
<meta property="og:url" content="${SITE}/tools/${slug}.html">
<meta property="og:site_name" content="Nexora AI">

<style>
.tool-page {
  width: min(900px, calc(100% - 36px));
  margin: 45px auto 80px;
}
.tool-panel {
  padding: clamp(24px, 5vw, 48px);
  border-radius: 24px;
  background: var(--panel, #fff);
  border: 1px solid var(--border, #e5e7eb);
  box-shadow: 0 16px 50px rgba(0,0,0,.06);
}
.tool-logo-large {
  width: 70px;
  height: 70px;
  display: grid;
  place-items: center;
  border-radius: 18px;
  background: var(--surface, #f3f5f4);
  font-size: 30px;
  margin-bottom: 22px;
}
.tool-panel h1 {
  font-size: clamp(2rem, 5vw, 3.2rem);
  line-height: 1.15;
  margin: 14px 0;
}
.tool-description {
  font-size: 1.08rem;
  line-height: 1.8;
}
.tool-information {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 24px 0;
}
.tool-information span {
  padding: 9px 13px;
  border-radius: 30px;
  background: var(--surface, #f3f5f4);
}
.tool-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}
.tool-back {
  display: inline-block;
  margin-bottom: 18px;
}
.tool-disclaimer {
  margin-top: 28px;
  font-size: .9rem;
  line-height: 1.7;
  opacity: .75;
}
</style>
</head>

<body>
<main class="tool-page">

<a class="tool-back" href="../index.html">← Back to Nexora AI</a>

<article class="tool-panel">

<div class="tool-logo-large" aria-hidden="true">${logo}</div>

<p>NEXORA AI · AI TOOL DIRECTORY</p>

<h1>${name}</h1>

<p class="tool-description">${description}</p>

<div class="tool-information">
<span>Category: ${category}</span>
<span>Provider: ${provider}</span>
<span>Type: ${tag}</span>
</div>

<div class="tool-actions">
${officialButton}
<a class="button button-ghost" href="../index.html#discover">
Explore More AI Tools
</a>
</div>

<p class="tool-disclaimer">
Nexora AI is an independent discovery directory and is not affiliated
with this provider. Features, availability and pricing may change.
Visit the provider's official website for current information.
</p>

</article>
</main>
</body>
</html>`;

  fs.writeFileSync(
    path.join(TOOLS_DIR, slug + ".html"),
    page,
    "utf8"
  );

  generatedURLs.push(`${SITE}/tools/${slug}.html`);
  console.log("Created:", slug + ".html");
}

/* Update sitemap */
if (fs.existsSync(SITEMAP_FILE)) {
  let sitemap = fs.readFileSync(SITEMAP_FILE, "utf8");

  const additions = generatedURLs
    .filter(url => !sitemap.includes(url))
    .map(url => `<url><loc>${url}</loc></url>`);

  if (additions.length && sitemap.includes("</urlset>")) {
    sitemap = sitemap.replace(
      "</urlset>",
      additions.join("\n") + "\n</urlset>"
    );

    fs.writeFileSync(SITEMAP_FILE, sitemap, "utf8");
    console.log("Sitemap updated.");
  } else {
    console.log("Sitemap already contains these pages or has an unexpected format.");
  }
} else {
  console.log("WARNING: sitemap.xml not found.");
}

/* Replace assets/app.js while preserving directory features */
const newAppJS = String.raw`(() => {
  "use strict";

  const tools = Array.isArray(window.NEXORA_TOOLS)
    ? window.NEXORA_TOOLS : [];

  const $ = id => document.getElementById(id);

  const grid = $("toolGrid");
  const search = $("searchInput");
  const sort = $("sortSelect");
  const chips = $("filterChips");
  const count = $("toolCount");
  const savedCount = $("savedCount");
  const resultsLabel = $("resultsLabel");
  const empty = $("emptyState");

  const SAVED_KEY = "nexora-ai-saved-v1";

  let activeCategory = "All";
  let favoritesOnly = false;
  let saved = new Set();

  try {
    saved = new Set(
      JSON.parse(localStorage.getItem(SAVED_KEY) || "[]")
    );
  } catch (_) {}

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));

  const slugify = value =>
    String(value ?? "").toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  function saveState() {
    try {
      localStorage.setItem(
        SAVED_KEY,
        JSON.stringify([...saved])
      );
    } catch (_) {}
  }

  function updateSavedCount() {
    if (savedCount) savedCount.textContent = saved.size;
  }

  function cardHTML(tool) {
    const slug = slugify(tool.id || tool.name);
    const isSaved = saved.has(tool.id);

    return \`
      <article class="tool-card">
        <div class="tool-card-top">
          <div class="tool-logo">\${escapeHTML(tool.logo || "✦")}</div>
          <span class="tool-category">\${escapeHTML(tool.category)}</span>
        </div>

        <button class="save-tool \${isSaved ? "saved" : ""}"
          data-save="\${escapeHTML(tool.id)}"
          aria-pressed="\${isSaved}"
          aria-label="Save tool">
          \${isSaved ? "♥" : "♡"}
        </button>

        <h3>\${escapeHTML(tool.name)}</h3>
        <p>\${escapeHTML(tool.description)}</p>

        <div class="tool-card-bottom">
          <span class="tool-tag">
            \${escapeHTML(tool.tag || "")}
            · \${escapeHTML(tool.provider || "")}
          </span>
          <a class="tool-details"
             href="tools/\${encodeURIComponent(slug)}.html">
             View details ↗
          </a>
        </div>
      </article>
    \`;
  }

  function render() {
    if (!grid) return;

    const term = (search?.value || "").trim().toLowerCase();

    let list = tools.filter(tool => {
      const categoryMatch =
        activeCategory === "All" ||
        tool.category === activeCategory;

      const searchMatch = !term ||
        [
          tool.name,
          tool.category,
          tool.description,
          tool.provider,
          tool.tag
        ].join(" ").toLowerCase().includes(term);

      const savedMatch =
        !favoritesOnly || saved.has(tool.id);

      return categoryMatch && searchMatch && savedMatch;
    });

    if (sort?.value === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (sort?.value === "za") {
      list.sort((a, b) => b.name.localeCompare(a.name));
    }

    if (sort?.value === "featured") {
      list.sort((a, b) =>
        Number(b.featured) - Number(a.featured) ||
        a.name.localeCompare(b.name)
      );
    }

    grid.innerHTML = list.map(cardHTML).join("");

    if (count) count.textContent = list.length;

    if (resultsLabel) {
      resultsLabel.textContent = favoritesOnly
        ? \`Showing \${list.length} saved tools\`
        : activeCategory === "All"
          ? \`Showing \${list.length} tools\`
          : \`Showing \${list.length} \${activeCategory} tools\`;
    }

    empty?.classList.toggle("hidden", list.length !== 0);
    updateSavedCount();
  }

  function setCategory(category) {
    activeCategory = category;

    document.querySelectorAll("[data-filter]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.filter === category
      );
    });

    document.querySelectorAll(".category-card").forEach(button => {
      button.classList.toggle(
        "selected",
        button.dataset.category === category
      );
    });

    favoritesOnly = false;

    $("favoritesToggle")?.setAttribute(
      "aria-pressed",
      "false"
    );

    render();

    if (location.hash !== "#discover") {
      location.hash = "discover";
    }
  }

  chips?.addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (button) setCategory(button.dataset.filter);
  });

  $("categoryGrid")?.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (button) setCategory(button.dataset.category);
  });

  grid?.addEventListener("click", event => {
    const button = event.target.closest("[data-save]");
    if (!button) return;

    const id = button.dataset.save;

    saved.has(id)
      ? saved.delete(id)
      : saved.add(id);

    saveState();
    render();
  });

  search?.addEventListener("input", render);
  sort?.addEventListener("change", render);

  $("favoritesToggle")?.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;

    $("favoritesToggle").setAttribute(
      "aria-pressed",
      String(favoritesOnly)
    );

    render();
  });

  $("clearFilters")?.addEventListener("click", () => {
    if (search) search.value = "";

    activeCategory = "All";
    favoritesOnly = false;

    $("favoritesToggle")?.setAttribute(
      "aria-pressed",
      "false"
    );

    if (sort) sort.value = "featured";

    document.querySelectorAll("[data-filter]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.filter === "All"
      );
    });

    document.querySelectorAll(".category-card").forEach(button => {
      button.classList.remove("selected");
    });

    render();
  });

  const menuToggle = $("mobileMenuToggle");
  const nav = $("mainNav");

  menuToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");

    menuToggle.setAttribute(
      "aria-expanded",
      String(open)
    );
  });

  nav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("keydown", event => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k"
    ) {
      event.preventDefault();
      search?.focus();
    }
  });

  const year = $("year");
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  updateSavedCount();
  render();
})();
`;

fs.writeFileSync(APP_FILE, newAppJS, "utf8");

console.log("");
console.log("==================================");
console.log("NEXORA AI SEO BUILD COMPLETED");
console.log("Generated pages:", usedSlugs.size);
console.log("Updated assets/app.js");
console.log("Updated sitemap if available");
console.log("==================================");
