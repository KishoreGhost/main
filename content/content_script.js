/**
 * content/content_script.js
 * Orchestrator — ties together all JobFill modules.
 * Runs on document_idle. Listens for messages from the popup/background.
 *
 * NEW: Click-to-fill — when a user focuses (clicks) an empty mapped field,
 * it is filled immediately without needing the "Autofill Now" button.
 */

(function () {
  'use strict';

  const FOCUS_ATTR = 'data-jobfill-listening'; // prevent duplicate listeners

  // State
  let _lastReport   = { filled: [], skipped: [], failed: [] };
  let _initialized  = false;
  let _profile      = null;   // cached profile for click-to-fill handlers

  /**
   * Attach a focus listener to a single element so it fills on click/tab.
   * Only fires if the field is still empty when the user lands on it.
   */
  function attachClickToFill(descriptor, profileKey) {
    const el = descriptor.element;
    if (el.getAttribute(FOCUS_ATTR)) return; // already listening
    el.setAttribute(FOCUS_ATTR, '1');

    el.addEventListener('focus', function onFocus() {
      if (!_profile) return;
      const value = _profile[profileKey];
      if (!value || !value.toString().trim()) return;
      if (el.value && el.value.trim()) return; // user already typed something

      const { Autofill } = window.JobFill;
      Autofill.executeFill([{ descriptor, profileKey, confidence: 100 }], _profile);
    });
  }

  /**
   * Core pipeline: detect → map → fill → attach click-to-fill → observe.
   */
  async function runFillPipeline() {
    if (!window.JobFill) return;

    const { Detector, Mapper, Autofill, Observer, ProfileStore } = window.JobFill;

    _profile = await ProfileStore.getProfile();

    // Guard: skip empty profiles
    const hasAnyData = Object.values(_profile).some(
      (v) => v && typeof v === 'string' && v.trim() !== ''
    );
    if (!hasAnyData) return;

    const descriptors = Detector.detectFields();
    if (descriptors.length < 2) return;

    const mappings = Mapper.mapFields(descriptors);
    if (mappings.length === 0) return;

    // Bulk fill all empty fields
    _lastReport = Autofill.executeFill(mappings, _profile);
    window.JobFill._lastReport = _lastReport;

    // Attach click-to-fill for every mapping (covers already-filled fields too,
    // so if a user clears a field and re-clicks it, it refills)
    for (const mapping of mappings) {
      attachClickToFill(mapping.descriptor, mapping.profileKey);
    }

    // Start SPA observer
    if (!_initialized) {
      Observer.startObserver(_profile);
      _initialized = true;
    }

    return _lastReport;
  }

  /** Auto-run on pages that look like job applications. */
  async function autoRun() {
    if (!window.JobFill || !window.JobFill.Detector) return;
    if (window.JobFill.Detector.isJobApplicationPage()) {
      await runFillPipeline();
    }
  }

  // Listen for popup → background → content script messages
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    switch (message.type) {
      case 'DO_FILL':
        runFillPipeline().then((report) => sendResponse(report || _lastReport));
        return true; // async

      case 'GET_REPORT':
        sendResponse(_lastReport);
        break;

      default:
        break;
    }
  });

  // Auto-run once the DOM is stable
  autoRun();
})();
