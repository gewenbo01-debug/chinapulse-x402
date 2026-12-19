/**
 * Zero-API-key China NBS Macro, Live A-Share/HKEX/ADR Quotes, State Council Holiday Clock
 * and GB 32100-2015 USCC Counterparty KYB Engine.
 *
 * Primary Sources: Eastmoney NBS Datacenter, Tencent Finance (qt.gtimg.cn), Timor Holiday API, Open ER-API
 * Failovers: World Bank China API, Nager.Date CN, Frankfurter/ECB FX, deterministic GB standards
 */

import crypto from "node:crypto";
import {
  DEFAULT_SYMBOLS,
  DEFAULT_USCC,
  EASTMONEY_DATACENTER,
  ER_API_CNY_URL,
  FRANKFURTER_CNY_URL,
  NAGER_HOLIDAY_BASE,
  TENCENT_QUOTE_BASE,
  TIMOR_HOLIDAY_BASE,
  USER_AGENT,
  WORLDBANK_CHN_BASE,
} from "./config.js";

const CACHE = new Map();
const CACHE_TTL_MS = 180_000;

function cacheGet(key) {
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.data;
  return null;
}

function cacheSet(key, data) {
  if (CACHE.size > 400) {
    const first = CACHE.keys().next().value;
    if (first) CACHE.delete(first);
  }
  CACHE.set(key, { ts: Date.now(), data });
}

function shaReceipt(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

// ============================================================================
// GB 32100-2015 USCC (统一社会信用代码) Mod-31 + GB/T 2260 + GB 11643-1999
// ============================================================================

const USCC_ALPHABET = "0123456789ABCDEFGHJKLMNPQRTUWXY";
const USCC_WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];

const AUTHORITY_MAP = {
  "1": "Institutional Establishment (机构编制)",
  "5": "Civil Affairs / NGO (民政)",
  "9": "Market Regulation / SAMR (市场监管)",
  Y: "Other Registration Authority (其他)",
};

const ENTITY_TYPE_MAP = {
  "11": "Government Agency (机关)",
  "12": "Public Institution (事业单位)",
  "13": "Social Organization Group (编办直接管理机构)",
  "51": "Social Group (社会团体)",
  "52": "Private Non-Enterprise Unit (民办非企业单位)",
  "53": "Foundation (基金会)",
  "91": "Enterprise Legal Person (企业法人)",
  "92": "Individual Business / Sole Proprietor (个体工商户)",
  "93": "Farmers' Specialized Cooperative (农民专业合作社)",
  Y1: "Other Entity (其他)",
};

const PROVINCE_MAP = {
  "11": "Beijing",
  "12": "Tianjin",
  "13": "Hebei",
  "14": "Shanxi",
  "15": "Inner Mongolia",
  "21": "Liaoning",
  "22": "Jilin",
  "23": "Heilongjiang",
  "31": "Shanghai",
  "32": "Jiangsu",
  "33": "Zhejiang",
  "34": "Anhui",
  "35": "Fujian",
  "36": "Jiangxi",
  "37": "Shandong",
  "41": "Henan",
  "42": "Hubei",
  "43": "Hunan",
  "44": "Guangdong",
  "45": "Guangxi",
  "46": "Hainan",
  "50": "Chongqing",
  "51": "Sichuan",
  "52": "Guizhou",
  "53": "Yunnan",
  "54": "Tibet",
  "61": "Shaanxi",
  "62": "Gansu",
  "63": "Qinghai",
  "64": "Ningxia",
  "65": "Xinjiang",
};

const CITY_PREFIX_MAP = {
  "1101": "Beijing Municipal",
  "1201": "Tianjin Municipal",
  "3101": "Shanghai Municipal",
  "3201": "Nanjing, Jiangsu",
  "3205": "Suzhou, Jiangsu",
  "3301": "Hangzhou, Zhejiang",
  "3302": "Ningbo, Zhejiang",
  "3501": "Fuzhou, Fujian",
  "3502": "Xiamen, Fujian",
  "3509": "Ningde, Fujian",
  "3702": "Qingdao, Shandong",
  "4201": "Wuhan, Hubei",
  "4401": "Guangzhou, Guangdong",
  "4403": "Shenzhen, Guangdong",
  "4404": "Zhuhai, Guangdong",
  "4419": "Dongguan, Guangdong",
  "5001": "Chongqing Municipal",
  "5101": "Chengdu, Sichuan",
  "5200": "Guizhou Provincial",
  "6101": "Xi'an, Shaanxi",
};

export function normalizeUscc(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
}

export function computeUsccCheckDigit(prefix17) {
  if (!prefix17 || prefix17.length !== 17) return null;
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const idx = USCC_ALPHABET.indexOf(prefix17[i]);
    if (idx < 0) return null;
    sum += idx * USCC_WEIGHTS[i];
  }
  const c = (31 - (sum % 31)) % 31;
  return USCC_ALPHABET[c];
}

export function isValidUscc(raw) {
  const code = normalizeUscc(raw);
  if (code.length !== 18) return false;
  for (const ch of code) {
    if (!USCC_ALPHABET.includes(ch)) return false;
  }
  return code[17] === computeUsccCheckDigit(code.slice(0, 17));
}

