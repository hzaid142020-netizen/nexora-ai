/*
  NEXORA AI — SAFE SITE AUDIT
  Run with: node build-seo.js
  This script is intentionally read-only. It never overwrites pages, app.js or sitemap.xml.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = __dirname;
const SITE = "https://nexora-ai-inky-three.vercel.app";
const dataPath = path.join(ROOT, "assets", "data.js");
const sitemapPath = path.join(ROOT, "sitemap.xml");
const toolsDir = path.join(ROOT, "tools");
const pagesDir = path.join(ROOT, "pages");
const errors = [];
const warnings = [];
const sandbox = { window: {} };
if (!fs.existsSync(dataPath)) {
  console.error("FAIL: assets/data.js not found.");
  process.exit(1);
}
vm.runInNewContext(fs.readFileSync(dataPath, "utf8"), sandbox, { timeout: 3000 });
const tools = sandbox.window.NEXORA_TOOLS;
if (!Array.isArray(tools) || !tools.length) {
  console.error("FAIL: No tools found in assets/data.js.");
  process.exit(1);
}
const seen = new Set();
for (const tool of tools) {
  const id = String(tool.id || "").trim();
  if (!id) errors.push("Tool has no id: " + (tool.name || "(unnamed)"));
  if (seen.has(id)) errors.push("Duplicate tool id: " + id);
  seen.add(id);
  if (!tool.name) errors.push("Missing name for tool id: " + id);
  if (!tool.category) warnings.push("Missing category: " + id);
  if (!tool.description) warnings.push("Missing description: " + id);
  if (!/^https:\/\//i.test(String(tool.url || ""))) warnings.push("Official URL is missing or not HTTPS: " + id);
  const file = path.join(toolsDir, id + ".html");
  if (!fs.existsSync(file)) {
    errors.push("Missing tool page: tools/" + id + ".html");
    continue;
  }
  const html = fs.readFileSync(file, "utf8");
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push("Missing title: tools/" + id + ".html");
  if (!/<meta\b[^>]*name=["']description["'][^>]*>/i.test(html)) errors.push("Missing meta description: tools/" + id + ".html");
  const canonicals = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || [];
  if (canonicals.length !== 1) errors.push("Expected exactly one canonical URL: tools/" + id + ".html");
  else if (!canonicals[0].includes(SITE + "/tools/" + id + ".html")) errors.push("Canonical URL mismatch: tools/" + id + ".html");
  const schemas = [...html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)];
  if (!schemas.length) warnings.push("No JSON-LD schema: tools/" + id + ".html");
  for (const match of schemas) {
    try { JSON.parse(match[1]); }
    catch (_) { errors.push("Invalid JSON-LD: tools/" + id + ".html"); }
  }
}
const pageFiles = fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir).filter(x => x.endsWith(".html")) : [];
for (const file of pageFiles) {
  const html = fs.readFileSync(path.join(pagesDir, file), "utf8");
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push("Missing title: pages/" + file);
  if (!/<meta\b[^>]*name=["']description["'][^>]*>/i.test(html)) errors.push("Missing meta description: pages/" + file);
  const canonicals = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || [];
  if (canonicals.length !== 1) errors.push("Expected exactly one canonical URL: pages/" + file);
}
if (!fs.existsSync(sitemapPath)) errors.push("Missing sitemap.xml");
else {
  const sitemap = fs.readFileSync(sitemapPath, "utf8");
  if (!sitemap.trimStart().startsWith('<?xml')) errors.push("XML declaration is not at the start of sitemap.xml");
  if (!sitemap.includes("</urlset>")) errors.push("Sitemap is missing closing urlset tag");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x => x[1]);
  if (new Set(urls).size !== urls.length) errors.push("Duplicate URLs in sitemap.xml");
  for (const tool of tools) {
    const expected = SITE + "/tools/" + tool.id + ".html";
    if (!urls.includes(expected)) errors.push("Tool page missing from sitemap: " + expected);
  }
  for (const file of pageFiles) {
    const expected = SITE + "/pages/" + file;
    if (!urls.includes(expected)) errors.push("Page missing from sitemap: " + expected);
  }
}
console.log("NEXORA AI — READ-ONLY AUDIT");
console.log("Tools checked: " + tools.length);
console.log("Content pages checked: " + pageFiles.length);
console.log("Errors: " + errors.length);
console.log("Warnings: " + warnings.length);
for (const item of errors) console.error("ERROR: " + item);
for (const item of warnings) console.warn("WARNING: " + item);
if (!errors.length) console.log("PASS: No structural SEO errors found.");
if (errors.length) process.exitCode = 1;
