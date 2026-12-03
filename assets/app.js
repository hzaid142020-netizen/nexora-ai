(() => {
  "use strict";
  const tools = Array.isArray(window.NEXORA_TOOLS) ? window.NEXORA_TOOLS : [];
  const $ = (id) => document.getElementById(id);
  const grid = $("toolGrid"), search = $("searchInput"), sort = $("sortSelect");
  const chips = $("filterChips"), count = $("toolCount"), savedCount = $("savedCount");
  const resultsLabel = $("resultsLabel"), empty = $("emptyState"), dialog = $("toolDialog");
  const dialogContent = $("dialogContent");
  const SAVED_KEY = "nexora-ai-saved-v1";
  let activeCategory = "All", favoritesOnly = false;
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(SAVED_KEY) || "[]")); } catch (_) {}

  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const saveState = () => { try { localStorage.setItem(SAVED_KEY, JSON.stringify([...saved])); } catch (_) {} };
  const updateSavedCount = () => { if(savedCount) savedCount.textContent = saved.size; };
  const cardHTML = (tool) => `
    <article class="tool-card">
      <div class="tool-card-top"><div class="tool-logo">${escapeHTML(tool.logo)}</div><span class="tool-category">${escapeHTML(tool.category)}</span></div>
      <button class="save-tool ${saved.has(tool.id) ? "saved" : ""}" data-save="${escapeHTML(tool.id)}" aria-label="${saved.has(tool.id) ? "Remove from" : "Save to"} favorites" title="Save tool">${saved.has(tool.id) ? "♥" : "♡"}</button>
      <h3>${escapeHTML(tool.name)}</h3><p>${escapeHTML(tool.description)}</p>
      <div class="tool-card-bottom"><span class="tool-tag">${escapeHTML(tool.tag)} · ${escapeHTML(tool.provider)}</span><button class="tool-details" data-details="${escapeHTML(tool.id)}">View details ↗</button></div>
    </article>`;
  function render() {
    if (!grid) return;
    const term = (search?.value || "").trim().toLowerCase();
    let list = tools.filter(t => {
      const matchesCategory = activeCategory === "All" || t.category === activeCategory;
      const matchesSearch = !term || [t.name,t.category,t.description,t.provider,t.tag].join(" ").toLowerCase().includes(term);
      const matchesSaved = !favoritesOnly || saved.has(t.id);
      return matchesCategory && matchesSearch && matchesSaved;
    });
    if (sort?.value === "az") list.sort((a,b) => a.name.localeCompare(b.name));
    if (sort?.value === "za") list.sort((a,b) => b.name.localeCompare(a.name));
    if (sort?.value === "featured") list.sort((a,b) => Number(b.featured)-Number(a.featured) || a.name.localeCompare(b.name));
    grid.innerHTML = list.map(cardHTML).join("");
    if (count) count.textContent = list.length;
    if (resultsLabel) resultsLabel.textContent = favoritesOnly ? `Showing ${list.length} saved tools` : activeCategory === "All" ? `Showing ${list.length} tools` : `Showing ${list.length} ${activeCategory} tools`;
    empty?.classList.toggle("hidden", list.length !== 0);
    updateSavedCount();
  }
  function setCategory(category) {
    activeCategory = category;
    document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b.dataset.filter === category));
    document.querySelectorAll(".category-card").forEach(b => b.classList.toggle("selected", b.dataset.category === category));
    favoritesOnly = false;
    $("favoritesToggle")?.setAttribute("aria-pressed","false");
    render();
    if (location.hash !== "#discover") location.hash = "discover";
  }
  chips?.addEventListener("click", e => {
    const button = e.target.closest("[data-filter]");
    if (button) setCategory(button.dataset.filter);
  });
  $("categoryGrid")?.addEventListener("click", e => {
    const button = e.target.closest("[data-category]");
    if (button) setCategory(button.dataset.category);
  });
  grid?.addEventListener("click", e => {
    const saveButton = e.target.closest("[data-save]");
    if (saveButton) {
      const id = saveButton.dataset.save;
      saved.has(id) ? saved.delete(id) : saved.add(id);
      saveState(); render(); return;
    }
    const detailButton = e.target.closest("[data-details]");
    if (detailButton) {
      const tool = tools.find(t => t.id === detailButton.dataset.details);
      if (!tool || !dialog || !dialogContent) return;
      dialogContent.innerHTML = `<div class="dialog-content"><div class="dialog-category">${escapeHTML(tool.category)} · ${escapeHTML(tool.tag)}</div><h2>${escapeHTML(tool.name)}</h2><p>${escapeHTML(tool.description)}</p><p><strong>Provider:</strong> ${escapeHTML(tool.provider)}</p><div class="dialog-actions"><a class="button button-primary" href="${escapeHTML(tool.url)}" target="_blank" rel="noopener noreferrer">Visit official website ↗</a><button class="button button-ghost" id="dialogSave">${saved.has(tool.id) ? "♥ Saved" : "♡ Save tool"}</button></div><p class="form-note">Opens the provider's website in a new tab. Features and pricing may change; verify details with the provider.</p></div>`;
      dialog.showModal();
      $("dialogSave")?.addEventListener("click", () => {
        saved.has(tool.id) ? saved.delete(tool.id) : saved.add(tool.id);
        saveState(); updateSavedCount(); $("dialogSave").textContent = saved.has(tool.id) ? "♥ Saved" : "♡ Save tool"; render();
      });
    }
  });
  search?.addEventListener("input", render);
  sort?.addEventListener("change", render);
  $("favoritesToggle")?.addEventListener("click", () => {
    favoritesOnly = !favoritesOnly;
    $("favoritesToggle").setAttribute("aria-pressed", String(favoritesOnly));
    render();
  });
  $("clearFilters")?.addEventListener("click", () => {
    if(search) search.value = "";
    activeCategory = "All"; favoritesOnly = false;
    $("favoritesToggle")?.setAttribute("aria-pressed","false");
    if(sort) sort.value = "featured";
    document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b.dataset.filter === "All"));
    document.querySelectorAll(".category-card").forEach(b => b.classList.remove("selected"));
    render();
  });
  $("dialogClose")?.addEventListener("click", () => dialog?.close());
  dialog?.addEventListener("click", e => { if(e.target === dialog) dialog.close(); });
  const menuToggle = $("mobileMenuToggle"), nav = $("mainNav");
  menuToggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open"); menuToggle?.setAttribute("aria-expanded","false");
  }));
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); search?.focus();
    }
  });
  const year = $("year"); if(year) year.textContent = new Date().getFullYear();
  render();
})();