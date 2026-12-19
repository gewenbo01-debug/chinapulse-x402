import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  computeUsccCheckDigit,
  decodeUscc,
  getBeijingNowParts,
  isValidUscc,
  normalizeTickerSymbol,
  parseTencentQuotes,
  resolveChinaMarketSession,
  validateEntityParams,
  validateMacroParams,
  validateMarketParams,
  validateResidentIdChecksum,
} from "../src/chinaEngine.js";
import { PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  inspectStablecoinLogs,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("GB 32100-2015 USCC Mod-31, Resident ID Mod 11-2, and parameter validators handle edge cases", () => {
  assert.equal(isValidUscc("914403001922038216"), true); // Huawei
  assert.equal(isValidUscc("91440300708461136T"), true); // Tencent
  assert.equal(isValidUscc("91350900587527783P"), true); // CATL
  assert.equal(isValidUscc("914403001922038217"), false);
  assert.equal(computeUsccCheckDigit("91440300192203821"), "6");

  const decoded = decodeUscc("914403001922038216");
  assert.equal(decoded.valid, true);
  assert.equal(decoded.verdict, "PASS");
  assert.equal(decoded.jurisdiction.province, "Guangdong");

  const idOk = validateResidentIdChecksum("11010519491231002X");
  assert.equal(idOk.checksumMatch, true);
  assert.equal(idOk.valid, true);
  assert.equal(idOk.province, "Beijing");
  assert.equal(validateResidentIdChecksum("110105194912310021").valid, false);

  assert.equal(normalizeTickerSymbol("600519"), "sh600519");
  assert.equal(normalizeTickerSymbol("300750"), "sz300750");
  assert.equal(normalizeTickerSymbol("00700"), "hk00700");
  assert.equal(normalizeTickerSymbol("BABA"), "usBABA");

  assert.equal(validateMacroParams({ indicator: "pmi", limit: 6 }).ok, true);
  assert.equal(validateMacroParams({ indicator: "invalid" }).ok, false);
  assert.equal(validateMarketParams({ symbols: "600519,00700", date: "2026-10-01" }).ok, true);
  assert.equal(validateMarketParams({ date: "10/01/2026" }).ok, false);
  assert.equal(validateEntityParams({ uscc: "914403001922038216", amountCny: 50000 }).ok, true);
  assert.equal(validateEntityParams({ uscc: "914403001922038217" }).ok, false);
});

test("Tencent GBK quote parser and Beijing SSE/HKEX market clock compute deterministic sessions", () => {
  const sampleRaw =
    'v_sh600519="1~Kweichow Moutai~600519~1516.44~1486.40~1490.00~31245~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~0~20261218150000~30.04~2.02~1520.00~1485.00~0~0~0~0~28.4";';
  const parsed = parseTencentQuotes(sampleRaw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].exchange, "SSE");
  assert.equal(parsed[0].currency, "CNY");
  assert.equal(parsed[0].price, 1516.44);

  const bjMorning = getBeijingNowParts(new Date("2026-12-18T02:00:00Z")); // 10:00 CST Friday
  const sMorning = resolveChinaMarketSession({ bjNow: bjMorning, holidayInfo: { isPublicHoliday: false } });
  assert.equal(sMorning.aShareSession, "MORNING_OPEN");
  assert.equal(sMorning.isAShareOpen, true);

  const bjLunch = getBeijingNowParts(new Date("2026-12-18T04:15:00Z")); // 12:15 CST
  const sLunch = resolveChinaMarketSession({ bjNow: bjLunch, holidayInfo: { isPublicHoliday: false } });
  assert.equal(sLunch.aShareSession, "LUNCH_BREAK");
  assert.equal(sLunch.isAShareOpen, false);
});

test("txVerifier ZIP builders, HMAC tokens, and Arbitrum USDT verification work", () => {
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = issueKitToken({ payer: "0xabc", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x1", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);
  assert.equal(verifyKitToken(`${tok}x`).valid, false);

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const logs = [
    {
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      topics: [
        transferTopic,
        "0x0000000000000000000000001111111111111111111111111111111111111111",
        `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
      ],
      data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
    },
  ];
  const res = inspectStablecoinLogs({ chainKey: "arbitrum", logs });
  assert.equal(res.matched, true);
  assert.equal(res.tokenSymbol, "USDT");
  assert.equal(res.amountUsd, 19);
});

test("HTTP router serves HTML/discovery/402-first/MCP/CLI endpoints cleanly", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of [
      "/",
      "/report",
      "/report?mode=market",
      "/badge.svg",
      "/icon.svg",
      "/sitemap.xml",
      "/robots.txt",
      "/llms.txt",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/api/health",
      "/api/sample/macro",
      "/api/sample/market",
      "/api/sample/entity",
      "/api/kit-manifest",
      "/api/sample-kit",
      "/guides/china-nbs-macro-pmi-cpi-m2-customs-api",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} failed with ${r.status}`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `HEAD ${p} failed with ${h.status}`);
    }

    for (const paid of ["/api/china/macro", "/api/china/market", "/api/china/entity"]) {
      const r = await fetch(`${base}${paid}`);
      assert.equal(r.status, 402, `Expected 402 on ${paid}`);
      assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${paid}`);
      const body = await r.json();
      assert.equal(body.x402Version, 2);
      assert.ok(body.extensions?.bazaar?.discoverable);
    }

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpList.status, 200);
    const listJson = await mcpList.json();
    assert.equal(listJson.result.tools.length, 6);
    for (const t of listJson.result.tools) {
      assert.equal(t.annotations?.readOnlyHint, true);
      assert.equal(t.inputSchema?.additionalProperties, false);
    }

    const mcpSample = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "validate_china_uscc_kyb", arguments: { sample: true } },
      }),
    });
    assert.equal(mcpSample.status, 200);
    const sampleJson = await mcpSample.json();
    assert.equal(sampleJson.result.isError, undefined);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }

  const cliPath = path.resolve(__dirname, "..", "bin", "cli.mjs");
  const cliSample = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, "--sample"], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`CLI exited ${code}`))));
  });
  const parsed = JSON.parse(cliSample);
  assert.ok(parsed.macro?.auditReceipt);
  assert.ok(parsed.market?.auditReceipt);
  assert.ok(parsed.entity?.auditReceipt);

  const stdioRes = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => {
      out += d.toString();
      if (out.includes("\n")) child.kill();
    });
    child.on("error", reject);
    child.on("close", () => resolve(out.trim()));
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n");
  });
  assert.equal(JSON.parse(stdioRes).result.tools.length, 6);
});