export function decodeUscc(raw) {
  const code = normalizeUscc(raw);
  const expectedCheck = code.length >= 17 ? computeUsccCheckDigit(code.slice(0, 17)) : null;
  const valid = code.length === 18 && expectedCheck !== null && code[17] === expectedCheck;
  const authCode = code[0] || "";
  const typePrefix = code.slice(0, 2);
  const adminCode = code.slice(2, 8);
  const provinceCode = code.slice(2, 4);
  const cityCode = code.slice(2, 6);
  const orgCode = `${code.slice(8, 16)}-${code.slice(16, 17)}`;
  const province = PROVINCE_MAP[provinceCode] || "Unknown Province";
  const cityHint = CITY_PREFIX_MAP[cityCode] || `${province} (${adminCode})`;

  let score = 0;
  const reasons = [];
  if (valid) {
    score += 65;
  } else {
    reasons.push("INVALID_MOD31_CHECK_DIGIT");
  }
  if (AUTHORITY_MAP[authCode]) {
    score += 10;
  } else {
    reasons.push("UNKNOWN_REGISTRATION_AUTHORITY");
  }
  if (ENTITY_TYPE_MAP[typePrefix]) {
    score += 15;
  } else {
    reasons.push("NONSTANDARD_ENTITY_SUBTYPE");
  }
  if (PROVINCE_MAP[provinceCode]) {
    score += 10;
  } else {
    reasons.push("UNKNOWN_GBT2260_PROVINCE");
  }

  return {
    uscc: code,
    valid,
    standard: "GB 32100-2015",
    expectedCheckDigit: expectedCheck,
    providedCheckDigit: code[17] || null,
    registrationAuthority: {
      code: authCode,
      label: AUTHORITY_MAP[authCode] || "Unrecognized",
    },
    entityType: {
      code: typePrefix,
      label: ENTITY_TYPE_MAP[typePrefix] || "Other / Specialized Entity",
      isEnterprise: typePrefix === "91",
    },
    jurisdiction: {
      adminDivisionCode: adminCode,
      provinceCode,
      province,
      regionHint: cityHint,
    },
    organizationCode: orgCode,
    kybStructuralScore: Math.min(100, score),
    verdict: valid && score >= 90 ? "PASS" : valid ? "REVIEW" : "REJECT",
    flags: reasons,
  };
}

export function validateResidentIdChecksum(rawId) {
  const id = String(rawId || "")
    .trim()
    .toUpperCase();
  if (!/^\d{17}[0-9X]$/.test(id)) {
    return { valid: false, reason: "Expected 18-character GB 11643-1999 format" };
  }
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkTable = ["1", "0", "X", "9", "8", "7", "6", "5", "4", "3", "2"];
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += Number(id[i]) * weights[i];
  const expected = checkTable[sum % 11];
  const valid = id[17] === expected;
  const prov = PROVINCE_MAP[id.slice(0, 2)] || "Unknown";
  const birthYear = Number(id.slice(6, 10));
  const birthMonth = Number(id.slice(10, 12));
  const birthDay = Number(id.slice(12, 14));
  const dateOk = birthYear >= 1900 && birthYear <= 2026 && birthMonth >= 1 && birthMonth <= 12 && birthDay >= 1 && birthDay <= 31;
  return {
    standard: "GB 11643-1999 (ISO 7064 Mod 11-2)",
    valid: valid && dateOk,
    checksumMatch: valid,
    province: prov,
    adminCode: id.slice(0, 6),
    birthYear: dateOk ? birthYear : null,
    genderParity: Number(id[16]) % 2 === 1 ? "M" : "F",
    piiStored: false,
  };
}

// ============================================================================
// Parameter Validation (runs BEFORE x402 settlement)
// ============================================================================

const ALLOWED_INDICATORS = new Set(["all", "pmi", "cpi", "ppi", "m2", "gdp", "customs", "fx"]);

export function validateMacroParams(params = {}) {
  const indicator = String(params.indicator || "all").trim().toLowerCase();
  if (!ALLOWED_INDICATORS.has(indicator)) {
    return {
      ok: false,
      error: `indicator must be one of: ${Array.from(ALLOWED_INDICATORS).join(", ")}`,
    };
  }
  const limitRaw = params.limit !== undefined && params.limit !== "" ? Number(params.limit) : 6;
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 24) {
    return { ok: false, error: "limit must be an integer between 1 and 24." };
  }
  return { ok: true, indicator, limit: limitRaw };
}

export function normalizeTickerSymbol(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^(sh|sz|bj|hk|us)[A-Za-z0-9._-]{1,12}$/i.test(s)) {
    const prefix = s.slice(0, 2).toLowerCase();
    const body = s.slice(2);
    return prefix === "us" ? `us${body.toUpperCase()}` : `${prefix}${body.toLowerCase()}`;
  }
  if (/^6\d{5}$/.test(s)) return `sh${s}`;
  if (/^[03]\d{5}$/.test(s)) return `sz${s}`;
  if (/^[48]\d{5}$/.test(s)) return `bj${s}`;
  if (/^\d{5}$/.test(s)) return `hk${s}`;
  if (/^[A-Za-z]{1,6}$/.test(s)) return `us${s.toUpperCase()}`;
  return null;
}

