---
name: owasp-web-security-audit
description: >-
  Use this skill when auditing, reviewing, or hardening a web application
  against the OWASP Web Application Security Testing Checklist (0xRadi). Guides
  defensive source-code, dependency, configuration, header/CSP, client-side
  storage, HTML5, and supply-chain audits with prioritized findings and
  remediation.
---

# OWASP Web Application Security Audit

Perform a thorough, defensive security audit of a web application against the
13-category OWASP Web Application Security Testing Checklist (By 0xRadi),
produce a structured list of applicable findings, fix each issue cleanly, and
verify the hardened application.

## Reference Checklist

Read the complete 128-item checklist before auditing:
- [OWASP Checklist Reference](./references/owasp-checklist.md)

## Audit Scope & Principles

- **Defensive Analysis Only:** Inspect source code, build configuration,
  deployment headers, third-party dependencies, client-side scripts, workers,
  content pipelines, and local build outputs (`dist/`). Do not generate
  weaponized exploit scripts or target unauthorized external systems.
- **Evaluate Every Category:** Walk through all 13 categories in the reference
  checklist. Mark items that do not apply to the architecture (for example,
  server-side SQL/LDAP/file-upload checks on a pure static site) explicitly as
  `Not Applicable` with a brief architectural justification, while paying extra
  attention to **client-side equivalents** (e.g., DOM XSS, `dangerouslySetInnerHTML`,
  client-side WASM SQL bounds, Mermaid/SVG injection, third-party CDN scripts/SRI,
  `localStorage` tampering, Web Workers, `postMessage`, CSP, CORS, and static
  host headers).

## Step-by-Step Workflow

### 1. Architecture & Surface Mapping (Information Gathering)
- Inventory framework, build pipeline, routing (`src/pages/`), layouts,
  client-side islands, Web Workers, static assets (`public/`), and external
  third-party origins (CDNs, fonts, scripts, links).
- Check generated build artifacts (`dist/`) and repository metadata for
  exposed files (`.env`, `.DS_Store`, sourcemaps, debug pages, unreferenced or
  backup files, non-production/placeholder data, leaked keys/secrets).
- Run `npm audit` (or ecosystem equivalent) to check known CVEs in dependencies.

### 2. Deep Defensive Review Across Applicable Checklist Categories
Audit all source files across:
- **Configuration Management & Secure Transmission:** Security HTTP headers
  (`_headers`, server config, `astro.config.*`), CSP strictness (`unsafe-inline`,
  `unsafe-eval`, `wasm-unsafe-eval`, `frame-ancestors`, `object-src`, `base-uri`,
  `form-action`, `upgrade-insecure-requests`), HSTS, `robots.txt` /
  `sitemap.xml` / `security.txt`, HTTPS enforcement for external links and CDN
  assets, `rel="noopener noreferrer"` on external links, and Subresource
  Integrity (SRI) where external scripts/styles are loaded.
- **Authentication, Session Management, Authorization & Business Logic:** Verify
  whether auth/sessions exist; if absent, verify no hidden admin routes,
  draft leakage (`draft: true`), or client-trusted role/progress state bypasses.
  Verify safe handling of `localStorage`/`sessionStorage` (schema validation,
  prototype pollution defense, `JSON.parse` error bounds).
- **Data Validation & XSS / Injection Prevention:**
  - Audit every `set:html`, `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`,
    `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, dynamic
    `import()`, URL/query-string sinks (`location.*`, `URLSearchParams`), and
    markdown/MDX rendering (`rehype-raw`, Mermaid SVG output, Shiki, DOMPurify
    configs).
  - Audit dynamic href/src construction (`javascript:` / `data:` URI risks,
    Open Redirect patterns).
  - Audit in-browser code execution engines (e.g., `sql.js` WASM worker, Pyodide
    worker): input length limits, query/memory/execution timeouts, `importScripts`
    origin checks, and `postMessage` validation.
- **Denial of Service (Client/Build/Regex):** Check for ReDoS patterns, unbounded
  loops/recursion, unbounded DOM rendering, or uncapped worker workloads.
- **Cryptography & Sensitive Data:** Check for hardcoded secrets, weak PRNG for
  security-sensitive tokens (`Math.random`), or sensitive data in client bundles.
- **HTML5 Security:** Audit `window.postMessage` / Web Worker `onmessage`
  (`event.origin` / `event.source` / schema validation), `localStorage` usage,
  CORS headers/policies, service workers / offline caches.

### 3. Findings Report
Compile every finding sorted by severity (`Critical`, `High`, `Medium`, `Low`,
`Informational / Hardening`) with:
- Checklist category & item
- Affected file path(s) and line number(s)
- Concrete risk explanation
- Planned remediation

Also include a checklist coverage summary showing all 13 categories.

### 4. Remediation
Fix all identified issues one by one in the codebase:
- Prefer eliminating dangerous sinks over brittle blacklists.
- Preserve existing functionality, tests, and styling.
- Keep documentation comments intact unless the change directly alters them.

### 5. Verification
- Run static type/framework checks (e.g., `npm run check`), production build
  (`npm run build`), and `npm audit`.
- Inspect the built `dist/` output to verify headers, CSP meta/policies, no
  leaked drafts/secrets/sourcemaps, and proper sanitization.
- Run automated/browser verification on key user flows to confirm zero regressions.
