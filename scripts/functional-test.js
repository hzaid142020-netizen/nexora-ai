"use strict";
const { chromium } = require("playwright");
const SITE = (process.env.SITE_URL || "https://nexora-ai-inky-three.vercel.app").replace(/\/$/, "");
const failures = [];
const passed = [];
function check(condition, message) {
  if (!condition) throw new Error(message);
  passed.push(message);
}
async function run(name, fn) {
  try { await fn(); console.log("PASS: " + name); }
  catch (error) { failures.push(name + ": " + error.message); console.error("FAIL: " + name + ": " + error.message); }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", error => failures.push("Uncaught browser error: " + error.message));

  await run("Directory search, category filters, sort, favorites and persistence", async () => {
    await page.goto(SITE + "/", { waitUntil: "domcontentloaded" });
    await page.locator("#toolGrid .tool-card").first().waitFor();
    check(await page.locator("#toolGrid .tool-card").count() === 24, "Directory renders all 24 tools");
    await page.locator("#searchInput").fill("ChatGPT");
    check(await page.locator("#toolGrid .tool-card").count() === 1, "Search narrows results to ChatGPT");
    check((await page.locator("#toolGrid").innerText()).includes("ChatGPT"), "Search result contains ChatGPT");
    await page.locator("#searchInput").fill("");
    await page.locator('[data-filter="Writing"]').click();
    check(await page.locator("#toolGrid .tool-card").count() === 4, "Writing category returns four tools");
    await page.locator('[data-filter="All"]').click();
    await page.locator("#sortSelect").selectOption("za");
    const firstName = await page.locator("#toolGrid .tool-card h3").first().innerText();
    check(firstName.trim().toLowerCase() === "zapier", "Z-to-A sort puts Zapier first");
    await page.locator("#sortSelect").selectOption("featured");
    await page.locator("#toolGrid .save-tool").first().click();
    check(await page.locator("#savedCount").innerText() === "1", "Favorite counter increments");
    await page.locator("#favoritesToggle").click();
    check(await page.locator("#toolGrid .tool-card").count() === 1, "Saved filter shows only favorited tool");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#toolGrid .tool-card").first().waitFor();
    check(await page.locator("#savedCount").innerText() === "1", "Favorite persists after reload");
    await page.locator("#favoritesToggle").click();
    await page.locator("#toolGrid .save-tool").first().click();
    check(await page.locator("#savedCount").innerText() === "0", "Favorite can be removed");
  });

  await run("Bilingual Voice Guide, topic answers and browser-safe fallback", async () => {
    await page.goto(SITE + "/pages/voice-guide.html", { waitUntil: "domcontentloaded" });
    check((await page.title()).includes("Nexora Voice Guide"), "Voice Guide page title loads");
    await page.locator('[data-topic="study"]').click();
    check((await page.locator("#answerText").innerText()).includes("textbook"), "Study topic renders guidance");
    await page.locator('[data-lang="ur"]').click();
    check(await page.locator("#voiceGuide").getAttribute("dir") === "rtl", "Urdu mode switches to right-to-left");
    await page.locator("#question").fill("AI کیا ہے؟");
    await page.locator("#ask").click();
    await page.waitForTimeout(700);
    check((await page.locator("#answerText").innerText()).length > 10, "Question returns built-in guidance when live AI is disabled");
    check((await page.locator("#status").innerText()).length > 0, "Voice Guide provides request status feedback");\n    check(await page.locator("#previewVoice").isVisible(), "Voice preview control is visible");\n    await page.locator("#previewVoice").click();\n    await page.locator("#stop").click();\n    check(await page.locator("#voice option").count() >= 1, "Voice selector always includes automatic mode");
  });

  await run("Compare AI selectors, comparison matrix and swap", async () => {
    await page.goto(SITE + "/pages/compare.html", { waitUntil: "domcontentloaded" });
    await page.locator("#toolOne").waitFor();
    const firstOptions = await page.locator("#toolOne option").count();
    const secondOptions = await page.locator("#toolTwo option").count();
    check(firstOptions === 24 && secondOptions === 24, "Both comparison selectors load 24 tools");
    await page.locator("#toolOne").selectOption("chatgpt");
    await page.locator("#toolTwo").selectOption("claude");
    check((await page.locator("#comparison").innerText()).includes("ChatGPT"), "First comparison card shows ChatGPT");
    check((await page.locator("#comparison").innerText()).includes("Claude"), "Second comparison card shows Claude");
    check(await page.locator("#comparisonMatrix table").count() === 1, "Comparison matrix renders");
    await page.locator("#swapTools").click();
    check(await page.locator("#toolOne").inputValue() === "claude", "Swap moves Claude to first selector");
    check(await page.locator("#toolTwo").inputValue() === "chatgpt", "Swap moves ChatGPT to second selector");
  });

  await run("AI Tool Finder recommendations and reset", async () => {
    await page.goto(SITE + "/pages/tool-finder.html", { waitUntil: "domcontentloaded" });
    await page.locator('[data-goal="coding"]').click();
    check((await page.locator("#finderResult h2").innerText()).toLowerCase().includes("coding"), "Finder heading updates for coding goal");
    check(await page.locator("#toolResults .tool").count() > 0, "Finder displays recommendations");
    await page.locator('[data-priority="specialist"]').click();
    check(await page.locator('[data-priority="specialist"]').getAttribute("aria-pressed") === "true", "Specialist priority becomes selected");
    await page.locator("#resetFinder").click();
    check(await page.locator('[data-goal="study"]').getAttribute("aria-pressed") === "true", "Reset restores study goal");
    check(await page.locator('[data-priority="beginner"]').getAttribute("aria-pressed") === "true", "Reset restores beginner priority");
  });

  await run("Start Here guided tour navigation", async () => {
    await page.goto(SITE + "/pages/start-here.html", { waitUntil: "domcontentloaded" });
    const before = await page.locator("#walkCount").innerText();
    await page.locator("#walkNext").click();
    const after = await page.locator("#walkCount").innerText();
    check(before !== after, "Next advances the guided tour");
    await page.locator("#walkPrev").click();
    check(await page.locator("#walkCount").innerText() === before, "Back returns to previous tour step");
    await page.locator('[data-goal="coding"]').click();
    check((await page.locator("#goalResult").innerText()).toLowerCase().includes("coding"), "Goal selection updates route recommendations");
  });

  await run("Budget Planner calculations, add row and clear prices", async () => {
    await page.goto(SITE + "/pages/budget-planner.html", { waitUntil: "domcontentloaded" });
    await page.locator("#clear").click();
    const prices = page.locator('#rows input[type="number"]');
    await prices.nth(0).fill("1000");
    await prices.nth(1).fill("2000");
    await page.locator("#budget").fill("2500");
    check((await page.locator("#total").innerText()).includes("3,000"), "Budget total recalculates to PKR 3,000");
    check((await page.locator("#status").innerText()).toLowerCase().includes("over"), "Planner flags spending above budget");
    const beforeRows = await page.locator("#rows .tool-row").count();
    await page.locator("#add").click();
    check(await page.locator("#rows .tool-row").count() === beforeRows + 1, "Add tool creates a new row");
    await page.locator("#clear").click();
    check((await page.locator("#total").innerText()).includes("0"), "Clear prices resets total to zero");
  });

  await run("Benchmark worksheet scoring, local save, export and reset", async () => {
    await page.goto(SITE + "/pages/ai-testing-lab.html", { waitUntil: "domcontentloaded" });
    await page.locator("#toolName").fill("Smoke Test Tool");
    await page.locator("#taskName").fill("Functional verification");
    for (const id of ["sAccuracy","sInstructions","sClarity","sEvidence","sEase","sValue"]) await page.locator("#" + id).selectOption("5");
    check((await page.locator("#scoreTotal").innerText()).includes("100"), "Six maximum ratings calculate 100/100");
    await page.locator("#saveRecord").click();
    check((await page.locator("#savedRecords").innerText()).includes("Smoke Test Tool"), "Benchmark record is saved locally");
    const downloadPromise = page.waitForEvent("download");
    await page.locator("#exportRecords").click();
    const download = await downloadPromise;
    check(download.suggestedFilename().endsWith(".json"), "Export downloads a JSON file");
    await page.locator("#resetForm").click();
    check(await page.locator("#scoreTotal").innerText() === "— / 100", "Reset clears score inputs");
  });

  await browser.close();
  console.log("NEXORA FUNCTIONAL TEST SUMMARY");
  console.log("Checks passed: " + passed.length);
  console.log("Failures: " + failures.length);
  failures.forEach(item => console.error("FAIL: " + item));
  if (failures.length) process.exit(1);
  console.log("PASS: all interactive feature tests passed.");
})().catch(error => { console.error(error); process.exit(1); });