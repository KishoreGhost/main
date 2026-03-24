/**
 * content/autofill.js
 * Fills form fields from the user profile, dispatching native DOM events
 * so React, Vue, Angular, and other SPA frameworks detect the changes.
 *
 * Rules:
 *  - NEVER overwrite a field the user has already filled.
 *  - Skip file inputs (browser security prohibits programmatic fill).
 *  - Return a structured fill report.
 */

(function () {
  'use strict';

  /** Marker attribute so the observer can skip already-processed elements. */
  const DONE_ATTR = 'data-jobfill-done';

  /**
   * Dispatch the standard suite of events a JS framework expects after a fill.
   */
  function fireEvents(el) {
    ['input', 'change', 'keyup', 'blur'].forEach((evtName) => {
      el.dispatchEvent(new Event(evtName, { bubbles: true, cancelable: true }));
    });
    // React synthetic event compatibility
    try {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, 'value'
      );
      if (nativeInputValueSetter && nativeInputValueSetter.set) {
        nativeInputValueSetter.set.call(el, el.value);
      }
    } catch (_) {
      // Non-critical — swallow silently
    }
  }

  /**
   * Fill a <select> by matching the profile value against option text or value.
   * Falls back to fuzzy contains-match.
   */
  function fillSelect(el, value) {
    const normalized = value.toLowerCase().trim();
    const options = Array.from(el.options);

    // Exact match on value attribute
    let match = options.find((o) => o.value.toLowerCase() === normalized);
    // Exact match on visible text
    if (!match) match = options.find((o) => o.text.toLowerCase() === normalized);
    // Contains match
    if (!match) match = options.find(
      (o) => o.text.toLowerCase().includes(normalized) || normalized.includes(o.text.toLowerCase())
    );

    if (match) {
      el.value = match.value;
      return true;
    }
    return false;
  }

  /**
   * Execute autofill for a list of FieldMappings + the user profile.
   *
   * @param {Array}  mappings  - output of mapper.mapFields()
   * @param {Object} profile   - user profile from ProfileStore
   * @returns {Object}         - { filled, skipped, failed }
   */
  function executeFill(mappings, profile) {
    const report = { filled: [], skipped: [], failed: [] };

    for (const { descriptor, profileKey, confidence } of mappings) {
      const el = descriptor.element;
      const value = profile[profileKey];

      // Skip if no value in profile
      if (!value || value.toString().trim() === '') {
        report.skipped.push({ profileKey, reason: 'empty profile value' });
        continue;
      }

      // Skip file inputs
      if (descriptor.type === 'file') {
        report.skipped.push({ profileKey, reason: 'file input (browser restriction)' });
        continue;
      }

      // Skip if user has already filled this field
      if (el.value && el.value.trim() !== '') {
        report.skipped.push({ profileKey, reason: 'already filled by user' });
        continue;
      }

      try {
        if (descriptor.tag === 'SELECT') {
          const ok = fillSelect(el, value.toString());
          if (ok) {
            fireEvents(el);
            el.setAttribute(DONE_ATTR, '1');
            report.filled.push({ profileKey, confidence });
          } else {
            report.failed.push({ profileKey, reason: 'no matching option in select' });
          }
        } else {
          // text / email / tel / textarea / url / number
          el.value = value.toString();
          fireEvents(el);
          el.setAttribute(DONE_ATTR, '1');
          report.filled.push({ profileKey, confidence });
        }
      } catch (err) {
        report.failed.push({ profileKey, reason: err.message });
      }
    }

    return report;
  }

  window.JobFill = window.JobFill || {};
  window.JobFill.Autofill = { executeFill, DONE_ATTR };
})();
