#!/usr/bin/env node
/**
 * ChinaPulse x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL, DEFAULT_SYMBOLS, DEFAULT_USCC } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  getSampleEntity,
  getSampleMacro,
  getSampleMarket,
  runChinaEntityLookup,
  runChinaMacroLookup,
  runChinaMarketLookup,
} from "../src/chinaEngine.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample")) {
    console.log(
      JSON.stringify(
        {
          macro: getSampleMacro(),
          market: getSampleMarket(),
          entity: getSampleEntity(),
        },
        null,
        2
      )
    );
    return;
  }

  const macroIdx = args.indexOf("--macro");
  if (macroIdx >= 0) {
    const indicator = args[macroIdx + 1] && !args[macroIdx + 1].startsWith("--") ? args[macroIdx + 1] : "all";
    const limit = args[macroIdx + 2] && !args[macroIdx + 2].startsWith("--") ? Number(args[macroIdx + 2]) : 6;
    console.log(JSON.stringify(await runChinaMacroLookup({ indicator, limit }), null, 2));
    return;
  }

  const marketIdx = args.indexOf("--market");
  if (marketIdx >= 0) {
    const symbols = args[marketIdx + 1] && !args[marketIdx + 1].startsWith("--") ? args[marketIdx + 1] : DEFAULT_SYMBOLS;
    const date = args[marketIdx + 2] && !args[marketIdx + 2].startsWith("--") ? args[marketIdx + 2] : "";
    console.log(JSON.stringify(await runChinaMarketLookup({ symbols, date }), null, 2));
    return;
  }

  const entIdx = args.indexOf("--entity");
  if (entIdx >= 0) {
    const uscc = args[entIdx + 1] && !args[entIdx + 1].startsWith("--") ? args[entIdx + 1] : DEFAULT_USCC;
    const amountCny = args[entIdx + 2] && !args[entIdx + 2].startsWith("--") ? Number(args[entIdx + 2]) : null;
    console.log(JSON.stringify(await runChinaEntityLookup({ uscc, amountCny }), null, 2));
    return;
  }

  console.log(`ChinaPulse x402 CLI (${CANONICAL_URL})
Usage:
  chinapulse-x402 --sample
  chinapulse-x402 --macro [all|pmi|cpi|ppi|m2|gdp|customs|fx] [limit]
  chinapulse-x402 --market [sh000001,sh600519,hk00700,usBABA] [YYYY-MM-DD]
  chinapulse-x402 --entity [18-char-uscc] [amountCny]
  chinapulse-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
