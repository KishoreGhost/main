/**
 * content/mapper.js
 * Maps FieldDescriptors to user profile keys using the heuristics engine.
 * Handles conflict resolution when multiple fields claim the same profile key.
 */

(function () {
  'use strict';

  /**
   * Run the mapper over an array of FieldDescriptors.
   * Returns FieldMapping[]:
   *   { descriptor, profileKey, confidence }
   *
   * Conflict resolution: if two descriptors score highest for the same
   * profile key, the one with higher confidence wins. The other is left
   * unmapped (handled by the observer on next pass if it's a multi-step form).
   */
  function mapFields(descriptors) {
    const { bestMatch } = window.JobFill.Heuristics;

    // First pass: score every descriptor
    const scored = descriptors.map((d) => {
      const match = bestMatch(d);
      return match ? { descriptor: d, profileKey: match.profileKey, confidence: match.confidence } : null;
    }).filter(Boolean);

    // Conflict resolution: keep only highest-confidence match per profileKey
    const byKey = {};
    for (const entry of scored) {
      const existing = byKey[entry.profileKey];
      if (!existing || entry.confidence > existing.confidence) {
        byKey[entry.profileKey] = entry;
      }
    }

    return Object.values(byKey);
  }

  window.JobFill = window.JobFill || {};
  window.JobFill.Mapper = { mapFields };
})();
