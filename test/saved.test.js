import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server.js";

async function withServer(fn) {
  const dir = await mkdtemp(join(tmpdir(), "job-board-test-"));
  const savedPath = join(dir, "saved.json");
  const server = createApp({ savedPath });

  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://localhost:${port}`;

  try {
    await fn(baseUrl);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
}

test("saves, lists, deduplicates, and removes jobs", async () => {
  await withServer(async (baseUrl) => {
    let res = await fetch(`${baseUrl}/api/saved`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);

    // First save creates it
    res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j1" }),
    });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).id, "j1");

    // Second save keeps one copy and returns 200
    res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j1" }),
    });
    assert.equal(res.status, 200);

    res = await fetch(`${baseUrl}/api/saved`);
    const list = await res.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].id, "j1");

    // Remove it
    res = await fetch(`${baseUrl}/api/saved/j1`, { method: "DELETE" });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { removed: "j1" });

    res = await fetch(`${baseUrl}/api/saved`);
    assert.deepEqual(await res.json(), []);
  });
});

test("handles unknown jobId, missing jobId, bad JSON, and oversized body", async () => {
  await withServer(async (baseUrl) => {
    let res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "does-not-exist" }),
    });
    assert.equal(res.status, 404);
    assert.ok((await res.json()).error);

    res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);

    res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "   " }),
    });
    assert.equal(res.status, 400);

    res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad json",
    });
    assert.equal(res.status, 400);

    res = await fetch(`${baseUrl}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "x".repeat(17 * 1024) }),
    });
    assert.equal(res.status, 413);

    res = await fetch(`${baseUrl}/api/saved/%20`, { method: "DELETE" });
    assert.equal(res.status, 400);

    res = await fetch(`${baseUrl}/api/saved/does-not-exist`, {
      method: "DELETE",
    });
    assert.equal(res.status, 404);
  });
});
