/**
 * storage/profile_store.js
 * Chrome Storage API wrapper for the JobFill user profile.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'jobfill_profile';

  const DEFAULT_PROFILE = {
    // ── Personal ──
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    country: '',

    // ── Contact ──
    email: '',
    phone: '',

    // ── Professional ──
    currentTitle: '',
    company: '',
    startDate: '',          // MM/YYYY
    endDate: '',            // MM/YYYY  (empty if currentlyWorking = yes)
    currentlyWorking: '',   // 'yes' | 'no'
    yearsExperience: '',
    coverLetter: '',

    // ── Education ──
    degree: '',             // e.g. "Bachelor's"
    school: '',
    major: '',
    graduationYear: '',

    // ── Work Preferences ──
    workAuthorization: '',  // 'yes' | 'no'
    visaSponsorship: '',    // 'yes' | 'no'
    salaryExpected: '',
    workType: '',           // 'Remote' | 'Hybrid' | 'On-site' | 'Any'
    noticePeriod: '',       // '2 weeks' | 'Immediate' | etc.

    // ── Socials ──
    linkedin: '',
    github: '',
    website: '',

    // ── Resume (metadata only; PDF binary in IndexedDB) ──
    resumeText: '',
    resumeFileName: '',
  };

  const ProfileStore = {
    DEFAULT_PROFILE,

    getProfile() {
      return new Promise((resolve) => {
        chrome.storage.local.get(STORAGE_KEY, (result) => {
          resolve({ ...DEFAULT_PROFILE, ...(result[STORAGE_KEY] || {}) });
        });
      });
    },

    saveProfile(data) {
      return new Promise((resolve, reject) => {
        this.getProfile().then((existing) => {
          const merged = { ...existing, ...data };
          chrome.storage.local.set({ [STORAGE_KEY]: merged }, () => {
            if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
            else resolve(merged);
          });
        });
      });
    },

    clearProfile() {
      return new Promise((resolve) => {
        chrome.storage.local.remove(STORAGE_KEY, resolve);
      });
    },
  };

  window.JobFill = window.JobFill || {};
  window.JobFill.ProfileStore = ProfileStore;
})();
