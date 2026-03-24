/**
 * popup/resume_store.js
 * Persists the uploaded PDF binary in IndexedDB so it survives popup close.
 * chrome.storage.local has a 10MB total limit — too small for PDFs.
 * IndexedDB has no practical size limit for extension origins.
 *
 * API:
 *   ResumeStore.save(file)        → Promise<void>
 *   ResumeStore.get()             → Promise<{ file: File, name: string } | null>
 *   ResumeStore.clear()           → Promise<void>
 */

(function (global) {
  'use strict';

  const DB_NAME    = 'jobfill_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'resume';
  const RECORD_KEY = 'current_resume';

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      req.onsuccess  = (e) => resolve(e.target.result);
      req.onerror    = (e) => reject(e.target.error);
    });
  }

  const ResumeStore = {
    /**
     * Save a File (PDF) to IndexedDB.
     * Stores both the raw Blob and the original filename.
     */
    async save(file) {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx    = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req   = store.put({ blob: file, name: file.name, savedAt: Date.now() }, RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror   = (e) => reject(e.target.error);
      });
    },

    /**
     * Retrieve the stored resume.
     * Returns { blob: Blob, name: string, savedAt: number } or null.
     */
    async get() {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx    = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req   = store.get(RECORD_KEY);
        req.onsuccess = (e) => resolve(e.target.result || null);
        req.onerror   = (e) => reject(e.target.error);
      });
    },

    /**
     * Delete the stored resume.
     */
    async clear() {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx    = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req   = store.delete(RECORD_KEY);
        req.onsuccess = () => resolve();
        req.onerror   = (e) => reject(e.target.error);
      });
    },
  };

  global.JobFillPopup = global.JobFillPopup || {};
  global.JobFillPopup.ResumeStore = ResumeStore;
})(window);
