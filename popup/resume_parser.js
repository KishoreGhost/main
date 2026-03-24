/**
 * popup/resume_parser.js
 * Extracts text from a PDF resume using pdf.js (bundled locally).
 * Then applies regex heuristics to auto-populate profile fields.
 *
 * Requires: libs/pdf.min.js loaded before this script.
 *
 * FIXES:
 *  - Use Uint8Array (not raw ArrayBuffer) for pdf.js getDocument()
 *  - Robust global detection for pdfjsLib
 *  - Relaxed regex patterns for name, phone, title
 */

(function (global) {
  'use strict';

  /**
   * Detect the pdfjsLib global (handles different UMD export names).
   */
  function getPdfjsLib() {
    return global.pdfjsLib
      || global['pdfjs-dist/build/pdf']
      || null;
  }

  /**
   * Extract all text from a PDF File using pdf.js.
   * @param {File} file
   * @returns {Promise<string>} Raw concatenated text from all pages
   */
  async function extractTextFromPDF(file) {
    const pdfjsLib = getPdfjsLib();
    if (!pdfjsLib) {
      throw new Error(
        'pdf.js not loaded. Make sure libs/pdf.min.js is present (run npm install).'
      );
    }

    // Set worker source via chrome extension URL
    pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL(
      'libs/pdf.worker.min.js'
    );

    // Read file as Uint8Array — required by pdf.js v2.x
    const arrayBuffer = await file.arrayBuffer();
    const uint8 = new Uint8Array(arrayBuffer);

    const loadingTask = pdfjsLib.getDocument({ data: uint8 });
    const pdf = await loadingTask.promise;

    const pageTexts = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      // Join items preserving spaces; include newline between pages
      const pageText = content.items
        .map((item) => item.str + (item.hasEOL ? '\n' : ''))
        .join('');
      pageTexts.push(pageText);
    }

    return pageTexts.join('\n');
  }

  /**
   * Parse raw resume text into profile field values.
   * Uses relaxed, multi-strategy regexes for robustness.
   * @param {string} text
   * @returns {Object} Partial profile (only detected fields)
   */
  function parseResumeText(text) {
    const profile = {};
    if (!text || text.trim().length === 0) return profile;

    const t = text;

    // ── Email ──
    const emailMatch = t.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    if (emailMatch) profile.email = emailMatch[0].toLowerCase();

    // ── Phone ──
    // Matches: +1-800-555-0100, (555) 000-0000, +91 98765 43210, etc.
    const phoneMatch = t.match(
      /(\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/
    );
    if (phoneMatch) profile.phone = phoneMatch[0].replace(/\s+/g, ' ').trim();

    // ── LinkedIn ──
    const liMatch = t.match(/linkedin\.com\/in\/([\w-]+)/i);
    if (liMatch) profile.linkedin = 'https://linkedin.com/in/' + liMatch[1];

    // ── GitHub ──
    const ghMatch = t.match(/github\.com\/([\w-]+)/i);
    if (ghMatch) profile.github = 'https://github.com/' + ghMatch[1];

    // ── Personal website (exclude linkedin / github) ──
    const urlMatch = t.match(/https?:\/\/(?!(?:www\.)?(?:linkedin|github)\.com)[\w./-]+/i);
    if (urlMatch) profile.website = urlMatch[0];

    // ── Name — search in first 500 chars, not locked to line start ──
    // Strategy: look for two or three consecutive capitalized words
    // that are NOT all-caps section headers (avoid "WORK EXPERIENCE")
    const top500 = t.substring(0, 500);
    const nameMatch = top500.match(
      /(?:^|\n)\s*([A-Z][a-z]{1,20})\s+([A-Z][a-z]{1,20})(?:\s+([A-Z][a-z]{1,20}))?/m
    );
    if (nameMatch) {
      profile.firstName = nameMatch[1];
      // If there's a middle name, lastName is group 3; otherwise group 2
      profile.lastName = nameMatch[3] || nameMatch[2];
    }

    // ── Job Title ──
    // Match common engineering / business titles anywhere in the text
    const titleKeywords = [
      'Engineer', 'Developer', 'Designer', 'Manager', 'Analyst',
      'Architect', 'Lead', 'Director', 'Officer', 'Consultant',
      'Specialist', 'Scientist', 'Intern', 'Associate', 'VP',
    ];
    const titlePattern = new RegExp(
      `([A-Z][A-Za-z ]{2,40}(?:${titleKeywords.join('|')}))`,
      'g'
    );
    const titleMatches = [...t.matchAll(titlePattern)];
    if (titleMatches.length > 0) {
      profile.currentTitle = titleMatches[0][1].trim().replace(/\s+/g, ' ');
    }

    // ── Years of experience ──
    const yoeMatch = t.match(/(\d+)\+?\s*years?\s+(?:of\s+)?experience/i);
    if (yoeMatch) profile.yearsExperience = yoeMatch[1];

    return profile;
  }

  /**
   * Top-level entry: parse a PDF File object into text + profile fields.
   * @param {File} file
   * @returns {Promise<{text: string, profile: Object}>}
   */
  async function parseResumeFile(file) {
    const text = await extractTextFromPDF(file);
    const profile = parseResumeText(text);
    return { text, profile };
  }

  global.JobFillPopup = global.JobFillPopup || {};
  global.JobFillPopup.ResumeParser = { parseResumeFile, parseResumeText, extractTextFromPDF };
})(window);
