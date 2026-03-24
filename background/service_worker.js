/**
 * background/service_worker.js
 * MV3 Service Worker — routes messages between popup and content scripts.
 * Stateless: no persistent data (service worker can be killed at any time).
 */

'use strict';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type, payload } = message;

  switch (type) {
    // Popup → content script: trigger autofill on the active tab
    case 'TRIGGER_FILL': {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs || tabs.length === 0) {
          sendResponse({ ok: false, error: 'No active tab found.' });
          return;
        }
        chrome.tabs.sendMessage(tabs[0].id, { type: 'DO_FILL' }, (response) => {
          if (chrome.runtime.lastError) {
            // Content script not ready on this page
            sendResponse({ ok: false, error: chrome.runtime.lastError.message });
          } else {
            sendResponse({ ok: true, result: response });
          }
        });
      });
      return true; // keep channel open for async sendResponse
    }

    // Popup requests the fill report from the current tab
    case 'GET_FILL_REPORT': {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs || tabs.length === 0) {
          sendResponse({ ok: false });
          return;
        }
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_REPORT' }, (response) => {
          sendResponse(chrome.runtime.lastError ? { ok: false } : { ok: true, report: response });
        });
      });
      return true;
    }

    default:
      sendResponse({ ok: false, error: `Unknown message type: ${type}` });
  }
});
