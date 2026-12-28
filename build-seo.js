/*
  NEXORA AI — READ-ONLY SITE QUALITY AUDIT
  Run from the project root: node build-seo.js
  This script only reads files. It never writes or overwrites website content.
*/
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const SITE = "https://nexora-ai-inky-three.vercel.app";
const ROOT = __dirname;
const toolsDir = path.join(ROOT, "tools");
const pagesDir = path.join(ROOT, "pages");
const dataPath = path.join(ROOT, "assets", "data.js");
const sitemapPath = path.join(ROOT, "sitemap.xml");
const robotsPath = path.join(ROOT, "robots.txt");
const errors = [];
const warnings = [];
const checkedFiles = [];
function readText(file) {
  return fs.readFileSync(file, "utf8");
}
function auditHtml(file, expectedUrl, label) {
  if (!fs.existsSync(file)) {
    errors.push("Missing file: " + label);
    return;
  }
  const html = readText(file);
  checkedFiles.push(label);
  const titles = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)];
  if (titles.length !== 1 || !titles[0][1].trim()) errors.push("Expected exactly one non-empty title: " + label);
  else if (titles[0][1].trim().length > 70) warnings.push("Long title (" + titles[0][1].trim().length + " chars): " + label);
  const descriptions = [...html.matchAll(/<meta\b[^>]*name=["']description["'][^>]*>/gi)];
  if (descriptions.length !== 1) errors.push("Expected exactly one meta description: " + label);
  else {
    const value = (descriptions[0][0].match(/content="([^"]*)"/i) || [])[1] || "";
    if (!value) errors.push("Empty meta description: " + label);
    else if (value.length < 50 || value.length > 160) warnings.push("Meta description length " + value.length + ": " + label);
  }
  const canonicals = [...html.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi)];
  if (canonicals.length !== 1) errors.push("Expected exactly one canonical URL: " + label);
  else if (!canonicals[0][0].includes(expectedUrl)) errors.push("Canonical URL mismatch: " + label);
  for (const [tag, pattern] of [
    ["Open Graph title", /property=["']og:title["']/i],
    ["Open Graph description", /property=["']og:description["']/i],
    ["Open Graph URL", /property=["']og:url["']/i],
    ["Open Graph image", /property=["']og:image["']/i],
    ["Twitter card", /name=["']twitter:card["']/i],
    ["Twitter title", /name=["']twitter:title["']/i],
    ["Twitter description", /name=["']twitter:description["']/i],
    ["Twitter image", /name=["']twitter:image["']/i]
  ]) if (!pattern.test(html)) errors.push("Missing " + tag + ": " + label);
  const schemas = [...html.matchAll(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi)];
  if (!schemas.length) errors.push("Missing JSON-LD structured data: " + label);
  for (const match of schemas) {
    try { JSON.parse(match[1]); }
    catch (_) { errors.push("Invalid JSON-LD: " + label); }
  }
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map(x => x[1]);
  if (new Set(ids).size !== ids.length) errors.push("Duplicate HTML id attribute: " + label);
  const unsafeBlank = [...html.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)]
    .filter(x => !/\brel=["'][^"']*(noopener|noreferrer)/i.test(x[0]));
  if (unsafeBlank.length) errors.push("External target=_blank links missing rel=noopener/noreferrer: " + label);
}
if (!fs.existsSync(dataPath)) {
  console.error("FAIL: assets/data.js not found.");
  process.exit(1);
}
const sandbox = { window: {} };
vm.runInNewContext(readText(dataPath), sandbox, { timeout: 3000 });
const tools = sandbox.window.NEXORA_TOOLS;
if (!Array.isArray(tools) || !tools.length) {
  console.error("FAIL: No tools found in assets/data.js.");
  process.exit(1);
}
const seen = new Set();
for (const tool of tools) {
  const id = String(tool.id || "").trim();
  if (!id) { errors.push("Tool has no id: " + (tool.name || "(unnamed)")); continue; }
  if (seen.has(id)) errors.push("Duplicate tool id: " + id);
  seen.add(id);
  if (!tool.name) errors.push("Missing tool name: " + id);
  if (!tool.category) warnings.push("Missing tool category: " + id);
  if (!tool.description) warnings.push("Missing tool description: " + id);
  if (!/^https:\/\//i.test(String(tool.url || ""))) warnings.push("Official URL missing or not HTTPS: " + id);
  const toolPagePath = path.join(toolsDir, id + ".html");
  auditHtml(toolPagePath, SITE + "/tools/" + id + ".html", "tools/" + id + ".html");
  if (fs.existsSync(toolPagePath) && !readText(toolPagePath).includes('href="../pages/affiliate-disclosure.html"')) errors.push("Missing Affiliate Disclosure link: tools/" + id + ".html");
  if (fs.existsSync(toolPagePath) && !readText(toolPagePath).includes("data-verification-panel")) errors.push("Missing editorial verification record: tools/" + id + ".html");
}
const pageFiles = fs.existsSync(pagesDir) ? fs.readdirSync(pagesDir).filter(x => x.endsWith(".html")).sort() : [];
for (const file of pageFiles) auditHtml(path.join(pagesDir, file), SITE + "/pages/" + file, "pages/" + file);
auditHtml(path.join(ROOT, "index.html"), SITE + "/", "index.html");
const homepage = readText(path.join(ROOT, "index.html"));
for (const category of [...new Set(tools.map(tool => tool.category).filter(Boolean))]) {
  if (!homepage.includes('data-category="' + category + '"')) errors.push("Homepage category card missing: " + category);
}
const errorPagePath = path.join(ROOT, "404.html");
if (!fs.existsSync(errorPagePath)) errors.push("Missing custom 404.html page");
else {
  const errorPage = readText(errorPagePath);
  if (!/<title>[^<]*Page Not Found[^<]*<\/title>/i.test(errorPage)) errors.push("Custom 404 page is missing its title");
  if (!/<meta\b[^>]*name=["']robots["'][^>]*content=["']noindex,follow["']/i.test(errorPage)) errors.push("Custom 404 page should use noindex,follow");
  if (!errorPage.includes("/assets/style.css") || !errorPage.includes("/favicon.svg")) errors.push("Custom 404 page is missing shared assets");
  if (/<a\b[^>]*target=["']_blank["'][^>]*>/i.test(errorPage)) warnings.push("Review external target=_blank links on 404.html");
  if (checkedFiles.includes("404.html")) errors.push("Unexpected duplicate audit entry for 404.html");
  checkedFiles.push("404.html");
}

if (!fs.existsSync(sitemapPath)) errors.push("Missing sitemap.xml");
else {
  const sitemap = readText(sitemapPath);
  if (!sitemap.trimStart().startsWith('<?xml')) errors.push("XML declaration is not at the start of sitemap.xml");
  if (!sitemap.includes("</urlset>")) errors.push("Sitemap is missing closing urlset tag");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x => x[1]);
  if (new Set(urls).size !== urls.length) errors.push("Duplicate URLs in sitemap.xml");
  const expected = [SITE + "/", ...tools.map(t => SITE + "/tools/" + t.id + ".html"), ...pageFiles.map(f => SITE + "/pages/" + f)];
  for (const url of expected) if (!urls.includes(url)) errors.push("Missing sitemap URL: " + url);
  for (const url of urls) if (!expected.includes(url)) errors.push("Unexpected sitemap URL: " + url);
  if (urls.length !== expected.length) errors.push("Sitemap URL count mismatch: expected " + expected.length + ", found " + urls.length);
}
if (!fs.existsSync(robotsPath) || !readText(robotsPath).includes(SITE + "/sitemap.xml")) errors.push("robots.txt does not reference the correct sitemap URL");
function auditLocalReferences() {
  for (const label of checkedFiles) {
    if (!label.endsWith(".html")) continue;
    const file = path.join(ROOT, label);
    const html = readText(file);
    const references = [...html.matchAll(/\b(?:href|src|action)\s*=\s*(["'])(.*?)\1/gi)];
    for (const match of references) {
      const reference = match[2].trim();
      // Skip href/src values assembled dynamically inside inline JavaScript.
      if (reference.includes("$" + "{") || /'\s*\+|\+\s*'/i.test(reference)) continue;
      if (!reference || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference)) continue;
      const pathname = reference.split(/[?#]/, 1)[0];
      if (!pathname) continue;
      let decoded;
      try { decoded = decodeURIComponent(pathname); }
      catch (_) {
        errors.push("Invalid URL encoding in local reference: " + label + " -> " + reference);
        continue;
      }
      const target = decoded.startsWith("/")
        ? path.resolve(ROOT, "." + decoded)
        : path.resolve(path.dirname(file), decoded);
      const relative = path.relative(ROOT, target);
      if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) {
        errors.push("Local reference escapes project directory: " + label + " -> " + reference);
      } else if (!fs.existsSync(target)) {
        errors.push("Broken local reference: " + label + " -> " + reference);
      }
    }
  }
}
auditLocalReferences();

// Verify deployment-level security headers are present in Vercel configuration.
const vercelConfigPath = path.join(ROOT, "vercel.json");
if (!fs.existsSync(vercelConfigPath)) {
  errors.push("Missing vercel.json security-header configuration");
} else {
  try {
    const config = JSON.parse(readText(vercelConfigPath));
    const allHeaders = (config.headers || []).flatMap(rule => rule.headers || []);
    const requiredHeaders = [
      "X-Content-Type-Options",
      "Referrer-Policy",
      "X-Frame-Options",
      "Permissions-Policy"
    ];
    for (const name of requiredHeaders) {
      if (!allHeaders.some(header => String(header.key).toLowerCase() === name.toLowerCase() && String(header.value || "").trim())) {
        errors.push("Missing or empty Vercel security header: " + name);
      }
    }
  } catch (_) {
    errors.push("vercel.json is not valid JSON");
  }
}

console.log("NEXORA AI — READ-ONLY SITE AUDIT");
console.log("Tool pages checked: " + tools.length);
console.log("Content pages checked: " + (pageFiles.length + 1));
console.log("HTML files checked: " + checkedFiles.length);
console.log("Errors: " + errors.length);
console.log("Warnings: " + warnings.length);
for (const item of errors) console.error("ERROR: " + item);
for (const item of warnings) console.warn("WARNING: " + item);
if (!errors.length) console.log("PASS: No structural, metadata, schema, sitemap or basic link-security errors found.");
if (errors.length) process.exitCode = 1;
