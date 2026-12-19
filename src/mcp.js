/**
 * Streamable HTTP & stdio MCP Server for ChinaPulse x402.
 */

import {
  CANONICAL_URL,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleEntity,
  getSampleMacro,
  getSampleMarket,
  runChinaEntityLookup,
  runChinaMacroLookup,
  runChinaMarketLookup,
  validateEntityParams,
  validateMacroParams,
  validateMarketParams,
} from "./chinaEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_china_macro_nbs",
    description:
      "Fetch live China NBS macro series (PMI, CPI, PPI, M2/M1/M0, GDP, Customs trade) via Eastmoney Datacenter with World Bank failover and CNY FX rates (or pass sample=true).",
    annotations: {
      title: "China NBS Macro & CNY FX",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        indicator: {
          type: "string",
          enum: ["all", "pmi", "cpi", "ppi", "m2", "gdp", "customs", "fx"],
          description: "Macro subset (default all)",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 24,
          description: "Number of recent periods 1..24 (default 6)",
        },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_china_market_and_clock",
    description:
      "Fetch live China A-share, HKEX & US ADR quotes alongside Beijing-time SSE/SZSE/HKEX trading session clock and State Council holiday/Tiaoxiu makeup-workday status (or pass sample=true).",
    annotations: {
      title: "China A-Share Quotes & Tiaoxiu Clock",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        symbols: {
          type: "string",
          maxLength: 180,
          description: "Comma-separated tickers e.g. sh000001,sh600519,hk00700,usBABA",
        },
        date: {
          type: "string",
          maxLength: 10,
          description: "Optional YYYY-MM-DD date to check State Council holiday or Tiaoxiu makeup status",
        },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "validate_china_uscc_kyb",
    description:
      "Run GB 32100-2015 China USCC Mod-31 check-digit validation, SAMR entity/province decoder, optional GB 11643-1999 ID checksum & CNY cross-border FX conversion (or pass sample=true).",
    annotations: {
      title: "China USCC GB 32100 KYB Validator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        uscc: {
          type: "string",
          minLength: 18,
          maxLength: 24,
          description: "18-char Unified Social Credit Code (default 914403001922038216)",
        },
        amountCny: { type: "number", minimum: 1, description: "Optional CNY invoice amount to convert to USD/EUR/HKD" },
        idNumber: { type: "string", minLength: 18, maxLength: 18, description: "Optional 18-char GB 11643-1999 ID checksum verification" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_china_macro_nbs_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live China NBS PMI/CPI/PPI/M2/GDP/Customs + CNY FX & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid China NBS Macro (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        indicator: { type: "string", enum: ["all", "pmi", "cpi", "ppi", "m2", "gdp", "customs", "fx"] },
        limit: { type: "integer", minimum: 1, maximum: 24 },
      },
    },
  },
  {
    name: "get_china_market_and_clock_paid",
    description:
      "Paid x402 endpoint ($0.001 Base USDC): live China A-share/HKEX/ADR quotes, SSE/SZSE/HKEX clock, Tiaoxiu holiday status & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid China Market & Clock (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        symbols: { type: "string", maxLength: 180 },
        date: { type: "string", maxLength: 10 },
      },
    },
  },
  {
    name: "validate_china_uscc_kyb_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): GB 32100-2015 USCC KYB decoder, CNY invoice FX settlement & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid China USCC KYB (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        uscc: { type: "string", minLength: 18, maxLength: 24 },
        amountCny: { type: "number", minimum: 1 },
        idNumber: { type: "string", minLength: 18, maxLength: 18 },
      },
    },
  },
];

export { TOOL_LIST as MCP_TOOLS };

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function runPaidMcpTool({ args, headers, baseUrl, amountAtomic, pathSuffix, description, validateFn, runner }) {
  const err = validateFn(args);
  if (err) {
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify({ error: err }) }],
    };
  }
  const resourceUrl = `${baseUrl}${pathSuffix}`;
  const paymentPayload = extractPaymentHeader(headers) || (args._x402 ? args._x402 : null);
  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description });
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify(body, null, 2) }],
      _meta: { "x402/paymentRequired": body },
    };
  }
  const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  if (!settled.ok) {
    return {
      isError: true,
      content: [{ type: "text", text: JSON.stringify({ error: "Payment verification failed", reason: settled.reason }) }],
    };
  }
  const data = await runner();
  return {
    content: [{ type: "text", text: JSON.stringify({ ...data, x402_settlement: settled.settlement }, null, 2) }],
  };
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  }
  const { id, method, params } = rpc;
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    return jsonRpcResult(id, {
      protocolVersion: params?.protocolVersion || "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      if (toolName === "get_china_macro_nbs") {
        const chk = validateMacroParams(args);
        if (!chk.ok && !args.sample) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: chk.error }] });
        const data = args.sample ? getSampleMacro() : await runChinaMacroLookup(args);
        return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      }
      if (toolName === "get_china_market_and_clock") {
        const chk = validateMarketParams(args);
        if (!chk.ok && !args.sample) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: chk.error }] });
        const data = args.sample ? getSampleMarket() : await runChinaMarketLookup(args);
        return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      }
      if (toolName === "validate_china_uscc_kyb") {
        const chk = validateEntityParams(args);
        if (!chk.ok && !args.sample) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: chk.error }] });
        const data = args.sample ? getSampleEntity() : await runChinaEntityLookup(args);
        return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
      }
      if (toolName === "get_china_macro_nbs_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.macroAtomic,
          pathSuffix: "/api/china/macro",
          description: "China NBS PMI/CPI/PPI/M2/GDP/Customs + live CNY FX ($0.002 Base USDC)",
          validateFn: (a) => {
            const c = validateMacroParams(a);
            return c.ok ? null : c.error;
          },
          runner: () => runChinaMacroLookup(args),
        });
        return jsonRpcResult(id, res);
      }
      if (toolName === "get_china_market_and_clock_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.marketAtomic,
          pathSuffix: "/api/china/market",
          description: "Live China A-share/HKEX/ADR quotes + State Council holiday/Tiaoxiu clock ($0.001 Base USDC)",
          validateFn: (a) => {
            const c = validateMarketParams(a);
            return c.ok ? null : c.error;
          },
          runner: () => runChinaMarketLookup(args),
        });
        return jsonRpcResult(id, res);
      }
      if (toolName === "validate_china_uscc_kyb_paid") {
        const res = await runPaidMcpTool({
          args,
          headers,
          baseUrl,
          amountAtomic: PRICING.entityAtomic,
          pathSuffix: "/api/china/entity",
          description: "GB 32100-2015 China USCC check-digit KYB decoder & CNY FX settlement ($0.002 Base USDC)",
          validateFn: (a) => {
            const c = validateEntityParams(a);
            return c.ok ? null : c.error;
          },
          runner: () => runChinaEntityLookup(args),
        });
        return jsonRpcResult(id, res);
      }
      return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
    } catch (err) {
      return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: JSON.stringify({ error: err.message }) }] });
    }
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