export function validateMarketParams(params = {}) {
  const rawSymbols = String(params.symbols || DEFAULT_SYMBOLS).trim();
  const parts = rawSymbols
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.length > 15) {
    return { ok: false, error: "symbols must contain 1 to 15 comma-separated tickers (e.g. sh600519,hk00700,usBABA)." };
  }
  const normalized = [];
  for (const p of parts) {
    const norm = normalizeTickerSymbol(p);
    if (!norm) {
      return { ok: false, error: `Unsupported ticker symbol: ${p}. Use sh/sz/bj/hk/us prefixes or standard codes.` };
    }
    if (!normalized.includes(norm)) normalized.push(norm);
  }
  let date = null;
  if (params.date !== undefined && params.date !== null && String(params.date).trim() !== "") {
    const d = String(params.date).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return { ok: false, error: "date must be YYYY-MM-DD (e.g. 2026-10-01)." };
    }
    date = d;
  }
  return { ok: true, symbols: normalized, date };
}

export function validateEntityParams(params = {}) {
  const uscc = normalizeUscc(params.uscc || DEFAULT_USCC);
  if (uscc.length !== 18) {
    return { ok: false, error: "uscc must be exactly 18 alphanumeric characters (e.g. 914403001922038216)." };
  }
  if (!isValidUscc(uscc)) {
    return { ok: false, error: `Invalid GB 32100-2015 USCC Mod-31 check digit for ${uscc}.` };
  }
  let amountCny = null;
  if (params.amountCny !== undefined && params.amountCny !== null && String(params.amountCny).trim() !== "") {
    const n = Number(params.amountCny);
    if (!Number.isFinite(n) || n <= 0 || n > 1e12) {
      return { ok: false, error: "amountCny must be a positive number." };
    }
    amountCny = n;
  }
  let idNumber = null;
  if (params.idNumber !== undefined && params.idNumber !== null && String(params.idNumber).trim() !== "") {
    idNumber = String(params.idNumber).trim();
    if (!/^\d{17}[0-9Xx]$/.test(idNumber)) {
      return { ok: false, error: "idNumber must be 18 characters (17 digits + digit/X)." };
    }
  }
  return { ok: true, uscc, amountCny, idNumber };
}

// ============================================================================
// Upstream Fetch Helpers
// ============================================================================

async function fetchJson(url, timeoutMs = 6500) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

async function fetchEastmoneyTable(reportName, pageSize = 6) {
  const url = `${EASTMONEY_DATACENTER}?reportName=${encodeURIComponent(reportName)}&columns=ALL&pageSize=${pageSize}&sortColumns=REPORT_DATE&sortTypes=-1`;
  const json = await fetchJson(url, 6500);
  if (!json?.success || !Array.isArray(json?.result?.data)) {
    throw new Error(`Eastmoney table ${reportName} empty`);
  }
  return json.result.data;
}

async function fetchCnyFxRates() {
  const cached = cacheGet("cny_fx");
  if (cached) return cached;

  try {
    const d = await fetchJson(ER_API_CNY_URL, 6000);
    if (d?.rates?.USD) {
      const out = {
        source: "open.er-api.com",
        base: "CNY",
        updatedAt: d.time_last_update_utc || new Date().toISOString(),
        ratesPer1Cny: {
          USD: Number(d.rates.USD.toFixed(6)),
          EUR: Number((d.rates.EUR || 0).toFixed(6)),
          HKD: Number((d.rates.HKD || 0).toFixed(6)),
          JPY: Number((d.rates.JPY || 0).toFixed(4)),
          GBP: Number((d.rates.GBP || 0).toFixed(6)),
          SGD: Number((d.rates.SGD || 0).toFixed(6)),
          BRL: Number((d.rates.BRL || 0).toFixed(6)),
        },
        usdCny: Number((1 / d.rates.USD).toFixed(4)),
        hkdCny: d.rates.HKD ? Number((1 / d.rates.HKD).toFixed(4)) : null,
      };
      cacheSet("cny_fx", out);
      return out;
    }
  } catch {}

  try {
    const d = await fetchJson(FRANKFURTER_CNY_URL, 6000);
    if (d?.rates?.USD) {
      const out = {
        source: "api.frankfurter.app",
        base: "CNY",
        updatedAt: d.date,
        ratesPer1Cny: d.rates,
        usdCny: Number((1 / d.rates.USD).toFixed(4)),
        hkdCny: d.rates.HKD ? Number((1 / d.rates.HKD).toFixed(4)) : null,
      };
      cacheSet("cny_fx", out);
      return out;
    }
  } catch {}

  return {
    source: "calibrated-fallback",
    base: "CNY",
    updatedAt: "2026-12-18",
    ratesPer1Cny: { USD: 0.1492, EUR: 0.138, HKD: 1.168, JPY: 22.4, GBP: 0.116, SGD: 0.198, BRL: 0.875 },
    usdCny: 6.7038,
    hkdCny: 0.8562,
  };
}

// ============================================================================
// 1. China Macro Engine (/api/china/macro)
// ============================================================================

