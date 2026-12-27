"use strict";

const MAX_BODY_BYTES = 32_000;
const MAX_MESSAGES = 8;
const MAX_MESSAGE_LENGTH = 1_000;
const languages = {
  en: "English",
  hi: "Hindi",
  pa: "Punjabi",
};

function jsonResponse(statusCode, payload, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
  };
}

function parseMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return null;
  }

  const normalized = [];
  for (const message of messages) {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string"
    ) {
      return null;
    }
    const content = message.content.trim();
    if (!content || content.length > MAX_MESSAGE_LENGTH) return null;
    normalized.push({ role: message.role, content });
  }
  return normalized.at(-1).role === "user" ? normalized : null;
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method not allowed." }, { Allow: "POST" });
  }
  if (!event.body || Buffer.byteLength(event.body, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse(413, { error: "Request is too large." });
  }

  let request;
  try {
    request = JSON.parse(event.body);
  } catch {
    return jsonResponse(400, { error: "Invalid JSON request." });
  }

  const language = languages[request?.language];
  const messages = parseMessages(request?.messages);
  if (!language || !messages) {
    return jsonResponse(400, { error: "Please provide a supported language and valid messages." });
  }
  if (!process.env.OPENAI_API_KEY) {
    return jsonResponse(503, { error: "The chat service is not configured." });
  }

  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: `You are Solve AI, a careful and friendly tech-help assistant. Reply in ${language}. Give clear, practical steps using simple language. Ask one brief clarifying question if needed. Never ask for passwords, verification codes, or private account details. Do not claim to access devices or accounts. For urgent financial or account security risks, advise contacting the provider through its official website or phone number. Keep the response concise and do not present guesses as facts.`,
        input: messages,
        max_output_tokens: 500,
        store: false,
      }),
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    return jsonResponse(timedOut ? 504 : 502, { error: "The chat service is temporarily unavailable." });
  }

  if (!upstream.ok) {
    console.error("OpenAI Responses API request failed with status", upstream.status);
    return jsonResponse(502, { error: "The chat service is temporarily unavailable." });
  }

  let payload;
  try {
    payload = await upstream.json();
  } catch {
    return jsonResponse(502, { error: "The chat service returned an invalid response." });
  }
  if (!payload || typeof payload !== "object") {
    return jsonResponse(502, { error: "The chat service returned an invalid response." });
  }

  const reply = typeof payload.output_text === "string"
    ? payload.output_text.trim()
    : (Array.isArray(payload.output) ? payload.output : [])
      .flatMap((item) => Array.isArray(item?.content) ? item.content : [])
      .filter((item) => item.type === "output_text" && typeof item.text === "string")
      .map((item) => item.text)
      .join("")
      .trim();
  if (!reply) {
    return jsonResponse(502, { error: "The chat service returned an empty response." });
  }
  return jsonResponse(200, { reply });
};
