(function(){
  "use strict";
  const STORAGE_KEY="nexora-local-feedback-v1";
  const slug=location.pathname.split("/").pop().replace(/\.html$/,"");
  const data=Array.isArray(window.NEXORA_TOOLS)?window.NEXORA_TOOLS:[];
  const tool=data.find(item=>item.id===slug);
  const article=document.querySelector(".tool-panel")||document.querySelector("article");
  const anchor=document.querySelector(".tool-disclaimer");
  if(!article||!anchor||!tool||document.getElementById("nexora-feedback"))return;
  const style=document.createElement("style");
  style.textContent=`
    #nexora-feedback{margin:30px 0;padding:26px;border:1px solid var(--border,var(--line));border-radius:18px;background:var(--surface,var(--panel2));color:var(--text)}
    #nexora-feedback h2{margin:0 0 8px;font-size:1.55rem}
    #nexora-feedback p{line-height:1.7}
    .nx-feedback-muted{opacity:.72;font-size:.9rem}
    .nx-stars{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}
    .nx-star{border:1px solid var(--border,var(--line));background:transparent;color:var(--text);border-radius:10px;padding:9px 13px;font-size:1.35rem}
    .nx-star[aria-pressed="true"]{border-color:var(--accent,#a78bfa);background:rgba(167,139,250,.16);color:#f6cf65}
    #nx-feedback-text{width:100%;min-height:105px;resize:vertical;padding:13px;border-radius:12px;border:1px solid var(--border,var(--line));background:var(--bg,#080b14);color:var(--text);font:inherit}
    .nx-feedback-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:13px}
    .nx-feedback-actions button{border:1px solid var(--border,var(--line));border-radius:10px;padding:10px 15px;background:var(--accent,#a78bfa);color:#101020;font-weight:700}
    .nx-feedback-actions .nx-secondary{background:transparent;color:var(--text)}
    #nx-feedback-status{min-height:1.5em;margin:10px 0 0}
    #nx-own-feedback{margin-top:20px;padding:16px;border-radius:12px;background:rgba(127,127,127,.09);overflow-wrap:anywhere}
    @media(max-width:600px){#nexora-feedback{padding:18px}.nx-star{padding:8px 10px}}
  `;
  document.head.appendChild(style);
  const section=document.createElement("section");
  section.id="nexora-feedback";
  section.className="tool-section";
  section.setAttribute("aria-labelledby","nx-feedback-title");
  section.innerHTML='<h2 id="nx-feedback-title"></h2><p>How useful was this tool for you? Choose a rating and optionally leave a short note.</p><div class="nx-stars" role="group" aria-label="Choose a rating from one to five stars">'+[1,2,3,4,5].map(n=>'<button type="button" class="nx-star" data-rating="'+n+'" aria-label="'+n+' out of 5 stars" aria-pressed="false">★</button>').join("")+'</div><label for="nx-feedback-text"><strong>Your feedback (optional)</strong></label><textarea id="nx-feedback-text" maxlength="500" placeholder="Share what worked well or what could be improved (max 500 characters)."></textarea><div class="nx-feedback-actions"><button type="button" id="nx-save-feedback">Save my feedback</button><button type="button" id="nx-clear-feedback" class="nx-secondary">Clear form</button></div><p id="nx-feedback-status" class="nx-feedback-muted" role="status" aria-live="polite"></p><div id="nx-own-feedback" hidden></div><p class="nx-feedback-muted">Privacy note: This is a local demo. Your rating and note are saved only in this browser on this device. They are not sent to Nexora AI, shown to other visitors, or included in public ratings.</p>';
  section.querySelector("#nx-feedback-title").textContent="Rate "+tool.name+" on Nexora AI";
  anchor.parentNode.insertBefore(section,anchor);
  let selected=0;
  const stars=[...section.querySelectorAll(".nx-star")];
  const textarea=section.querySelector("#nx-feedback-text");
  const status=section.querySelector("#nx-feedback-status");
  const own=section.querySelector("#nx-own-feedback");
  function read(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");return value&&typeof value==="object"?value:{}}catch(e){return {}}}
  function paint(){stars.forEach(btn=>{const n=Number(btn.dataset.rating);btn.setAttribute("aria-pressed",String(n===selected));btn.textContent=n<=selected?"★":"☆"});}
  function showSaved(){const item=read()[slug];own.replaceChildren();if(!item||!Number.isInteger(item.rating)||item.rating<1||item.rating>5){own.hidden=true;return;}own.hidden=false;const heading=document.createElement("strong");heading.textContent="Your saved feedback";const rating=document.createElement("p");rating.textContent="Your rating: "+"★".repeat(item.rating)+"☆".repeat(5-item.rating)+" ("+item.rating+"/5)";own.append(heading,rating);if(item.note){const note=document.createElement("p");note.textContent=item.note;own.append(note);}const remove=document.createElement("button");remove.type="button";remove.className="nx-secondary";remove.textContent="Delete my local feedback";remove.addEventListener("click",()=>{const all=read();delete all[slug];try{localStorage.setItem(STORAGE_KEY,JSON.stringify(all));selected=0;textarea.value="";paint();showSaved();status.textContent="Your local feedback was deleted from this browser.";}catch(e){status.textContent="Could not update browser storage. Check your browser settings.";}});own.append(remove);}
  stars.forEach(btn=>btn.addEventListener("click",()=>{selected=Number(btn.dataset.rating);paint();status.textContent="Selected "+selected+" out of 5 stars.";}));
  section.querySelector("#nx-save-feedback").addEventListener("click",()=>{if(!selected){status.textContent="Please choose a star rating first.";return;}const all=read();all[slug]={rating:selected,note:textarea.value.trim(),updatedAt:new Date().toISOString()};try{localStorage.setItem(STORAGE_KEY,JSON.stringify(all));showSaved();status.textContent="Saved on this device only. It has not been submitted publicly.";}catch(e){status.textContent="Could not save. Your browser may have local storage disabled or full."; }});
  section.querySelector("#nx-clear-feedback").addEventListener("click",()=>{selected=0;textarea.value="";paint();status.textContent="Form cleared. Previously saved feedback is unchanged.";});
  showSaved();paint();
})();