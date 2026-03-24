/**
 * utils/field_heuristics.js
 * Keyword dictionaries and confidence scoring for field → profile key mapping.
 */

(function () {
  'use strict';

  const FIELD_KEYWORDS = {
    // ── Personal ──
    firstName: [
      'first name', 'firstname', 'first_name', 'fname', 'given name',
      'givenname', 'given-name', 'forename', 'nombre', 'prénom',
    ],
    lastName: [
      'last name', 'lastname', 'last_name', 'lname', 'surname',
      'family name', 'familyname', 'family-name', 'apellido', 'nom',
    ],
    email: [
      'email', 'e-mail', 'email address', 'emailaddress', 'email_address',
      'mail', 'correo', 'courriel',
    ],
    phone: [
      'phone', 'telephone', 'tel', 'mobile', 'cell', 'phone number',
      'phonenumber', 'phone_number', 'contact number', 'mobile number',
      'cell phone', 'celular',
    ],
    address: [
      'address', 'street address', 'streetaddress', 'street', 'addr',
      'address line 1', 'address1', 'mailing address', 'home address',
    ],
    city: [
      'city', 'town', 'locality', 'municipality', 'ciudad', 'ville',
    ],
    state: [
      'state', 'province', 'region', 'county', 'state/province',
      'state or province', 'estado',
    ],
    zip: [
      'zip', 'zip code', 'zipcode', 'postal code', 'postalcode',
      'postcode', 'postal', 'post code', 'código postal',
    ],
    country: [
      'country', 'nation', 'country of residence', 'país', 'pays',
    ],

    // ── Professional ──
    currentTitle: [
      'current title', 'job title', 'title', 'position', 'current position',
      'current job title', 'role', 'current role', 'professional title',
      'designation', 'job role',
    ],
    company: [
      'company', 'employer', 'current company', 'current employer',
      'organization', 'organisation', 'workplace', 'employer name',
      'company name', 'most recent employer',
    ],
    startDate: [
      'start date', 'startdate', 'start_date', 'employment start',
      'date started', 'from date', 'began', 'commencement date',
    ],
    endDate: [
      'end date', 'enddate', 'end_date', 'employment end',
      'date ended', 'to date', 'finish date', 'through date',
    ],
    currentlyWorking: [
      'currently working', 'still working', 'current job',
      'present employer', 'i currently work', 'currently employed',
      'still employed here', 'current position',
    ],
    yearsExperience: [
      'years of experience', 'years experience', 'experience',
      'experience level', 'how many years', 'yoe', 'total experience',
    ],
    coverLetter: [
      'cover letter', 'coverletter', 'cover_letter', 'motivation letter',
      'letter of motivation', 'why do you want', 'why are you interested',
      'tell us about yourself', 'about yourself', 'additional information',
      'additional info', 'message', 'comments', 'note',
    ],

    // ── Education ──
    degree: [
      'degree', 'highest degree', 'highest education', 'education level',
      'academic degree', 'qualification', 'highest qualification',
    ],
    school: [
      'school', 'university', 'college', 'institution', 'alma mater',
      'school name', 'university name', 'college name',
    ],
    major: [
      'major', 'field of study', 'concentration', 'specialization',
      'area of study', 'course of study', 'study field',
    ],
    graduationYear: [
      'graduation year', 'year of graduation', 'graduate year',
      'year graduated', 'class of', 'expected graduation',
    ],

    // ── Work Preferences ──
    workAuthorization: [
      'authorized to work', 'work authorization', 'eligible to work',
      'legally authorized', 'right to work', 'work permit',
      'authorized in the us', 'us work authorization',
    ],
    visaSponsorship: [
      'visa sponsorship', 'require sponsorship', 'need sponsorship',
      'sponsorship required', 'immigration sponsorship', 'will you require',
    ],
    salaryExpected: [
      'salary', 'expected salary', 'desired salary', 'compensation',
      'pay', 'salary expectation', 'annual salary', 'pay expectation',
      'salary requirement',
    ],
    workType: [
      'work type', 'work location', 'location preference', 'remote',
      'on-site', 'hybrid', 'work arrangement', 'type of work',
      'preferred work type',
    ],
    noticePeriod: [
      'notice period', 'when can you start', 'availability',
      'available from', 'start availability', 'earliest start date',
      'how soon', 'notice', 'available to start',
    ],

    // ── Socials ──
    linkedin: [
      'linkedin', 'linkedin url', 'linkedin profile', 'linkedin.com',
      'linkedin profile url', 'linked in',
    ],
    github: [
      'github', 'github url', 'github profile', 'github.com', 'git hub',
    ],
    website: [
      'website', 'web site', 'personal website', 'portfolio', 'portfolio url',
      'personal url', 'personal site', 'homepage', 'home page', 'url', 'blog',
    ],
  };

  const TYPE_SIGNALS = {
    email: 'email',
    tel:   'phone',
  };

  function normalize(str) {
    if (!str || typeof str !== 'string') return '';
    return str.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function scoreText(text, keywords) {
    const t = normalize(text);
    if (!t) return 0;
    let best = 0;
    for (let i = 0; i < keywords.length; i++) {
      const kw = normalize(keywords[i]);
      if (t === kw)                          { best = Math.max(best, 100 - i); break; }
      if (t.includes(kw) || kw.includes(t)) { best = Math.max(best, 80 - i); }
    }
    return best;
  }

  function scoreField(descriptor, profileKey) {
    const keywords = FIELD_KEYWORDS[profileKey];
    if (!keywords) return 0;
    let score = 0;
    score = Math.max(score, scoreText(descriptor.label,      keywords));
    score = Math.max(score, scoreText(descriptor.ariaLabel,  keywords) * 0.95);
    score = Math.max(score, scoreText(descriptor.placeholder,keywords) * 0.85);
    score = Math.max(score, scoreText(descriptor.name,       keywords) * 0.80);
    score = Math.max(score, scoreText(descriptor.id,         keywords) * 0.75);
    score = Math.max(score, scoreText(descriptor.dataField,  keywords) * 0.80);
    const typeKey = TYPE_SIGNALS[descriptor.type];
    if (typeKey === profileKey) score = Math.max(score, 85);
    return Math.min(Math.round(score), 100);
  }

  function bestMatch(descriptor, threshold = 45) {
    let best = null;
    let bestScore = threshold;
    for (const key of Object.keys(FIELD_KEYWORDS)) {
      const s = scoreField(descriptor, key);
      if (s > bestScore) { best = key; bestScore = s; }
    }
    return best ? { profileKey: best, confidence: bestScore } : null;
  }

  window.JobFill = window.JobFill || {};
  window.JobFill.Heuristics = { FIELD_KEYWORDS, scoreField, bestMatch, normalize };
})();
