/**
 * Discovery descriptors for ChinaPulse x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_SYMBOLS,
  DEFAULT_USCC,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SAMPLE_USCCS,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleEntity, getSampleMacro, getSampleMarket } from "./chinaEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/china/macro`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Zero-key China NBS macro (PMI, CPI, PPI, M2/M1/M0, GDP, Customs trade) + World Bank failover & live CNY FX rates ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.macroAtomic,
        "China NBS macro (PMI/CPI/PPI/M2/GDP/Customs) + live CNY FX ($0.002 Base USDC)",
        `${baseUrl}/api/china/macro`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/china/market`,
      pricing: "$0.001 USDC (Base)",
      description:
        "Live China A-share, HKEX & US ADR quotes + Beijing-time SSE/SZSE/HKEX market clock & State Council holiday/Tiaoxiu calendar ($0.001 Base USDC)",
      accepts: buildAccept(
        PRICING.marketAtomic,
        "China A-share/HKEX/ADR quotes + State Council holiday/Tiaoxiu clock ($0.001 Base USDC)",
        `${baseUrl}/api/china/market`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/china/entity`,
      pricing: "$0.002 USDC (Base)",
      description:
        "GB 32100-2015 China USCC Mod-31 check-digit validation, SAMR entity/province decoder, optional ID checksum & CNY invoice FX ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.entityAtomic,
        "China USCC GB 32100-2015 KYB validation & CNY settlement helper ($0.002 Base USDC)",
        `${baseUrl}/api/china/entity`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — China NBS Macro, Live A-Share/HKEX Quotes, Holiday Clock & USCC KYB`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/macro`,
    resources: [
      `${baseUrl}/api/china/macro`,
      `${baseUrl}/api/china/market`,
      `${baseUrl}/api/china/entity`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key China NBS macro (PMI/CPI/PPI/M2/GDP/Customs), live A-share/HKEX/ADR quotes, holiday/Tiaoxiu clock & GB 32100-2015 USCC KYB.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/china/macro", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.macroAtomic },
        { path: "/api/china/market", method: "GET", priceUsd: "0.001", amountAtomic: PRICING.marketAtomic },
        { path: "/api/china/entity", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.entityAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleMacro = getSampleMacro();
  const sampleMarket = getSampleMarket();
  const sampleEntity = getSampleEntity();
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key China NBS macro (PMI/CPI/PPI/M2/GDP/Customs), live A-share/HKEX/ADR quotes, State Council holiday/Tiaoxiu calendar & GB 32100-2015 USCC KYB.",
      contact: {
        name: "Psyverse",
        url: PAYMENT_PORTAL,
      },
      "x-guidance":
        `1. Test FREE /api/health, /api/sample/macro, /api/sample/market, /api/sample/entity, or /mcp first. 2. Paid x402 routes require EIP-3009 USDC on Base (eip155:8453) to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.001-$0.002). 3. Unlock the $19 ChinaPulse Data & Compliance Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/macro": {
        get: {
          operationId: "sampleChinaMacro",
          summary: "Calibrated offline China NBS macro & CNY FX sample",
          security: [],
          responses: {
            "200": {
              description: "Sample China macro payload",
              content: { "application/json": { example: sampleMacro } },
            },
          },
        },
      },
      "/api/sample/market": {
        get: {
          operationId: "sampleChinaMarket",
          summary: "Calibrated offline A-share/HKEX quotes & Tiaoxiu clock sample",
          security: [],
          responses: {
            "200": {
              description: "Sample China market & holiday payload",
              content: { "application/json": { example: sampleMarket } },
            },
          },
        },
      },
      "/api/sample/entity": {
        get: {
          operationId: "sampleChinaEntity",
          summary: "Calibrated offline GB 32100-2015 USCC KYB sample",
          security: [],
          responses: {
            "200": {
              description: "Sample China USCC validation & CNY FX payload",
              content: { "application/json": { example: sampleEntity } },
            },
          },
        },
      },
      "/api/china/macro": {
        get: {
          operationId: "getChinaMacroX402",
          summary: "China NBS PMI, CPI, PPI, M2, GDP, Customs & CNY FX ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "indicator", in: "query", required: false, schema: { type: "string", default: "all" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", default: 6 } },
          ],
          responses: {
            "200": {
              description: "Normalized China NBS macro series, CNY FX & SHA-256 auditReceipt",
              content: { "application/json": { example: sampleMacro } },
            },
            "402": { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
      "/api/china/market": {
        get: {
          operationId: "getChinaMarketX402",
          summary: "Live A-share/HKEX/ADR quotes + China holiday/Tiaoxiu clock ($0.001 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.001", currency: "USD" },
          },
          parameters: [
            { name: "symbols", in: "query", required: false, schema: { type: "string", default: DEFAULT_SYMBOLS } },
            { name: "date", in: "query", required: false, schema: { type: "string", default: "" } },
          ],
          responses: {
            "200": {
              description: "Real-time China equity quotes, SSE/SZSE/HKEX clock & holiday/Tiaoxiu status",
              content: { "application/json": { example: sampleMarket } },
            },
            "402": { description: "x402 Payment Required ($0.001 Base USDC)" },
          },
        },
      },
      "/api/china/entity": {
        get: {
          operationId: "getChinaEntityX402",
          summary: "GB 32100-2015 USCC check-digit KYB decoder & CNY FX helper ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "uscc", in: "query", required: false, schema: { type: "string", default: DEFAULT_USCC } },
            { name: "amountCny", in: "query", required: false, schema: { type: "number" } },
          ],
          responses: {
            "200": {
              description: "Decoded China USCC entity metadata, 0-100 KYB score & live CNY conversion",
              content: { "application/json": { example: sampleEntity } },
            },
            "402": { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key China NBS macro (PMI/CPI/PPI/M2/GDP/Customs), live A-share/HKEX/ADR quotes, State Council holiday/Tiaoxiu clock & GB 32100-2015 USCC KYB via Base USDC x402 & MCP.

- Canonical URL: ${baseUrl}
- Streamable HTTP MCP: ${baseUrl}/mcp
- Local stdio MCP CLI: npx -y github:gewenbo01-debug/chinapulse-x402 --stdio
- OpenAPI 3.1: ${baseUrl}/openapi.json
- x402 Catalog: ${baseUrl}/.well-known/x402.json
- MCP Manifest: ${baseUrl}/.well-known/mcp.json
- Pay-to Wallet (Base USDC): ${PAY_TO_ADDRESS} (gewenbo.eth)
- Human Payment Portal: ${PAYMENT_PORTAL}
- Sovereign AI All-Kit Bundle ($59): ${HUB_URL}

## Paid x402 Endpoints (Base eip155:8453 USDC)
- GET/POST ${baseUrl}/api/china/macro ($0.002): Eastmoney NBS PMI/CPI/PPI/M2/GDP/Customs + World Bank failover + live CNY FX rates.
- GET/POST ${baseUrl}/api/china/market ($0.001): Live Tencent A-share/HKEX/ADR quotes + Beijing trading session clock + State Council holiday/Tiaoxiu check.
- GET/POST ${baseUrl}/api/china/entity ($0.002): GB 32100-2015 USCC Mod-31 validator + SAMR entity/province decoder + CNY invoice FX conversion.

## Free Samples & $19 Self-Hosted Kit
- GET ${baseUrl}/api/sample/macro
- GET ${baseUrl}/api/sample/market
- GET ${baseUrl}/api/sample/entity
- GET ${baseUrl}/api/sample-kit (2-file preview ZIP)
- Curated sample USCCs: ${SAMPLE_USCCS.map((u) => u.uscc).join(", ")}
`;
}