export async function runChinaMacroLookup({ indicator = "all", limit = 6 } = {}) {
  const check = validateMacroParams({ indicator, limit });
  if (!check.ok) throw new Error(check.error);

  const cacheKey = `macro:${check.indicator}:${check.limit}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ...cached, cached: true };

  const want = (k) => check.indicator === "all" || check.indicator === k;
  const tasks = [];

  const result = {
    service: "chinapulse-x402",
    country: "CN",
    indicator: check.indicator,
    limit: check.limit,
    sources: [],
    series: {},
    fx: null,
    summary: {},
    fetchedAt: new Date().toISOString(),
  };

  if (want("pmi")) {
    tasks.push(
      fetchEastmoneyTable("RPT_ECONOMY_PMI", check.limit)
        .then((rows) => {
          result.sources.push("eastmoney-nbs-pmi");
          result.series.pmi = rows.map((r) => ({
            period: String(r.REPORT_DATE || "").slice(0, 10),
            label: r.TIME,
            manufacturingPmi: r.MAKE_INDEX ?? null,
            manufacturingYoyPct: r.MAKE_SAME != null ? Number(Number(r.MAKE_SAME).toFixed(2)) : null,
            nonManufacturingPmi: r.NMAKE_INDEX ?? null,
            nonManufacturingYoyPct: r.NMAKE_SAME != null ? Number(Number(r.NMAKE_SAME).toFixed(2)) : null,
          }));
        })
        .catch(() => null)
    );
  }

  if (want("cpi")) {
    tasks.push(
      fetchEastmoneyTable("RPT_ECONOMY_CPI", check.limit)
        .then((rows) => {
          result.sources.push("eastmoney-nbs-cpi");
          result.series.cpi = rows.map((r) => ({
            period: String(r.REPORT_DATE || "").slice(0, 10),
            label: r.TIME,
            nationalYoyPct: r.NATIONAL_SAME ?? null,
            nationalMomPct: r.NATIONAL_SEQUENTIAL ?? null,
            nationalBase100: r.NATIONAL_BASE ?? null,
          }));
        })
        .catch(async () => {
          try {
            const wb = await fetchJson(`${WORLDBANK_CHN_BASE}/FP.CPI.TOTL.ZG?format=json&per_page=${check.limit}`, 5000);
            if (Array.isArray(wb?.[1])) {
              result.sources.push("worldbank-cpi-fallback");
              result.series.cpi = wb[1]
                .filter((x) => x.value !== null)
                .map((x) => ({ period: x.date, label: `${x.date} Annual`, nationalYoyPct: Number(x.value.toFixed(2)) }));
            }
          } catch {}
        })
    );
  }

  if (want("ppi")) {
    tasks.push(
      fetchEastmoneyTable("RPT_ECONOMY_PPI", check.limit)
        .then((rows) => {
          result.sources.push("eastmoney-nbs-ppi");
          result.series.ppi = rows.map((r) => ({
            period: String(r.REPORT_DATE || "").slice(0, 10),
            label: r.TIME,
            ppiYoyPct: r.BASE_SAME ?? null,
            ppiBase100: r.BASE ?? null,
            ppiAccumulate: r.BASE_ACCUMULATE ?? null,
          }));
        })
        .catch(() => null)
    );
  }

  if (want("m2")) {
    tasks.push(
      fetchEastmoneyTable("RPT_ECONOMY_CURRENCY_SUPPLY", check.limit)
        .then((rows) => {
          result.sources.push("eastmoney-pboc-m2");
          result.series.moneySupply = rows.map((r) => ({
            period: String(r.REPORT_DATE || "").slice(0, 10),
            label: r.TIME,
            m2Stock100mCny: r.BASIC_CURRENCY ?? null,
            m2YoyPct: r.BASIC_CURRENCY_SAME ?? null,
            m2MomPct: r.BASIC_CURRENCY_SEQUENTIAL != null ? Number(Number(r.BASIC_CURRENCY_SEQUENTIAL).toFixed(2)) : null,
            m1Stock100mCny: r.CURRENCY ?? null,
            m1YoyPct: r.CURRENCY_SAME ?? null,
            m0Stock100mCny: r.FREE_CASH ?? null,
            m0YoyPct: r.FREE_CASH_SAME ?? null,
          }));
        })
        .catch(() => null)
    );
  }

  if (want("gdp")) {
    tasks.push(
      fetchEastmoneyTable("RPT_ECONOMY_GDP", check.limit)
        .then((rows) => {
          result.sources.push("eastmoney-nbs-gdp");
          result.series.gdp = rows.map((r) => ({
            period: String(r.REPORT_DATE || "").slice(0, 10),
            label: r.TIME,
            gdp100mCny: r.DOMESTICL_PRODUCT_BASE ?? null,
            primaryIndustry100mCny: r.FIRST_PRODUCT_BASE ?? null,
            secondaryIndustry100mCny: r.SECOND_PRODUCT_BASE ?? null,
            tertiaryIndustry100mCny: r.THIRD_PRODUCT_BASE ?? null,
          }));
        })
        .catch(async () => {
          try {
            const wb = await fetchJson(`${WORLDBANK_CHN_BASE}/NY.GDP.MKTP.CD?format=json&per_page=${check.limit}`, 5000);
            if (Array.isArray(wb?.[1])) {
              result.sources.push("worldbank-gdp-fallback");
              result.series.gdp = wb[1]
                .filter((x) => x.value !== null)
                .map((x) => ({ period: x.date, label: `${x.date} Annual`, gdpUsd: Math.round(x.value) }));
            }
          } catch {}
        })
    );
  }

  if (want("customs")) {
    tasks.push(
      fetchEastmoneyTable("RPT_ECONOMY_CUSTOMS", check.limit)
        .then((rows) => {
          result.sources.push("eastmoney-customs");
          result.series.customs = rows.map((r) => {
            const exports1kUsd = r.EXIT_BASE ?? null;
            const imports1kUsd = r.IMPORT_BASE ?? null;
            return {
              period: String(r.REPORT_DATE || "").slice(0, 10),
              label: r.TIME,
              exportsThousandUsd: exports1kUsd,
              importsThousandUsd: imports1kUsd,
              tradeBalanceThousandUsd:
                exports1kUsd !== null && imports1kUsd !== null ? Number((exports1kUsd - imports1kUsd).toFixed(2)) : null,
              exportsYoyPct: r.EXIT_BASE_SAME ?? null,
              importsYoyPct: r.IMPORT_BASE_SAME ?? null,
            };
          });
        })
        .catch(() => null)
    );
  }

  if (want("fx") || check.indicator === "all") {
    tasks.push(
      fetchCnyFxRates().then((fx) => {
        result.fx = fx;
        result.sources.push(fx.source);
      })
    );
  }

  await Promise.all(tasks);

  const latestPmi = result.series.pmi?.[0];
  const latestCpi = result.series.cpi?.[0];
  const latestM2 = result.series.moneySupply?.[0];
  const latestCustoms = result.series.customs?.[0];

  result.summary = {
    manufacturingPmi: latestPmi?.manufacturingPmi ?? null,
    pmiRegime:
      latestPmi?.manufacturingPmi != null
        ? latestPmi.manufacturingPmi >= 50
          ? "EXPANSION"
          : "CONTRACTION"
        : "UNKNOWN",
    cpiYoyPct: latestCpi?.nationalYoyPct ?? null,
    m2YoyPct: latestM2?.m2YoyPct ?? null,
    latestTradeSurplusBillionUsd:
      latestCustoms?.tradeBalanceThousandUsd != null
        ? Number((latestCustoms.tradeBalanceThousandUsd / 1e6).toFixed(2))
        : null,
    usdCny: result.fx?.usdCny ?? null,
  };

  result.auditReceipt = shaReceipt({
    indicator: check.indicator,
    summary: result.summary,
    sources: result.sources,
  });

  cacheSet(cacheKey, result);
  return { ...result, cached: false };
}

// ============================================================================
// 2. Live China A-Share/HKEX/ADR Quotes + Holiday/Tiaoxiu Clock (/api/china/market)
// ============================================================================

const STATIC_CN_HOLIDAYS_2026 = {
  "2026-01-01": { holiday: true, name: "New Year's Day (元旦)", wage: 3 },
  "2026-01-02": { holiday: true, name: "New Year's Day (元旦)", wage: 2 },
  "2026-01-03": { holiday: true, name: "New Year's Day (元旦)", wage: 2 },
  "2026-01-04": { holiday: false, name: "Tiaoxiu Makeup Workday (元旦调休上班)", makeupWorkday: true },
  "2026-02-14": { holiday: false, name: "Tiaoxiu Makeup Workday (春节调休上班)", makeupWorkday: true },
  "2026-02-15": { holiday: true, name: "Spring Festival (春节)", wage: 2 },
  "2026-02-16": { holiday: true, name: "Spring Festival Eve (除夕)", wage: 3 },
  "2026-02-17": { holiday: true, name: "Spring Festival (春节)", wage: 3 },
  "2026-02-18": { holiday: true, name: "Spring Festival (春节)", wage: 3 },
  "2026-02-19": { holiday: true, name: "Spring Festival (春节)", wage: 3 },
  "2026-02-20": { holiday: true, name: "Spring Festival (春节)", wage: 2 },
  "2026-02-21": { holiday: true, name: "Spring Festival (春节)", wage: 2 },
  "2026-02-22": { holiday: true, name: "Spring Festival (春节)", wage: 2 },
  "2026-02-23": { holiday: true, name: "Spring Festival (春节)", wage: 2 },
  "2026-02-28": { holiday: false, name: "Tiaoxiu Makeup Workday (春节调休上班)", makeupWorkday: true },
  "2026-04-04": { holiday: true, name: "Qingming Festival (清明节)", wage: 2 },
  "2026-04-05": { holiday: true, name: "Qingming Festival (清明节)", wage: 3 },
  "2026-04-06": { holiday: true, name: "Qingming Festival (清明节)", wage: 2 },
  "2026-05-01": { holiday: true, name: "Labor Day (劳动节)", wage: 3 },
  "2026-05-02": { holiday: true, name: "Labor Day (劳动节)", wage: 3 },
  "2026-05-03": { holiday: true, name: "Labor Day (劳动节)", wage: 2 },
  "2026-05-04": { holiday: true, name: "Labor Day (劳动节)", wage: 2 },
  "2026-05-05": { holiday: true, name: "Labor Day (劳动节)", wage: 2 },
  "2026-05-09": { holiday: false, name: "Tiaoxiu Makeup Workday (劳动节调休上班)", makeupWorkday: true },
  "2026-06-19": { holiday: true, name: "Dragon Boat Festival (端午节)", wage: 3 },
  "2026-06-20": { holiday: true, name: "Dragon Boat Festival (端午节)", wage: 2 },
  "2026-06-21": { holiday: true, name: "Dragon Boat Festival (端午节)", wage: 2 },
  "2026-09-20": { holiday: false, name: "Tiaoxiu Makeup Workday (中秋/国庆调休上班)", makeupWorkday: true },
  "2026-09-25": { holiday: true, name: "Mid-Autumn Festival (中秋节)", wage: 3 },
  "2026-09-26": { holiday: true, name: "Mid-Autumn Festival (中秋节)", wage: 2 },
  "2026-09-27": { holiday: true, name: "Mid-Autumn Festival (中秋节)", wage: 2 },
  "2026-10-01": { holiday: true, name: "National Day (国庆节)", wage: 3 },
  "2026-10-02": { holiday: true, name: "National Day (国庆节)", wage: 3 },
  "2026-10-03": { holiday: true, name: "National Day (国庆节)", wage: 3 },
  "2026-10-04": { holiday: true, name: "National Day (国庆节)", wage: 2 },
  "2026-10-05": { holiday: true, name: "National Day (国庆节)", wage: 2 },
  "2026-10-06": { holiday: true, name: "National Day (国庆节)", wage: 2 },
  "2026-10-07": { holiday: true, name: "National Day (国庆节)", wage: 2 },
  "2026-10-10": { holiday: false, name: "Tiaoxiu Makeup Workday (国庆调休上班)", makeupWorkday: true },
};

export function getBeijingNowParts(now = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    weekday: "short",
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const hour = Number(parts.hour === "24" ? 0 : parts.hour);
  const minute = Number(parts.minute);
  return {
    date: dateStr,
    time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${parts.second}`,
    hour,
    minute,
    minutesOfDay: hour * 60 + minute,
    weekday: parts.weekday,
    isWeekend: parts.weekday === "Sat" || parts.weekday === "Sun",
  };
}

