/**
 * content/observer.js
 * MutationObserver that watches for new form fields added by SPAs
 * (LinkedIn multi-step, Workday Angular routing) and re-runs the
 * detect → map → fill pipeline on new nodes only.
 */

(function () {
  'use strict';

  let _profile = null;
  let _observer = null;
  let _debounceTimer = null;
  const DEBOUNCE_MS = 350;

  /**
   * Process only newly-added nodes (avoid reprocessing filled fields).
   */
  function processAddedNodes(addedNodes, profile) {
    const { DONE_ATTR } = window.JobFill.Autofill;
    const detectedInNew = [];

    for (const node of addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;

      // Collect fillable elements inside the new subtree
      const subElements = [];
      window.JobFill.Detector.collectElements(node, subElements);

      for (const el of subElements) {
        // Skip already-filled by us
        if (el.getAttribute(DONE_ATTR)) continue;
        detectedInNew.push(window.JobFill.Detector.buildDescriptor(el));
      }
    }

    if (detectedInNew.length === 0) return;

    const mappings = window.JobFill.Mapper.mapFields(detectedInNew);
    if (mappings.length === 0) return;

    const report = window.JobFill.Autofill.executeFill(mappings, profile);
    if (report.filled.length > 0) {
      window.JobFill._lastReport = report;
    }
  }

  /**
   * Start the MutationObserver. Call once after initial fill.
   * @param {Object} profile - user profile
   */
  function startObserver(profile) {
    _profile = profile;

    if (_observer) {
      _observer.disconnect();
    }

    _observer = new MutationObserver((mutations) => {
      clearTimeout(_debounceTimer);
      _debounceTimer = setTimeout(() => {
        const allAdded = [];
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            allAdded.push(node);
          }
        }
        if (allAdded.length > 0) {
          processAddedNodes(allAdded, _profile);
        }
      }, DEBOUNCE_MS);
    });

    _observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  function stopObserver() {
    if (_observer) {
      _observer.disconnect();
      _observer = null;
    }
  }

  window.JobFill = window.JobFill || {};
  window.JobFill.Observer = { startObserver, stopObserver };
})();
