"use strict";

const assert = require("node:assert/strict");

function localUrl(value) {
  const url = new URL(value || "http://127.0.0.1:8000/");
  assert.ok(
    url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname),
    "Use an HTTP URL on the local computer."
  );
  return url;
}

function startBrowser(channel = "chrome") {
  const modulePath = process.env.PORTFOLIO_PLAYWRIGHT || "playwright";
  let chromium;
  try {
    ({ chromium } = require(modulePath));
  } catch (error) {
    throw new Error("Use an existing Playwright module or set PORTFOLIO_PLAYWRIGHT to its absolute path.", { cause: error });
  }

  const executablePath = channel === "msedge"
    ? process.env.PORTFOLIO_EDGE
    : process.env.PORTFOLIO_CHROME;

  return chromium.launch({
    ...(executablePath ? { executablePath } : { channel }),
    headless: true,
    args: ["--disable-background-networking", "--disable-extensions", "--no-default-browser-check", "--no-proxy-server"],
  });
}

module.exports = { localUrl, startBrowser };