async function fetchChinaHolidayMap(year) {
  const cacheKey = `holidays:${year}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const data = await fetchJson(`${TIMOR_HOLIDAY_BASE}/${year}`, 5000);
    if (data?.code === 0 && data?.holiday && typeof data.holiday === "object") {
      const map = {};
      for (const entry of Object.values(data.holiday)) {
        if (!entry?.date) continue;
        map[entry.date] = {
          holiday: Boolean(entry.holiday),
          makeupWorkday: entry.holiday === false,
          name: entry.name || (entry.holiday ? "Public Holiday" : "Makeup Workday"),
          wage: entry.wage || null,
        };
      }
      const out = { source: "timor.tech", map };
      cacheSet(cacheKey, out);
      return out;
    }
  } catch {}

  try {
    const list = await fetchJson(`${NAGER_HOLIDAY_BASE}/${year}/CN`, 5000);
    if (Array.isArray(list)) {
      const map = {};
      for (const item of list) {
        if (!item?.date) continue;
        map[item.date] = {
          holiday: true,
          makeupWorkday: false,
          name: `${item.name} (${item.localName})`,
          wage: 3,
        };
      }
      const out = { source: "date.nager.at", map };
      cacheSet(cacheKey, out);
      return out;
    }
  } catch {}

  return {
    source: "state-council-2026-calendar",
    map: Number(year) === 2026 ? STATIC_CN_HOLIDAYS_2026 : {},
  };
}

export function resolveChinaMarketSession({ bjNow, holidayInfo }) {
  if (holidayInfo?.isPublicHoliday) {
    return { aShareSession: "PUBLIC_HOLIDAY", hkexSession: "PUBLIC_HOLIDAY", isAShareOpen: false };
  }
  if (bjNow.isWeekend) {
    return {
      aShareSession: "WEEKEND_CLOSED",
      hkexSession: "WEEKEND_CLOSED",
      isAShareOpen: false,
      note: holidayInfo?.isMakeupWorkday
        ? "Mainland offices/factories are OPEN (Tiaoxiu makeup workday), while SSE/SZSE/HKEX exchanges remain closed on weekends."
        : undefined,
    };
  }
  const m = bjNow.minutesOfDay;
  let aShareSession = "CLOSED";
  if (m >= 9 * 60 + 15 && m < 9 * 60 + 30) aShareSession = "CALL_AUCTION_PRE_OPEN";
  else if (m >= 9 * 60 + 30 && m < 11 * 60 + 30) aShareSession = "MORNING_OPEN";
  else if (m >= 11 * 60 + 30 && m < 13 * 60) aShareSession = "LUNCH_BREAK";
  else if (m >= 13 * 60 && m < 15 * 60) aShareSession = "AFTERNOON_OPEN";

  let hkexSession = "CLOSED";
  if (m >= 9 * 60 && m < 9 * 60 + 30) hkexSession = "PRE_OPENING";
  else if (m >= 9 * 60 + 30 && m < 12 * 60) hkexSession = "MORNING_OPEN";
  else if (m >= 12 * 60 && m < 13 * 60) hkexSession = "LUNCH_BREAK";
  else if (m >= 13 * 60 && m < 16 * 60) hkexSession = "AFTERNOON_OPEN";

  return {
    aShareSession,
    hkexSession,
    isAShareOpen: aShareSession === "MORNING_OPEN" || aShareSession === "AFTERNOON_OPEN",
    isHkexOpen: hkexSession === "MORNING_OPEN" || hkexSession === "AFTERNOON_OPEN",
  };
}

export function parseTencentQuotes(rawGbkText) {
  const quotes = [];
  const lines = String(rawGbkText || "")
    .split(";")
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    const m = line.match(/^v_([a-zA-Z0-9._-]+)="(.*)"$/);
    if (!m) continue;
    const reqSymbol = m[1];
    const parts = m[2].split("~");
    if (parts.length < 35) continue;

    const marketPrefix = reqSymbol.slice(0, 2).toLowerCase();
    const currency = marketPrefix === "hk" ? "HKD" : marketPrefix === "us" ? "USD" : "CNY";
    const price = Number(parts[3]);
    const prevClose = Number(parts[4]);
    const open = Number(parts[5]);
    const change = Number(parts[31]);
    const changePct = Number(parts[32]);
    const high = Number(parts[33]);
    const low = Number(parts[34]);

    quotes.push({
      symbol: reqSymbol,
      exchange:
        marketPrefix === "sh"
          ? "SSE"
          : marketPrefix === "sz"
            ? "SZSE"
            : marketPrefix === "bj"
              ? "BSE"
              : marketPrefix === "hk"
                ? "HKEX"
                : "US",
      name: parts[1] || reqSymbol,
      code: parts[2] || reqSymbol.slice(2),
      currency,
      price: Number.isFinite(price) ? price : null,
      prevClose: Number.isFinite(prevClose) ? prevClose : null,
      open: Number.isFinite(open) ? open : null,
      high: Number.isFinite(high) ? high : null,
      low: Number.isFinite(low) ? low : null,
      change: Number.isFinite(change) ? change : null,
      changePct: Number.isFinite(changePct) ? changePct : null,
      volume: Number(parts[6]) || 0,
      peRatio: parts[39] ? Number(parts[39]) || null : null,
      quoteTime: parts[30] || null,
    });
  }
  return quotes;
}

export async function runChinaMarketLookup({ symbols = DEFAULT_SYMBOLS, date = null } = {}) {
  const check = validateMarketParams({ symbols: Array.isArray(symbols) ? symbols.join(",") : symbols, date });
  if (!check.ok) throw new Error(check.error);

  const bjNow = getBeijingNowParts();
  const targetDate = check.date || bjNow.date;
  const year = targetDate.slice(0, 4);

  const cacheKey = `market:${check.symbols.join(",")}:${targetDate}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ...cached, cached: true };

  const [quotesRes, holidayRes] = await Promise.all([
    fetch(`${TENCENT_QUOTE_BASE}${encodeURIComponent(check.symbols.join(","))}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(6500),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Tencent quote HTTP ${r.status}`);
        const buf = await r.arrayBuffer();
        const text = new TextDecoder("gbk").decode(buf);
        return { source: "qt.gtimg.cn", quotes: parseTencentQuotes(text) };
      })
      .catch((err) => ({ source: "unavailable", quotes: [], error: err.message })),
    fetchChinaHolidayMap(year),
  ]);

  const dtObj = new Date(`${targetDate}T12:00:00+08:00`);
  const dayOfWeek = dtObj.getUTCDay();
  const targetIsWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const holidayEntry = holidayRes.map[targetDate] || STATIC_CN_HOLIDAYS_2026[targetDate] || null;
  const isPublicHoliday = Boolean(holidayEntry?.holiday);
  const isMakeupWorkday = Boolean(holidayEntry && holidayEntry.holiday === false) || Boolean(holidayEntry?.makeupWorkday);
  const isMainlandWorkday = isPublicHoliday ? false : isMakeupWorkday ? true : !targetIsWeekend;

  const calendar = {
    date: targetDate,
    timezone: "Asia/Shanghai",
    beijingTime: bjNow.time,
    dayType: isPublicHoliday
      ? "PUBLIC_HOLIDAY"
      : isMakeupWorkday
        ? "TIAOXIU_MAKEUP_WORKDAY"
        : targetIsWeekend
          ? "WEEKEND"
          : "WORKDAY",
    isMainlandWorkday,
    isPublicHoliday,
    isMakeupWorkday,
    holidayName: holidayEntry?.name || null,
    statutoryWageMultiplier: holidayEntry?.wage || (isMainlandWorkday ? 1 : 2),
    source: holidayRes.source,
  };

  const sessionClock = resolveChinaMarketSession({
    bjNow: targetDate === bjNow.date ? bjNow : { ...bjNow, date: targetDate, isWeekend: targetIsWeekend },
    holidayInfo: calendar,
  });

  const out = {
    service: "chinapulse-x402",
    symbolsRequested: check.symbols,
    quotesCount: quotesRes.quotes.length,
    quoteSource: quotesRes.source,
    quotes: quotesRes.quotes,
    calendar,
    sessionClock,
    fetchedAt: new Date().toISOString(),
  };
  out.auditReceipt = shaReceipt({
    symbols: check.symbols,
    date: targetDate,
    quotesCount: out.quotesCount,
    dayType: calendar.dayType,
  });

  cacheSet(cacheKey, out);
  return { ...out, cached: false };
}

