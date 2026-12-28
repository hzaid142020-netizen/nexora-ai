"use strict";
const { chromium } = require("playwright");
const SITE = process.env.SITE_URL || "https://nexora-ai-inky-three.vercel.app";
const failures = [];
const checked = [];
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(15000);
  const sitemapResponse = await page.request.get(SITE + "/sitemap.xml");
  if (!sitemapResponse.ok()) throw new Error("Sitemap request failed: HTTP " + sitemapResponse.status());
  const xml = await sitemapResponse.text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\\/loc>/g)].map(match => match[1].trim());
  if (!urls.length) throw new Error("No URLs found in sitemap");
  for (const url of urls) {
    const pageErrors = [];
    const badResponses = [];
    const onPageError = error => pageErrors.push(error.message);
    const onResponse = response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(SITE).origin) {
        badResponses.push(response.status() + " " + response.url());
      }
    };
    page.on("pageerror", onPageError);
    page.on("response", onResponse);
    try {
      const response = await page.goto(url, { waitUntil: "domcontentloaded" });
      if (!response || !response.ok()) failures.push(url + " returned " + (response ? response.status() : "no response"));
      const title = await page.title();
      if (!title.trim()) failures.push(url + " has an empty document title");
      const h1Count = await page.locator("h1").count();
      if (h1Count !== 1) failures.push(url + " has " + h1Count + " H1 elements (expected 1)");
      const brokenAnchors = await page.locator('a[href=""], a:not([href])').count();
      if (brokenAnchors) failures.push(url + " has " + brokenAnchors + " anchors without a destination");
      await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth + 1).then(ok => {
        if (!ok) failures.push(url + " overflows horizontally at 390px viewport");
      });
      await page.waitForTimeout(150);
      for (const error of pageErrors) failures.push(url + " JavaScript error: " + error);
      for (const response of badResponses) failures.push(url + " resource error: " + response);
      checked.push(url);
    } catch (error) {
      failures.push(url + " navigation/test failed: " + error.message);
    } finally {
      page.off("pageerror", onPageError);
      page.off("response", onResponse);
    }
  }
  await browser.close();
  console.log("NEXORA BROWSER SMOKE TEST");
  console.log("Pages checked: " + checked.length + "/" + urls.length);
  console.log("Failures: " + failures.length);
  failures.forEach(item => console.error("FAIL: " + item));
  if (failures.length) process.exit(1);
  console.log("PASS: all sitemap pages loaded and passed basic mobile checks.");
})().catch(error => { console.error(error); process.exit(1); });
