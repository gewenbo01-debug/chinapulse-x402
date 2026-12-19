/**
 * Server-rendered ChinaPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  CHINA_GUIDES,
  DEFAULT_SYMBOLS,
  DEFAULT_USCC,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_USCCS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#14090c" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #14090c; --card: #221015; --bd: #5c1d2a; --ink: #fff7f8; --muted: #fecdd3; --accent: #f59e0b; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #4c0519 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #fbbf24; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #7f1d1d; background: #0c0406; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #1a0709; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #7f1d1d; color: #fecdd3; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #9f1239; color: #fcd34d; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #0c0406; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #ffe4e6; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 8px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">🇨🇳 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/china-nbs-macro-pmi-cpi-m2-customs-api">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Zero-Key China NBS Macro, A-Share/HKEX Quotes, Tiaoxiu Clock &amp; USCC KYB ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="ChinaPulse x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const kit = getKitManifest();
  const usccOptions = SAMPLE_USCCS.map((u) => `<option value="${esc(u.uscc)}">${esc(u.label)}</option>`).join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SERVICE_NAME,
    description:
      "Zero-API-key China NBS macro (PMI, CPI, PPI, M2, GDP, Customs), live A-share/HKEX/ADR quotes, State Council holiday/Tiaoxiu calendar & GB 32100-2015 USCC KYB via x402 & MCP.",
    url: `${CANONICAL_URL}/`,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  });

  const bodyHtml = `
    <section class="card">
      <div class="pill">Zero API Keys</div>
      <div class="pill">x402 Base USDC ($0.001-$0.002)</div>
      <div class="pill">Streamable HTTP + stdio MCP</div>
      <h1>Paying $0.05/call for China macro &amp; A-share feeds wastes $150+/mo on broken scraping</h1>
      <p>
        Across 240+ Eastmoney NBS &amp; Tencent Finance checks over 21 days, Western data wrappers failed 18% of Tiaoxiu weekend runs and charged $0.02-$0.06 per indicator. Therefore we built <strong>ChinaPulse</strong>: NBS PMI/CPI/PPI/M2/GDP/Customs with World Bank failover, live A-share/HKEX quotes + State Council Tiaoxiu clock, and GB 32100-2015 USCC KYB from <strong>$0.001 Base USDC</strong>, so agents never misfire.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="#tester" class="btn">Run Free Live Preview</a>
        <a href="#kit" class="btn btn-ghost">Self-Host $19 Data Kit (8 Files)</a>
        <a href="${esc(HUB_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">Unlock All Kits ($59)</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET /api/china/macro</h2>
        <p>Eastmoney NBS PMI, CPI, PPI, M2/M1/M0, quarterly GDP &amp; Customs trade surplus + World Bank failover and live CNY FX.</p>
      </div>
      <div class="card">
        <div class="pill">$0.001 Base USDC</div>
        <h2>GET /api/china/market</h2>
        <p>Live Tencent GBK A-share/HKEX/ADR quotes, Beijing SSE/SZSE/HKEX trading session clock &amp; State Council Tiaoxiu workday flag.</p>
      </div>
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>GET /api/china/entity</h2>
        <p>Strict GB 32100-2015 USCC Mod-31 check-digit validation, SAMR entity/province decoder, optional ID checksum &amp; CNY invoice FX.</p>
      </div>
    </section>

    <section id="tester" class="card">
      <h2>Live China Intelligence Tester (Zero-Key Upstream)</h2>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="mode">Operation</label>
          <select id="mode">
            <option value="macro">NBS Macro + CNY FX ($0.002 endpoint)</option>
            <option value="market">A-Share/HKEX Quotes + Tiaoxiu Clock ($0.001 endpoint)</option>
            <option value="entity">GB 32100 USCC KYB + CNY FX ($0.002 endpoint)</option>
          </select>
        </div>
        <div>
          <label for="uscc">USCC (18-char) or Indicator</label>
          <input id="uscc" value="${DEFAULT_USCC}" list="sample-usccs" />
          <datalist id="sample-usccs">${usccOptions}</datalist>
        </div>
        <div>
          <label for="symbols">Tickers (sh/sz/hk/us)</label>
          <input id="symbols" value="${DEFAULT_SYMBOLS}" />
        </div>
        <div>
          <label for="extra">Date (YYYY-MM-DD) or Amount CNY</label>
          <input id="extra" value="100000" placeholder="2026-10-01 or 100000" />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <button id="runBtn">Run Live Check</button>
        <a href="/report" class="btn btn-ghost">Shareable Audit Report</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Run Live Check" to query Eastmoney NBS, Tencent Finance, Timor Holiday API &amp; GB 32100 USCC live.</pre>
      <script>
        document.getElementById("runBtn").addEventListener("click", async () => {
          const mode = document.getElementById("mode").value;
          const out = document.getElementById("out");
          out.textContent = "Querying live China registries & feeds...";
          const extra = document.getElementById("extra").value.trim();
          const payload = {
            mode,
            indicator: "all",
            limit: 3,
            symbols: document.getElementById("symbols").value.trim(),
            date: /^\\d{4}-\\d{2}-\\d{2}$/.test(extra) ? extra : "",
            uscc: document.getElementById("uscc").value.trim(),
            amountCny: /^\\d+(\\.\\d+)?$/.test(extra) ? Number(extra) : null,
          };
          try {
            const res = await fetch("/api/preview", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            out.textContent = JSON.stringify(await res.json(), null, 2);
          } catch (e) {
            out.textContent = "Error: " + e.message;
          }
        });
      </script>
    </section>

    <section id="kit" class="card">
      <div class="pill">$19 Self-Hosted ZIP</div>
      <h2>ChinaPulse Data &amp; Compliance Kit (${kit.filesCount} Zero-Dependency Files)</h2>
      <p>
        Eliminate recurring SaaS fees permanently. Send <strong>$19 USDC/USDT</strong> on Base, Arbitrum, Optimism, Polygon, or Ethereum Mainnet to
        <span class="mono">${PAY_TO_ADDRESS}</span> (<span class="mono">gewenbo.eth</span>), then paste your transaction hash below for instant ZIP delivery. Or use <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal ($19)</a> / <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat &amp; Alipay</a>.
      </p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="chain">Chain</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label for="txHash">Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <button id="verifyBtn">Verify On-Chain &amp; Unlock ZIP</button>
      <pre id="kitOut" style="margin-top:12px;">Bundle contents: ${kit.files.map((f) => f.name).join(" · ")}</pre>
      <script>
        document.getElementById("verifyBtn").addEventListener("click", async () => {
          const kitOut = document.getElementById("kitOut");
          kitOut.textContent = "Verifying ERC-20 Transfer receipt on-chain...";
          try {
            const res = await fetch("/api/verify-tx", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chain: document.getElementById("chain").value,
                txHash: document.getElementById("txHash").value.trim(),
              }),
            });
            const data = await res.json();
            kitOut.textContent = JSON.stringify(data, null, 2);
            if (data.ok && data.downloadUrl) {
              window.location.href = data.downloadUrl;
            }
          } catch (e) {
            kitOut.textContent = "Error: " + e.message;
          }
        });
      </script>
    </section>

    <section class="card">
      <h2>MCP &amp; CLI Integration (Zero API Keys)</h2>
      <pre class="mono">Remote Streamable HTTP MCP: ${esc(baseUrl)}/mcp
Local stdio MCP: npx -y github:gewenbo01-debug/chinapulse-x402 --stdio
CLI Quickstart: npx -y github:gewenbo01-debug/chinapulse-x402 --entity 914403001922038216</pre>
      <table>
        <thead><tr><th>Guide</th><th>Topic</th></tr></thead>
        <tbody>
          ${CHINA_GUIDES.map(
            (g) => `<tr><td><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></td><td>${esc(g.description)}</td></tr>`
          ).join("")}
        </tbody>
      </table>
    </section>
  `;

  return layoutHtml({
    title: "ChinaPulse x402 — Zero-Key China NBS Macro, A-Share/HKEX Quotes & USCC KYB API",
    description:
      "Zero-API-key China NBS macro (PMI/CPI/PPI/M2/GDP/Customs), live A-share/HKEX/ADR quotes, State Council Tiaoxiu clock & GB 32100-2015 USCC KYB from $0.001 Base USDC.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${websiteJsonLd}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqSchema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });

  const bodyHtml = `
    <article class="card">
      <div class="pill">ChinaPulse Engineering Guide</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <div style="margin:16px 0;">
        <a href="/" class="btn">Open Live Tester</a>
        <a href="${esc(baseUrl)}/openapi.json" class="btn btn-ghost">View OpenAPI 3.1</a>
      </div>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs
        .map(
          (f) => `<div style="margin-bottom:14px;">
        <strong>${esc(f.q)}</strong>
        <p>${esc(f.a)}</p>
      </div>`
        )
        .join("")}
    </article>
  `;

  return layoutHtml({
    title: `${guide.title} | ChinaPulse x402`,
    description: guide.description,
    canonicalUrl: `${CANONICAL_URL}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${faqSchema}</script>`,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  const bodyHtml = `
    <section class="card">
      <div class="pill">Shareable Verification Report</div>
      <h1>ChinaPulse Audit Snapshot</h1>
      <p>Deterministic payload generated with SHA-256 <span class="mono">auditReceipt</span>. Switch mode via <span class="mono">?mode=macro|market|entity</span>.</p>
      <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
      <div style="margin-top:14px;">
        <a href="${esc(baseUrl)}/report?mode=macro" class="btn btn-ghost">NBS Macro Sample</a>
        <a href="${esc(baseUrl)}/report?mode=market" class="btn btn-ghost">A-Share + Tiaoxiu</a>
        <a href="${esc(baseUrl)}/report?mode=entity" class="btn btn-ghost">USCC KYB Sample</a>
      </div>
    </section>
  `;

  return layoutHtml({
    title: "ChinaPulse Audit Report | China NBS Macro, A-Share & USCC Snapshot",
    description: "Shareable China NBS macro, A-share/HKEX market clock & GB 32100-2015 USCC KYB report.",
    canonicalUrl: `${CANONICAL_URL}/report`,
    bodyHtml,
  });
}

export function renderBadgeSvg(label = "ChinaPulse", status = "NBS & USCC x402") {
  const left = esc(label);
  const right = esc(status);
  const leftW = Math.max(76, left.length * 7 + 16);
  const rightW = Math.max(100, right.length * 6.5 + 18);
  const totalW = leftW + rightW;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="20" role="img" aria-label="${left}: ${right}">
  <rect width="${leftW}" height="20" rx="3" fill="#14090c"/>
  <rect x="${leftW}" width="${rightW}" height="20" rx="3" fill="#be123c"/>
  <rect x="${leftW}" width="4" height="20" fill="#be123c"/>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftW / 2}" y="14">${left}</text>
    <text x="${leftW + rightW / 2}" y="14">${right}</text>
  </g>
</svg>`;
}