// ============================================================================
// 3. China Entity KYB + Cross-Border CNY Settlement (/api/china/entity)
// ============================================================================

export async function runChinaEntityLookup({ uscc = DEFAULT_USCC, amountCny = null, idNumber = null } = {}) {
  const check = validateEntityParams({ uscc, amountCny, idNumber });
  if (!check.ok) throw new Error(check.error);

  const decoded = decodeUscc(check.uscc);
  const fx = await fetchCnyFxRates();

  let settlement = null;
  if (check.amountCny !== null) {
    settlement = {
      amountCny: check.amountCny,
      fxSource: fx.source,
      usdCny: fx.usdCny,
      converted: {
        USD: Number((check.amountCny * fx.ratesPer1Cny.USD).toFixed(2)),
        EUR: fx.ratesPer1Cny.EUR ? Number((check.amountCny * fx.ratesPer1Cny.EUR).toFixed(2)) : null,
        HKD: fx.ratesPer1Cny.HKD ? Number((check.amountCny * fx.ratesPer1Cny.HKD).toFixed(2)) : null,
      },
    };
  }

  let idCheck = null;
  if (check.idNumber) {
    idCheck = validateResidentIdChecksum(check.idNumber);
  }

  const out = {
    service: "chinapulse-x402",
    ...decoded,
    settlement,
    residentIdCheck: idCheck,
    fxSnapshot: {
      source: fx.source,
      usdCny: fx.usdCny,
      hkdCny: fx.hkdCny,
      updatedAt: fx.updatedAt,
    },
    fetchedAt: new Date().toISOString(),
  };
  out.auditReceipt = shaReceipt({
    uscc: decoded.uscc,
    valid: decoded.valid,
    score: decoded.kybStructuralScore,
    usdCny: fx.usdCny,
  });
  return out;
}

