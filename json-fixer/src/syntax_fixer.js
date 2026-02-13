/**
 * Syntax Fixer - Handle structural JSON errors
 */

class SyntaxFixer {
  /**
   * Fix common syntax issues
   * @param {string} json - Preprocessed JSON string
   * @returns {object} - { fixed: string, changes: array }
   */
  static fix(json) {
    const changes = [];
    let fixed = json;

    // Fix trailing commas
    const trailingResult = this.removeTrailingCommas(fixed);
    if (trailingResult.changed) {
      fixed = trailingResult.result;
      changes.push('Removed trailing commas');
    }

    // Fix missing commas
    const missingResult = this.addMissingCommas(fixed);
    if (missingResult.changed) {
      fixed = missingResult.result;
      changes.push('Added missing commas');
    }

    // Fix string escaping
    const escapeResult = this.fixStringEscapes(fixed);
    if (escapeResult.changed) {
      fixed = escapeResult.result;
      changes.push('Fixed string escapes');
    }

    // Balance brackets
    const balanceResult = this.balanceBrackets(fixed);
    if (balanceResult.changed) {
      fixed = balanceResult.result;
      changes.push(`Balanced brackets: ${balanceResult.details}`);
    }

    return { fixed, changes };
  }

  /**
   * Remove trailing commas before } or ]
   */
  static removeTrailingCommas(json) {
    const original = json;
    // Match comma followed by optional whitespace then } or ]
    const result = json.replace(/,(\s*[}\]])/g, '$1');
    return {
      result,
      changed: result !== original
    };
  }

  /**
   * Add missing commas between elements
   */
  static addMissingCommas(json) {
    const original = json;
    let result = json;

    // Between }{ add comma
    result = result.replace(/}(\s*){/g, '},$1{');
    
    // Between ][ add comma
    result = result.replace(/](\s*)\[/g, '],$1[');
    
    // Between }" add comma (end of value, start of key)
    result = result.replace(/}(\s*)"/g, '},$1"');
    
    // Between ]" add comma
    result = result.replace(/](\s*)"/g, '],$1"');

    // Between value and " (primitive value followed by key)
    // This is trickier - match number/boolean/null followed by "
    result = result.replace(/(\d|true|false|null)(\s*)"/g, '$1,$2"');

    return {
      result,
      changed: result !== original
    };
  }

  /**
   * Fix common string escape issues
   */
  static fixStringEscapes(json) {
    const original = json;
    let result = json;
    let changed = false;

    // Find all strings and fix escapes inside them
    // This is complex - we need to track string boundaries
    const chars = result.split('');
    let inString = false;
    let escaped = false;
    
    for (let i = 0; i < chars.length; i++) {
      const char = chars[i];
      
      if (escaped) {
        // Check if it's a valid escape sequence
        const validEscapes = ['"', '\\', '/', 'b', 'f', 'n', 'r', 't', 'u'];
        if (!validEscapes.includes(char)) {
          // Invalid escape - add another backslash to escape the backslash
          chars.splice(i, 0, '\\');
          i++; // Skip the inserted char
          changed = true;
        }
        escaped = false;
        continue;
      }
      
      if (char === '\\') {
        if (inString) {
          escaped = true;
        }
        continue;
      }
      
      if (char === '"') {
        inString = !inString;
      }
    }
    
    result = chars.join('');

    return {
      result,
      changed: changed || result !== original
    };
  }

  /**
   * Balance brackets and braces
   */
  static balanceBrackets(json) {
    const stack = [];
    const pairs = { '{': '}', '[': ']' };
    const closers = { '}': '{', ']': '[' };
    let inString = false;
    let escaped = false;

    // Track what needs closing
    for (let i = 0; i < json.length; i++) {
      const char = json[i];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (char === '\\') {
        escaped = true;
        continue;
      }

      if (char === '"') {
        inString = !inString;
        continue;
      }

      if (inString) continue;

      if (pairs[char]) {
        stack.push(char);
      } else if (closers[char]) {
        const expected = stack[stack.length - 1];
        if (closers[char] === expected) {
          stack.pop();
        }
      }
    }

    // Close unclosed brackets
    let toClose = '';
    const details = [];
    
    while (stack.length > 0) {
      const open = stack.pop();
      const close = pairs[open];
      toClose += close;
      details.push(close);
    }

    const result = json + toClose;

    return {
      result,
      changed: toClose.length > 0,
      details: details.length > 0 ? `Added closing: ${details.join(', ')}` : ''
    };
  }

  /**
   * Try to complete truncated strings
   */
  static completeTruncatedStrings(json) {
    // Check if we're inside an unclosed string
    let inString = false;
    let escaped = false;
    
    for (let i = 0; i < json.length; i++) {
      const char = json[i];
      
      if (escaped) {
        escaped = false;
        continue;
      }
      
      if (char === '\\') {
        escaped = true;
        continue;
      }
      
      if (char === '"') {
        inString = !inString;
      }
    }
    
    // If we end inside a string, close it
    if (inString) {
      return {
        result: json + '"',
        changed: true
      };
    }
    
    return {
      result: json,
      changed: false
    };
  }
}

module.exports = SyntaxFixer;
