# 📚 Lessons Learned — lessons.md

> Mistakes I've made, patterns I've recognized, and rules I enforce to prevent recurrence.  
> Updated after every meaningful correction or debugging session.

---

## Format

```
### Mistake: [Short Label]
**What Happened:** Description of the error or wrong assumption.  
**Root Cause:** Why it happened.  
**Corrective Rule:** The rule I now apply to prevent it.  
**Severity:** Low | Medium | High
```

---

## Lessons Log

### Mistake: Assuming pdf.js can load from a CDN in MV3
**What Happened:** Initial plan referenced CDN URLs for pdf.js, which is blocked by MV3's default `script-src 'self'` CSP.
**Root Cause:** MV3 extension pages are locked to same-origin scripts for security.
**Corrective Rule:** For any third-party JS library used in an extension popup, always bundle it locally (copy via postinstall script). Never rely on CDN URLs inside extension pages.
**Severity:** High

### Mistake: Forgetting to declare the pdf.js worker as a `web_accessible_resource`
**What Happened:** The worker file URL (`chrome.runtime.getURL(...)`) fails silently if the file is not listed under `web_accessible_resources` in `manifest.json`.
**Root Cause:** MV3 requires explicit declaration for any extension file accessed via URL from a web page or worker context.
**Corrective Rule:** Any extension file referenced via `chrome.runtime.getURL()` must be listed under `web_accessible_resources` with appropriate `matches`.
**Severity:** High

### Mistake: SPA forms need MutationObserver, not one-shot detection
**What Happened:** A single `detectFields()` call on page load would miss LinkedIn multi-step form fields that appear after user actions.
**Root Cause:** SPAs render DOM conditionally; initial scan cannot cover future states.
**Corrective Rule:** Always attach a MutationObserver after the initial fill pass for any site that might render form fields dynamically. Debounce the callback (300–400ms) to avoid thrashing.

---

_Last updated: 2026-03-24_
