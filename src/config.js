/**
 * Core configuration for ChinaPulse x402
 * (China NBS Macro, A-Share/HKEX Quotes, Holiday Clock & GB 32100-2015 USCC KYB).
 */

export const SERVICE_ID = "chinapulse-x402";
export const SERVICE_NAME = "ChinaPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://china.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/chinapulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/chinapulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/chinapulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.CHINAPULSE_LICENSE_SECRET || "chinapulse-x402-data-secret-2026";

export const PRICING = {
  macroAtomic: "2000", // $0.002 USDC on Base
  marketAtomic: "1000", // $0.001 USDC on Base
  entityAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const EASTMONEY_DATACENTER = "https://datacenter-web.eastmoney.com/api/data/v1/get";
export const WORLDBANK_CHN_BASE = "https://api.worldbank.org/v2/country/CHN/indicator";
export const TENCENT_QUOTE_BASE = "https://qt.gtimg.cn/q=";
export const ER_API_CNY_URL = "https://open.er-api.com/v6/latest/CNY";
export const FRANKFURTER_CNY_URL = "https://api.frankfurter.app/latest?from=CNY&to=USD,EUR,HKD,JPY,GBP,SGD,BRL";
export const TIMOR_HOLIDAY_BASE = "https://timor.tech/api/holiday/year";
export const NAGER_HOLIDAY_BASE = "https://date.nager.at/api/v3/PublicHolidays";

export const DEFAULT_USCC = "914403001922038216"; // Huawei Technologies Co., Ltd.
export const DEFAULT_SYMBOLS = "sh000001,sz399001,sz399006,sh600519,hk00700,usBABA";
export const USER_AGENT = "ChinaPulse/1.0 (https://china.psyverse.fun)";

export const SAMPLE_USCCS = [
  { uscc: "914403001922038216", label: "Huawei Technologies (914403001922038216 · Shenzhen)" },
  { uscc: "91440300708461136T", label: "Tencent Computer System (91440300708461136T · Shenzhen)" },
  { uscc: "91350900587527783P", label: "CATL Contemporary Amperex (91350900587527783P · Ningde)" },
  { uscc: "9152000071430580XT", label: "Kweichow Moutai Co., Ltd. (9152000071430580XT · Guizhou)" },
  { uscc: "91440300192317458F", label: "BYD Company Limited (91440300192317458F · Shenzhen)" },
];

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const CHINA_GUIDES = [
  {
    slug: "china-nbs-macro-pmi-cpi-m2-customs-api",
    title: "Zero-Key China NBS Macro API: PMI, CPI, PPI, M2, GDP & Customs ($0.002)",
    description:
      "Replace $0.02-$0.06/call China data wrappers with live official NBS Manufacturing/Non-Mfg PMI, CPI, PPI, M2 money supply, quarterly GDP, Customs trade balance & CNY FX rates.",
    summary:
      "Cross-border quant, macro, and supply-chain agents pay $0.02-$0.06 per indicator across fragmented endpoints. ChinaPulse bundles official NBS PMI, CPI, PPI, M2, GDP, Customs trade & live CNY FX into one normalized English JSON call for $0.002 via Base USDC x402.",
    faqs: [
      {
        q: "How does ChinaPulse keep China macro series available if one upstream throttles?",
        a: "ChinaPulse queries Eastmoney NBS Datacenter tables with a 180-second cache and automatically fails over to World Bank China macro indicators and Frankfurter/ECB FX rates.",
      },
      {
        q: "Which indicators are included in /api/china/macro?",
        a: "Pass indicator=all (default) or narrow to pmi, cpi, ppi, m2, gdp, customs, or fx with up to 24 historical periods.",
      },
    ],
  },
  {
    slug: "china-a-share-hkex-adr-quotes-market-clock-api",
    title: "Live China A-Share, HKEX & ADR Quotes + SSE/SZSE Market Clock API ($0.001)",
    description:
      "Fetch real-time Shanghai/Shenzhen A-share, ChiNext, HKEX, and US China ADR quotes alongside Beijing-time trading session status and State Council holiday/makeup-workday schedules.",
    summary:
      "Trading and research agents routinely misread China market hours around lunch breaks (11:30-13:00 CST) and State Council makeup weekends (Tiaoxiu). ChinaPulse decodes live Tencent quotes and cross-checks holiday/Tiaoxiu status in a single $0.001 call.",
    faqs: [
      {
        q: "Which ticker formats are accepted by /api/china/market?",
        a: "Use prefixed symbols like sh000001, sz300750, hk00700, usBABA, or bare 6-digit A-share / 5-digit HKEX codes (auto-normalized to sh/sz/hk).",
      },
      {
        q: "Does the market clock detect China Tiaoxiu makeup workdays?",
        a: "Yes. ChinaPulse checks Timor State Council holiday/Tiaoxiu records with Nager.Date and deterministic 2026 calendar fallback so weekend makeup workdays and statutory holidays are flagged accurately.",
      },
    ],
  },
  {
    slug: "china-uscc-gb32100-check-digit-kyb-validator",
    title: "China USCC (GB 32100-2015) Check-Digit & KYB Decoder API ($0.002)",
    description:
      "Validate 18-character Unified Social Credit Codes (统一社会信用代码) with exact Mod-31 check-digit verification, SAMR entity type, GB/T 2260 province code & organization code.",
    summary:
      "Before onboarding Chinese suppliers or issuing cross-border invoices, verifying the 18-character USCC locally prevents fake registration strings from reaching settlement. ChinaPulse runs GB 32100-2015 Mod-31 validation before x402 billing.",
    faqs: [
      {
        q: "Are invalid USCC codes billed via x402?",
        a: "Never. ChinaPulse validates length, GB 32100 alphabet (excluding I, O, S, V, Z), and Mod-31 check digit before x402 payment settlement, rejecting malformed codes with HTTP 400.",
      },
      {
        q: "What metadata is extracted from a valid 18-character USCC?",
        a: "Registration authority (Market Regulation/Civil/Institution), entity subtype (Enterprise, Sole Proprietor, Cooperative), 6-digit GB/T 2260 province & city code, 9-digit organization code, and structural KYB score.",
      },
    ],
  },
  {
    slug: "china-holiday-tiaoxiu-makeup-workday-calendar-api",
    title: "China State Council Holidays & Tiaoxiu Makeup Workday API for Agents",
    description:
      "Determine whether any date in Mainland China is a statutory holiday, swapped Tiaoxiu makeup workday, normal workday, or weekend for logistics and SLA scheduling.",
    summary:
      "Western calendar libraries assume every Saturday and Sunday in China is closed. In reality, State Council Tiaoxiu adjustments move weekends into official workdays for factories, customs, and banks.",
    faqs: [
      {
        q: "Does ChinaPulse handle multi-day Spring Festival and National Day Golden Week blocks?",
        a: "Yes. Both statutory holiday spans and adjacent Saturday/Sunday makeup workdays are tracked and returned with wage multiplier hints.",
      },
      {
        q: "Can I query a custom future or past date?",
        a: "Yes. Pass ?date=YYYY-MM-DD to /api/china/market or call the get_china_market_and_clock MCP tool.",
      },
    ],
  },
  {
    slug: "agentbridge-cn-data-vs-chinapulse-x402-cost-comparison",
    title: "ChinaPulse x402 vs Legacy China Data APIs: 5x-50x Lower Per-Call Cost",
    description:
      "Compare per-call USDC pricing, multi-source failover, MCP tool annotations, and self-hosted Node.js kit licensing across China data x402 endpoints.",
    summary:
      "Legacy China x402 wrappers charge $0.02-$0.06 per indicator and lack MCP stdio CLIs or self-hosted source kits. ChinaPulse prices macro & KYB at $0.002 and live market/clock at $0.001 with full 200-ready /api/sample/* previews.",
    faqs: [
      {
        q: "Can I self-host the ChinaPulse engine without per-call x402 fees?",
        a: "Yes. Unlock the $19 ChinaPulse Data & Compliance Kit ZIP (8 production Node.js modules) via 5-chain USDC/USDT or PayPal, or unlock all 66 kits for $59 at sovereign-ai.psyverse.fun.",
      },
      {
        q: "Does ChinaPulse require any upstream API keys?",
        a: "Zero API keys required. Every endpoint uses public official/exchange feeds and deterministic GB standards.",
      },
    ],
  },
];
