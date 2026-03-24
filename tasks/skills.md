# 🧠 Skills Acquired — skills.md

> Reusable engineering skills, patterns, and techniques extracted from completed tasks.  
> Each skill is generalized — not task-specific — and applicable to future work.

---

## Format

```
## Skill: [Name]
**Description:** What it does and why it matters.  
**When to Use:** Conditions or triggers that call for this skill.  
**How to Apply:** Steps or key approach.  
**Example:** Brief real-world usage from a past task.
```

---

## Skills Log

### Skill: Docs-First Research (Context7 MCP)
**Description:** Before implementing any unfamiliar technology, resolve its official documentation via Context7 MCP and extract implementation-relevant knowledge using structured queries.
**When to Use:** Any time a task involves a technology, library, or API that requires integration decisions.
**How to Apply:**
1. Identify the technology boundary (narrow if too broad).
2. Resolve the Context7 library ID via `mcp__context7__resolve_library_id`.
3. Query focused sub-topics: core concepts, architecture, APIs, production considerations.
4. Map findings to the specific use case before writing code.
**Example:** Researching Django Channels 3.x WebSocket routing before migrating a legacy consumer — avoids guessing from outdated Channels 1.x patterns.

---

### Skill: Chrome MV3 Third-Party Library Bundling
**Description:** When a Chrome extension popup or background worker needs a third-party JS library (e.g., pdf.js), bundle it locally via npm + a postinstall copy script rather than using CDN URLs.
**When to Use:** Any MV3 extension that needs a library with workers or complex assets (pdf.js, crypto, etc.).
**How to Apply:**
1. Add the library to `package.json`
2. Create `scripts/copy-libs.js` (a Node postinstall script) that copies the needed build files to `libs/`
3. Reference `libs/*.js` in the HTML with `<script src>` tags
4. Declare worker files under `web_accessible_resources` in `manifest.json`
5. Set `workerSrc = chrome.runtime.getURL('libs/worker.min.js')` at runtime
**Example:** Bundling `pdfjs-dist@2.16.105` locally for resume PDF parsing in the extension popup.

---

### Skill: Weighted Multi-Signal Field Matching for Form Autofill
**Description:** Reliably map DOM form fields to semantic data keys using weighted scoring across multiple attribute signals (label, aria-label, placeholder, name, id, data-field, input type).
**When to Use:** Any form autofill system where field naming is inconsistent across platforms.
**How to Apply:**
1. Define keyword dictionaries per data key (e.g., `firstName: ['first name', 'fname', ...]`)
2. Extract all available metadata per field element
3. Score each signal independently, weighted by reliability: label > aria-label > placeholder > name > id > class
4. Combine via `Math.max` (highest-wins), cap at 100
5. Set a confidence threshold (≥45) below which mappings are discarded
6. For conflicts (two fields → same key), keep the highest-confidence match
**Example:** Mapping Greenhouse's `<input id="job_application_first_name">` and LinkedIn's `<label>First name</label>` both correctly to `profile.firstName`.

---

### Skill: Debounced MutationObserver for SPA Form Detection
**Description:** Attach a single debounced MutationObserver after an initial fill pass to automatically detect and fill newly rendered form steps in SPAs, without re-processing already-filled elements.
**When to Use:** Any autofill or form-interaction system targeting React/Angular/Vue-based SPAs with multi-step forms.
**How to Apply:**
1. Set a custom `data-*` attribute on filled elements as a "done" marker
2. In the MutationObserver callback, filter to only newly-added nodes
3. Debounce with 300–400ms to avoid thrashing on rapid DOM updates
4. Re-run detect → map → fill only on elements lacking the done marker
**Example:** LinkedIn Easy Apply multi-step: MutationObserver catches new question sets appearing as the user advances through application steps.

---

_Last updated: 2026-03-24_
