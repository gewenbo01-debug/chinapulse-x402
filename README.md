# ChinaPulse x402

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-chinapulse-x402-29ab10f8/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-chinapulse-x402-29ab10f8)

Zero-API-key China NBS macro (`PMI`, `CPI`, `PPI`, `M2`, `GDP`, `Customs` via Eastmoney Datacenter with World Bank failover + live CNY FX), real-time A-share/HKEX/ADR quotes with Beijing trading session & State Council Tiaoxiu holiday clock, and GB 32100-2015 USCC Mod-31 KYB validation via **Base USDC x402** & **Streamable HTTP / stdio MCP**.

- **Live:** https://china.psyverse.fun
- **MCP Endpoint:** https://china.psyverse.fun/mcp
- **OpenAPI 3.1:** https://china.psyverse.fun/openapi.json
- **Sovereign AI All-Kit Bundle ($59):** https://sovereign-ai.psyverse.fun
- **Sovereign Payment Portal:** https://psyverse.fun/payment

## Paid x402 Endpoints (Base `eip155:8453` USDC)

| Route | Price | Purpose |
| :--- | :--- | :--- |
| `GET/POST /api/china/macro` | `$0.002` | China NBS PMI/CPI/PPI/M2/GDP/Customs + World Bank failover & live CNY FX |
| `GET/POST /api/china/market` | `$0.001` | Live Tencent A-share/HKEX/ADR quotes, SSE/SZSE/HKEX clock & Tiaoxiu workday status |
| `GET/POST /api/china/entity` | `$0.002` | GB 32100-2015 USCC Mod-31 validator, SAMR entity/province decoder & CNY FX |

## Quickstart

```bash
npx -y github:gewenbo01-debug/chinapulse-x402 --sample
npx -y github:gewenbo01-debug/chinapulse-x402 --entity 914403001922038216 100000
npx -y github:gewenbo01-debug/chinapulse-x402 --stdio
```

## Verification

```bash
npm test
```
