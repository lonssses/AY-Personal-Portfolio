"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const cwd = path.resolve(__dirname, "..");
const runGit = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" });
const read = name => fs.readFileSync(path.join(cwd, name), "utf8");
const lines = value => value.trim().split(/\r?\n/).filter(Boolean);

const files = lines(runGit("ls-files"));
const revisions = lines(runGit("rev-list", "--all"));
const remotes = lines(runGit("remote"));
const browserFiles = ["index.html", "styles.css", "content.js", "app.js"];
const checkout = browserFiles.map(read).join("\n");
const html = read("index.html");
const permissions = /target="_blank"\s+rel="noopener noreferrer"/g;
const secretPatterns = [
  /\b(?:github_pat_|gh[pousr]_|sk_(?:live|test)_)[A-Za-z0-9_-]{16,}\b/,
  /\bAKIA[A-Z0-9]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(?:api[_-]?key|password|client[_-]?secret)\s*[:=]\s*["'][^"'\s]{8,}["']/i,
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i,
  /(?:^|[\s"'(])\+7[ .()-]*(?:\d[ .()-]*){10}(?!\d)/,
];

assert.ok(files.includes("README.md"));
assert.ok(files.includes("docs/diagrams/task3-use-case.puml"));
assert.ok(files.includes("docs/diagrams/task3-components.mmd"));
assert.ok(!files.some(file => /(?:^|\/)(?:node_modules|package\.json|package-lock\.json|\.env(?:\.|$))/.test(file)));
assert.equal((html.match(permissions) || []).length, 4);
assert.ok(!/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b|\beval\s*\(/.test(checkout));
assert.ok(!/<form\b|\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/i.test(checkout));
const assetVersion = html.match(/data-copy-version="(\d+)"/)?.[1];
assert.ok(assetVersion);
assert.ok(read("content.js").includes('window.portfolioContentVersion = "' + assetVersion + '"'));
const scriptSources = [...html.matchAll(/\bsrc="([^"]+)"/g)].map(match => match[1]);
assert.deepEqual(scriptSources, ["content.js?v=" + assetVersion, "app.js?v=" + assetVersion]);
assert.equal(html.match(/<link rel="stylesheet" href="([^"]+)"/)?.[1], "styles.css?v=" + assetVersion);
for (const match of read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/url\("([^"]+)"/g)) {
  assert.ok(match[1].startsWith("data:"));
}

let hits = 0;
for (const revision of revisions) {
  for (const file of lines(runGit("ls-tree", "-r", "--name-only", revision))) {
    assert.ok(/\.(?:c?js|css|html|md|puml|mmd)$/i.test(file) || file === ".gitignore",
      "Unexpected file type in Git history: " + file);
    const text = runGit("show", revision + ":" + file);
    hits += secretPatterns.filter(pattern => pattern.test(text)).length;
  }
}
assert.equal(hits, 0, "Common private data or secret patterns matched. Values are hidden.");
runGit("fsck", "--full");
console.log(
  "T27 PASS | Source, docs and Git | " + files.length + " tracked files, README and two UML sources; " +
  "four safe external links, local runtime files, " + revisions.length + " commits scanned, " +
  hits + " common pattern hits, git fsck passed, " + remotes.length + " configured remotes"
);
