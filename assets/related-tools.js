(() => {
  "use strict";
  const tools = Array.isArray(window.NEXORA_TOOLS) ? window.NEXORA_TOOLS : [];
  const file = (location.pathname.split("/").pop() || "").replace(/\.html$/i, "");
  const currentId = file;
  const current = tools.find(tool => tool.id === currentId);
  if (!current || !current.category) return;

  const related = tools
    .filter(tool => tool.id !== current.id && tool.category === current.category)
    .slice(0, 3);
  if (!related.length) return;

  const style = document.createElement("style");
  style.textContent = `
    .nexora-related{margin:38px 0 28px;padding:26px;border:1px solid rgba(165,181,216,.16);border-radius:18px;background:linear-gradient(145deg,rgba(20,29,46,.92),rgba(12,18,30,.96))}
    .nexora-related h2{margin:0 0 7px;font-size:clamp(21px,3vw,27px);color:var(--text,#f4f6ff)}
    .nexora-related-intro{margin:0 0 19px;color:var(--muted,#98a3b9);font-size:14px;line-height:1.7}
    .nexora-related-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:13px}
    .nexora-related-card{display:flex;flex-direction:column;gap:8px;min-height:145px;padding:17px;border:1px solid rgba(165,181,216,.14);border-radius:13px;background:rgba(255,255,255,.025);text-decoration:none!important;transition:border-color .2s,transform .2s}
    .nexora-related-card:hover{border-color:#8b78cf;transform:translateY(-2px)}
    .nexora-related-card strong{font-size:16px;color:var(--text,#f4f6ff)}
    .nexora-related-card span{font-size:11px;color:#7de0d0;text-transform:uppercase;letter-spacing:.8px}
    .nexora-related-card p{margin:0;color:var(--muted,#98a3b9);font-size:12px;line-height:1.6}
    .nexora-related-footer{display:flex;justify-content:flex-end;margin-top:17px}
    .nexora-related-footer a{font-size:13px;font-weight:700;color:#70d9e8}
    @media(max-width:560px){.nexora-related{padding:18px}.nexora-related-grid{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);

  const section = document.createElement("section");
  section.className = "nexora-related";
  section.setAttribute("aria-labelledby", "nexoraRelatedTitle");
  const heading = document.createElement("h2");
  heading.id = "nexoraRelatedTitle";
  heading.textContent = "Explore Related AI Tools";
  const intro = document.createElement("p");
  intro.className = "nexora-related-intro";
  intro.textContent = "Discover other tools in the " + current.category + " category and explore different ways to approach your work.";
  const grid = document.createElement("div");
  grid.className = "nexora-related-grid";

  related.forEach(tool => {
    const card = document.createElement("a");
    card.className = "nexora-related-card";
    card.href = tool.id + ".html";
    const category = document.createElement("span");
    category.textContent = tool.category;
    const name = document.createElement("strong");
    name.textContent = tool.name;
    const description = document.createElement("p");
    description.textContent = tool.description || "Explore this AI tool.";
    card.append(category, name, description);
    grid.appendChild(card);
  });

  const footer = document.createElement("div");
  footer.className = "nexora-related-footer";
  const compare = document.createElement("a");
  compare.href = "../pages/compare.html";
  compare.textContent = "Compare AI tools side by side ↗";
  footer.appendChild(compare);
  section.append(heading, intro, grid, footer);

  const article = document.querySelector("article");
  const disclaimer = article && article.querySelector(".tool-disclaimer");
  if (disclaimer) article.insertBefore(section, disclaimer);
  else if (article) article.appendChild(section);
})();