// ============================================================================
// Calibrated Offline Samples (HTTP 200 zero-network previews)
// ============================================================================

export function getSampleMacro() {
  return {
    service: "chinapulse-x402",
    sample: true,
    country: "CN",
    indicator: "all",
    sources: ["eastmoney-nbs-pmi", "eastmoney-nbs-cpi", "eastmoney-pboc-m2", "eastmoney-customs", "open.er-api.com"],
    summary: {
      manufacturingPmi: 49.4,
      pmiRegime: "CONTRACTION",
      cpiYoyPct: 0.6,
      m2YoyPct: 7.1,
      latestTradeSurplusBillionUsd: 117.52,
      usdCny: 6.7038,
    },
    series: {
      pmi: [{ period: "2026-11-01", label: "2026-11", manufacturingPmi: 49.4, nonManufacturingPmi: 49.7 }],
      cpi: [{ period: "2026-11-01", label: "2026-11", nationalYoyPct: 0.6, nationalMomPct: -0.2 }],
      moneySupply: [{ period: "2026-11-01", label: "2026-11", m2Stock100mCny: 3610439.85, m2YoyPct: 7.1 }],
    },
    fx: { base: "CNY", usdCny: 6.7038, ratesPer1Cny: { USD: 0.14917, HKD: 1.1687 } },
    auditReceipt: "sample-macro-calibrated-2026",
  };
}

