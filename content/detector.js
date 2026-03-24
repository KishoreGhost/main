/**
 * content/detector.js
 * DOM field scanner. Finds all fillable form elements and extracts their
 * metadata into FieldDescriptor objects for use by the mapper.
 */

(function () {
  'use strict';

  /** Tags that count as fillable form fields. */
  const FILLABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

  /** Input types we actively ignore (submit, button, hidden, file, etc.) */
  const SKIP_TYPES = new Set([
    'submit', 'button', 'reset', 'hidden', 'image',
    'checkbox', 'radio', // handled separately
  ]);

  /**
   * Find the associated <label> text for an element.
   * Strategy: explicit for= → aria-labelledby → parent traversal.
   */
  function getLabelText(el) {
    // 1. Explicit <label for="id">
    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label) return label.innerText || label.textContent || '';
    }

    // 2. aria-labelledby (may reference multiple IDs)
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const parts = labelledBy.split(/\s+/).map((id) => {
        const ref = document.getElementById(id);
        return ref ? (ref.innerText || ref.textContent || '') : '';
      });
      const joined = parts.join(' ').trim();
      if (joined) return joined;
    }

    // 3. Walk up the DOM looking for a wrapping <label>
    let cursor = el.parentElement;
    let depth = 0;
    while (cursor && depth < 5) {
      if (cursor.tagName === 'LABEL') {
        // Return text excluding inner input text
        return (cursor.innerText || cursor.textContent || '').replace(el.value || '', '').trim();
      }
      // Google Forms: nearby visible text sibling or parent div with role
      const role = cursor.getAttribute('role');
      if (role === 'heading' || role === 'group') {
        const text = cursor.innerText || cursor.textContent || '';
        if (text.trim()) return text.trim();
      }
      cursor = cursor.parentElement;
      depth++;
    }

    // 4. Google Forms: question text lives in a sibling div above the input group
    const questionHolder = el.closest('[data-params]') || el.closest('.freebirdFormviewerViewItemsItemItemTitleDescContainer');
    if (questionHolder) {
      const title = questionHolder.querySelector('[role="heading"], .freebirdFormviewerViewItemsItemItemTitle');
      if (title) return (title.innerText || title.textContent || '').trim();
    }

    return '';
  }

  /**
   * Recursively collect all fillable elements inside a root,
   * traversing shadowRoot where available.
   */
  function collectElements(root, results = []) {
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode(node) {
          // Descend into shadow hosts later; skip invisible
          if (node.offsetParent === null && node.tagName !== 'BODY') {
            return NodeFilter.FILTER_SKIP;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    let node = walker.nextNode();
    while (node) {
      if (FILLABLE_TAGS.has(node.tagName)) {
        results.push(node);
      }
      // Recurse into shadow DOM
      if (node.shadowRoot) {
        collectElements(node.shadowRoot, results);
      }
      node = walker.nextNode();
    }
    return results;
  }

  /**
   * Build a FieldDescriptor from a DOM element.
   * @returns {Object} descriptor
   */
  function buildDescriptor(el) {
    return {
      element: el,
      id: el.id || '',
      name: el.name || el.getAttribute('name') || '',
      type: (el.type || el.tagName.toLowerCase()).toLowerCase(),
      placeholder: el.placeholder || el.getAttribute('placeholder') || '',
      ariaLabel: el.getAttribute('aria-label') || '',
      dataField: el.getAttribute('data-field') || el.getAttribute('data-automation-id') || '',
      label: getLabelText(el),
      tag: el.tagName,
    };
  }

  /**
   * Main detection function. Returns FieldDescriptor[] for all detectable
   * form fields on the current page.
   */
  function detectFields() {
    const allElements = collectElements(document.body);
    const descriptors = [];

    for (const el of allElements) {
      const type = (el.type || '').toLowerCase();

      // Skip non-fillable input types
      if (el.tagName === 'INPUT' && SKIP_TYPES.has(type)) continue;

      // Skip readonly / disabled
      if (el.disabled || el.readOnly) continue;

      descriptors.push(buildDescriptor(el));
    }

    return descriptors;
  }

  /**
   * Heuristic: does this page look like a job application form?
   * Requires at least 3 standard form fields to be present.
   */
  function isJobApplicationPage() {
    const fields = detectFields();
    if (fields.length < 3) return false;

    // Check for known job portal signals
    const hostHints = [
      'greenhouse.io', 'lever.co', 'workday.com', 'linkedin.com',
      'google.com/forms', 'myworkdayjobs.com',
    ];
    const host = window.location.hostname + window.location.pathname;
    if (hostHints.some((h) => host.includes(h))) return true;

    // Generic: look for relevant keywords in the page title or form labels
    const pageText = (document.title + ' ' + document.body.innerText).toLowerCase();
    const signals = ['apply', 'application', 'resume', 'cover letter', 'job'];
    return signals.some((s) => pageText.includes(s));
  }

  window.JobFill = window.JobFill || {};
  window.JobFill.Detector = { detectFields, isJobApplicationPage, buildDescriptor, collectElements };
})();
