const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");

const serverSource = fs.readFileSync("server.js", "utf8");
const indexSource = fs.readFileSync("public/index.html", "utf8");

test("server serves index.html through Express static middleware", () => {
  assert.match(serverSource, /express\.static\(/);
  assert.ok(fs.existsSync("public/index.html"));
});

test("stream state uses gameId and cursor in query params", () => {
  assert.doesNotMatch(serverSource, /messageId/);
  assert.match(serverSource, /res\.json\(\{ gameId \}\)/);
  assert.match(serverSource, /req\.query/);
  assert.match(serverSource, /gameId/);

  assert.doesNotMatch(indexSource, /localStorage/);
  assert.doesNotMatch(indexSource, /messageId/);
  assert.match(indexSource, /URLSearchParams/);
  assert.match(indexSource, /gameId/);
  assert.match(indexSource, /cursor/);
});