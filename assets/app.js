
(() => {
  "use strict";


  // Keep the branded homepage intro brief and then reveal the page.
  const siteLoader = document.getElementById("siteLoader");
  if (siteLoader) {
    window.setTimeout(() => {
      siteLoader.classList.add("is-hidden");
      window.setTimeout(() => siteLoader.remove(), 500);
    }, 2000);
  }

  const tools = Array.isArray(window.NEXORA_TOOLS)
    ? window.NEXORA_TOOLS : [];

  const $ = (id) => document.getElementById(id);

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

  function saveState() {
    try {
      localStorage.setItem(
        SAVED_KEY,
        JSON.stringify([...saved])
      );
    } catch (_) {}
  }

  function updateSavedCount() {
    if (savedCount) {
      savedCount.textContent = saved.size;
    }
  }

  function cardHTML(tool) {
    const slug = slugify(tool.id || tool.name);
    const isSaved = saved.has(tool.id);

    return `
      <article class="tool-card">

        <div class="tool-card-top">
          <div class="tool-logo">
            ${escapeHTML(tool.logo || "✦")}
          </div>

          <span class="tool-category">
            ${escapeHTML(tool.category || "AI Tool")}
          </span>
        </div>

        <button
          class="save-tool ${isSaved ? "saved" : ""}"
          data-save="${escapeHTML(tool.id)}"
          aria-pressed="${isSaved}"
          aria-label="${isSaved ? "Remove" : "Save"} ${escapeHTML(tool.name)} ${isSaved ? "from" : "to"} favorites"
          title="${isSaved ? "Remove from" : "Save to"} favorites: ${escapeHTML(tool.name)}">
          ${isSaved ? "♥" : "♡"}
        </button>

        <h3>${escapeHTML(tool.name)}</h3>

        <p>${escapeHTML(tool.description)}</p>

        <div class="tool-card-bottom">

          <span class="tool-tag">
            ${escapeHTML(tool.tag || "")}
            ·
            ${escapeHTML(tool.provider || "")}
          </span>

          <a
            class="tool-details"
            href="tools/${encodeURIComponent(slug)}.html">
            View details ↗
          </a>

        </div>
      </article>
    `;
  }

  function render() {
    if (!grid) return;

    const term = (search?.value || "")
      .trim()
      .toLowerCase();

    let list = tools.filter(tool => {

      const categoryMatch =
        activeCategory === "All" ||
        tool.category === activeCategory;

      const searchMatch =
        !term ||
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
      list.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    if (sort?.value === "za") {
      list.sort((a, b) =>
        b.name.localeCompare(a.name)
      );
    }

    if (sort?.value === "featured") {
      list.sort((a, b) =>
        Number(b.featured) - Number(a.featured) ||
        a.name.localeCompare(b.name)
      );
    }

    grid.innerHTML = list.map(cardHTML).join("");

    if (count) {
      count.textContent = list.length;
    }

    if (resultsLabel) {
      resultsLabel.textContent = favoritesOnly
        ? `Showing ${list.length} saved tools`
        : activeCategory === "All"
          ? `Showing ${list.length} tools`
          : `Showing ${list.length} ${activeCategory} tools`;
    }

    empty?.classList.toggle(
      "hidden",
      list.length !== 0
    );

    updateSavedCount();
  }

  function setCategory(category) {
    activeCategory = category;
    favoritesOnly = false;

    document.querySelectorAll("[data-filter]")
      .forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.filter === category
        );
      });

    document.querySelectorAll(".category-card")
      .forEach(button => {
        button.classList.toggle(
          "selected",
          button.dataset.category === category
        );
      });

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

    if (button) {
      setCategory(button.dataset.filter);
    }
  });

  $("categoryGrid")?.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");

    if (button) {
      setCategory(button.dataset.category);
    }
  });

  grid?.addEventListener("click", event => {
    const button = event.target.closest("[data-save]");

    if (!button) return;

    const id = button.dataset.save;

    if (saved.has(id)) {
      saved.delete(id);
    } else {
      saved.add(id);
    }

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

    if (sort) {
      sort.value = "featured";
    }

    document.querySelectorAll("[data-filter]")
      .forEach(button => {
        button.classList.toggle(
          "active",
          button.dataset.filter === "All"
        );
      });

    document.querySelectorAll(".category-card")
      .forEach(button => {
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

      menuToggle?.setAttribute(
        "aria-expanded",
        "false"
      );
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav?.classList.contains("open")) {
      nav.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
      menuToggle?.focus();
    }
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
    year.textContent = Math.max(new Date().getFullYear(), 2027);
  }

  updateSavedCount();
  render();

})();
