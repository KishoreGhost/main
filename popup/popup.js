/**
 * popup/popup.js
 * 6-step profile wizard with localStorage backup, JSON export/import,
 * currently-working toggle, and resume upload flow.
 */

(function () {
  'use strict';

  const STORAGE_KEY   = 'jobfill_profile';
  const LS_BACKUP_KEY = 'jobfill_profile_backup';
  const TOTAL_STEPS   = 6;

  // All text-like profile fields (matching input IDs in popup.html)
  const TEXT_FIELDS = [
    'firstName', 'lastName', 'address', 'city', 'state', 'zip', 'country',
    'email', 'phone',
    'currentTitle', 'company', 'startDate', 'endDate', 'yearsExperience', 'coverLetter',
    'degree', 'school', 'major', 'graduationYear',
    'salaryExpected', 'noticePeriod', 'workType',
    'linkedin', 'github', 'website',
  ];

  // Radio-group fields: { profileKey: radioName }
  const RADIO_FIELDS = {
    currentlyWorking:  'currentlyWorking',
    workAuthorization: 'workAuthorization',
    visaSponsorship:   'visaSponsorship',
  };

  let currentStep = 1;

  // ── DOM refs ──
  const stepEls     = document.querySelectorAll('.step');
  const stepPanels  = document.querySelectorAll('.step-panel');
  const btnPrev     = document.getElementById('btn-prev');
  const btnNext     = document.getElementById('btn-next');
  const btnSave     = document.getElementById('btn-save');
  const saveToast   = document.getElementById('save-toast');
  const fillBadge   = document.getElementById('fill-badge');
  const badgeText   = document.getElementById('badge-text');
  const btnAutofill = document.getElementById('btn-autofill');
  const btnExport   = document.getElementById('btn-export');
  const importInput = document.getElementById('import-file-input');
  const restoreBanner  = document.getElementById('restore-banner');
  const btnRestoreYes  = document.getElementById('btn-restore-yes');
  const btnRestoreNo   = document.getElementById('btn-restore-no');

  // Tabs
  const tabProfile  = document.getElementById('tab-profile');
  const tabResume   = document.getElementById('tab-resume');
  const panelProfile= document.getElementById('panel-profile');
  const panelResume = document.getElementById('panel-resume');

  // Resume
  const dropZone        = document.getElementById('drop-zone');
  const resumeInput     = document.getElementById('resume-file-input');
  const resumeStatus    = document.getElementById('resume-status');
  const resumeStatusTxt = document.getElementById('resume-status-text');
  const extractedPrev   = document.getElementById('extracted-preview');
  const extractedList   = document.getElementById('extracted-fields-list');
  const btnApply        = document.getElementById('btn-resume-apply');
  const btnDiscard      = document.getElementById('btn-resume-discard');
  const resumeToast     = document.getElementById('resume-toast');

  // Employment date elements
  const cwYes       = document.getElementById('cw-yes');
  const cwNo        = document.getElementById('cw-no');
  const endDateGroup= document.getElementById('end-date-group');

  // ── Step navigation ──
  function showStep(n) {
    currentStep = Math.max(1, Math.min(n, TOTAL_STEPS));
    stepPanels.forEach((p, i) => p.classList.toggle('active', i + 1 === currentStep));
    stepEls.forEach((s, i) => {
      s.classList.toggle('active', i + 1 === currentStep);
      s.classList.toggle('done',   i + 1 < currentStep);
    });
    btnPrev.disabled = currentStep === 1;
    btnNext.classList.toggle('hidden', currentStep === TOTAL_STEPS);
    btnSave.classList.toggle('hidden', currentStep !== TOTAL_STEPS);
  }

  btnPrev.addEventListener('click', () => showStep(currentStep - 1));
  btnNext.addEventListener('click', () => showStep(currentStep + 1));

  // ── Currently working toggle ──
  function syncEndDateVisibility(value) {
    if (!endDateGroup) return;
    const hide = value === 'yes';
    endDateGroup.style.opacity  = hide ? '0.35' : '1';
    endDateGroup.style.pointerEvents = hide ? 'none' : '';
    const endInput = document.getElementById('endDate');
    if (endInput) endInput.disabled = hide;
  }

  if (cwYes) cwYes.addEventListener('change', () => syncEndDateVisibility('yes'));
  if (cwNo)  cwNo.addEventListener('change',  () => syncEndDateVisibility('no'));

  // ── Tab switching ──
  function switchTab(tab) {
    const p = tab === 'profile';
    tabProfile.classList.toggle('active', p);
    tabResume.classList.toggle('active', !p);
    panelProfile.classList.toggle('hidden', !p);
    panelResume.classList.toggle('hidden', p);
  }
  tabProfile.addEventListener('click', () => switchTab('profile'));
  tabResume.addEventListener('click',  () => switchTab('resume'));

  // ── Populate form from profile object ──
  function populateForm(profile) {
    // Fill text/select fields
    TEXT_FIELDS.forEach((key) => {
      const el = document.getElementById(key);
      if (el && profile[key] !== undefined) el.value = profile[key];
    });

    // Fill radio groups
    Object.entries(RADIO_FIELDS).forEach(([profileKey, radioName]) => {
      const val = profile[profileKey];
      if (!val) return;
      const radio = document.querySelector(`input[name="${radioName}"][value="${val}"]`);
      if (radio) radio.checked = true;
      if (profileKey === 'currentlyWorking') syncEndDateVisibility(val);
    });
  }

  // ── Collect form data ──
  function collectFormData() {
    const data = {};
    TEXT_FIELDS.forEach((key) => {
      const el = document.getElementById(key);
      if (el) data[key] = el.value.trim();
    });
    Object.entries(RADIO_FIELDS).forEach(([profileKey, radioName]) => {
      const checked = document.querySelector(`input[name="${radioName}"]:checked`);
      data[profileKey] = checked ? checked.value : '';
    });
    return data;
  }

  // ── localStorage backup ──
  function backupToLocalStorage(profile) {
    try { localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(profile)); } catch (_) {}
  }
  function getLocalStorageBackup() {
    try { const r = localStorage.getItem(LS_BACKUP_KEY); return r ? JSON.parse(r) : null; }
    catch (_) { return null; }
  }

  // ── Load profile ──
  function loadProfile() {
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      const profile = result[STORAGE_KEY];
      const hasData = profile && Object.values(profile).some((v) => v && v.trim && v.trim());
      if (hasData) {
        populateForm(profile);
        backupToLocalStorage(profile);
      } else {
        const backup = getLocalStorageBackup();
        if (backup && Object.values(backup).some((v) => v && v.trim && v.trim())) {
          if (restoreBanner) restoreBanner.classList.remove('hidden');
        }
      }
    });

    // Show stored resume filename
    const store = window.JobFillPopup && window.JobFillPopup.ResumeStore;
    if (store) {
      store.get().then((rec) => { if (rec) showStoredResumeName(rec.name, rec.savedAt); }).catch(() => {});
    }
  }

  function showStoredResumeName(name, savedAt) {
    const label = dropZone && dropZone.querySelector('p');
    if (!label) return;
    const date = savedAt ? new Date(savedAt).toLocaleDateString() : '';
    label.innerHTML = `<strong style="color:var(--primary)">📄 ${escHtml(name)}</strong><br/>
      <span style="font-size:11px;color:var(--text-muted)">Saved ${date} — drag a new PDF to replace</span>`;
  }

  // ── Save profile ──
  function saveProfile(extraData = {}) {
    const formData = collectFormData();
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      const merged = { ...(result[STORAGE_KEY] || {}), ...formData, ...extraData };
      chrome.storage.local.set({ [STORAGE_KEY]: merged }, () => {
        backupToLocalStorage(merged);
        showToast(saveToast);
      });
    });
  }
  btnSave.addEventListener('click', () => saveProfile());

  // ── Restore banner ──
  if (btnRestoreYes) {
    btnRestoreYes.addEventListener('click', () => {
      const backup = getLocalStorageBackup();
      if (!backup) return;
      chrome.storage.local.set({ [STORAGE_KEY]: backup }, () => {
        populateForm(backup);
        if (restoreBanner) restoreBanner.classList.add('hidden');
        showToast(saveToast);
      });
    });
  }
  if (btnRestoreNo) btnRestoreNo.addEventListener('click', () => restoreBanner && restoreBanner.classList.add('hidden'));

  // ── Export JSON ──
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      chrome.storage.local.get(STORAGE_KEY, (result) => {
        const blob = new Blob([JSON.stringify(result[STORAGE_KEY] || {}, null, 2)], { type: 'application/json' });
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'jobfill-profile.json' });
        a.click(); URL.revokeObjectURL(a.href);
      });
    });
  }

  // ── Import JSON ──
  if (importInput) {
    importInput.addEventListener('change', (e) => {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const imported = JSON.parse(ev.target.result);
          chrome.storage.local.set({ [STORAGE_KEY]: imported }, () => {
            backupToLocalStorage(imported); populateForm(imported); showToast(saveToast);
          });
        } catch (err) { alert('Import failed: ' + err.message); }
      };
      reader.readAsText(file); importInput.value = '';
    });
  }

  // ── Toast ──
  function showToast(el) {
    if (!el) return; el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 2800);
  }

  // ── Badge ──
  function updateBadge(report) {
    if (!report) return;
    badgeText.textContent = `${(report.filled||[]).length} filled · ${(report.skipped||[]).length} skipped · ${(report.failed||[]).length} failed`;
    fillBadge.classList.toggle('has-fill', (report.filled||[]).length > 0);
  }

  // ── Autofill Now ──
  btnAutofill.addEventListener('click', () => {
    btnAutofill.textContent = 'Filling…'; btnAutofill.disabled = true;
    chrome.runtime.sendMessage({ type: 'TRIGGER_FILL' }, (response) => {
      btnAutofill.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> Autofill Now`;
      btnAutofill.disabled = false;
      if (response && response.ok && response.result) updateBadge(response.result);
      else { badgeText.textContent = (response && response.error) || 'No form detected'; fillBadge.classList.remove('has-fill'); }
    });
  });

  // ── Resume Upload ──
  let _extractedProfile = null;

  const FIELD_LABELS = {
    firstName:'First Name', lastName:'Last Name', email:'Email', phone:'Phone',
    linkedin:'LinkedIn', github:'GitHub', website:'Website',
    currentTitle:'Job Title', yearsExperience:'Years Exp.', company:'Company',
    workAuthorization:'Work Auth', visaSponsorship:'Visa Sponsorship',
  };

  function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function handleResumeFile(file) {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      resumeStatus.classList.remove('hidden'); resumeStatusTxt.textContent = '⚠️ Please upload a PDF file.'; return;
    }
    resumeStatus.classList.remove('hidden'); resumeStatusTxt.textContent = 'Parsing resume…';
    extractedPrev.classList.add('hidden'); extractedList.innerHTML = '';

    const parser = window.JobFillPopup && window.JobFillPopup.ResumeParser;
    if (!parser) { resumeStatusTxt.textContent = '❌ Parser not available. Run npm install, then reload.'; return; }

    parser.parseResumeFile(file)
      .then(({ text, profile }) => {
        _extractedProfile = { ...profile, resumeText: text, resumeFileName: file.name };

        // Save PDF binary to IndexedDB
        const store = window.JobFillPopup && window.JobFillPopup.ResumeStore;
        if (store) store.save(file).then(() => showStoredResumeName(file.name, Date.now())).catch(() => {});

        const entries = Object.entries(profile).filter(([, v]) => v && String(v).trim());
        if (entries.length === 0) {
          resumeStatus.classList.remove('hidden');
          resumeStatusTxt.textContent = '⚠️ No fields extracted. Make sure the PDF has selectable text.'; return;
        }
        extractedList.innerHTML = entries.map(([k, v]) =>
          `<div class="extracted-item"><span class="key">${FIELD_LABELS[k]||k}</span><span class="val">${escHtml(v)}</span></div>`
        ).join('');
        resumeStatus.classList.add('hidden'); extractedPrev.classList.remove('hidden');
      })
      .catch((err) => { resumeStatus.classList.remove('hidden'); resumeStatusTxt.textContent = `❌ ${err.message}`; });
  }

  resumeInput.addEventListener('change', (e) => handleResumeFile(e.target.files[0]));
  dropZone.addEventListener('dragover',  (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', ()  => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop',      (e) => { e.preventDefault(); dropZone.classList.remove('drag-over'); handleResumeFile(e.dataTransfer.files[0]); });

  btnApply.addEventListener('click', () => {
    if (!_extractedProfile) return;
    chrome.storage.local.get(STORAGE_KEY, (result) => {
      const merged = { ...(result[STORAGE_KEY] || {}), ..._extractedProfile };
      chrome.storage.local.set({ [STORAGE_KEY]: merged }, () => {
        backupToLocalStorage(merged);
        populateForm(merged);
        extractedPrev.classList.add('hidden'); resumeInput.value = '';
        showToast(resumeToast); switchTab('profile'); showStep(1);
      });
    });
  });

  btnDiscard.addEventListener('click', () => {
    _extractedProfile = null; extractedPrev.classList.add('hidden');
    resumeStatus.classList.add('hidden'); resumeInput.value = '';
  });

  // ── Init ──
  loadProfile();
  showStep(1);
  chrome.runtime.sendMessage({ type: 'GET_FILL_REPORT' }, (r) => { if (r && r.ok && r.report) updateBadge(r.report); });
})();
