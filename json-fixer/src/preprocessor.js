/**
 * Preprocessor - Clean up text pollution around JSON
 */

class Preprocessor {
  /**
   * Strip markdown fences, explanatory text, and normalize
   * @param {string} input - Raw LLM output
   * @returns {string} - Cleaned JSON string
   */
  static clean(input) {
    if (!input || typeof input !== 'string') {
      return '';
    }

    let cleaned = input;

    // Remove BOM if present
    if (cleaned.charCodeAt(0) === 0xFEFF) {
      cleaned = cleaned.slice(1);
    }

    // Strip markdown code fences
    cleaned = this.stripMarkdownFences(cleaned);

    // Remove common prefixes
    cleaned = this.stripExplanatoryText(cleaned);

    // Trim whitespace
    cleaned = cleaned.trim();

    return cleaned;
  }

  /**
   * Remove ```json and ``` wrappers
   */
  static stripMarkdownFences(text) {
    // Match ```json or ``` or just ```
    const fencePattern = /```(?:json)?\s*\n?([\s\S]*?)\n?```/g;
    const match = fencePattern.exec(text);
    
    if (match && match[1]) {
      return match[1].trim();
    }

    // Try simpler pattern - just ``` at start and end
    if (text.startsWith('```') && text.endsWith('```')) {
      return text.slice(3, -3).replace(/^json\s*\n?/, '').trim();
    }

    return text;
  }

  /**
   * Remove common explanatory text patterns
   */
  static stripExplanatoryText(text) {
    const patterns = [
      /^Here's the JSON:?\s*/i,
      /^Here is the JSON:?\s*/i,
      /^JSON:?\s*/i,
      /^Response:?\s*/i,
      /^Result:?\s*/i,
      /^Output:?\s*/i,
    ];

    let cleaned = text;
    for (const pattern of patterns) {
      cleaned = cleaned.replace(pattern, '');
    }

    return cleaned.trim();
  }

  /**
   * Try to extract JSON from mixed content
   * Looks for first { or [ and last } or ]
   */
  static extractJSON(text) {
    // First try basic clean
    let cleaned = text.trim();
    
    // Find first { or [
    const startMatch = cleaned.match(/[{\[]/);
    if (!startMatch) return cleaned;
    
    const start = startMatch.index;
    
    // Find last } or ] (search from the end)
    let end = -1;
    for (let i = cleaned.length - 1; i >= start; i--) {
      if (cleaned[i] === '}' || cleaned[i] === ']') {
        end = i + 1;
        break;
      }
    }
    
    if (end === -1) return cleaned;
    
    const extracted = cleaned.slice(start, end);
    
    // Now apply normal cleaning to the extracted portion
    return this.clean(extracted);
  }
}

module.exports = Preprocessor;
