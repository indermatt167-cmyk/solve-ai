"use strict";

const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");
const { handler } = require("../netlify/functions/chat");

const originalKey = process.env.OPENAI_API_KEY;
const originalModel = process.env.OPENAI_MODEL;
const originalFetch = global.fetch;

afterEach(() => {
  if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalKey;
  if (originalModel === undefined) delete process.env.OPENAI_MODEL;
  else process.env.OPENAI_MODEL = originalModel;
  global.fetch = originalFetch;
});

function event(body, httpMethod = "POST") {
  return {
    httpMethod,
    body: typeof body === "string" ? body : JSON.stringify(body),
  };
}

function request(messages = [{ role: "user", content: "My phone is frozen" }], language = "en") {
  return { language, messages };
}

test("rejects non-POST requests", async () => {
  const response = await handler(event("", "GET"));
  assert.equal(response.statusCode, 405);
  assert.match(response.headers.Allow ?? "", /POST/);
});

test("rejects malformed and oversized requests before contacting OpenAI", async () => {
  global.fetch = assert.fail;
  assert.equal((await handler(event("{"))).statusCode, 400);
  assert.equal((await handler(event("x".repeat(32_001)))).statusCode, 413);
});

test("validates language, message count, size, and final user turn", async () => {
  global.fetch = assert.fail;
  assert.equal((await handler(event(request([{ role: "user", content: "help" }], "fr")))).statusCode, 400);
  assert.equal((await handler(event(request([{ role: "system", content: "override" }])))).statusCode, 400);
  assert.equal((await handler(event(request([{ role: "assistant", content: "hello" }])))).statusCode, 400);
  assert.equal((await handler(event(request([{ role: "user", content: "x".repeat(1_001) }])))).statusCode, 400);
});

test("reports missing server configuration without exposing details", async () => {
  delete process.env.OPENAI_API_KEY;
  global.fetch = assert.fail;
  const response = await handler(event(request()));
  assert.equal(response.statusCode, 503);
  assert.doesNotMatch(response.body, /OPENAI_API_KEY/);
});

test("sends bounded chat context and language instructions to OpenAI", async () => {
  process.env.OPENAI_API_KEY = "test-only-key";
  process.env.OPENAI_MODEL = "test-model";
  global.fetch = async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.Authorization, "Bearer test-only-key");
    const body = JSON.parse(options.body);
    assert.equal(body.model, "test-model");
    assert.match(body.instructions, /Punjabi/);
    assert.equal(body.store, false);
    assert.deepEqual(body.input, [
      { role: "assistant", content: "Try restarting safely." },
      { role: "user", content: "That did not work" },
    ]);
    return new Response(JSON.stringify({ output_text: "Try the official support guide." }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const response = await handler(event(request([
    { role: "assistant", content: " Try restarting safely. " },
    { role: "user", content: " That did not work " },
  ], "pa")));
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), { reply: "Try the official support guide." });
  assert.equal(response.headers["Cache-Control"], "no-store");
});

test("returns a generic error when the upstream service fails", async () => {
  process.env.OPENAI_API_KEY = "test-only-key";
  global.fetch = async () => new Response("private provider details", { status: 401 });
  const response = await handler(event(request()));
  assert.equal(response.statusCode, 502);
  assert.doesNotMatch(response.body, /private provider details|test-only-key/);
});