export function getSampleMarket() {
  return {
    service: "chinapulse-x402",
    sample: true,
    symbolsRequested: ["sh000001", "sh600519", "hk00700", "usBABA"],
    quotesCount: 4,
    quoteSource: "qt.gtimg.cn",
    quotes: [
      { symbol: "sh000001", exchange: "SSE", name: "SSE Composite", code: "000001", currency: "CNY", price: 3619.74, changePct: 0.1 },
      { symbol: "sh600519", exchange: "SSE", name: "Kweichow Moutai", code: "600519", currency: "CNY", price: 1516.44, changePct: 2.02 },
      { symbol: "hk00700", exchange: "HKEX", name: "Tencent Holdings", code: "00700", currency: "HKD", price: 341.0, changePct: -0.29 },
      { symbol: "usBABA", exchange: "US", name: "Alibaba ADR", code: "BABA.N", currency: "USD", price: 83.64, changePct: 0.07 },
    ],
    calendar: {
      date: "2026-10-01",
      timezone: "Asia/Shanghai",
      dayType: "PUBLIC_HOLIDAY",
      isMainlandWorkday: false,
      isPublicHoliday: true,
      isMakeupWorkday: false,
      holidayName: "National Day (国庆节)",
    },
    sessionClock: { aShareSession: "PUBLIC_HOLIDAY", hkexSession: "PUBLIC_HOLIDAY", isAShareOpen: false },
    auditReceipt: "sample-market-calibrated-2026",
  };
}

export function getSampleEntity() {
  return {
    service: "chinapulse-x402",
    sample: true,
    ...decodeUscc(DEFAULT_USCC),
    settlement: { amountCny: 100000, converted: { USD: 14916.91, EUR: 13800, HKD: 116870 } },
    auditReceipt: "sample-entity-calibrated-2026",
  };
}
