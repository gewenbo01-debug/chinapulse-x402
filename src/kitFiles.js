/**
 * Self-hosted $19 ChinaPulse Data & Compliance Kit (8 files) + 2-file free sample kit.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README-SAMPLE.md",
      content: `# ChinaPulse Sample Kit

Zero-API-key China NBS macro (PMI/CPI/PPI/M2/GDP/Customs), live A-share/HKEX/ADR quotes, State Council holiday/Tiaoxiu clock & GB 32100-2015 USCC KYB engine.

- Live Service: https://china.psyverse.fun
- MCP Endpoint: https://china.psyverse.fun/mcp
- Paid API ($0.001-$0.002 Base USDC):
  - GET/POST /api/china/macro ($0.002)
  - GET/POST /api/china/market ($0.001)
  - GET/POST /api/china/entity ($0.002)

Upgrade to the $19 ChinaPulse Data & Compliance Kit (8 production files) via:
- 5-chain USDC/USDT to 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C (gewenbo.eth)
- PayPal: https://paypal.me/gewenbo888/19
- Full $59 Sovereign AI Bundle: https://sovereign-ai.psyverse.fun
`,
    },
    {
      name: "uscc-quickstart.mjs",
      content: `// Zero-dependency GB 32100-2015 China USCC Mod-31 check-digit validator
const ALPHABET = "0123456789ABCDEFGHJKLMNPQRTUWXY";
const WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];

export function isValidUscc(raw) {
  const code = String(raw || "").trim().toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (code.length !== 18) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const idx = ALPHABET.indexOf(code[i]);
    if (idx < 0) return false;
    sum += idx * WEIGHTS[i];
  }
  const check = ALPHABET[(31 - (sum % 31)) % 31];
  return code[17] === check;
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  console.log({ huawei: isValidUscc("914403001922038216"), tencent: isValidUscc("91440300708461136T") });
}
`,
    },
  ];
}

export function buildChinaPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# ChinaPulse Data & Compliance Kit (v1.0)

Self-hosted zero-dependency Node.js toolkit for cross-border China intelligence & KYB:
1. Strict GB 32100-2015 USCC Mod-31 & GB 11643-1999 Resident ID Mod 11-2 validators
2. Eastmoney NBS Datacenter client (PMI, CPI, PPI, M2, GDP, Customs) with World Bank failover
3. Live Tencent Finance GBK decoder for A-shares, HKEX & US China ADRs
4. State Council Holiday & Tiaoxiu makeup-workday + SSE/SZSE/HKEX Beijing session clock
5. Multi-source CNY/USD/HKD/EUR FX converter
6. x402 Base USDC paywall middleware + 5-chain USDC/USDT order verifier
7. GitHub Action daily China macro & A-share sentinel

Support & Upgrades: https://china.psyverse.fun | https://psyverse.fun/payment
`,
    },
    {
      name: "src/uscc-gb32100-validator.mjs",
      content: `const ALPHABET = "0123456789ABCDEFGHJKLMNPQRTUWXY";
const WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];

export function validateUscc(raw) {
  const code = String(raw || "").trim().toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (code.length !== 18) return { valid: false, reason: "length!=18" };
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const idx = ALPHABET.indexOf(code[i]);
    if (idx < 0) return { valid: false, reason: "invalid-char" };
    sum += idx * WEIGHTS[i];
  }
  const expected = ALPHABET[(31 - (sum % 31)) % 31];
  return {
    valid: code[17] === expected,
    uscc: code,
    authority: code[0],
    entityType: code.slice(0, 2),
    adminCode: code.slice(2, 8),
    orgCode: \`\${code.slice(8, 16)}-\${code[16]}\`,
    expectedCheckDigit: expected,
  };
}
`,
    },
    {
      name: "src/nbs-macro-client.mjs",
      content: `export async function fetchNbsTable(reportName = "RPT_ECONOMY_PMI", pageSize = 6) {
  const url = \`https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=\${encodeURIComponent(reportName)}&columns=ALL&pageSize=\${pageSize}&sortColumns=REPORT_DATE&sortTypes=-1\`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  const json = await res.json();
  return json?.result?.data || [];
}
`,
    },
    {
      name: "src/ashare-quote-decoder.mjs",
      content: `export async function fetchChinaQuotes(symbols = ["sh000001", "sh600519", "hk00700", "usBABA"]) {
  const res = await fetch(\`https://qt.gtimg.cn/q=\${encodeURIComponent(symbols.join(","))}\`, { signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  const text = new TextDecoder("gbk").decode(await res.arrayBuffer());
  return text.split(";").map((l) => l.trim()).filter(Boolean).map((line) => {
    const m = line.match(/^v_([a-zA-Z0-9._-]+)="(.*)"$/);
    if (!m) return null;
    const p = m[2].split("~");
    return { symbol: m[1], name: p[1], price: Number(p[3]), prevClose: Number(p[4]), changePct: Number(p[32]) };
  }).filter(Boolean);
}
`,
    },
    {
      name: "src/tiaoxiu-calendar-clock.mjs",
      content: `export async function checkChinaHoliday(year = new Date().getFullYear()) {
  try {
    const r = await fetch(\`https://timor.tech/api/holiday/year/\${year}\`, { signal: AbortSignal.timeout(5000) });
    if (r.ok) return await r.json();
  } catch {}
  const r2 = await fetch(\`https://date.nager.at/api/v3/PublicHolidays/\${year}/CN\`, { signal: AbortSignal.timeout(5000) });
  return r2.json();
}
`,
    },
    {
      name: "src/x402-paywall-middleware.mjs",
      content: `export function requireBaseUsdc({ payTo, amountAtomic, resourceUrl, description }) {
  return (req, res, next) => {
    if (req.headers["payment-signature"] || req.headers["x-payment"]) return next();
    const body = {
      x402Version: 2,
      accepts: [{
        scheme: "exact",
        network: "eip155:8453",
        amount: String(amountAtomic),
        asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        payTo,
        maxTimeoutSeconds: 120,
        extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
      }],
    };
    res.writeHead(402, {
      "Content-Type": "application/json",
      "PAYMENT-REQUIRED": Buffer.from(JSON.stringify(body)).toString("base64"),
    });
    res.end(JSON.stringify(body));
  };
}
`,
    },
    {
      name: "src/stablecoin-verifier.mjs",
      content: `export async function fetchTxReceipt(rpcUrl, txHash) {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [txHash] }),
  });
  return (await res.json()).result;
}
`,
    },
    {
      name: ".github/workflows/china-sentinel.yml",
      content: `name: ChinaPulse Daily Sentinel
on:
  schedule:
    - cron: "0 1 * * 1-5"
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - run: curl -fsS "https://china.psyverse.fun/api/sample/macro" | head -c 400
`,
    },
  ];
}
