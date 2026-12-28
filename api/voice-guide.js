"use strict";
const WINDOW_MS = 60000;
const MAX_REQUESTS_PER_WINDOW = 6;
const MAX_MESSAGE_CHARS = 1800;
const requestWindows = new Map();\n
function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(payload));
}
function clientKey(req) {
  return String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "unknown").split(",")[0].trim();
}
function allowedOrigin(req) {
  if (!req.headers.origin) return true;
  try {
    const host = new URL(req.headers.origin).host;
    return host === "nexora-ai-inky-three.vercel.app" || host === (process.env.VERCEL_URL || "");
  } catch { return false; }
}
function extractText(data) {
  if (typeof data.output_text === "string") return data.output_text.trim();
  const out = [];
  for (const item of data.output || []) {
    if (item.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content) if (part.type === "output_text" && typeof part.text === "string") out.push(part.text);
  }
  return out.join("\n").trim();
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Method not allowed." });
  }
  if (!allowedOrigin(req)) return send(res, 403, { error: "Origin not allowed." });
  if (process.env.VOICE_GUIDE_LIVE_ENABLED !== "true" || !process.env.OPENAI_API_KEY) {
    return send(res, 503, { error: "Live AI is not enabled. Built-in guidance remains available." });
  }
  const now = Date.now();
  const key = clientKey(req);
  const current = requestWindows.get(key);
  if (current && now - current.startedAt < WINDOW_MS && current.count >= MAX_REQUESTS_PER_WINDOW) {
    return send(res, 429, { error: "Please wait a minute before asking another question." });
  }
  if (!current || now - current.startedAt >= WINDOW_MS) requestWindows.set(key, { startedAt: now, count: 1 });
  else current.count += 1;

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return send(res, 400, { error: "Invalid JSON body." }); }
  }
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const language = body?.language === "ur" ? "ur" : "en";
  if (!message || message.length > MAX_MESSAGE_CHARS) return send(res, 400, { error: "Enter a question under 1,800 characters." });

  const instructions = [
    "You are Nexora Voice Guide, a clear and patient bilingual guide for an AI discovery and learning website.",
    "Answer in " + (language === "ur" ? "natural Urdu script, not Roman Urdu" : "plain natural English") + ".",
    "Use short, spoken-friendly paragraphs and simple steps. Explain technical terms briefly.",
    "Be honest about uncertainty. Never invent current prices, product features, rankings, citations, or benchmark results.",
    "Nexora is an independent directory. Do not claim endorsement or hands-on testing unless a published report is provided.",
    "Do not claim to browse the live web. Recommend checking official provider documentation for changing details.",
    "Never ask for passwords, verification codes, private documents, or sensitive personal information.",
    "For education, teach concepts and steps rather than helping users cheat or misrepresent work.",
    "Keep answers concise, age-appropriate and safe. Redirect unrelated or unsafe requests to safe information."
  ].join(" ");

  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-6.3-astra",
        instructions,
        input: message,
        max_output_tokens: 520,
        store: false
      }),
      signal: AbortSignal.timeout(20000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error("Voice Guide provider error:", upstream.status);
      return send(res, upstream.status === 429 ? 503 : 502, { error: "The AI service could not complete this request." });
    }
    const reply = extractText(data);
    if (!reply) return send(res, 502, { error: "The AI service returned an empty answer." });
    return send(res, 200, { reply, language, mode: "live-ai" });
  } catch (error) {
    console.error("Voice Guide request failed:", error.name || "Error");
    return send(res, 502, { error: "The AI service is temporarily unavailable." });
  }
};

module.exports.config = { api: { bodyParser: { sizeLimit: "4kb" } } };
